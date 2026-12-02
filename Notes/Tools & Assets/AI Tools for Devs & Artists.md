---
created: 2026-11-27
updated: 2026-12-01
tags: [tools, ai]
source: claude-chat
cssclasses: [sec-tools]
type: reference
summary: "AI coding assistants, Roblox's built-in AI, and AI image, 3D, sound and music generators, with the commercial-use terms for each plan tier as of 2026-11 and how to safely use AI output in a paid app or game."
use-when: ["choosing an AI coding assistant", "generating art, icons, 3D models, sound or music with AI for something you sell", "checking whether a free AI tier allows commercial use", "connecting an AI agent to Roblox Studio or Figma", "disclosing AI use on Roblox"]
stack: [roblox, vscode, figma, blender, web, wpf]
level: intermediate
verified: 2026-11-28
---

# AI Tools for Devs & Artists

AI helpers for Roblox, app and game work, and the licence and policy traps that come with them. **Who owns the output depends on your plan tier.** Free tiers often give you no commercial rights.

> [!summary] TL;DR
> - **Check the tier, not the tool.** Same generator → CC BY, non-commercial, or full ownership depending on your plan *on the day you generated it*. Upgrading later rarely fixes old free outputs (Suno, Recraft).
> - **Safest image options for a paid product:** Adobe Firefly's own models (trained on licensed content, Content Credentials), OpenAI image generation (Terms: you own output), Midjourney **paid** plans (Pro/Mega required if your company earns > $1M/year). Stable Diffusion models self-hosted are free under the Community Licence below $1M revenue.
> - **Free tiers to avoid for shipped assets:** Recraft Free (Recraft owns, no commercial), Suno Free (non-commercial, no downloads since 2025-11), Udio (downloads disabled since 2025-10), Midjourney trial (CC BY-NC), Tripo Free (CC BY per Tripo's blog, but its help page has said no commercial — conflicting), Meshy Free (CC BY 4.0 — credit Meshy).
> - **Coding:** GitHub Copilot moved to **usage-based billing on 2026-06-01** (Free, Pro $10, Pro+ $39, Max $100). Cursor and Claude Code are paid. Pair any of them with linters/type-checkers.
> - **Roblox:** Assistant (agentic since 2026-04), Cube 3D, and the built-in **Studio MCP server** — which gives outside agents read/write access to your open place. Connect only trusted clients.
> - Pure AI output may **not be copyrightable** (US Copyright Office), so competitors could copy it. Add human work on top for anything core to your brand.

## Use this note when
- Picking AI tools for coding, art, 3D, sound or music.
- Checking whether AI output can go into a paid app, a Roblox game with purchases, or a Steam game.
- Wiring an AI agent into Studio, Figma or Blender.
- Wrong note? For building AI *features into* your app (APIs, prompts, RAG) see [[Choosing Models and Providers]], [[Prompt Engineering for App Features]] and [[MCP for App Developers]]. For day-to-day workflow with coding assistants see [[Working with AI Coding Assistants]] and [[AI Coding Assistant Workflow]].

## Roblox built-in AI

| Name | What it's for | Free/Paid | Licence / policy | Link |
|---|---|---|---|---|
| Roblox Assistant (Studio) | Chat assistant inside Studio. Since April 2026 it can act as an agent: a planning mode that reads your code before proposing changes, procedural model and mesh generation, and self-correcting play-test loops. It can also use external LLMs | Included in Studio. Exact pricing or limits for the agentic features weren't confirmed | Output must follow the Community Standards. You're responsible for what you ship | https://create.roblox.com/docs/en-us/assistant/guide |
| Roblox Cube (Cube 3D) | Roblox's generative model for 3D and 4D. Text to textured mesh, with bounding-box control | Beta tools in Studio. An open-source version of the model is on GitHub and Hugging Face | Open weights. Treat in-Studio use as covered by Roblox's terms | https://corp.roblox.com/newsroom/2025/03/introducing-roblox-cube |
| Studio MCP server | Built into Studio. Lets Claude Code, Claude Desktop, Cursor and others read and edit your open place (Assistant > Manage MCP Servers). Tools include running Luau, inspecting instances, inserting assets, generating meshes/materials | Free | Roblox warns that MCP clients can **read and modify** open places, so only connect clients you trust | https://create.roblox.com/docs/studio/mcp |
| Texture / material generator, avatar auto-setup | Generate textures and PBR materials from prompts; auto-rig and cage a mesh as an avatar | Free in Studio | Same Roblox policies | https://create.roblox.com/docs/en-us/generative-AI |

## Coding assistants

| Name | What it's for | Price (2026-11) | Notes | Link |
|---|---|---|---|---|
| **GitHub Copilot** | Completions, chat and agent mode in VS Code, Visual Studio, JetBrains, Xcode | **Free** (2,000 completions/month + small chat allowance); **Pro $10/mo**; **Pro+ $39/mo**; **Max $100/mo** (new). All on **usage-based AI Credits since 2026-06-01**; Pro/Pro+ sign-ups were paused in 2026-04 and reopened gradually from 2026-06-16 | Only real free tier of the big three. Included-usage amounts were revised after launch (community FAQ: Pro $15, Pro+ $70, Max $200 of usage) — **check the billing docs** | https://docs.github.com/en/copilot/concepts/billing/usage-based-billing-for-individuals |
| **Cursor** | AI-first fork of VS Code with an agent and multi-file edits | Limited free tier. Paid tiers from Pro (about $20) up to Ultra (about $200) | Pricing changed often in 2026, so check before buying | https://cursor.com/pricing |
| **Claude Code** | Agentic coding in the terminal, IDE, desktop and web. Works with the Roblox Studio MCP server, Figma MCP, Blender MCP | From $20/month (Pro). Max $100/$200 | No free tier. Usage shared with Claude chat | https://claude.com/pricing |
| **Windsurf, Cline, Continue, Zed AI, JetBrains AI** | Alternatives; Cline/Continue are open source and bring-your-own-key | Free (BYO key) to paid | BYO key = you pay the model provider per token | — |
| **Visual Studio 2026 Copilot** | Same Copilot account inside Visual Studio for WPF/WinUI | Copilot plan | Best for XAML/C# with designer | https://visualstudio.microsoft.com |

Pair any of these with Rojo, Luau LSP and Selene so the AI's Luau gets type-checked and linted (see [[Roblox Dev Tooling]]), and with nullable reference types + analyzers in C# (see [[Static Analysis and Nullable Reference Types]]).

## Image generation (icons, concept art, store art, textures)

| Name | Best at | Price (2026-11) | Commercial terms | Link |
|---|---|---|---|---|
| **Adobe Firefly** | Commercially safe images, vectors, video; generative fill in Photoshop | Free plan with daily limits; paid credit tiers | Adobe calls its **own Firefly models** commercially safe (licensed + public-domain training, Content Credentials attached). **Partner (third-party) models inside Firefly don't carry the same label** | https://helpx.adobe.com/firefly/faq.html |
| **OpenAI image generation** (ChatGPT, API `gpt-image` models) | Text in images, UI-like mockups, edits | ChatGPT plans / API per image | Terms of Use (effective 2026-01-01): **you own the output** to the extent law allows; output may not be unique; you're responsible for infringement. API customers get an IP indemnity with exclusions (e.g. trademarks, knowingly infringing) | https://openai.com/policies/terms-of-use/ |
| **Midjourney** | Stylised concept art, key art | Basic ~$10/mo to Mega (**unverified** exact prices); no free plan, trial outputs CC BY-NC | Paid plans: commercial use. **Companies (or their employees) with > $1M gross revenue/year must use Pro or Mega.** Stealth (private) mode only on Pro/Mega. ToS version effective 2026-05-27 | https://docs.midjourney.com/hc/en-us/articles/27870484040333-Comparing-Midjourney-Plans |
| **Stable Diffusion / SD 3.5 / SDXL** (self-host via ComfyUI, Forge, Invoke) | Local, private, LoRA training on your own style | Free models; your GPU | **Stability AI Community Licence**: free commercial use for orgs **under $1M annual revenue**; above that you need an Enterprise licence. Older SD 1.5/SDXL models use OpenRAIL-style licences | https://stability.ai/license |
| **FLUX (Black Forest Labs)** | Photoreal and text rendering | Free "dev"/"schnell" weights; paid API "pro" | **FLUX.1 schnell is Apache 2.0; FLUX.1 dev is non-commercial for the weights** (outputs terms differ — **unverified**, read the model card) | https://bfl.ai |
| **Recraft** | Vector icons, illustrations, brand-consistent sets (exports SVG) | Free + paid | **Free plan: images are public and owned by Recraft; personal use only, no commercial use** (images made before 2024-08-12 are an exception for commercial use but still Recraft-owned). Paid: you own them | https://www.recraft.ai/docs/plans-and-billing/commercial-rights-and-ownership |
| **Leonardo.ai** | Game art, textures, consistent characters | Free credits + paid | Free plan: commercial use allowed, but images are **public** and Leonardo owns them as between you and Leonardo. Paid: private generations, you own output | https://www.leonardo.ai/news/can-you-use-ai-generated-images-commercially |
| **Ideogram, Google Gemini/Imagen, Microsoft Designer** | Text-in-image, quick social art | Free + paid | Read each; Google adds SynthID watermarks (**unverified** terms for commercial use) | — |
| **Figma AI / Make** | Generate UI, rename layers, prototypes | Figma AI credits (3,000/month Professional Full seat; 500 for Starter/Collab/Dev/View) | Figma's terms; you own your designs | https://www.figma.com/pricing/ |

## 3D generation

| Name | What it's for | Free/Paid | Licence (important) | Link |
|---|---|---|---|---|
| **Meshy** | Text or image to 3D mesh, texturing, rigging | Free tier (100 credits/month) plus paid plans | **Free: CC BY 4.0, so you must credit Meshy** (help centre suggests "Model created with Meshy – CC BY 4.0 License"); a third-party guide says free accounts can barely download models (**unverified**). Pro and up: commercial rights, no credit needed. Models made while you were paid keep paid rights after you downgrade (re-checked via search 2026-12-01) | https://docs.meshy.ai/en/webapp/pricing |
| **Tripo** | Text or image to 3D | Free (about 200–300 credits a month) plus Pro (about $20/month) | **Conflicting sources.** Tripo's own help page says free-plan models **can't be used commercially**, while its blog says CC BY. Use a paid plan for anything you sell | https://www.tripo3d.ai/help/privacy-policy/how-to-use-tripo-models-commercially |
| **Roblox Cube** | In-Studio text to mesh | Free (beta) | Roblox terms | https://corp.roblox.com/newsroom/2025/03/introducing-roblox-cube |
| **Stable Fast 3D / TripoSR / Hunyuan3D** (open weights) | Local image-to-3D | Free weights | Stability Community Licence (< $1M) for Stable Fast 3D; others have their own licences (Hunyuan has regional restrictions — **unverified**) | https://huggingface.co/stabilityai/stable-fast-3d |

## Audio, voice and music

| Name | What it's for | Free/Paid | Licence (important) | Link |
|---|---|---|---|---|
| ElevenLabs (SFX, voice) | Text-to-sound-effects, voice-over, music | Free plan plus paid plans | **Free plan:** the help centre says there's no commercial licence. The SFX page says commercial use is OK with attribution. Paid plans need no attribution. Go paid for shipped games | https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform |
| Suno | AI music generation | Free plus Pro and Premier | **Free: non-commercial, and since the Warner Music settlement (2025-11) free users can't download.** Paid: commercial-use rights for songs made while subscribed, with monthly download caps; revised wording says users generally aren't the *owner* of outputs. Upgrading doesn't cover earlier free songs. Licensed models replace current ones during 2026 | https://help.suno.com/en/articles/2416769 |
| Udio | AI music generation | Changed after the UMG settlement (2025-10-30) | **Downloads disabled** ("walled garden") during the move to a licensed platform; treat new output as not shippable unless current terms say otherwise | https://www.udio.com |
| Voice cloning of real people | — | — | Needs that person's written consent; Roblox and stores ban impersonation | — |

More audio sources (non-AI): [[Sound Effects and Music Sources and Licences]].

**ElevenLabs plan detail (re-checked 2026-11-28, third-party pricing round-ups — confirm on elevenlabs.io/pricing):** Free has no commercial licence. **Starter about $6/month** (first month often $1) with about 30,000 credits and a commercial licence. **Creator about $22/month** with about 121,000 credits (raised from 100,000 during 2026) and Professional Voice Cloning. Annual billing gives roughly two months free. Scale is quoted at $299 or $330 depending on source. Full voice-over detail: [[Voice-Over and TTS Licensing]].

## Plan tiers that unlock commercial rights (one table)

The single question an AI should answer before generating anything for a product: *which tier am I on, and what does that tier give me?*

| Tool | Lowest tier with commercial use | Ownership on that tier | Output public by default? | Attribution? |
|---|---|---|---|---|
| Adobe Firefly (own models) | Free plan allowed for commercial use outside beta features (**unverified** for every feature) | You | No | No |
| OpenAI (ChatGPT / API) | Any plan | You (per Terms of Use) | No | No |
| Midjourney | Basic (paid) — Pro/Mega if revenue > $1M | You (licensed broadly back to Midjourney) | **Yes** unless Stealth (Pro/Mega) | No |
| Stable Diffusion 3.5 self-hosted | Community Licence, free under $1M revenue | You | No (local) | No |
| Recraft | Paid | You | Free tier public | No |
| Leonardo | Free allows commercial but Leonardo owns; paid for ownership | Paid: you | Free tier public | No |
| Meshy | Pro | You (private licence) | Free tier CC BY | Free: yes, credit Meshy |
| Tripo | Paid (free conflicting) | You | — | — |
| ElevenLabs | Starter (~$6/month) | You, under their terms | No | Free SFX: yes |
| Suno | Pro | You, for songs made while subscribed | — | — |
| Roblox Assistant / Cube | Included | Under Roblox Terms; usable in Roblox | No | No |

## Provenance record (copy into `assets/AI-PROVENANCE.md`)

Keep one line per shipped AI-assisted asset. It answers a store reviewer, a Roblox moderation appeal, or a buyer's lawyer in seconds.

```text
asset: store/hero-1920x1080.png
tool: Adobe Firefly Image (own model)    plan: Firefly Standard    date: 2026-11-28
prompt: "abstract neon colour waves over a dark desk, no text, no logos"
human work: composited real app screenshot, recoloured to brand `#7C4DFF`, added title in Inter Bold
licence notes: Firefly own model = commercially safe per Adobe FAQ; Content Credentials kept in master PSD
```

## Policy and licence cautions
1. **Check the tier, not the tool.** The same generator can give you CC BY, no commercial rights, or full ownership depending on your plan on the day you generated it.
2. **Roblox rules apply to AI output.** All content must meet the Community Standards, and you're responsible for third-party AI output in your game. Games where players chat with an AI for long sessions, or where AI memory carries across sessions, need the **Restricted** maturity label. Disclose generative AI in the maturity questionnaire when players can prompt a model. See [[Monetisation Policy, Safety and Age Rules]].
3. **The Roblox Terms of Use (effective 30 April 2026)** brought the AI-related terms into the main User and Creator Terms. Read the creator section once.
4. **IP risk:** don't prompt for trademarked characters, brands, living artists' names or real people. Uploads get moderated, and the copyright risk is yours (Meshy says the same about reference images).
5. **Copyright of AI output:** the US Copyright Office's 2025 report says purely AI-generated material isn't protected; human selection, arrangement and edits can be. Your logo and mascot should have real human authorship.
6. **Stores:** Steam asks developers to disclose AI-generated content on the store page (pre-generated and live-generated) (**unverified** current form wording). Apple/Google require that AI features in apps meet their content rules.
7. **Keep records:** note the tool, plan, date and prompt in your credits file (see [[Free Game Assets & Licences]]).
8. **Clean up AI meshes** before import: retopology, triangle budget, UVs. See [[3D Modelling & Blender for Roblox]].
9. **AI icons look inconsistent.** For app UI, a human-drawn MIT icon set beats AI-generated icons; use AI for illustrations and key art instead. See [[Icon Libraries]].

## How to use AI output well in a shipped product

| Asset | Good use of AI | Finish by hand |
|---|---|---|
| App icon / logo | Explore 50 concepts fast | Redraw the winner as a clean vector in Figma/Illustrator |
| Store screenshots | Background art, device-scene lighting | Real UI screenshots on top (never fake features) |
| Game textures | Tileable base, variations | Fix seams, pack PBR maps, compress |
| 3D props | Blockout / concept mesh | Retopo, UVs, LODs, triangle budget |
| SFX | Quick ideas, odd sounds | Trim, layer, normalise |
| Code | Boilerplate, tests, refactors | Review every diff; run analyzers and tests; never paste secrets into prompts |

## Decision guide

| If you… | Then |
|---|---|
| Ship a paid desktop app and need marketing art | Firefly (own models) or OpenAI/Midjourney paid; keep records |
| Need vector icons from AI | Recraft **paid** (SVG export), then tidy in Figma |
| Want everything local and private | ComfyUI + SD 3.5/SDXL under Community Licence (< $1M) |
| Make Roblox props quickly | Roblox Cube / Assistant in Studio, then check tris |
| Need a free coding assistant | Copilot Free; or Cline/Continue with a cheap BYO-key model |
| Use AI agents on your Roblox place | Studio MCP with Claude Code/Cursor; commit to Git first so you can roll back |

## Worked example — key art and store hero for a clipboard-history tray tool

Product: a paid Windows clipboard-history utility sold direct and on the Microsoft Store. Needed: one 1920×1080 **16:9 Super hero art** image (no text, no UI, per Microsoft's guidance), a 300×300 tile icon, and four screenshots. AI is used only where it is safe.

1. **Decide what AI may touch.** Icon: no (it must be a clean, ownable vector with human authorship). Screenshots: no (must be real UI). Hero background art: yes.
2. **Pick the tool by licence.** Firefly's own model (commercially safe per Adobe, Content Credentials) or OpenAI image generation (you own output). Midjourney Basic would also be fine, but its gallery is public without Stealth, and the app is unannounced, so skip it. Do not use Recraft Free, Leonardo Free or any trial tier.
3. **Prompt without IP.** "Abstract translucent cards fanning out above a tidy dark desk, soft saturated glow, cinematic, no text, no logos, no monitor brand." No product names, no hardware brands, no artist names.
4. **Generate at the right size.** Generate 16:9 at the tool's max, upscale to 3840×2160 if needed, then export **1920×1080 PNG** (Microsoft accepts 1920×1080 or 3840×2160 PNG for super hero art). Keep the key visual in the centre and nothing important in the bottom third (the Store may lay a gradient there).
5. **Human pass.** Recolour to the brand gradient (`#FF3D7F` → `#7C4DFF`), remove any stray glyph-like shapes the model invented, check no recognisable product (monitor logo) appeared.
6. **Record provenance** as in the block above. Keep the layered master (PSD/Krita `.kra`) with Content Credentials.
7. **Icon** is drawn by hand in Figma from a Lucide-style 24 px grid (see [[Icon Libraries]]), exported to `.ico` and MSIX tile sizes (see [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]]).
8. **Screenshots** are captured from the real app at 1920×1080 (Store minimum for desktop is 1366×768; PNG; up to 10). See [[Mockup, Screenshot and Trailer Tools]].
9. **Disclosure.** The Microsoft Store has no AI-art disclosure field for apps (**unverified** as of 2026-11); Steam does have one for games. Write "Marketing art made with AI assistance" in `CREDITS.md` anyway — it costs nothing.

