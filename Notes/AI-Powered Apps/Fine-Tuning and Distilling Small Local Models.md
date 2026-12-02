---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, ai, fine-tuning, distillation, local-models, lora]
source: claude-chat
cssclasses: [sec-ai]
type: walkthrough
summary: "When and how to fine-tune or distil a small local model for one narrow task in a Windows app: the ladder from prompting to ML.NET to LoRA, base-model licences, teacher-labelling with the Claude Batch API (and the terms question), dataset rules, Unsloth/TRL QLoRA training on WSL2 or a rented GPU, GGUF/ONNX export, evaluation against the teacher, and shipping with LLamaSharp or ONNX Runtime GenAI, with complete TS, Python and C# code."
use-when: ["a narrow AI task (intent parsing, tagging, classification, extraction) needs to run offline, fast or free per call", "deciding between prompting, RAG, a classic classifier and fine-tuning", "generating training labels with a big model and training a small student", "training a LoRA adapter on a 0.5–4B model and exporting it to GGUF or ONNX", "shipping a fine-tuned model inside a C# desktop app"]
stack: [python, unsloth, trl, peft, typescript, claude-api, csharp, dotnet, mlnet, llamasharp, onnxruntime-genai, gguf]
level: advanced
---

# Fine-Tuning and Distilling Small Local Models

> [!summary] TL;DR
> - **Fine-tune last.** Climb the ladder: prompt + few-shot on a cloud model → structured outputs → RAG for knowledge → a **classic classifier** (ML.NET, embeddings + logistic regression) → **LoRA on a small LLM** → full fine-tune. Most "one task" features stop at rung 1 or 4.
> - **Fine-tuning teaches behaviour and format, not facts.** Use it for a fixed, high-volume, narrow task (natural-language settings commands → JSON, tagging notes, classifying crash logs) where you need **offline, private, sub-100 ms or zero cost per call**. Use RAG for knowledge that changes.
> - **Distillation recipe**: collect real inputs → label them with a big model (Claude via the **Batch API, 50% off**) → hand-check a sample → train a **0.5–4B** student with **QLoRA** (Unsloth or TRL+PEFT; 300–3,000 examples, LoRA r=16, lr 2e-4, 1–3 epochs) → evaluate student vs teacher on a held-out golden set → export **GGUF** (llama.cpp, LLamaSharp, Ollama) or **ONNX** (ONNX Runtime GenAI, Windows ML).
> - **Licences and terms both matter.** Pick a base model whose licence allows commercial redistribution (Apache-2.0 / MIT: Qwen, Phi, SmolLM, Granite; custom terms: Gemma, Llama). Check Anthropic's Commercial Terms on using outputs to train models before distilling from Claude (**unverified** interpretation for narrow in-app students).
> - **Ship it like any binary**: opt-in download, size shown, hash/signature verified, model card and licence bundled, a cloud or rules-based fallback, and an eval gate before every new adapter.

## Use this note when
- A feature is narrow and repeated thousands of times, and cloud calls are too slow, too costly at scale, or not allowed (privacy, offline).
- You have, or can collect, a few hundred real examples of input → correct output.
- Read instead: [[Local and On-Device Models on Windows]] for runtimes and running off-the-shelf models; [[RAG - Embeddings, Chunking and Vector Stores]] when the problem is knowledge; [[Prompt Engineering for App Features]] and [[Structured Outputs and Tool Use]] to try first; [[Evaluating AI Features - Evals and Golden Sets]] for the eval harness this note leans on.

## Should you fine-tune? The ladder

| Rung | What | Effort | When it's enough |
|---|---|---|---|
| 1 | Cloud model, good prompt, few-shot, structured output | Hours | Low volume, online is fine, accuracy already ≥ target |
| 2 | Same + prompt caching + a cheaper tier after evals | Hours | Cost is the only problem ([[Prompt Caching, Batches and Token Counting]]) |
| 3 | RAG | Days | The model lacks facts (docs, notes, game data) |
| 4 | **Classic ML**: ML.NET text classifier, or sentence embeddings + logistic regression / kNN | 1–2 days | Output is one of N labels; offline; tiny model (KB–MB) |
| 5 | **LoRA/QLoRA on a 0.5–4B LLM** | 3–7 days | Output is structured text (JSON with slots), small vocab of tasks, must run offline |
| 6 | Full fine-tune / bigger student (7–9B) | Weeks, GPU | Rarely worth it for a solo dev |

Signs you're ready for rung 5:
- The task definition hasn't changed for a month and has a fixed output schema.
- You have ≥ 300 real inputs (or can generate realistic ones) and a golden set of ≥ 100 hand-checked cases.
- A cloud model hits your accuracy target, so a teacher exists.
- You can say what "good enough" is: e.g. 95% exact-match JSON on the golden set, p95 latency < 150 ms on a mid-range laptop CPU.

Signs you aren't: the requirements move weekly, outputs are long and creative, the model needs current facts, or you have 40 examples.

