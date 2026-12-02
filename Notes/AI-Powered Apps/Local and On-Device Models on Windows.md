---
created: 2026-11-27
updated: 2026-12-01
tags: [software, ai, local-models]
source: claude-chat
cssclasses: [sec-ai]
type: guide
summary: "Provider-neutral guide to running models on the user's Windows PC in late 2026: Windows ML (ONNX Runtime + downloadable EPs), ONNX Runtime GenAI, Foundry Local, Phi Silica, llama.cpp/LLamaSharp and Ollama, with C# code, sizing rules, a hybrid local/cloud router and download/update safety."
use-when: ["adding an offline or private AI feature to a Windows app", "choosing between Windows ML, Foundry Local, LLamaSharp and Ollama", "running embeddings, classification or speech-to-text locally", "building a local-first, cloud-fallback router", "estimating RAM/VRAM and download size for a local model"]
stack: [csharp, dotnet, windows, onnx, directml]
level: advanced
verified: 2026-11-28
---

# Local and On-Device Models on Windows

> [!summary] TL;DR
> - Local models are for **cheap, private, narrow** jobs: embeddings, tagging, PII screening, short rewrites, speech-to-text. Frontier reasoning, long documents and agents stay in the cloud.
> - **Windows ML** (GA since 23 Sep 2025) is Windows' own ONNX Runtime with downloadable execution providers (NVIDIA TensorRT for RTX, AMD MIGraphX/VitisAI, Intel OpenVINO, Qualcomm QNN). Vendor EPs need Windows 11 24H2+. DirectML is in sustained engineering.
> - **Foundry Local** (GA 9 Apr 2026, 1.1 May 2026) is the easiest packaged runtime: model catalogue, chat, embeddings, Whisper transcription, OpenAI-compatible endpoint, `Microsoft.AI.Foundry.Local` NuGet.
> - **llama.cpp / LLamaSharp** for GGUF models you bundle; **Ollama** as an optional "use my local model" power-user setting (it speaks a subset of the Anthropic Messages API).
> - Hide every backend behind one interface, run the **same evals** on each, download weights lazily with hash checks.

## Use this note when
- A feature must work offline, keep data on the device (private journal, authenticator, health data), or cost nothing per call.
- You're picking a Windows local runtime or sizing a model download.
- This note is **provider-neutral**: none of these runtimes is Claude. For Claude, read [[Choosing Models and Providers]]. For local speech, [[Voice and Vision Features]]. For local search indexes, [[RAG - Embeddings, Chunking and Vector Stores]].

## Trade-offs at a glance

| | Cloud (Claude) | Local small model |
|---|---|---|
| Quality | Frontier reasoning, long context, vision, tools | Fine for tagging, short rewrites, extraction, embeddings, speech-to-text |
| Cost per call | Tokens | Zero (you pay in download size and support) |
| Privacy | Leaves the device; needs disclosure | Stays local, good for private notes, health data or secrets |
| Offline | No | Yes |
| Latency | Network + queue; streams quickly | Depends entirely on the user's hardware |
| App size | Tiny | Hundreds of MB to several GB of weights |
| Testing | One target | Every GPU/NPU/driver combo you support |

A rough sizing rule (arithmetic, not a benchmark): a 4-bit quantised model needs about half a byte per parameter for weights, so a 4B model is ~2 GB and an 8B model ~4 GB before context memory (KV cache grows with context length). Measure real RAM/VRAM on low-end target machines.

| Params (4-bit) | Weights | Practical home | Good for |
|---|---|---|---|
| < 1B (embedders, classifiers) | 50–600 MB | CPU anywhere | Embeddings, PII detection, intent |
| 1–4B | 0.5–2 GB | Most PCs; NPU on Copilot+ | Tagging, short rewrites, autocomplete |
| 7–9B | 4–5 GB | 8 GB+ GPU | Better rewrites, simple extraction |
| 14B+ | 8 GB+ | Enthusiast GPUs | Power-user option only |

**Good local jobs:** speech-to-text, embeddings for local search, classification/tagging, PII detection before anything goes to the cloud, short rewrites, autocomplete. **Bad local jobs:** multi-step reasoning, long documents, agents, anything users will compare with ChatGPT/Claude.

## Decision guide

| If you need… | Use |
|---|---|
| Your own ONNX model (classifier, embedder, image model) with GPU/NPU acceleration | Windows ML |
| A small chat model with the least work and a catalogue | Foundry Local |
| Zero-download text skills on Copilot+ PCs only | Windows AI APIs (Phi Silica), with fallback |
| A specific GGUF model bundled with your app | LLamaSharp (llama.cpp) |
| "Use the model I already run" for power users | Ollama (optional setting) |
| Local speech-to-text | Whisper.net or Foundry Local audio ([[Voice and Vision Features]]) |
| Anything users will judge against Claude | Cloud |

## The Windows options