Result: every AI asset is on a tier that grants commercial rights, none shows fake UI, and the brand mark is human-authored and protectable.

## What great looks like (acceptance checklist for AI-assisted work)

- [ ] **Tier verified on generation day** for every shipped AI asset, with a provenance line (tool, model, plan, date, prompt, human edits).
- [ ] **Human authorship on brand-critical assets** (logo, mascot, main characters, key art composition) so they can be protected.
- [ ] **No IP in prompts or outputs:** no brand, franchise, living-artist or real-person references; outputs checked for stray logos and text.
- [ ] **AI art matches the art direction** (palette, line weight, lighting) — run through the same unification pass as purchased assets.
- [ ] **AI 3D meshes meet budgets** (retopo, UVs, LODs, triangle caps; Roblox 20k/mesh) and are named/pivoted like hand-made ones.
- [ ] **AI code passed the same gates as human code:** types, lint, tests, security review ([[Reviewing AI-Generated Code Checklist]]).
- [ ] **Agents run with least privilege:** MCP servers scoped, secrets out of context, work on branches/copies, every change a reviewable diff.
- [ ] **Disclosures filled in** (Steam content survey, Roblox maturity questionnaire where players prompt models, EU AI Act Art. 50 labelling for deepfake-style content from 2026-08-02).
- [ ] **No training on content whose licence forbids it** (Unity Asset Store content, unDraw, many itch.io packs).