## Choosing a base model

Small instruct models good for 1-task fine-tunes (sizes 0.5–4B run on CPU at Q4; licences **unverified**, re-read the model card):

| Family | Sizes to try | Licence (check) | Notes |
|---|---|---|---|
| **Qwen3 / Qwen3.5** | 0.6B, 1.7B, 4B | Apache-2.0 for most sizes | Strong multilingual and JSON; Unsloth tutorials use Qwen widely |
| **Phi-4-mini** (and Phi-Silica on Copilot+ PCs) | ~3.8B | MIT | Microsoft's ONNX/Olive tooling targets it; good fit for Windows ML |
| **SmolLM2 / SmolLM3** | 135M, 360M, 1.7B, 3B | Apache-2.0 | Very small; fine for classification-like generation |
| **Granite** (IBM) | 1B–3B | Apache-2.0 | Business-friendly licence |
| **Gemma 3** | 1B, 4B | Gemma Terms of Use + prohibited-use policy | Custom licence: pass terms on to users |
| **Llama 3.2** | 1B, 3B | Llama Community Licence | "Built with Llama" attribution; 700M MAU clause; acceptable-use policy |

Rules: pick the **instruct** variant for small datasets (under ~300 examples, shape style and format rather than teaching new skills); pick the smallest size that passes the golden set; prefer Apache-2.0/MIT for a paid product you redistribute.

## Distillation: big teacher, small student

1. **Collect inputs.** Real user phrasings from logs (with consent and redaction, see [[Privacy, Safety and Prompt Injection Defences]]), plus synthetic variations: typos, slang, other languages your users speak, ambiguous and out-of-scope requests ("make my headset play music").
2. **Label with the teacher.** Same prompt and JSON schema your cloud feature already uses. The Batch API halves the cost and returns results within 24 h.
3. **Audit.** Hand-check 10% and every case the teacher refused, errored on, or labelled "unknown". Fix the prompt, relabel.
4. **Split.** Train / validation / test = 80/10/10, **by source**, so near-duplicates don't leak across splits. The test set is your golden set; never train on it.
5. **Train the student** (below), then **compare student vs teacher vs ground truth** on test.
6. **Iterate on data, not hyperparameters.** Most gains come from adding examples for the failure clusters.

**The terms question.** Anthropic's Commercial Terms restrict using the services or outputs to build competing products or train competing AI models (from memory; wording and scope **unverified**). A tiny model that only maps settings commands inside your own app is not a general assistant, but whether it falls inside the restriction is a legal reading, not an engineering one. Read the current terms, keep the student narrow and in-app, don't publish the dataset or weights, and ask Anthropic if in doubt. Other providers have similar clauses; open-weight teachers (e.g. a Qwen 32B you run yourself) avoid the question but are weaker.

## Dataset rules