### 1. Windows ML (ONNX Runtime, managed by Windows)
- **Generally available since 23 Sep 2025.** It's the Windows-maintained copy of ONNX Runtime: same ONNX APIs, either shared system-wide (smaller app) or self-contained.
- Ships two ways: inside the Windows App SDK (1.8.1+) as `Microsoft.WindowsAppSDK.ML`, or standalone as `Microsoft.Windows.AI.MachineLearning` with no Windows App SDK dependency.
- Windows downloads and updates **execution providers** (EPs) for the user's silicon, so you don't ship vendor SDKs. Vendor EPs listed in 2026: **NvTensorRtRtx** (NVIDIA), **MIGraphX** and **VitisAI** (AMD), **OpenVINO** (Intel), **QNN** (Qualcomm). CPU and DirectML (legacy) are bundled. Vendor NPU/GPU EPs need **Windows 11 24H2 (build 26100)+**.
- `ExecutionProviderCatalog` discovers, acquires and registers EPs; after that you use the normal `Microsoft.ML.OnnxRuntime` API.
- Windows App SDK 2.2.0 (9 Jun 2026) added multiple EPs in a single MSIX package. Framework-dependent apps get revision updates automatically, not minor/major ones.
- Runs on x64 and ARM64. It's the foundation under Windows AI APIs and Foundry Local.
- **DirectML is in sustained engineering:** still supported, but new work has moved to Windows ML; Microsoft points new projects at the vendor EPs.

Not run — check before use.
```csharp
using Microsoft.ML.OnnxRuntime;
using Microsoft.Windows.AI.MachineLearning;   // Windows ML EP catalog

// 1. Make sure certified EPs for this PC are downloaded and registered with ONNX Runtime.
var catalog = ExecutionProviderCatalog.GetDefault();
await catalog.EnsureAndRegisterCertifiedAsync();          // method name UNVERIFIED for your SDK version

// 2. Create a session that prefers NPU, then GPU, then CPU.
using var options = new SessionOptions();
options.SetEpSelectionPolicy(ExecutionProviderDevicePolicy.PREFER_NPU);   // UNVERIFIED API; older code appends EPs explicitly
using var session = new InferenceSession(@"C:\Models\pii-classifier.onnx", options);

// 3. Run like any ONNX Runtime session.
var input = OrtValue.CreateTensorValueFromMemory(tokenIds, new long[] { 1, tokenIds.Length });
using var outputs = session.Run(new RunOptions(), new[] { "input_ids" }, new[] { input }, session.OutputNames);
```

The EP-selection API names moved between ONNX Runtime releases; treat the two marked lines as a sketch and copy from the current Windows ML "initialize execution providers" page.

### 2. ONNX Runtime GenAI (`generate()` API)
The LLM loop (tokenise, KV cache, sampling) on top of ONNX Runtime. NuGet `Microsoft.ML.OnnxRuntimeGenAI` (CPU) and `Microsoft.ML.OnnxRuntimeGenAI.DirectML`; a 0.17.x release was on NuGet at the time of writing. The C# API is marked **preview, subject to change**.

Not run — check before use.
```csharp
using Microsoft.ML.OnnxRuntimeGenAI;

using var model = new Model(@"C:\Models\<your-genai-model>\cpu-int4");   // folder with genai_config.json
using var tokenizer = new Tokenizer(model);
using var stream = tokenizer.CreateStream();

var prompt = ApplyChatTemplate("Tag this note with 3 keywords: ...");   // each model family has its own chat template
using var sequences = tokenizer.Encode(prompt);

using var p = new GeneratorParams(model);
p.SetSearchOption("max_length", 1024);
using var generator = new Generator(model, p);
generator.AppendTokenSequences(sequences);     // UNVERIFIED for your version: older releases set input on GeneratorParams

while (!generator.IsDone())
{
    generator.GenerateNextToken();
    var seq = generator.GetSequence(0);
    Console.Write(stream.Decode(seq[^1]));
}
```

Match the package version to the model export, and ship the right native runtime package for the platform (a missing native DLL shows up as `DllNotFoundException`).