## Asset-training permissions (feeding assets INTO AI tools)

| Source | May you train/fine-tune on it? | Notes (2026-12) |
|---|---|---|
| Your own art and code | Yes | Keep the dataset private if it includes licensed parts |
| CC0 (Kenney, Poly Haven, Quaternius) | Yes | Poly Haven says so explicitly |
| Megascans on Fab | Yes, per Quixel's 2026-11 terms update | Other Fab items: read the listing |
| Unity Asset Store content | **No** without provider/Unity consent | Unity support article + Asset Store terms; Unity's general ToS also restricts AI training on Unity offerings |
| unDraw | **No** | unDraw licence bans AI/ML use |
| Stock photo sites | Not addressed by most free licences → treat as unsafe | Paid stock may have AI clauses |
| CC BY / CC BY-SA | Licence doesn't forbid it, but attribution/share-alike questions for outputs are unsettled | Avoid for commercial style models |

## Useful AI-adjacent tools for asset work

| Tool | Use | Licence notes |
|---|---|---|
| **Real-ESRGAN** / **Upscayl** | Upscale textures, sprites, key art | Real-ESRGAN code BSD-3; Upscayl app AGPL-3.0 (use as a tool, don't embed); model weights vary |
| **rembg** / **BiRefNet** | Background removal for product shots and sprites | rembg MIT; check each model's weights licence |
| **ComfyUI** | Node-based local image/video pipelines (SD, FLUX) | GPL-3.0 app; output licence follows the model used |
| **Blender MCP** / Blender 4.x–5.x Python | Let an agent build or edit scenes | Run on copies; review the generated `bpy` code |
| **Figma MCP server** | Design-to-code context for agents | Respect plan limits; see [[Design & Prototyping Tools]] |
| **Roblox Studio MCP** | Agent edits the open place | Commit first; trusted clients only |
| **Whisper / faster-whisper** | Captions and subtitles from VO and trailers | MIT; good for accessibility captions |

## A safe agent loop for game and app assets (Plan → Generate → Verify)

1. **Brief:** target engine, budget (tris, texture size, file size), art direction reference, licence constraint ("paid tier only, no IP").
2. **Generate** several options; pick by fit, not by first result.
3. **Verify automatically** where possible: image size/alpha, mesh triangle count, texture power-of-two, audio loudness, code tests. Example check for Roblox-bound GLB/FBX in Blender (Python, not run — check before use):

```python
# blender --background model.blend --python check_budget.py
import bpy
LIMIT = 20000  # Roblox triangles per mesh
bad = []
for ob in bpy.context.scene.objects:
    if ob.type != "MESH":
        continue
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())   # includes modifiers
    me = ev.to_mesh()
    me.calc_loop_triangles()
    tris = len(me.loop_triangles)
    ev.to_mesh_clear()
    if tris > LIMIT:
        bad.append((ob.name, tris))
print("OVER BUDGET:" if bad else "OK", bad)
```

4. **Human pass** for style, readability and anything brand-critical.
5. **Record provenance** and add to `CREDITS.md`.
6. **Review in context** (in the running game/app), then ship.

See [[Agentic Coding Workflow - Plan, Build, Verify]] for the code side.

## Second worked example — an indie Godot roguelite using AI for concepts, humans for finals

1. **Policy written first** (in the repo's `ART-POLICY.md`): AI allowed for moodboards, concept variations, placeholder textures, SFX ideas and code boilerplate; not allowed for final character art, the logo or the soundtrack; every AI-touched shipped asset has a provenance line; Steam AI disclosure answered accordingly.
2. **Concepts:** 60 enemy concepts with a paid image tool (commercial tier), private mode on; 12 chosen and **redrawn** by the artist as pixel sprites in Aseprite — final sprites are human-made.
3. **Textures:** tileable floor variations generated locally with SD 3.5 under the Community Licence (studio revenue < US$1M), then hand-fixed for seams and palette-locked ([[Texture and VFX Tools]]).
4. **3D props for the hub:** Meshy on a **paid** plan (no attribution), retopologised in Blender, checked with the budget script, 512 textures.
5. **SFX:** ElevenLabs SFX on a paid plan for 8 odd creature sounds, layered with Sonniss/Kenney sounds; music commissioned from a composer with a buyout contract ([[Sound Effects and Music Sources and Licences]]).
6. **Code:** Claude Code for GDScript boilerplate and tests; every PR reviewed; GDScript static typing on.
7. **Steam:** content survey declares pre-generated AI content (textures, some SFX, hub props); store page shows the disclosure.
8. **Result:** a consistent art style (human-finished), a defensible brand, and a paper trail.

## Common AI mistakes (when an AI recommends AI tools)

| Mistake | Fix |
|---|---|
| "Free tier is fine for commercial use" without naming the tool's terms | Check tier terms; record plan and date |
| Recommending Udio/Suno free for game music in 2026 | Suno paid only; Udio downloads disabled |
| Ignoring revenue thresholds (Midjourney > $1M, Stability < $1M) | State the threshold |
| Treating AI output as automatically owned and protectable | Ownership per terms; copyright protection may be weak |
| Generating store "screenshots" | Real UI only |
| Training a style model on purchased marketplace art | Check the licence (Unity bans it) |
| Running agents with production keys in context | Placeholders; secrets in env/secret stores |
| Skipping retopo on AI meshes for Roblox/mobile | Budget check + cleanup |

## Pitfalls
- **Generating on free, shipping on paid.** Rights are fixed at generation time.
- **Public free-tier galleries** (Leonardo, Recraft, Midjourney non-Stealth) expose your unreleased game art.
- **Letting an MCP agent edit a place with no backup.** Use Rojo + Git or save a copy first.
- **Pasting API keys, secrets-handling code or customer data** into prompts. Use placeholders like `YOUR_API_KEY`.
- **Over-trusting AI Luau/C#.** It invents APIs. Type-check (luau-lsp, Roslyn analyzers) and test.
- **AI text in images** with spelling errors in store art.
- **Prompting with a brand or game name** ("in the style of Fortnite") — the output can carry trade dress you can't ship, and Roblox moderation may reject the upload.
- **AI-made "screenshots" of features that don't exist** — stores reject or delist for misleading listings.
- **Assuming an AI tool's indemnity covers you** — OpenAI's API indemnity has exclusions and does not cover consumer ChatGPT plans in the same way; read the service terms.

## FAQ

**Can I sell an app whose icon was made with AI?** Legally usually yes on a commercial tier, but pure AI output may not be copyrightable, so a copycat could reuse it. Redraw the chosen concept by hand so the brand mark is yours.

**If I upgrade to a paid plan, are my old free images now commercial?** Usually no. Suno and Recraft both fix rights at generation time; Meshy is the exception in the other direction (paid-era models keep rights after downgrading). Regenerate on the paid plan.

**Do I have to credit Meshy or ElevenLabs?** Meshy Free outputs are CC BY 4.0, so yes, credit Meshy. ElevenLabs free SFX need attribution; paid plans don't. Paid tiers remove the requirement for both.

**Is Stable Diffusion free for my one-person business?** Yes, under the Stability AI Community Licence while your annual revenue is under $1M. Above that you need an Enterprise licence.

**Does Roblox let me use AI-generated assets?** Yes, if they meet the Community Standards and you have the rights. Games where players prompt a model or chat with AI need the right maturity questionnaire answers. See [[Monetisation Policy, Safety and Age Rules]].

**Should I let Claude Code edit my Roblox place through Studio MCP?** Yes, with a backup: commit the Rojo project to Git or save a copy of the place first, and only connect clients you trust, since MCP clients can read and modify the open place.

**Which coding assistant is cheapest?** GitHub Copilot Free, then Cline or Continue with a bring-your-own-key model. Copilot paid tiers have been usage-based since 2026-06-01.

**Does Steam need to know I used AI?** Yes, Steam's content survey asks about pre-generated and live-generated AI content (exact wording **unverified**). Answer honestly; misdeclaring can get a page pulled.

**Can I train a LoRA on assets I bought?** Only if the licence allows it. Unity Asset Store content: no without consent. Megascans: yes under the 2026-11 terms. CC0: yes. Your own commissioned art: yes if the contract assigns rights (add an explicit AI clause).

**Is Udio usable for game music now?** Downloads were disabled after the 2025-10 UMG settlement; treat it as unavailable for shipped music unless the current terms change that.

**Do I need to disclose AI use in a mobile app?** Apple and Google have no general AI-art disclosure field for listings (**unverified** 2026), but AI *features* must follow their content and safety rules; the EU AI Act adds labelling duties for synthetic media from 2026-08-02.

## Unverified / changes fast
- Udio's late-2026 status; Suno's ownership wording (secondary reports); Meshy free-tier download limits.
- Upscayl/ComfyUI/rembg model-weight licences vary per model.
- Midjourney exact plan prices; whether the > $1M rule covers employees (sources differ).
- FLUX output licensing; Hunyuan3D regional limits; Google image terms.
- Copilot included-usage amounts after the 2026-06 switch (official docs and community FAQ differ).
- Steam AI disclosure form wording.
- Roblox Assistant agentic-feature limits.

## Real-world references
- [[Platform Policies and Guidelines Directory]] — store and Roblox policy pages, including AI disclosure and content rules.
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — open-source AI-assisted tools to learn from.
- [[AI App Teardowns]] — how shipped AI products present and limit generated output.
- Adobe Firefly FAQ (commercial-safety claim for own models): https://helpx.adobe.com/firefly/faq.html
- Midjourney plan comparison (revenue rule, Stealth): https://docs.midjourney.com/hc/en-us/articles/27870484040333-Comparing-Midjourney-Plans
- Stability AI licence (under $1M free): https://stability.ai/license
- Roblox Studio MCP server docs: https://create.roblox.com/docs/studio/mcp
- ElevenLabs API pricing page: https://elevenlabs.io/pricing/api

## Sources
- ElevenLabs Starter/Creator figures (re-checked 2026-11-28, third-party round-ups disagree slightly): https://elevenlabs.io/pricing/api , https://bigvu.tv/blog/elevenlabs-pricing-2026-plans-credits-commercial-rights-api-costs/
- Microsoft Store super hero art rules (re-checked 2026-11-28): https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/screenshots-and-images
- Roblox agentic Assistant: https://about.roblox.com/newsroom/2026/04/roblox-studio-going-agentic , https://techcrunch.com/2026/04/16/robloxs-ai-assistant-gets-new-agentic-tools-to-plan-build-and-test-games/ , https://create.roblox.com/docs/en-us/assistant/guide
- Roblox Cube: https://corp.roblox.com/newsroom/2025/03/introducing-roblox-cube , https://devforum.roblox.com/t/beta-cube-3d-generation-tools-and-apis-for-creators/3558947
- Studio MCP: https://create.roblox.com/docs/studio/mcp , https://github.com/Roblox/studio-rust-mcp-server , https://devforum.roblox.com/t/studio-mcp-server-updates-and-external-llm-support-for-assistant/4415631
- Roblox generative AI policy: https://create.roblox.com/docs/en-us/generative-AI , https://devforum.roblox.com/t/updates-to-the-roblox-terms-of-use-april-2026/4548394?page=2 , https://devforum.roblox.com/t/protecting-intellectual-property-when-using-generative-ai/2881851
- Copilot usage-based billing (2026-06-01; Free/Pro/Pro+/Max): https://github.blog/changelog/2026/04/27/github-copilot-is-moving-to-usage-based-billing/ , https://docs.github.com/en/copilot/concepts/billing/usage-based-billing-for-individuals , https://github.com/orgs/community/discussions/197089 (2026-11)
- Copilot, Cursor, Claude Code pricing (earlier pass): https://docs.github.com/en/enterprise-cloud@latest/copilot/get-started/plans , https://dupple.com/learn/github-copilot-vs-cursor , https://tailkits.com/tools/github-copilot/
- Midjourney plans and commercial use: https://docs.midjourney.com/hc/en-us/articles/27870484040333-Comparing-Midjourney-Plans , https://docs.midjourney.com/docs/terms-of-service , https://terms.law/2026/01/15/midjourney-commercial-use-rights-complete-2026-guide/ (2026-11)
- OpenAI Terms of Use and Service Terms: https://openai.com/policies/terms-of-use/ , https://openai.com/policies/service-terms/ (2026-11)
- Stability AI Community Licence (< $1M): https://stability.ai/license , https://stability.ai/news/license-update (2026-11)
- Recraft ownership: https://www.recraft.ai/docs/plans-and-billing/commercial-rights-and-ownership , https://recraft.ai/blog/ownership-and-commercial-use-faq (2026-11)
- Leonardo commercial use: https://www.leonardo.ai/news/can-you-use-ai-generated-images-commercially (2026-11)
- Figma AI credits: https://www.figma.com/pricing/ , https://help.figma.com/hc/en-us/articles/27468498501527 (2026-11)
- Meshy: https://docs.meshy.ai/en/webapp/pricing , https://intercom.help/meshy/en/articles/16102098-can-i-use-meshy-assets-commercially
- Tripo: https://www.tripo3d.ai/help/privacy-policy/how-to-use-tripo-models-commercially , https://www.tripo3d.ai/blog/commercial-use-ai-3d-models
- Adobe Firefly: https://helpx.adobe.com/firefly/faq.html
- ElevenLabs: https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform , https://elevenlabs.io/sound-effects/commercial , https://elevenlabs.io/sound-effects-terms
- Suno: https://help.suno.com/en/articles/2416769 , https://about.suno.com/blog/suno-updates-tos
- US Copyright Office AI report (2025), FLUX licences, Steam AI disclosure: from knowledge, not re-checked 2026-11
- Suno–Warner settlement and terms changes; Udio–UMG settlement and download shutdown (searched 2026-12-01): https://www.rollingstone.com/music/music-features/suno-warner-music-group-AI-music-settlement-lawsuit-1235472868/ , https://www.musicinafrica.net/magazine/suno-adjusts-ai-music-ownership-terms-after-warner-music-partnership , https://www.bloomberg.com/news/articles/2025-10-30/ai-firm-udio-angers-users-with-universal-deal-restricting-songs
- Meshy free CC BY 4.0 and attribution line, Tripo CC BY claims (searched 2026-12-01): https://docs.meshy.ai/pricing , https://help.meshy.ai/en/articles/9992001-can-i-use-my-generated-assets-for-commercial-projects , https://www.tripo3d.ai/blog/commercial-use-ai-3d-models
- Unity Asset Store AI-training ban; Megascans AI-training permission (searched/fetched 2026-12-01): https://support.unity.com/hc/en-us/articles/16455448218516-Can-I-use-assets-to-train-AI-models , https://digitalproduction.com/2026/11/13/quixel-megascans-free-again

## Related
- [[Building with AI]] · [[Working with AI Coding Assistants]] · [[AI Coding Assistant Workflow]] · [[MCP for App Developers]]
- [[Choosing Models and Providers]] · [[Local and On-Device Models on Windows]]
- [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] · [[Sound Effects and Music Sources and Licences]]
- [[3D Modelling & Blender for Roblox]] · [[Roblox Dev Tooling]] · [[Design & Prototyping Tools]] · [[Tools & Assets MOC]]
- [[Agentic Coding Workflow - Plan, Build, Verify]] · [[Reviewing AI-Generated Code Checklist]] · [[Using AI with Roblox Studio - Assistant, Studio MCP and Claude Code with Rojo]] · [[Texture and VFX Tools]]