- **Format**: chat JSONL, one example per line, with the exact system prompt you'll use at inference.
- **Short system prompt** in training (the adapter learns the task; you don't need 2,000 tokens of instructions at inference).
- **Balanced labels**: at least 20–30 examples per action/slot combination; oversample rare ones.
- **Include "none of the above"**: 10–15% out-of-scope inputs mapped to an explicit `unknown` action, or the student will hallucinate commands.
- **Deterministic targets**: canonical JSON (sorted keys, no whitespace variation) so exact-match scoring works.
- **Deduplicate** near-identical inputs (lowercase + strip punctuation hash).
- **No personal data or secrets** in the dataset; it may end up in a crash dump or a backup.

Example line (settings-intent task for a Windows audio-mixer tray app):

Not run — check before use.
```json
{"messages":[{"role":"system","content":"Map the request to JSON {action, setting, value, device}. Actions: set, increase, decrease, reset, unknown."},{"role":"user","content":"crank the volume up a bit on my second output"},{"role":"assistant","content":"{\"action\":\"increase\",\"device\":2,\"setting\":\"volume\",\"value\":10}"}]}
```

## Code

### 1. Label inputs with Claude via the Batch API (TypeScript)

Uses `claude-opus-5-5` (a sensible default for labelling quality) at the teacher stage; the Batch API is 50% off and doesn't accept the `fallbacks` parameter, so refusals are counted and re-labelled by hand.

Not run — check before use.
```typescript
// label.ts — npm i @anthropic-ai/sdk. Env: ANTHROPIC_API_KEY.
// Input: inputs.jsonl lines {"id":"...","text":"..."}; output: labelled.jsonl in chat-SFT format.
import Anthropic from "@anthropic-ai/sdk";
import { readFile, writeFile } from "node:fs/promises";

const client = new Anthropic();
const SYSTEM = "Map the request to JSON {action, setting, value, device}. Actions: set, increase, decrease, reset, unknown.";
const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["action", "setting", "value", "device"],
  properties: {
    action: { type: "string", enum: ["set", "increase", "decrease", "reset", "unknown"] },
    setting: { type: "string", enum: ["volume", "mute", "balance", "bass", "spatial_audio", "none"] },
    value: { anyOf: [{ type: "integer" }, { type: "null" }] },     // nullable; check the structured-outputs schema subset
    device: { anyOf: [{ type: "integer" }, { type: "null" }] },
  },
};
const TEACHER_SYSTEM = SYSTEM + "\nUse 'unknown' with setting 'none' for anything outside audio settings. " +
  "Relative changes without a number use value 10. Output devices are numbered from 1; null means the default device.";

const inputs = (await readFile("inputs.jsonl", "utf8")).trim().split("\n").map((l) => JSON.parse(l) as { id: string; text: string });

const batch = await client.messages.batches.create({
  requests: inputs.map((x) => ({
    custom_id: x.id,
    params: {
      model: "claude-opus-5-5",
      max_tokens: 2048,
      system: TEACHER_SYSTEM,
      output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
      messages: [{ role: "user", content: x.text }],
    },
  })),
});
console.log(`batch ${batch.id} created`);

let status = batch;
while (status.processing_status !== "ended") {
  await new Promise((r) => setTimeout(r, 60_000));
  status = await client.messages.batches.retrieve(batch.id);
  console.log(status.processing_status, status.request_counts);
}

const byId = new Map(inputs.map((x) => [x.id, x.text]));
const out: string[] = [];
const review: string[] = [];
for await (const result of await client.messages.batches.results(batch.id)) {
  const text = byId.get(result.custom_id)!;
  if (result.result.type !== "succeeded" || result.result.message.stop_reason === "refusal") {
    review.push(JSON.stringify({ id: result.custom_id, text, why: result.result.type }));
    continue;
  }
  const json = result.result.message.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
  const canonical = JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(json)).sort(([a], [b]) => a.localeCompare(b))));
  out.push(JSON.stringify({ messages: [
    { role: "system", content: SYSTEM },               // short prompt for the student
    { role: "user", content: text },
    { role: "assistant", content: canonical },
  ] }));
}
await writeFile("labelled.jsonl", out.join("\n") + "\n");
await writeFile("needs-review.jsonl", review.join("\n") + "\n");
console.log(`labelled ${out.length}, review ${review.length}`);
```

Results come back in any order; they're keyed by `custom_id`, never by position.

### 2. Train a QLoRA adapter with Unsloth (Python)

Run in **WSL2 Ubuntu with CUDA** on an 8–12 GB NVIDIA GPU, or on a rented GPU (Colab, RunPod, Lambda; ~$0.30–2/hour, **unverified**). Native Windows works for Unsloth Studio per its docs, but WSL2 is the smoother path for scripts. Exact Unsloth/TRL argument names change between releases (**unverified**).

Not run — check before use.
```python
# train.py — pip install unsloth  (pulls torch, trl, peft, datasets)
from unsloth import FastLanguageModel
from datasets import load_dataset
from trl import SFTTrainer, SFTConfig

BASE = "unsloth/Qwen3-1.7B"          # instruct-capable small base; check the licence on its model card
MAX_LEN = 1024

model, tokenizer = FastLanguageModel.from_pretrained(model_name=BASE, max_seq_length=MAX_LEN, load_in_4bit=True)
model = FastLanguageModel.get_peft_model(
    model,
    r=16, lora_alpha=16, lora_dropout=0.0,
    target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"],
    use_gradient_checkpointing="unsloth", random_state=3407,
)

ds = load_dataset("json", data_files={"train": "train.jsonl", "validation": "val.jsonl"})
def to_text(batch):
    return {"text": [tokenizer.apply_chat_template(m, tokenize=False) for m in batch["messages"]]}
ds = ds.map(to_text, batched=True, remove_columns=["messages"])

trainer = SFTTrainer(
    model=model,
    processing_class=tokenizer,
    train_dataset=ds["train"],
    eval_dataset=ds["validation"],
    args=SFTConfig(
        dataset_text_field="text",
        max_seq_length=MAX_LEN,
        per_device_train_batch_size=4,
        gradient_accumulation_steps=4,
        num_train_epochs=2,
        learning_rate=2e-4,
        warmup_ratio=0.05,
        lr_scheduler_type="cosine",
        optim="adamw_8bit",
        logging_steps=10,
        eval_strategy="steps",
        eval_steps=50,
        save_strategy="no",
        output_dir="out",
        seed=3407,
    ),
)
trainer.train()

model.save_pretrained("adapter")                     # LoRA adapter only (MBs)
tokenizer.save_pretrained("adapter")
model.save_pretrained_gguf("gguf", tokenizer, quantization_method="q4_k_m")   # merged + quantised for llama.cpp
```

Watch validation loss: if it rises while training loss falls, you're overfitting; cut epochs or add data. Training on assistant tokens only ("completion-only loss") usually helps for short outputs; TRL and Unsloth both have options for it (names **unverified**).

**ONNX instead of GGUF**: merge the adapter into the base (`model.save_pretrained_merged(...)` in Unsloth, **unverified**), then build an ONNX Runtime GenAI model with its model builder (`python -m onnxruntime_genai.models.builder -m <merged dir> -o <out> -p int4 -e cpu`, flags **unverified**) or run Microsoft **Olive** to optimise for DirectML/NPU. ONNX fits Windows ML and NPUs; GGUF fits llama.cpp, LLamaSharp and Ollama. See [[Local and On-Device Models on Windows]].

### 3. Evaluate student vs teacher (Python, exact-match JSON)

Not run — check before use.
```python
# eval.py — runs the GGUF student with llama-cpp-python over test.jsonl and reports exact match + latency.
# pip install llama-cpp-python
import json, time, statistics
from llama_cpp import Llama

llm = Llama(model_path="gguf/unsloth.Q4_K_M.gguf", n_ctx=1024, n_threads=8, verbose=False)
rows = [json.loads(l) for l in open("test.jsonl", encoding="utf-8")]
hits, lat, fails = 0, [], []

for r in rows:
    msgs = r["messages"][:-1]
    expected = json.loads(r["messages"][-1]["content"])
    t0 = time.perf_counter()
    out = llm.create_chat_completion(messages=msgs, max_tokens=64, temperature=0.0)
    lat.append((time.perf_counter() - t0) * 1000)
    text = out["choices"][0]["message"]["content"].strip()
    try:
        ok = json.loads(text) == expected
    except json.JSONDecodeError:
        ok = False
    hits += ok
    if not ok:
        fails.append({"input": msgs[-1]["content"], "expected": expected, "got": text})

print(f"exact match {hits}/{len(rows)} = {hits/len(rows):.1%}")
print(f"latency p50 {statistics.median(lat):.0f} ms, p95 {sorted(lat)[int(0.95*len(lat))-1]:.0f} ms")
json.dump(fails, open("failures.json", "w"), indent=2)
```

Gate: ship only if the student is within a few points of the teacher on the golden set **and** has no regressions on the red-team cases (out-of-scope, injection attempts, other languages).

### 4. Rung 4 baseline: ML.NET text classifier (C#)

Before training an LLM, see whether a classic classifier is enough for the `action` label. It trains in seconds on a laptop and the model file is tiny.

Not run — check before use.
```csharp
// NuGet: Microsoft.ML
using Microsoft.ML;
using Microsoft.ML.Data;

var ml = new MLContext(seed: 1);
var data = ml.Data.LoadFromTextFile<Row>("actions.tsv", hasHeader: true, separatorChar: '\t');
var split = ml.Data.TrainTestSplit(data, testFraction: 0.15);

var pipeline = ml.Transforms.Conversion.MapValueToKey("Label", nameof(Row.Action))
    .Append(ml.Transforms.Text.FeaturizeText("Features", nameof(Row.Text)))
    .Append(ml.MulticlassClassification.Trainers.SdcaMaximumEntropy("Label", "Features"))
    .Append(ml.Transforms.Conversion.MapKeyToValue("PredictedLabel"));

var model = pipeline.Fit(split.TrainSet);
var metrics = ml.MulticlassClassification.Evaluate(model.Transform(split.TestSet));
Console.WriteLine($"MacroAccuracy {metrics.MacroAccuracy:P1}, MicroAccuracy {metrics.MicroAccuracy:P1}");
ml.Model.Save(model, data.Schema, "action-classifier.zip");

var engine = ml.Model.CreatePredictionEngine<Row, Prediction>(model);
Console.WriteLine(engine.Predict(new Row { Text = "turn the volume down on output 2" }).PredictedLabel);

public sealed class Row
{
    [LoadColumn(0)] public string Text { get; set; } = "";
    [LoadColumn(1)] public string Action { get; set; } = "";
}
public sealed class Prediction { public string PredictedLabel { get; set; } = ""; }
```

A common hybrid: ML.NET picks the action, a regex or tiny parser pulls the number and device, and the cloud model handles only low-confidence cases.

### 5. Run the GGUF student in a C# app (LLamaSharp)

LLamaSharp class names are from its common usage and **unverified** for the current release; the chat template must match the base model's (Qwen's ChatML-style shown).