### 3. Foundry Local
Microsoft's packaged local-model runtime with a model catalogue and an **OpenAI-compatible** REST endpoint (`/v1/chat/completions`, `/v1/models`, and a Responses API since 1.1). C# SDK on NuGet: `Microsoft.AI.Foundry.Local` (targets `netstandard2.0` since 1.1) and `Microsoft.AI.Foundry.Local.WinML` (`net8.0`, Windows ML acceleration). 1.2.4 was the newest version found on NuGet.
- **1.0 GA (9 Apr 2026):** SDKs (C#, JS, Python, Rust) are thin wrappers over the native Foundry Local Core, which downloads, loads and runs models in-process.
- **1.1 (12 May 2026):** live transcription (streaming PCM, interim and final text), embeddings, Responses API with tool calling and vision; WebGPU EP split out to shrink the default package.
- **1.2 (Build 2026):** Windows ML 2.0 support and more devices (details **unverified**).
- CLI-dependent C# SDKs (0.3.0 and earlier) lost support on 31 Aug 2026: start on 1.x.
- Read the endpoint from the SDK (`config.Web.Urls` / `manager.urls` style) instead of hard-coding a port; the in-process API needs no web server at all.

Not run — check before use.
```csharp
// Sketch only: Foundry Local's C# class and method names were NOT confirmed (the 1.1 post shows Python only:
// FoundryLocalManager, catalog.get_model, get_embedding_client, get_audio_client). Check the C# SDK reference.
var manager = await FoundryLocalManager.CreateAsync(new Configuration { AppName = "PocketNotes" });
var model = await manager.Catalog.GetModelAsync("phi-4-mini");      // model alias: check the live catalogue
await model.DownloadAsync(progress => ui.ReportDownload(progress));
await model.LoadAsync();
var chat = model.GetChatClient();
var reply = await chat.CompleteChatAsync("Suggest a folder name for: invoice_2026_03.pdf");
```

### 4. Windows AI APIs (Phi Silica)
Built-in, NPU-optimised small language model on **Copilot+ PCs**, called through the Windows App SDK (`LanguageModel`, plus text skills like summarise/rewrite). It's a **Limited Access Feature** (you request an unlock token), not available in China, and much of it lives in experimental Windows App SDK channels with breaking changes. Zero download for you, but only a slice of your users have the hardware. Treat it as an optional accelerator with a cloud or ONNX fallback; check `LanguageModel.GetReadyState()`-style availability calls before showing the feature (**unverified** method name).

### 5. llama.cpp / LLamaSharp
- `llama.cpp` runs GGUF models on CPU and GPUs; `llama-server` gives an OpenAI-compatible HTTP server and, since Jan 2026, an **Anthropic Messages API** endpoint (`/v1/messages`, plus `count_tokens`), with tools, streaming and vision on multimodal models.
- **LLamaSharp** (MIT) wraps llama.cpp for .NET: `LLamaSharp` plus a backend package (`LLamaSharp.Backend.Cpu`, `.Cuda12`/`.Cuda13`, `.Vulkan`). Load with `LLamaWeights.LoadFromFile`, then a `ChatSession` over an `InteractiveExecutor`. Prefer quantised GGUF files (Q4_K_M is the usual balance).

Not run — check before use.
```csharp
using LLama;
using LLama.Common;

var parameters = new ModelParams(@"C:\Models\small-model.Q4_K_M.gguf")
{
    ContextSize = 4096,
    GpuLayerCount = 99,          // offload what fits; 0 = CPU only
};
using var weights = LLamaWeights.LoadFromFile(parameters);
using var context = weights.CreateContext(parameters);
var executor = new InteractiveExecutor(context);

var history = new ChatHistory();
history.AddMessage(AuthorRole.System, "You tag notes. Reply with 3 comma-separated lowercase tags only.");
var session = new ChatSession(executor, history);

var inference = new InferenceParams { MaxTokens = 32, AntiPrompts = ["User:"] };
await foreach (var token in session.ChatAsync(new ChatHistory.Message(AuthorRole.User, noteText), inference))
    Console.Write(token);
```

Property names (`GpuLayerCount`, `AntiPrompts`) follow LLamaSharp samples from 2025–2026; check your version.

### 6. Ollama
A local model server many power users already run (default `http://localhost:11434`). Native API: `/api/chat` (supports `tools`, `stream`, and `format` as a JSON schema for structured output), `/api/embed`, `/api/tags` (installed models). It also implements a **subset of the Anthropic Messages API** at `/v1/messages`, so the official SDK works with a changed base URL:

Not run — check before use.
```csharp
using Anthropic;
using Anthropic.Models.Messages;

var local = new AnthropicClient { BaseUrl = "http://localhost:11434", ApiKey = "ollama" }; // key ignored locally
var r = await local.Messages.Create(new MessageCreateParams
{
    Model = "qwen3-coder",        // whichever model the user has pulled
    MaxTokens = 512,
    Messages = [new UserMessageParam { Content = "Suggest a folder name for: invoice_2026_03.pdf" }],
});
```

Unsupported in Ollama's Anthropic layer: `tool_choice`, prompt caching, token counting, batches, citations, PDF blocks; images must be base64. Good for "use my local model" power-user settings; don't depend on a user having Ollama installed, and never expose its port beyond loopback.

## A hybrid design that works

```mermaid
flowchart TD
  U[User action] --> P{Sensitive data or offline?}
  P -- yes --> L[Local model: Windows ML / Foundry Local / Ollama]
  P -- no --> Q{Task hard?}
  Q -- no --> H[Claude Haiku 5.5]
  Q -- yes --> O[Claude Opus 5.5]
  L --> V{Confident and valid?}
  V -- no, user allows cloud --> O
```

Not run — check before use.
```csharp
using Microsoft.Extensions.AI;

public sealed class ModelRouter(IChatClient local, IChatClient cloudFast, IChatClient cloudStrong, IPrivacySettings privacy)
{
    public async Task<string> CompleteAsync(string task, string input, bool sensitive, bool hard, CancellationToken ct)
    {
        var messages = new List<ChatMessage> { new(ChatRole.User, input) };

        if (sensitive || !privacy.CloudAllowed || !Network.IsOnline)
        {
            var r = await local.GetResponseAsync(messages, cancellationToken: ct);
            if (Validator.IsValid(task, r.Text) || !privacy.CloudAllowed) return r.Text;
            if (!await privacy.AskToUseCloudAsync(task)) return r.Text;    // user decides, every time or once
        }
        var client = hard ? cloudStrong : cloudFast;   // AnthropicClient().AsIChatClient("claude-opus-5-5" / "claude-haiku-5-5")
        return (await client.GetResponseAsync(messages, cancellationToken: ct)).Text;
    }
}
```

- Put each provider behind one interface (`IChatClient` from Microsoft.Extensions.AI, or your own `ITextModel`) so features don't care where the model runs.
- Run the **same eval set** against each backend ([[Evaluating AI Features - Evals and Golden Sets]]); local models will need simpler prompts and stricter output parsing.
- Download weights on first use of the feature, not in the installer; verify a SHA-256 of the file; show progress and disk usage ([[Packaging and Installers]], [[Secure Auto-Update and Supply-Chain Safety]]).
- Check the model's licence before bundling it in a paid app.
- Respect battery: NPU for sustained background work, GPU for bursts, and never run local inference in a game's foreground frame budget (gaming utilities; see [[AI Features for Gaming Utilities]]).

### Safe model download (C#)

Not run — check before use.
```csharp
public static async Task DownloadModelAsync(HttpClient http, Uri url, string destPath, string expectedSha256,
                                            IProgress<double> progress, CancellationToken ct)
{
    var tmp = destPath + ".part";
    using (var res = await http.GetAsync(url, HttpCompletionOption.ResponseHeadersRead, ct))
    {
        res.EnsureSuccessStatusCode();
        var total = res.Content.Headers.ContentLength ?? -1;
        await using var src = await res.Content.ReadAsStreamAsync(ct);
        await using var dst = File.Create(tmp);
        using var sha = System.Security.Cryptography.IncrementalHash.CreateHash(System.Security.Cryptography.HashAlgorithmName.SHA256);
        var buf = new byte[1 << 20];
        long done = 0; int n;
        while ((n = await src.ReadAsync(buf, ct)) > 0)
        {
            await dst.WriteAsync(buf.AsMemory(0, n), ct);
            sha.AppendData(buf, 0, n);
            done += n;
            if (total > 0) progress.Report((double)done / total);
        }
        var actual = Convert.ToHexString(sha.GetHashAndReset());
        if (!actual.Equals(expectedSha256, StringComparison.OrdinalIgnoreCase))
            throw new InvalidDataException("Model hash mismatch; download discarded.");
    }
    File.Move(tmp, destPath, overwrite: true);
}
```

Pin the expected hash in your signed app or a signed manifest, never fetch it from the same place as the file.

## Update: what changed through 2026-11 (checked 2026-11-28)

| Change | Date | Effect for you |
|---|---|---|
| Foundry Local GA, cross-platform (Windows, Linux, macOS) | 2026-04-09 | Same SDK if you ever ship a Mac/Linux build |
| Foundry Local Windows packages move to **WinML 2.0**, dropping the separate Windows App SDK runtime dependency and bootstrap step | Build 2026 (May) | Simpler installer; Python, JavaScript, Rust and C++ apps also get NPU/GPU access |
| Windows ML adds **experimental llama.cpp support for GGUF models** through task-specific APIs | 2026-10-07 post | A possible OS-managed path for GGUF students; keep LLamaSharp until it is out of experimental |
| Windows ML CLI for preparing models | Listed as preview on Microsoft's developer pages | Convenience for ONNX conversion; not needed at runtime |

All four come from search summaries of Microsoft posts; API names behind them are **unverified**.

## Worked example

**Feature:** "Search by meaning" in PocketNotes, an example private notes and journal app — the user types "that lentil recipe" or "notes from the dentist" and the matching notes appear, even when the note is titled "Dal night" or "Check-up 14 March". Hard requirement: nothing leaves the device.

**Step 1 — choose the smallest model that does the job.** This is embeddings, not chat: a ~25–100 MB sentence-embedding ONNX model (MiniLM-class, Apache-2.0 or MIT — check the model card) runs on any CPU in a few milliseconds per item. No LLM, no GPU, no NPU needed. Text embedded per note: **title + first 200 characters + user tags** — enough for meaning, small enough to embed fast. Attachments and locked notes are skipped.

**Step 2 — hardware and OS check before offering it.** Not run — check before use.

```csharp
public static class LocalAiCapability
{
    public static LocalTier Detect()
    {
        long ramGb = GC.GetGCMemoryInfo().TotalAvailableMemoryBytes / (1024L * 1024 * 1024);
        bool win11_24H2 = OperatingSystem.IsWindowsVersionAtLeast(10, 0, 26100);
        bool arm64 = System.Runtime.InteropServices.RuntimeInformation.ProcessArchitecture
                     == System.Runtime.InteropServices.Architecture.Arm64;

        if (ramGb < 4) return LocalTier.None;               // embeddings would still work, but keep the app light
        if (!win11_24H2) return LocalTier.CpuOnly;          // vendor EPs need 24H2+; CPU EP is fine for embeddings
        return arm64 ? LocalTier.NpuLikely : LocalTier.GpuOrNpuMaybe;
    }
}
public enum LocalTier { None, CpuOnly, GpuOrNpuMaybe, NpuLikely }
```

For an embedder, `CpuOnly` is enough; the tier matters later if you add a chat model.

**Step 3 — embed and search.** Index embeddings live **inside the app's encrypted database** (they are derived from the notes, so they are as sensitive as the text itself). Not run — check before use.

```csharp
using Microsoft.ML.OnnxRuntime;
using Microsoft.ML.OnnxRuntime.Tensors;

public sealed class LocalEmbedder(InferenceSession session, ITokenizer tokenizer) // tokenizer: WordPiece for MiniLM-class models
{
    public float[] Embed(string text)
    {
        var (ids, mask) = tokenizer.Encode(text, maxLength: 64);
        var shape = new[] { 1, ids.Length };
        using var results = session.Run(new[]
        {
            NamedOnnxValue.CreateFromTensor("input_ids", new DenseTensor<long>(ids, shape)),
            NamedOnnxValue.CreateFromTensor("attention_mask", new DenseTensor<long>(mask, shape)),
            NamedOnnxValue.CreateFromTensor("token_type_ids", new DenseTensor<long>(new long[ids.Length], shape)),
        });
        var hidden = results.First().AsTensor<float>();                 // [1, seq, dim]
        int dim = hidden.Dimensions[2];
        var v = new float[dim];
        int count = 0;
        for (int t = 0; t < ids.Length; t++)                            // mean pooling over real tokens
        {
            if (mask[t] == 0) continue;
            count++;
            for (int d = 0; d < dim; d++) v[d] += hidden[0, t, d];
        }
        double norm = 0;
        for (int d = 0; d < dim; d++) { v[d] /= count; norm += v[d] * v[d]; }
        norm = Math.Sqrt(norm);
        for (int d = 0; d < dim; d++) v[d] = (float)(v[d] / norm);     // unit length: dot product = cosine
        return v;
    }

    public static IEnumerable<(string Id, float Score)> Search(float[] query, IEnumerable<(string Id, float[] Vec)> index, int k = 8) =>
        index.Select(x => (x.Id, Score: Dot(query, x.Vec))).OrderByDescending(x => x.Score).Take(k);

    private static float Dot(float[] a, float[] b) { float s = 0; for (int i = 0; i < a.Length; i++) s += a[i] * b[i]; return s; }
}
```

Input names (`input_ids`, `attention_mask`, `token_type_ids`) depend on how the model was exported — check with Netron or `session.InputMetadata`. A brute-force dot product over 2,000 notes takes well under a millisecond; no vector database is needed ([[RAG - Embeddings, Chunking and Vector Stores]]).

**Step 4 — blend with keyword search.** Show exact title/keyword matches first, then semantic matches above a score threshold (tune it on 50 test queries; start near 0.35 for MiniLM-class models — **unverified**, measure). Users trust search that never hides an exact match.

**Step 5 — ship it safely.** Model downloaded on first use of the toggle (~25–100 MB, SHA-256 pinned in the signed app), stored in `%LOCALAPPDATA%`, deletable from Settings; embeddings rebuilt when notes change; feature labelled "Runs on this PC — nothing is sent anywhere".

**Step 6 — evaluate.** 50 queries written by testers against a fake notebook ("that lentil recipe", "work offsite plans", "gym programme", "the note about my router"), recall@5 ≥ 90% as the gate, same suite re-run when you swap the embedder ([[Evaluating AI Features - Evals and Golden Sets]]).

## What great looks like

| Area | Bar |
|---|---|
| Job fit | Local model used only for narrow tasks it passes on the same golden set as the cloud route (within an agreed margin) |
| Hardware gate | App checks RAM/VRAM/NPU before offering local mode and states expected speed ("~15 words/s on this PC") |
| Download | Weights downloaded on demand from a pinned URL, SHA-256 verified, resumable, with size shown before download |
| Licence | Model licence recorded (Apache-2.0, MIT, Llama/Gemma-style custom licences) and shown in About |
| One interface | Local and cloud behind the same `IAiBackend`/`Backend` interface; feature code doesn't know which ran |
| Resource use | Model unloads after idle; inference off the UI thread; memory freed on low-memory signals; laptop on battery → smaller model or ask |
| Fallback | Clear rules: local first for private data; cloud only with consent; offline works for local features |
| Telemetry | Which backend served each call, latency, and failure counts — no content |

## Beyond Windows: local options per platform

The rest of this note is Windows-first. Quick map for other targets (names current to the vault's knowledge; check each vendor's docs before building):

| Platform | Built-in / first-party | Portable runtimes | Notes |
|---|---|---|---|
| macOS (Apple silicon) | Apple's on-device foundation-model framework (macOS 26+, **unverified** API details), Core ML | MLX / `mlx-lm`, llama.cpp (Metal), Ollama | Unified memory makes 8–14B models practical on 16–32 GB machines |
| Linux desktop / server | — | llama.cpp (CUDA, Vulkan, ROCm), Ollama, vLLM for servers | Good for self-hosted bots and home servers |
| iOS / iPadOS | Apple on-device foundation models (iOS 26+, device-gated), Core ML | llama.cpp via Swift packages, MLX Swift | Keep models small (≤ 3–4B, 4-bit); thermal throttling on long runs |
| Android | Google's on-device models via ML Kit / AICore on supported devices (**unverified** availability per device) | llama.cpp (NDK), MediaPipe LLM inference, ONNX Runtime Mobile | Device fragmentation: always ship a cloud or non-AI fallback |
| Browser | Built-in AI APIs in some Chromium versions (**unverified**, behind flags or origin trials) | WebGPU runtimes (WebLLM, Transformers.js, ONNX Runtime Web) | Large first download; cache in the browser; check WebGPU support |
| Roblox | None for LLMs inside the client or server | — | Use Roblox's own text APIs or your proxy ([[AI Inside Roblox Games]]) |

## Rough hardware tiers for local text models

| Machine | Model size that runs comfortably (4-bit quantised) | Typical use |
|---|---|---|
| 8 GB RAM, no GPU | 1–3B | Tagging, short classification, embeddings |
| 16 GB RAM or 6–8 GB VRAM | 7–8B | Short rewrites, summaries of a page, PII screening |
| 32 GB RAM or 12–16 GB VRAM, Apple M-series 32 GB | 12–14B | Better rewrites, local RAG answers over notes |
| 24 GB+ VRAM, 64 GB unified memory | 27–32B (and larger mixture-of-experts models) | Near-cloud quality on narrow tasks; still well behind frontier models on reasoning |

Rule of thumb for memory: parameters (billions) × bits / 8 ≈ GB for weights, plus 1–3 GB for context and runtime. A 7B model at 4 bits ≈ 3.5–4 GB weights. These are planning numbers, not benchmarks.

## Python: one backend interface, local first, cloud with consent

Not run — check before use. Uses the `ollama` Python client for local and the `anthropic` SDK for Claude; feature code calls `complete()` only.

```python
from dataclasses import dataclass
import anthropic, ollama   # pip install anthropic ollama

@dataclass
class Result:
    text: str
    backend: str

class LocalBackend:
    def __init__(self, model: str = "llama3.2:3b"):
        self.model = model
    def available(self) -> bool:
        try:
            return any(m.model.startswith(self.model.split(":")[0]) for m in ollama.list().models)
        except Exception:
            return False
    def complete(self, system: str, user: str, max_tokens: int) -> Result:
        r = ollama.chat(model=self.model, messages=[{"role": "system", "content": system}, {"role": "user", "content": user}],
                        options={"num_predict": max_tokens})
        return Result(r.message.content, f"local:{self.model}")

class CloudBackend:
    def __init__(self, model: str = "claude-haiku-5-5"):
        self.client, self.model = anthropic.Anthropic(), model
    def complete(self, system: str, user: str, max_tokens: int) -> Result:
        r = self.client.messages.create(model=self.model, max_tokens=max_tokens, output_config={"effort": "low"},
                                        system=system, messages=[{"role": "user", "content": user}])
        return Result("".join(b.text for b in r.content if b.type == "text"), f"cloud:{self.model}")

def complete(system: str, user: str, *, private: bool, cloud_allowed: bool, max_tokens: int = 400) -> Result:
    local = LocalBackend()
    if local.available():
        return local.complete(system, user, max_tokens)
    if private or not cloud_allowed:
        raise RuntimeError("Local model not installed; this feature needs it for private data.")
    return CloudBackend().complete(system, user, max_tokens)
```

Exact attribute names on `ollama.list()` results differ between client versions (**unverified**). In a real app the cloud path goes through your proxy, not a key on the device ([[Keys, Cost Control and Abuse Prevention for Paid Apps]]).

## Second worked example — a self-hosted Discord bot with a local pre-screen

**Setup:** a community runs its own bot on a small home server (Linux, 32 GB RAM, an 8 GB GPU). It wants AI moderation hints and `/ask` answers, but doesn't want every chat message sent to a cloud provider.

1. **Split by sensitivity and difficulty.** Every message → local 7–8B model via Ollama for a cheap `{spam|scam_link|harassment|ok}` pre-screen. Only messages the local model flags as non-`ok` (about 2–3%) go to Haiku 5.5 through the bot's proxy for a second opinion with reasons, after redaction. `/ask` (user-triggered, about server rules) goes to Sonnet 5.5 because answer quality matters and the content is the server's own FAQ.
2. **Disclosure.** The bot's `/privacy` says: "All messages are checked by a model running on our server. Flagged messages (a small share) are sent to Anthropic for a second check. `/ask` questions are sent to Anthropic."
3. **Throughput.** The local model handles ~30 short classifications a second on the GPU with batching; peaks above that queue (moderation hints can be a few seconds late).
4. **Evals on both.** The same 300-case moderation golden set runs against the local model and the cloud model; the local pre-screen must keep scam-link recall ≥ 95% (it's a filter, so recall matters more than precision) ([[Evaluating AI Features - Evals and Golden Sets]]).
5. **Operations.** Model pinned by digest; upgrades only after the eval passes; GPU memory watched; if Ollama is down, the bot falls back to keyword rules and says AI moderation is paused in the mod log.
6. **Result.** ~97% of messages never leave the server; cloud cost is a few dollars a month; moderators still review every flag ([[Discord Bot Architecture and Scaling]]).

## Common AI mistakes with this topic

| Mistake | Fix |
|---|---|
| Promising "GPT-level answers offline" from a 3B model | Narrow jobs only; measure on the eval |
| Bundling a 4 GB model in the installer | Optional, lazy download with hash check |
| Downloading weights from a random mirror | Pinned official URL + SHA-256 |
| Ignoring model licences | Record and show them; some restrict use or require attribution |
| Running inference on the UI thread | Background worker; stream tokens back |
| Assuming the Anthropic-compatible local endpoint supports everything | Caching, batches, token counting, citations and PDF blocks are missing |
| No hardware check before offering local mode | Detect RAM/VRAM/NPU; hide or warn |
| Silent fallback from local to cloud for private data | Ask first; or fail with a clear message |
| Different prompts per backend without separate evals | Same golden set on each backend |

## Pitfalls

| Mistake | Fix |
|---|---|
| Shipping multi-GB weights in the installer | Lazy, opt-in download with progress |
| Testing only on your own GPU | Test low-end CPU-only and an NPU laptop |
| Hard-coding Foundry Local's port | Read the URL from the SDK |
| Assuming vendor EPs on Windows 10 / 23H2 | Need Windows 11 24H2+; fall back to CPU/DirectML |
| Same prompt for local and cloud models | Simpler prompts and stricter parsing locally; separate evals |
| Local inference during gameplay | Pause or throttle while a game is foreground |
| Ollama on `0.0.0.0` | Loopback only |
| Ignoring model licences | Check before bundling in a paid app |
| Reaching for a chat LLM when embeddings or a classifier would do | Smallest model type first: embedder/classifier → small LLM |
| Storing embeddings of private data unencrypted | They are derived data: store them inside the encrypted store |
| Guessing ONNX input names | Read `session.InputMetadata` or inspect with Netron |

## Checklist
- [ ] Feature works with the cloud **and** local path off (non-AI fallback).
- [ ] Hardware check before offering local mode; clear size and speed expectations.
- [ ] Weights downloaded on demand, hash-verified, deletable from Settings.
- [ ] Same eval set run on every backend.
- [ ] Licence of every bundled or downloaded model recorded.
- [ ] Local inference paused while a game is in the foreground (gaming utilities).
- [ ] Derived data (embeddings, caches) stored with the same protection as the source data.

## FAQ

**Which local runtime should a C# WPF app start with?**
For your own ONNX model (embedder, classifier), plain ONNX Runtime or Windows ML. For a small chat model with the least work, Foundry Local. For a specific GGUF file you bundle, LLamaSharp.

**Can a local model replace Claude in my app?**
For narrow jobs (tagging, embeddings, speech-to-text, short rewrites), often yes. For reasoning, long documents, vision-heavy tasks and agents, no — and users will notice the gap ([[Choosing Models and Providers]]).

**Do my users need an NPU?**
No. Embeddings and small classifiers run fine on any CPU. NPUs help sustained background work and battery life on Copilot+ PCs; GPUs help bigger chat models. Always have a CPU path.

**How big a download is acceptable?**
Under ~100 MB can be a quiet opt-in; 0.5–2 GB needs an explicit "Download (1.1 GB)" button with progress and a delete option. Never put multi-GB weights in the installer.

**Will local models slow down games?**
They can — they compete for GPU, CPU and memory bandwidth. Pause or throttle inference while your game detector reports a foreground game ([[AI Features for Gaming Utilities]]).

**Is Ollama a good default for my users?**
No; treat it as an optional "use my local model" setting for power users who already run it. Don't require it, and keep its port on loopback.

**Can I use the Anthropic SDK against a local model?**
For basic chat, yes: Ollama and llama.cpp's `llama-server` expose a subset of the Messages API at `/v1/messages`. Caching, batches, token counting and some tool options are missing, so test that path separately.

**Is local data automatically private?**
Only if you also keep derived data safe: embeddings, logs and crash dumps can reveal what was processed. Encrypt them like the source and keep them out of telemetry ([[Privacy, Safety and Prompt Injection Defences]]).

**Can a local model replace Claude for my agent?**
Rarely. Multi-step tool use, long context and judgement are where small local models fall furthest behind. Use local models for pre-screening, tagging, embeddings and short rewrites, and keep agents on a cloud model.

**What about mobile on-device models?**
Apple and Google ship on-device models on recent, higher-end devices, with API surfaces that change yearly. Treat them as an optional fast path with a cloud or non-AI fallback, and test on low-end devices too.

**Does local inference drain laptop batteries?**
Yes, noticeably for sustained generation. Detect battery state, prefer the NPU or a smaller model on battery, and unload the model when idle.

**How do I update a local model safely?**
Pin the version and hash, download the new one alongside, run the golden set on the user's machine class in CI, then switch with a setting to roll back.

## Unverified / changes fast
- Windows ML EP-registration and selection method names; vendor EP versions slated for 2026 GA.
- Foundry Local C# class/method names (only Python examples confirmed), 1.2 contents, current model aliases.
- Phi Silica availability API and Limited Access Feature terms.
- ONNX Runtime GenAI and LLamaSharp APIs are preview/fast-moving.
- Ollama's Anthropic-compatibility coverage changes between releases (no fresh Ollama release check on 2026-11-27: web search budget ran out).
- WinML 2.0 and Windows ML's experimental GGUF support (2026-10-07): API surface and stability.
- The 0.35 similarity threshold and model sizes in the worked example.

- Apple on-device foundation-model framework and Android on-device model availability details (versions, device lists, API names).
- Browser built-in AI APIs status.
- Hardware-tier table is planning guidance, not benchmarks.
- `ollama` Python client response attribute names.

## Real-world references
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — Ollama, llama.cpp and simonw/llm as reference local runtimes.
- [[Reference Repos - Security and Password Apps]] — KeePassXC and Bitwarden show how apps with sensitive data keep derived data (like search indexes) encrypted.
- [[Reference Repos - Windows Desktop Apps]] — WPF/WinUI apps with background workers and opt-in downloads.
- [[Postmortems - Supply Chain and Update Failures]] — why model downloads need pinned hashes.
- [[Algorithms for App Developers - Search, Text and Diff]] — BM25 and fuzzy matching to blend with semantic search.
- Windows ML overview: https://learn.microsoft.com/windows/ai/new-windows-ml/overview
- Foundry Local docs: https://learn.microsoft.com/en-us/azure/foundry-local/
- ONNX Runtime C# API: https://onnxruntime.ai/docs/api/csharp/api/

## Sources
- https://learn.microsoft.com/windows/ai/new-windows-ml/overview — Windows ML architecture, distribution (checked 2026-11)
- https://blogs.windows.com/windowsdeveloper/2025/09/23/windows-ml-is-generally-available — GA date (checked 2026-11)
- https://learn.microsoft.com/en-in/windows/ai/new-windows-ml/supported-execution-providers — EP list, 24H2 requirement (checked 2026-11)
- https://learn.microsoft.com/it-it/windows/ai/new-windows-ml/initialize-execution-providers — EP catalog (checked 2026-11)
- https://learn.microsoft.com/de-de/windows/windows-app-sdk/api/winrt/microsoft.windows.ai.machinelearning.executionprovidercatalog (checked 2026-11)
- https://learn.microsoft.com/en-my/windows/apps/windows-app-sdk/release-notes/windows-app-sdk-2-0 — Windows App SDK 2.x notes (checked 2026-11)
- https://onnxruntime.ai/docs/genai/api/csharp.html and https://www.nuget.org/packages/Microsoft.ML.OnnxRuntimeGenAI/ (checked 2026-11)
- https://devblogs.microsoft.com/foundry/foundry-local-ga/ — Foundry Local GA 9 Apr 2026 (checked 2026-11)
- https://devblogs.microsoft.com/foundry/foundry-local-v1-1/ — 1.1 features (checked 2026-11)
- https://learn.microsoft.com/en-us/azure/foundry-local/reference/reference-sdk-current and .../reference-sdk-legacy — SDK reference, legacy end date (checked 2026-11)
- https://packages.nuget.org/packages/Microsoft.AI.Foundry.Local/1.2.4 (checked 2026-11)
- https://learn.microsoft.com/en-us/windows/ai/apis/phi-silica (checked 2026-11)
- https://github.com/SciSharp/LLamaSharp (checked 2026-11)
- https://huggingface.co/blog/ggml-org/anthropic-messages-api-in-llamacpp (checked 2026-11)
- https://raw.githubusercontent.com/ollama/ollama/main/docs/api.md and https://docs.ollama.com/api/anthropic-compatibility.md (checked 2026-11)
- https://www.amd.com/en/developer/resources/technical-articles/2026/simplifying-onnx-deployment-with-winml.html — vendor view of Windows ML (checked 2026-11)
- https://devblogs.microsoft.com/foundry-on-windows — 2026-10-07 post on Windows ML experimental llama.cpp/GGUF support; WinML 2.0 at Build 2026 (search summary, checked 2026-11-28)

- https://github.com/ollama/ollama-python — Python client (not re-checked 2026-12-01)
- https://github.com/ggml-org/llama.cpp — backends (CUDA, Metal, Vulkan, ROCm) (not re-checked 2026-12-01)

## Related
- [[Choosing Models and Providers]] · [[Voice and Vision Features]] · [[RAG - Embeddings, Chunking and Vector Stores]]
- [[Privacy, Safety and Prompt Injection Defences]] · [[AI Features for Gaming Utilities]]
- [[Packaging and Installers]] · [[Secure Auto-Update and Supply-Chain Safety]] · [[Native Interop - P-Invoke, C++ and Native AOT]]
- [[Performance and App Size]] · [[Fine-Tuning and Distilling Small Local Models]] · [[AI-Powered Apps MOC]]

- [[Discord Bot Architecture and Scaling]] · [[Mac and Linux Versions of Desktop Tools]]