Not run — check before use.
```csharp
// NuGet: LLamaSharp + LLamaSharp.Backend.Cpu (or .Cuda12 / .Vulkan)
using System.Text;
using System.Text.Json;
using LLama;
using LLama.Common;

public sealed class SettingsIntentModel : IDisposable
{
    private const string System = "Map the request to JSON {action, setting, value, device}. Actions: set, increase, decrease, reset, unknown.";
    private readonly LLamaWeights _weights;
    private readonly ModelParams _params;

    public SettingsIntentModel(string ggufPath)
    {
        _params = new ModelParams(ggufPath) { ContextSize = 1024, GpuLayerCount = 0 };
        _weights = LLamaWeights.LoadFromFile(_params);      // load once at startup (opt-in download, hash verified)
    }

    public async Task<JsonElement?> ParseAsync(string userText, CancellationToken ct)
    {
        var prompt = $"<|im_start|>system\n{System}<|im_end|>\n<|im_start|>user\n{userText}<|im_end|>\n<|im_start|>assistant\n";
        var executor = new StatelessExecutor(_weights, _params);
        var sb = new StringBuilder();
        var inference = new InferenceParams { MaxTokens = 64, AntiPrompts = ["<|im_end|>"] };
        await foreach (var token in executor.InferAsync(prompt, inference, ct))
            sb.Append(token);

        try { return JsonDocument.Parse(sb.ToString().Replace("<|im_end|>", "").Trim()).RootElement.Clone(); }
        catch (JsonException) { return null; }               // caller falls back to cloud or rules
    }

    public void Dispose() => _weights.Dispose();
}
```

Validate the JSON against your allowed actions and ranges before applying anything, and route `null`/`unknown` to the cloud path or a "didn't catch that" message ([[UX Patterns for AI Features]]).

## Runtime update (checked 2026-11-28)

- **Foundry Local** reached general availability on 2026-04-09 (Windows, Linux, macOS) and its Windows packages moved to **WinML 2.0** at Build 2026, which drops the separate Windows App SDK runtime dependency. It runs ONNX models with NPU/GPU access from C#, Python, JavaScript, Rust and C++.
- **Windows ML** (GA since 2025-09-23) added **experimental llama.cpp support for GGUF models** through task-specific APIs (Microsoft post, 2026-10-07). If it stabilises, a GGUF student could run on the OS-provided runtime instead of a bundled LLamaSharp backend — treat as **unverified** for production until it leaves experimental status.
- Practical choice today: GGUF + LLamaSharp (simplest, CPU everywhere) for a 0.6–1.7B student; ONNX + Foundry Local / Windows ML when you want NPU acceleration on Copilot+ PCs. Details in [[Local and On-Device Models on Windows]].

## Worked example

**Project:** "intent model v1" for an example audio-mixer tray app — an offline student that turns typed or spoken commands into settings JSON, so the command box works with no network and no per-call cost. Figures are planning estimates, not measurements.

| Day | Step | Numbers |
|---|---|---|
| 1 | **Climb the ladder honestly.** Cloud Haiku 5.5 already scores 96% exact match on the 120-case golden set; ML.NET (rung 4) gets the `action` label right 91% of the time but can't fill slots. → Rung 5 is justified only because offline is a requirement. | Golden set frozen: 120 cases |
| 1 | **Collect inputs.** 600 real phrasings from beta logs (opt-in, redacted) + 1,400 synthetic variations (typos, slang, "second output", Spanish/German, 15% out-of-scope). Deduplicate to 1,850. | 1,850 inputs |
| 2 | **Label with the teacher** (Claude Opus 5.5, medium effort, Batch API). ~300 input and ~300 output tokens each (thinking included) → about 0.55M input × $2/M + 0.55M output × $10/M ≈ **$6.70** at batch prices. | 1,832 labelled, 18 to review |
| 2 | **Audit.** Hand-check 185 (10%) + the 18 flagged; 7 wrong labels traced to "a bit" vs "a lot" — add a rule to the teacher prompt ("a lot" = 25), relabel those clusters. | Label error rate ~1% after fix |
| 3 | **Split by source** 80/10/10 (golden set kept separate and never trained on). | 1,480 / 185 / 185 |
| 3 | **Train** Qwen3-1.7B QLoRA, r=16, lr 2e-4, 2 epochs, on a rented 24 GB GPU (~40 minutes) or a local 12 GB card. | Adapter ~70 MB; merged Q4_K_M GGUF ~1.1 GB |
| 4 | **Evaluate** on the golden set with `eval.py`. Student 93% exact match vs teacher 97%; failures cluster on multi-device phrasing ("both outputs", "the headset one"). | p95 ~120 ms on an 8-core laptop CPU |
| 5 | **Iterate on data.** Add 150 targeted multi-device examples, retrain. Student 95%. Try **Qwen3-0.6B** with the same data: 92% — fails the 95% gate, so keep 1.7B. | Gate: ≥ 95% and 0 red-team regressions |
| 6 | **Ship.** Opt-in "Offline commands (1.1 GB download)" in Settings; SHA-256 verified; model card + Apache-2.0 licence bundled; inference paused while a game is foreground; invalid/`unknown` output falls back to the cloud path when online, or "didn't catch that" offline. | Version `intent-v1-q4_k_m.gguf` + eval report |

**What made the difference:** data, not hyperparameters. The two biggest gains were the 15% out-of-scope examples (without them the student invented `set volume` for "play music") and the targeted multi-device batch. Learning rate and rank changes moved results by less than a point.

**When to stop:** if the cloud route ever becomes acceptable for every user, delete the student — a 1.1 GB model you have to re-distil after each schema change is real maintenance.

## Shipping checklist
- [ ] Ladder climbed honestly: rung 1–4 tried and measured first.
- [ ] Base model licence allows commercial redistribution; licence text and model card bundled; attribution shown if required.
- [ ] Teacher terms checked for distillation; dataset and weights kept private.
- [ ] Golden set (≥ 100) never trained on; red-team cases included; student within target of teacher.
- [ ] p95 latency and RAM measured on a low-end target PC (CPU only).
- [ ] Model downloaded on opt-in, size shown, SHA-256 or signature verified ([[Secure Auto-Update and Supply-Chain Safety]]), deletable from settings.
- [ ] Output validated against schema and ranges; fallback path for invalid or `unknown`.
- [ ] Adapter versioned (`intent-v3-q4_k_m.gguf`), eval report stored with it, rollback possible.

## What great looks like (student acceptance gate)

A student model ships only when every line holds on the **held-out** golden set (never used for training or prompt tuning):

| Criterion | Typical bar |
|---|---|
| Quality vs teacher | Within 2–3 points of the teacher on the primary metric (exact match, F1, accuracy), and no worse on the guard metric (e.g. `none` precision) |
| Per-class floor | No class more than 5 points below the teacher (averages hide a broken rare class) |
| Robustness | Paraphrases, typos, other supported languages and injection-style inputs pass at the teacher's rate ±5 points |
| Latency | p90 under the feature's budget on the **lowest supported hardware**, not the dev machine |
| Size and memory | Download size and peak RAM/VRAM stated and within the hardware gate |
| Licence | Base model licence and dataset provenance recorded in the model card |
| Fallback | Rules or cloud path when the student is missing, slow or returns invalid output |
| Reproducible | Training config, data hash, base model revision and seed stored with the adapter |
| Regression gate | CI runs the golden set for every new adapter; a drop blocks the release |

## Dataset audit before training (Python)

Run on 2026-12-01 with Python 3 on a 6-row toy JSONL (it reported 1 exact duplicate, 1 train/test leak and the class counts). Catches the three most common silent dataset bugs: duplicates, train/test leakage and class imbalance.

```python
import json, re, sys, collections

def norm(s: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[^\w\s]", "", s.lower())).strip()

def audit(path: str) -> None:
    rows = [json.loads(l) for l in open(path, encoding="utf-8") if l.strip()]
    seen, dups, by_split = {}, 0, collections.defaultdict(set)
    labels = collections.Counter()
    for r in rows:
        key = norm(r["input"])
        if key in seen and seen[key] == r["split"]:
            dups += 1
        seen.setdefault(key, r["split"])
        by_split[r["split"]].add(key)
        labels[(r["split"], json.dumps(r["label"], sort_keys=True))] += 1
    leaks = by_split["train"] & by_split["test"]
    print(f"rows={len(rows)} duplicates={dups} train/test leaks={len(leaks)}")
    for (split, label), n in sorted(labels.items()):
        print(f"  {split:5} {label:30} {n}")
    if leaks:
        print("  leaked examples:", list(leaks)[:5])

if __name__ == "__main__":
    audit(sys.argv[1])
```

Exact-after-normalisation matching misses near-duplicates; for large sets, also compare embeddings and drop pairs above ~0.95 cosine across splits. Aim for at least ~50 examples per class in training and enough in test to measure each class (see the small-sample notes in [[Evaluating AI Features - Evals and Golden Sets]]).

## Second worked example — an on-device intent parser for a mobile app

**App:** a habit tracker (iOS and Android) wants "remind me to stretch every weekday at 3" to become a structured reminder **offline** and instantly, with no per-call cost.

1. **Ladder first.** Rung 1 (Haiku 5.5 with structured outputs through the proxy) already works at ~98% on the golden set, but the app wants offline use and zero latency on the subway. Rung 4 is tried before any LLM fine-tune.
2. **Rung 4 design.** Split the task: a tiny classifier picks the intent (`create_reminder`, `log_habit`, `query_streak`, `none`); deterministic parsers (a date/time grammar library per platform) extract times and weekdays. The classifier is a small sentence-embedding model (quantised, ~20–30 MB) plus logistic regression, exported to ONNX / Core ML.
3. **Data.** 4,000 real (opt-in, anonymised) phrases from the cloud version's logs + 1,500 synthetic paraphrases written by Sonnet 5.5 and reviewed; labels from Opus 5.5 via Message Batches at 50% off, 10% hand-checked. Audit script above: 37 leaks removed.
4. **Results on held-out test (n=600).** Intent accuracy 96.8% vs teacher 98.1%; `none` precision 99%; date extraction handled by the grammar at 97% (same as before). p90 latency 9 ms on a 2021 mid-range Android phone.
5. **Shipping.** The model downloads after install on Wi-Fi (size shown), is hash-checked, and falls back to the cloud parser when missing or when the classifier's top probability is below 0.6 ("Let me check that online…" only if the user allows cloud features).
6. **Outcome.** No LLM fine-tune was needed. A LoRA student (rung 5) was prototyped at 1.5B parameters (~1 GB GGUF) and scored 97.5%, not worth 40× the download size for a 0.7-point gain.

## Common AI mistakes with this topic

| Mistake | Fix |
|---|---|
| Jumping to fine-tuning for a problem prompting or RAG solves | Climb the ladder; stop at the first rung that passes the eval |
| Fine-tuning to "teach facts" that change | RAG or a cached prompt for knowledge |
| Labelling with a big model and never checking labels | Hand-check a 5–10% sample; fix the prompt and relabel |
| Train/test leakage via duplicates and paraphrases | Normalised and embedding-based dedupe across splits |
| Reporting average accuracy only | Per-class metrics and the guard metric |
| Benchmarking latency on a gaming PC | Test on the lowest supported device |
| Ignoring base-model licence terms | Record licence; prefer Apache-2.0/MIT for redistribution |
| Assuming provider terms allow training on outputs | Check the current commercial terms before distilling |
| Shipping the adapter without a fallback | Rules or cloud fallback with a confidence threshold |
| Re-training without a regression gate | Golden set in CI blocks worse adapters |

## Pitfalls

| Mistake | Fix |
|---|---|
| Fine-tuning to teach facts | RAG; fine-tune only behaviour/format |
| 50 examples and high hopes | 300+ real examples, plus out-of-scope cases |
| Testing on training data | Split by source; frozen golden set |
| Long system prompt at training, different at inference | Identical short prompt in both |
| Wrong chat template at inference | Use the tokenizer's template (or the exact tokens) |
| Overfitting (val loss climbing) | Fewer epochs, more varied data, lower lr |
| Picking a 7B "to be safe" | Smallest size that passes; Q4 1–2B runs on most CPUs |
| Ignoring the licence | Apache/MIT where possible; read custom licences |
| Shipping a 1.5 GB model in the installer | Opt-in download after install, with progress and hash check |
| No fallback | Cloud or rules path on low confidence or invalid output |

## Quick reference

| Setting | Starting value |
|---|---|
| Examples | 300–3,000 (+10–15% out-of-scope) |
| Base size | 0.6–4B instruct |
| Method | QLoRA 4-bit |
| LoRA r / alpha / dropout | 16 / 16–32 / 0 |
| Learning rate | 1e-4 to 2e-4 |
| Epochs | 1–3 |
| Max sequence length | 512–1024 for short tasks |
| Export | GGUF `q4_k_m` (llama.cpp/LLamaSharp/Ollama) or ONNX int4 (ORT GenAI/Windows ML) |
| VRAM for QLoRA on 1–4B | ~6–12 GB (**unverified**, depends on seq length and batch) |

## FAQ

**Can I fine-tune Claude itself?**
Not through the Claude API as of 2026-11-28 as far as this note can confirm; it was once offered for Claude 3 Haiku on Amazon Bedrock (2024), current status **unverified**. For Claude, use prompting, few-shot examples, structured outputs and caching instead.

**Is fine-tuning cheaper than just calling Haiku 5.5?**
Rarely, in money. Haiku 5.5 costs about $0.0002 per short command; labelling, training, evaluation and maintenance easily cost days of your time. Fine-tune for offline, privacy or latency, not to save fractions of a cent.

**How many examples do I need?**
300–3,000 real-looking examples for a narrow structured task, with 10–15% out-of-scope cases, plus a separate frozen golden set of at least 100. Fewer than ~200 usually means you should stay on prompting or a classic classifier.

**Can I distil from Claude's outputs for my own app?**
Possibly, but it is a terms question, not an engineering one: Anthropic's Commercial Terms restrict using outputs to train competing models. Keep the student narrow and in-app, keep data and weights private, read the current terms and ask Anthropic if unsure.

**Which base model licence is safest for a paid app?**
Apache-2.0 or MIT (most Qwen sizes, Phi-4-mini, SmolLM, Granite), after re-reading the model card. Gemma and Llama have custom terms you must pass on and attribute.

**GGUF or ONNX?**
GGUF for the simplest CPU path (llama.cpp, LLamaSharp, Ollama); ONNX for Windows ML / Foundry Local and NPU acceleration. You can export both from the same merged model.

**Can a fine-tuned model run inside a Roblox game?**
No — Roblox servers run Luau only. Run models on your own server behind a proxy, or use Roblox's `TextGenerator` ([[AI Inside Roblox Games]]).

**How do I update the model after release?**
Treat adapters like app releases: new version name, eval report stored alongside, staged rollout through your updater, and the previous version kept for rollback ([[Secure Auto-Update and Supply-Chain Safety]]).

**Is a classic classifier really competitive with a small LLM?**
For fixed label sets, often yes: embeddings plus logistic regression or a small fine-tuned encoder can match a 1–4B LLM at a fraction of the size and latency. Try it before LoRA.

**How many labelled examples do I need?**
For a classifier, a few hundred per class is a good start; for a LoRA student on a narrow generation task, the 300–3,000 range in this note. More diverse examples beat more of the same.

**Can I fine-tune Claude?**
This note covers small open models you run yourself. For Claude, improve results with prompts, examples, structured outputs, RAG and effort; check Anthropic's current docs for any customisation programmes (**unverified** availability).

**How do I version models inside an app?**
Name adapters with the base model, data hash and date (`qwen-1.5b-intent-2026-11-30-a1b2`), keep the previous one for rollback, and log which version served each prediction.

## Unverified / changes fast
- Worked-example figures (label cost, accuracy, latency, file sizes) are planning estimates, not measurements.
- Windows ML's experimental GGUF/llama.cpp support (2026-10-07 post) — API surface and stability.
- Unsloth, TRL (`SFTConfig`, `processing_class`, completion-only options) and PEFT argument names; `save_pretrained_gguf` / `save_pretrained_merged` behaviour.
- ONNX Runtime GenAI model-builder flags and Olive commands; multi-LoRA adapter support in ORT GenAI.
- LLamaSharp class names and backend package names.
- Whether Claude's structured-outputs schema subset accepts the `anyOf` nullable pattern used in the labelling script (see [[Structured Outputs and Tool Use]] for known gaps).
- Model licences per size (Qwen3/3.5, Phi-4-mini, SmolLM, Granite, Gemma 3, Llama 3.2) and new small models released after 2026-11.
- Anthropic's Commercial Terms wording on training models with outputs; whether Claude fine-tuning is offered anywhere (it was offered for Claude 3 Haiku on Amazon Bedrock in 2024; current status unknown).
- GPU rental prices and VRAM figures.

- Mobile worked-example numbers are illustrative of the method.
- Availability of any Claude fine-tuning or customisation programme.
- Commercial-terms interpretation for distilling from Claude outputs (unchanged from the note above).

## Real-world references
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — llama.cpp, Ollama and simonw/llm: the runtimes and CLIs a student model ends up in.
- [[Postmortems - Supply Chain and Update Failures]] — why model downloads need hashes, signatures and rollback.
- [[Standards, RFCs and Specs Every App Developer Meets]] — the supply-chain and licences section (SPDX identifiers for model licences).
- [[Reading List - Books for App and Game Developers]] — ML and data books for the dataset side.
- Unsloth docs and notebooks: https://github.com/unslothai/unsloth
- Hugging Face TRL `SFTTrainer` docs: https://huggingface.co/docs/trl/sft_trainer
- ONNX Runtime GenAI: https://github.com/microsoft/onnxruntime-genai
- Foundry Local GA announcement (2026-04-09): https://devblogs.microsoft.com/foundry/foundry-local-ga/

## Sources
- https://github.com/unslothai/unsloth/wiki — `save_pretrained_gguf` with `q4_k_m` (search snippet; checked 2026-11)
- https://datacamp.com/tutorial/unsloth-studio-fine-tuning-llms-guide — Unsloth Studio on Windows/Linux/macOS/WSL, export formats, Qwen3.5-9B QLoRA example (search snippet; checked 2026-11)
- https://learnopencv.com/unsloth-guide-efficient-llm-fine-tuning/ — Unsloth overview (checked 2026-11)
- https://dev.to/fahim_muntasir_073a441e2f/fine-tuning-small-language-models-with-unsloth-a-detailed-beginners-guide-446o — learning-rate and dataset-size guidance (checked 2026-11)
- https://devblogs.microsoft.com/foundry/foundry-local-ga/ — Foundry Local GA 2026-04-09; WinML 2.0 at Build 2026 (search summary, checked 2026-11-28)
- https://blogs.windows.com/windowsdeveloper/2025/09/23/windows-ml-is-generally-available — Windows ML GA (checked 2026-11-28)
- Claude Batch API shape (`messages.batches.create/retrieve/results`, 50% off, no `fallbacks` in batches) and `output_config.format`: the vault's `claude-api` skill reference (checked 2026-11-28)

- No new external sources fetched on 2026-12-01; the dataset audit script was run locally on toy data.

## Related
- [[Local and On-Device Models on Windows]] · [[RAG - Embeddings, Chunking and Vector Stores]] · [[Choosing Models and Providers]]
- [[Evaluating AI Features - Evals and Golden Sets]] · [[Structured Outputs and Tool Use]] · [[Prompt Caching, Batches and Token Counting]]
- [[Privacy, Safety and Prompt Injection Defences]] · [[Secure Auto-Update and Supply-Chain Safety]] · [[Packaging and Installers]]
- [[Python for Tools and Automation]] · [[AI Features for Gaming Utilities]] · [[AI-Powered Apps MOC]]

- [[Mobile Testing in Depth]] · [[Testing TypeScript, Python and Rust Code]]

