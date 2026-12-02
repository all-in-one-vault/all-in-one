---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, app-types, plugins, figma, blender, roblox]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Build plugins for creative tools as a product: Figma plugins (manifest, sandbox + UI iframe, variables-to-tokens export, Community publishing and payments), Blender extensions (blender_manifest.toml, bpy operator + panel, extension build/validate, GPL rules, Superhive selling) and Roblox Studio plugins (toolbar, dock widget, ChangeHistoryService recording, Rojo builds, Creator Store USD sales at USD 4.99-249.99)."
use-when: ["building a Figma plugin or Dev Mode plugin", "building a Blender add-on or extension", "building a Roblox Studio plugin to use or sell", "choosing which creative-tool plugin to build first", "checking licensing and store rules for selling a plugin"]
stack: [typescript, figma-plugin-api, python, bpy, blender, luau, roblox-studio, rojo]
level: intermediate
---

# Figma, Blender and Roblox Studio Plugins Build Guide

> [!summary] TL;DR
> - **Figma:** TypeScript. Logic runs in a **sandbox** with the `figma` global (no DOM); UI runs in an **iframe** (`ui.html`); they talk with `postMessage`. Set `"documentAccess": "dynamic-page"` and use the **async** APIs. Publish to **Community** (review); paid plugins use Figma's own payments: a flat **15%** fee, minimum price **$2**, one-time or subscription, 24-hour automatic refunds (Figma help centre, checked 2026-12-01).
> - **Blender:** Python `bpy`. Since 4.2, ship as an **extension** with `blender_manifest.toml`, build with `blender --command extension build`, publish free on **extensions.blender.org** (GPL-compatible licence required) or sell on **Superhive** (formerly Blender Market) / Gumroad. Code that uses `bpy` must be GPL-compatible; sell support, assets and convenience.
> - **Roblox Studio:** Luau. `plugin:CreateToolbar`, `CreateDockWidgetPluginGui`, and **`ChangeHistoryService:TryBeginRecording` / `FinishRecording`** so undo works. Build with **Rojo** into the local Plugins folder. Sell on the **Creator Store** for **USD 4.99–249.99** (individual seller account via Stripe, ID-verified, 30-day escrow).
> - For a Roblox developer, **Roblox Studio plugins** are the best first product (you already know Luau and the audience pays in real money); **Blender** tools for Roblox modellers are a strong second.

## Use this note when
- You want to build a plugin for Figma, Blender or Roblox Studio, either for your own workflow or to sell.
- Wrong note? VS Code/Obsidian plugins: [[VS Code and Obsidian Plugins Build Guide]]. Roblox toolchain (Rojo, Wally, Selene): [[Roblox Dev Tooling]]. Blender modelling for Roblox: [[3D Modelling & Blender for Roblox]]. Design tool choice: [[Design & Prototyping Tools]]. Plugin architecture in your own app: [[Plugin and Extension Architectures]].

Part of [[App Types Playbook MOC]].

---

## Decision guide

| Idea | Host | Why |
|---|---|---|
| Export design variables to CSS/Tailwind/XAML tokens | Figma | Designers pay for handoff tools ([[Design Tokens Starter Kit - CSS, Tailwind and XAML]]) |
| Bulk rename/clean layers, accessibility contrast checks | Figma | High-traffic Community categories |
| Generate code from frames for devs | Figma **Dev Mode** plugin | Needs `editorType: ["dev"]` + `capabilities: ["inspect"]` (**unverified**) |
| Roblox-ready export (scale, pivots, collision meshes) | Blender | Roblox modellers do this by hand every day |
| Stud/voxel or low-poly generators | Blender | Fun, visual, sellable as assets + tool |
| Anchor/align/weld/rename tools, UI scaling helpers | Roblox Studio | Every builder needs them; easy to demo |
| Data/remote auditing, script linting in Studio | Roblox Studio | Ties to your existing security knowledge |
| Asset import pipeline from Blender into Studio | Both | Bridge product: Blender exporter + Studio importer |

| Host | Language | Store | Can you charge? | Licence constraint |
|---|---|---|---|---|
| Figma | TypeScript/JS | Figma Community | Yes, via Figma payments (approved individual sellers; flat 15%, $2 minimum) | None special |
| Blender | Python | extensions.blender.org (free only) | Yes, elsewhere (Superhive, Gumroad) | **GPL-compatible** code |
| Roblox Studio | Luau | Creator Store | Yes, USD 4.99–249.99 | Roblox Terms; individual seller only |

---

## Figma plugins

### Scaffold
Figma desktop → **Plugins → Development → New plugin…** creates `manifest.json`, `code.ts`, `ui.html`. Add typings and a bundler:

Not run — check before use.
```powershell
npm init -y
npm i -D typescript esbuild @figma/plugin-typings
npx tsc --init
# tsconfig: "typeRoots": ["./node_modules/@types", "./node_modules/@figma"], "target": "es2017"
npx esbuild code.ts --bundle --outfile=dist/code.js --target=es2017 --watch
```

### Folder layout
Not run — check before use.
```text
tokens-export/
  manifest.json
  code.ts            # sandbox: figma API, no DOM, no fetch unless networkAccess allows
  ui.html            # iframe: DOM, buttons, preview, download
  dist/code.js       # build output referenced by manifest "main"
```

### Manifest
Not run — check before use.
```json
{
  "name": "Tokens Export",
  "id": "REPLACED_ON_FIRST_PUBLISH",
  "api": "1.0.0",
  "main": "dist/code.js",
  "ui": "ui.html",
  "editorType": ["figma"],
  "documentAccess": "dynamic-page",
  "networkAccess": { "allowedDomains": ["none"] }
}
```
`networkAccess` must list every domain your UI calls; reviewers check it. `"none"` is the most trustworthy answer.

### Minimal working example: export colour variables as design tokens

Not run — check before use.
```typescript
// code.ts (sandbox)
figma.showUI(__html__, { width: 360, height: 420, themeColors: true });

type Rgba = { r: number; g: number; b: number; a: number };
const hex = (c: Rgba) =>
  "#" + [c.r, c.g, c.b].map(v => Math.round(v * 255).toString(16).padStart(2, "0")).join("") +
  (c.a < 1 ? Math.round(c.a * 255).toString(16).padStart(2, "0") : "");

async function collectTokens() {
  const collections = await figma.variables.getLocalVariableCollectionsAsync();
  const vars = await figma.variables.getLocalVariablesAsync("COLOR");
  const out: Record<string, Record<string, string>> = {};

  for (const col of collections) {
    for (const mode of col.modes) {
      const modeKey = `${col.name}/${mode.name}`;
      out[modeKey] = {};
      for (const v of vars.filter(x => x.variableCollectionId === col.id)) {
        const value = v.valuesByMode[mode.modeId];
        if (value && typeof value === "object" && "r" in value) {
          out[modeKey][v.name.replace(/\//g, "-")] = hex(value as Rgba);
        } else if (value && typeof value === "object" && "type" in value && value.type === "VARIABLE_ALIAS") {
          const target = await figma.variables.getVariableByIdAsync(value.id);
          out[modeKey][v.name.replace(/\//g, "-")] = `var(--${target?.name.replace(/\//g, "-")})`;
        }
      }
    }
  }
  return out;
}

figma.ui.onmessage = async (msg: { type: string }) => {
  if (msg.type === "export") {
    const tokens = await collectTokens();
    const css = Object.entries(tokens).map(([mode, t]) =>
      `/* ${mode} */\n:root {\n` + Object.entries(t).map(([k, v]) => `  --${k}: ${v};`).join("\n") + "\n}").join("\n\n");
    figma.ui.postMessage({ type: "result", css, json: JSON.stringify(tokens, null, 2) });
  }
  if (msg.type === "close") figma.closePlugin();
};
```

Not run — check before use.
```html
<!-- ui.html (iframe) -->
<style>
  body { font: 12px system-ui; margin: 12px; color: var(--figma-color-text); background: var(--figma-color-bg); }
  textarea { width: 100%; height: 300px; font-family: ui-monospace, monospace; }
</style>
<button id="go">Export colour variables</button>
<button id="dl">Download CSS</button>
<textarea id="out" readonly></textarea>
<script>
  let css = "";
  document.getElementById("go").onclick = () => parent.postMessage({ pluginMessage: { type: "export" } }, "*");
  document.getElementById("dl").onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([css], { type: "text/css" }));
    a.download = "tokens.css"; a.click();
  };
  onmessage = (e) => {
    const m = e.data.pluginMessage;
    if (m?.type === "result") { css = m.css; document.getElementById("out").value = m.css; }
  };
</script>
```

### Figma rules and publishing
- **Async APIs only** with `dynamic-page`: `getNodeByIdAsync`, `loadAllPagesAsync` before `figma.root.findAll`, `getLocalVariablesAsync`.
- **Fonts:** call `figma.loadFontAsync(fontName)` before editing text.
- Publish from the desktop app (Plugins → Manage plugins → Publish): icon 128×128, cover image, description, support contact. Review takes days (time **unverified**).
- **Payments (Figma help centre "About selling Community resources", checked 2026-12-01 via search summary):** Figma collects a **flat 15%** fee covering transaction and operational costs, including card processing and payouts. Plugins can be sold one-time or as subscriptions, at a **minimum price of $2.00**; subscriptions get a 7-day free trial by default and an optional yearly discount. Only individual accounts approved to sell can list paid resources (not team or organisation profiles), with one designated payee. Figma handles refunds and purchase support, and buyers can get an **automatic refund within 24 hours**. The help centre says Figma is not approving new creators to sell paid *files*; whether new *plugin* sellers are being approved is unclear (**unverified**). Comparison with other stores: [[Selling Browser Extensions and Editor Plugins - Chrome, Firefox, VS Code, JetBrains, Obsidian and Figma]]. Plugin code checks purchase status with `figma.payments.status` and `figma.payments.initiateCheckoutAsync()` (API names from memory, **unverified**). Alternatively, free plugin + licence key from your own site (check Figma's rules first).

---

## Blender extensions

### Scaffold and layout

Not run — check before use.
```text
roblox_export/
  blender_manifest.toml
  __init__.py          # register/unregister, operator, panel
  LICENSE              # GPL-3.0-or-later text
```

Not run — check before use.
```toml
schema_version = "1.0.0"
id = "roblox_export"
version = "1.0.0"
name = "Roblox Export"
tagline = "Export selected meshes as Roblox-ready FBX files"
maintainer = "Your Name <you@example.com>"
type = "add-on"
tags = ["Import-Export"]
blender_version_min = "4.2.0"
license = ["SPDX:GPL-3.0-or-later"]

[permissions]
files = "Writes FBX files to the folder you choose"
```
The `[permissions]` table with reasons is the newer form; 4.2 used a plain list (**unverified** — run `extension validate`).

### Minimal working example: operator + sidebar panel

Not run — check before use.
```python
import os
import bpy
from bpy.props import StringProperty


class ROBLOXEXPORT_OT_export(bpy.types.Operator):
    """Export each selected mesh to its own FBX"""
    bl_idname = "roblox_export.export_selected"
    bl_label = "Export Selected for Roblox"
    bl_options = {"REGISTER"}

    @classmethod
    def poll(cls, context):
        return any(o.type == "MESH" for o in context.selected_objects)

    def execute(self, context):
        folder = bpy.path.abspath(context.scene.roblox_export_dir)
        if not folder or not os.path.isdir(folder):
            self.report({"ERROR"}, "Pick an existing export folder first")
            return {"CANCELLED"}

        selected = [o for o in context.selected_objects if o.type == "MESH"]
        active = context.view_layer.objects.active
        count = 0
        for obj in selected:
            bpy.ops.object.select_all(action="DESELECT")
            obj.select_set(True)
            context.view_layer.objects.active = obj
            path = os.path.join(folder, f"{bpy.path.clean_name(obj.name)}.fbx")
            bpy.ops.export_scene.fbx(
                filepath=path,
                use_selection=True,
                object_types={"MESH"},
                apply_unit_scale=True,
                apply_scale_options="FBX_SCALE_UNITS",   # Roblox-friendly scale choice is unverified; test in Studio
                axis_forward="-Z",
                axis_up="Y",
                mesh_smooth_type="FACE",
                use_mesh_modifiers=True,
            )
            count += 1

        for o in selected:
            o.select_set(True)
        context.view_layer.objects.active = active
        self.report({"INFO"}, f"Exported {count} mesh(es) to {folder}")
        return {"FINISHED"}


class ROBLOXEXPORT_PT_panel(bpy.types.Panel):
    bl_label = "Roblox Export"
    bl_space_type = "VIEW_3D"
    bl_region_type = "UI"
    bl_category = "Roblox"

    def draw(self, context):
        col = self.layout.column()
        col.prop(context.scene, "roblox_export_dir", text="Folder")
        col.operator(ROBLOXEXPORT_OT_export.bl_idname, icon="EXPORT")


classes = (ROBLOXEXPORT_OT_export, ROBLOXEXPORT_PT_panel)


def register():
    bpy.types.Scene.roblox_export_dir = StringProperty(name="Export folder", subtype="DIR_PATH")
    for c in classes:
        bpy.utils.register_class(c)


def unregister():
    for c in reversed(classes):
        bpy.utils.unregister_class(c)
    del bpy.types.Scene.roblox_export_dir
```

### Build, test, publish

Not run — check before use.
```powershell
blender --command extension validate .\roblox_export
blender --command extension build --source-dir .\roblox_export --output-dir .\dist
# Test: Edit > Preferences > Get Extensions > (menu) Install from Disk > dist\roblox_export-1.0.0.zip
blender --background --python-expr "import bpy; print(bpy.app.version_string)"   # headless smoke test
```
- **Network:** check `bpy.app.online_access` before any HTTP call; users can turn online access off.
- **Bundled Python wheels** go in a `wheels` list in the manifest (**unverified** key name and rules).
- **extensions.blender.org** is free-only and reviewed. To charge, sell on **Superhive** or Gumroad; GPL means buyers may share the code, so the value is updates, support, presets and assets.

---

## Roblox Studio plugins

### Layout with Rojo

Not run — check before use.
```text
AnchorTools/
  default.project.json     # { "name": "AnchorTools", "tree": { "$path": "src" } }
  src/
    init.server.lua        # plugin entry (Script context)
    Ui.lua                 # builds the dock widget
  selene.toml  stylua.toml
```
Build straight into Studio's local Plugins folder: `rojo build default.project.json --plugin AnchorTools.rbxm` (flag from memory, **unverified**; otherwise `-o "%LOCALAPPDATA%\Roblox\Plugins\AnchorTools.rbxm"`). See [[Roblox Dev Tooling]].

### Minimal working example: toolbar, dock widget, undoable action

Not run — check before use.
```lua
--!strict
local ChangeHistoryService = game:GetService("ChangeHistoryService")
local Selection = game:GetService("Selection")

local toolbar = plugin:CreateToolbar("Anchor Tools")
local toggleButton = toolbar:CreateButton("AnchorPanel", "Open Anchor Tools", "rbxassetid://0") -- your icon id
toggleButton.ClickableWhenViewportHidden = true

local info = DockWidgetPluginGuiInfo.new(Enum.InitialDockState.Right, false, false, 260, 160, 220, 120)
local widget = plugin:CreateDockWidgetPluginGui("AnchorToolsWidget", info)
widget.Title = "Anchor Tools"

local button = Instance.new("TextButton")
button.Size = UDim2.new(1, -16, 0, 36)
button.Position = UDim2.fromOffset(8, 8)
button.Text = "Anchor selected (and descendants)"
button.Parent = widget

local function anchorSelection()
	local recording = ChangeHistoryService:TryBeginRecording("Anchor selection")
	if not recording then
		warn("[Anchor Tools] Another recording is in progress; try again.")
		return
	end
	local count = 0
	local ok, err = pcall(function()
		for _, root in Selection:Get() do
			local targets = root:GetDescendants()
			table.insert(targets, root)
			for _, inst in targets do
				if inst:IsA("BasePart") and not inst.Anchored then
					inst.Anchored = true
					count += 1
				end
			end
		end
	end)
	ChangeHistoryService:FinishRecording(recording,
		if ok then Enum.FinishRecordingOperation.Commit else Enum.FinishRecordingOperation.Cancel)
	if ok then
		print(`[Anchor Tools] Anchored {count} part(s).`)
		plugin:SetSetting("TotalAnchored", (plugin:GetSetting("TotalAnchored") or 0) + count)
	else
		warn("[Anchor Tools] Failed:", err)
	end
end

button.Activated:Connect(anchorSelection)
toggleButton.Click:Connect(function()
	widget.Enabled = not widget.Enabled
end)
widget:GetPropertyChangedSignal("Enabled"):Connect(function()
	toggleButton:SetActive(widget.Enabled)
end)
```
Style the widget with Studio theme colours (`settings().Studio.Theme:GetColor(...)`) so it matches light/dark mode.

### Roblox plugin rules
- **Permissions:** plugins that edit scripts trigger the **Script Injection** prompt; HTTP requests prompt per domain. Ask for the minimum, explain why in the description.
- **No sneaky behaviour:** plugins that insert hidden scripts/backdoors get removed and accounts actioned. Keep everything visible and undoable.
- **Selling on the Creator Store:** set a USD price (**4.99 to 249.99**) in the Creator Dashboard; needs a **seller account** (Stripe), 2-Step Verification, government photo ID, a supported country; **individual-owned** plugins only (group-owned can't be sold). Sales sit in a **30-day escrow** before payout.
- **Updates:** publish a new version of the same asset; users get it on Studio restart. Keep `plugin:GetSetting` keys stable across versions.

---

## Feature ideas for this type
1. **Figma → XAML/Tailwind token export** (Tokens Studio style) feeding [[Design Tokens Starter Kit - CSS, Tailwind and XAML]].
2. **Figma contrast checker** with WCAG 2.2 results per layer (Stark style; [[Accessibility Checklist]]).
3. **Figma Roblox UI exporter**: frames → Roblox `ScreenGui` hierarchy with UIScale/UICorner (Figma2Roblox-style tools).
4. **Blender Roblox exporter** with collision-mesh suffixes, pivots and texture packing (example above, grown up).
5. **Blender stud/voxel generator** with Roblox-scale presets (asset + tool bundle).
6. **Blender batch thumbnail renderer** for asset store listings (Superhive sellers need these).
7. **Studio "Anchor/Align/Weld" kit** (Archimedes / F3X-style helpers).
8. **Studio remote auditor**: lists RemoteEvents, flags unvalidated server handlers (ties to [[Remotes and Networking Patterns]]).
9. **Studio UI scaler**: converts Offset to Scale and adds UIAspectRatioConstraint (AutoScale Lite style).
10. **Studio asset importer** that pulls the Blender exporter's output folder and sets properties in one click.

## Good existing examples to study
- **Figma:** Tokens Studio, Stark, Iconify, Content Reel, Figma's own plugin samples repo.
- **Blender:** Node Wrangler (bundled), Hard Ops/BoxCutter (paid on Superhive), the extensions platform's top downloads.
- **Roblox:** Rojo's Studio plugin, F3X Building Tools, Archimedes, AutoScale Lite, Tag Editor (now built into Studio).

## Worked example
**Build a small real one end to end: "Remote Auditor", a read-only Roblox Studio plugin** that lists every `RemoteEvent` and `RemoteFunction` in the place, shows which server scripts handle each one, and flags handlers with no obvious argument checks. Click a row to select the remote in Explorer. It never edits scripts, so it needs no Script Injection permission, and it is the kind of tool builders pay a few dollars for.

1. `rojo init remote-auditor` (or copy the Rojo layout above), set `"name": "RemoteAuditor"`.
2. Write `init.server.lua` (toolbar + widget) and `Scan.lua` (pure scan logic, easy to test in the command bar).
3. Build into the local Plugins folder and restart Studio, or right-click the built model > Save as Local Plugin.
4. Test on a place with known remotes, including one with a handler that does `typeof(x) == "number"` checks and one without.
5. Publish: Creator Dashboard > publish as plugin from your **personal** account, add icon, screenshots and a GIF, set a price (USD 4.99 minimum) or free.

Not run — check before use.
```lua
-- src/Scan.lua
--!strict
local Scan = {}

export type Finding = {
	remote: Instance,
	kind: string,
	handlers: { { script: LuaSourceContainer, line: number, checked: boolean } },
}

local SERVICES = { "ReplicatedStorage", "Workspace", "ServerScriptService", "ServerStorage", "StarterPlayer", "StarterGui" }

local function serverScripts(): { Script }
	local out = {}
	for _, name in SERVICES do
		local service = game:FindFirstChildOfClass(name) or game:GetService(name)
		for _, d in service:GetDescendants() do
			if d:IsA("Script") and (d.RunContext == Enum.RunContext.Server or d.RunContext == Enum.RunContext.Legacy) then
				table.insert(out, d)
			end
		end
	end
	return out
end

-- A handler "looks checked" if typeof/type/assert/t-library calls appear in the next 12 lines
local function looksChecked(lines: { string }, from: number): boolean
	for i = from, math.min(from + 12, #lines) do
		local l = lines[i]
		if l:find("typeof%(") or l:find("type%(") or l:find("assert%(") or l:find("t%.%a+%(") then
			return true
		end
	end
	return false
end

function Scan.run(): { Finding }
	local remotes: { [string]: Finding } = {}
	for _, d in game:GetDescendants() do
		if d:IsA("RemoteEvent") or d:IsA("UnreliableRemoteEvent") or d:IsA("RemoteFunction") then
			remotes[d.Name] = { remote = d, kind = d.ClassName, handlers = {} }
		end
	end
	for _, s in serverScripts() do
		local ok, source = pcall(function() return s.Source end)
		if not ok then continue end
		local lines = string.split(source, "\n")
		for i, line in lines do
			for name, f in remotes do
				if line:find(name, 1, true) and (line:find("OnServerEvent", 1, true) or line:find("OnServerInvoke", 1, true)) then
					table.insert(f.handlers, { script = s, line = i, checked = looksChecked(lines, i) })
				end
			end
		end
	end
	local list = {}
	for _, f in remotes do table.insert(list, f) end
	table.sort(list, function(a, b) return a.remote:GetFullName() < b.remote:GetFullName() end)
	return list
end

return Scan
```
Matching by name is a heuristic: two remotes with the same name, or handlers wired through a networking library, will confuse it. Say so in the UI ("heuristic, not proof") and point users at [[Remotes and Networking Patterns]].

Not run — check before use.
```lua
-- src/init.server.lua
--!strict
local Selection = game:GetService("Selection")
local Scan = require(script.Scan)

local toolbar = plugin:CreateToolbar("Remote Auditor")
local openButton = toolbar:CreateButton("RemoteAuditorOpen", "Audit RemoteEvents and handlers", "rbxassetid://0")
openButton.ClickableWhenViewportHidden = true

local widget = plugin:CreateDockWidgetPluginGui("RemoteAuditorWidget",
	DockWidgetPluginGuiInfo.new(Enum.InitialDockState.Right, false, false, 340, 300, 260, 180))
widget.Title = "Remote Auditor"

local theme = settings().Studio.Theme
local list = Instance.new("ScrollingFrame")
list.Size = UDim2.new(1, 0, 1, -36); list.Position = UDim2.fromOffset(0, 36)
list.AutomaticCanvasSize = Enum.AutomaticSize.Y; list.CanvasSize = UDim2.new()
list.BackgroundColor3 = theme:GetColor(Enum.StudioStyleGuideColor.MainBackground)
list.Parent = widget
local layout = Instance.new("UIListLayout"); layout.Padding = UDim.new(0, 2); layout.Parent = list

local rescan = Instance.new("TextButton")
rescan.Size = UDim2.new(1, -8, 0, 28); rescan.Position = UDim2.fromOffset(4, 4)
rescan.Text = "Scan place"; rescan.Parent = widget

local function row(text: string, colour: Color3, onClick: () -> ())
	local b = Instance.new("TextButton")
	b.Size = UDim2.new(1, -8, 0, 22); b.TextXAlignment = Enum.TextXAlignment.Left
	b.Text = "  " .. text; b.TextColor3 = colour
	b.BackgroundColor3 = theme:GetColor(Enum.StudioStyleGuideColor.Item)
	b.Activated:Connect(onClick); b.Parent = list
end

local function render()
	for _, c in list:GetChildren() do if c:IsA("GuiButton") then c:Destroy() end end
	local warnColour = Color3.fromRGB(230, 160, 40)
	local okColour = theme:GetColor(Enum.StudioStyleGuideColor.MainText)
	for _, f in Scan.run() do
		local unchecked = #f.handlers == 0
		for _, h in f.handlers do if not h.checked then unchecked = true end end
		row(`{f.kind}  {f.remote:GetFullName()}  ({#f.handlers} handler)`, if unchecked then warnColour else okColour,
			function() Selection:Set({ f.remote }) end)
		for _, h in f.handlers do
			row(`    {h.script:GetFullName()}:{h.line}{if h.checked then "" else "  (no arg checks seen)"}`, okColour,
				function() plugin:OpenScript(h.script, h.line) end)
		end
	end
end

rescan.Activated:Connect(render)
openButton.Click:Connect(function() widget.Enabled = not widget.Enabled; if widget.Enabled then render() end end)
widget:GetPropertyChangedSignal("Enabled"):Connect(function() openButton:SetActive(widget.Enabled) end)
```

Not run — check before use.
```powershell
rojo build default.project.json -o "$env:LOCALAPPDATA\Roblox\Plugins\RemoteAuditor.rbxm"
# Restart Studio (or reload plugins), open a test place, click the toolbar button.
```
Nothing is changed, so no `ChangeHistoryService` recording is needed. If you later add a "wrap handler with type checks" fix button, it edits `Source`, which triggers the Script Injection permission prompt and must sit inside `TryBeginRecording` / `FinishRecording`. Colours use Studio theme values; the amber warning `#E6A028` stays readable in both themes.

## What great looks like (acceptance bar)
| Area | Figma | Blender | Roblox Studio |
|---|---|---|---|
| Fit | UI uses Figma's look (Inter, 11–12 px text, 8 px grid, light/dark via `themeColors: true` CSS variables) | Panels follow Blender layout (`layout.use_property_split`, icons from Blender's set) | Widgets follow Studio theme (`settings().Studio.Theme:GetColor`), update on theme change |
| Undo | Every change is one undo step (`figma.commitUndo()` after batches) | Operators set `bl_options = {"REGISTER", "UNDO"}` | `ChangeHistoryService` recording around every edit |
| Speed | Large files: batch reads, `loadAllPagesAsync` only when needed, progress for long jobs | Heavy loops avoid `bpy.ops` in loops (use data API), report progress with `wm.progress_*` | Yields in long loops (`task.wait()`), no freezing Studio for more than ~100 ms |
| Errors | `figma.notify` with clear text; never silent | `self.report({"ERROR"}, ...)`, `poll()` disables invalid states | Warnings in Output with plugin name prefix; buttons disabled when selection invalid |
| Settings | `figma.clientStorage` per user, `setPluginData` per document | `AddonPreferences` + scene `PropertyGroup` | `plugin:SetSetting` / `GetSetting` |
| Network | `networkAccess.allowedDomains` minimal and justified | Network only with "Allow Online Access" respected (`bpy.app.online_access`) | `HttpService` permission prompt explained in the description |
| Listing | Cover art 1920×1080, clear name, tagline, demo GIF/video | Extension page with screenshots, tags, Blender version range | Creator Store icon, screenshots, video, change log in description |

## What the best plugins do (feature benchmark)
| Feature | Seen in | Lesson |
|---|---|---|
| Fill designs with realistic content | Content Reel, Unsplash (Figma) | Saves minutes on every mock-up |
| Design tokens sync with code | Tokens Studio (Figma), Figma Variables export plugins | Bridges design and development; teams pay |
| Accessibility checks | Stark, Contrast (Figma) | Compliance sells to companies |
| Code generation in Dev Mode | Figma codegen plugins (Tailwind, SwiftUI, Flutter) | Developers are a second audience inside Figma |
| Modelling workflows in a few keys | Hard Ops / BoxCutter, Fluent (Blender) | Speed tools for professionals command high prices |
| One-click export pipelines | Game-engine exporters, "Send to Unity/Unreal/Roblox" add-ons | Pipeline glue is valuable and easy to explain |
| Building tools beyond Studio defaults | F3X Building Tools, Archimedes (Roblox) | Builders pay for precision |
| Animation editors | Moon Animator (Roblox) | Fill gaps in the host's built-in tools |
| Tag/attribute editors | Tag Editor, attribute tools (Roblox) | Workflow helpers for CollectionService-heavy games |

## Figma: Dev Mode codegen plugin
Codegen plugins appear in Dev Mode's Inspect panel and return code for the selected node.

Not run — check before use.
```json
// manifest.json excerpt
{
  "name": "Tailwind Snippets",
  "id": "YOUR_PLUGIN_ID",
  "api": "1.0.0",
  "main": "code.js",
  "editorType": ["dev"],
  "capabilities": ["codegen"],
  "codegenLanguages": [{ "label": "Tailwind", "value": "tailwind" }],
  "documentAccess": "dynamic-page",
  "networkAccess": { "allowedDomains": ["none"] }
}
```
```ts
// code.ts
figma.codegen.on("generate", async ({ node, language }) => {
  if (language !== "tailwind") return [];
  const cls: string[] = [];
  if ("layoutMode" in node && node.layoutMode !== "NONE") {
    cls.push("flex", node.layoutMode === "VERTICAL" ? "flex-col" : "flex-row");
    if (node.itemSpacing) cls.push(`gap-[${node.itemSpacing}px]`);
    if (node.paddingLeft) cls.push(`px-[${node.paddingLeft}px]`);
    if (node.paddingTop) cls.push(`py-[${node.paddingTop}px]`);
  }
  if ("cornerRadius" in node && typeof node.cornerRadius === "number" && node.cornerRadius > 0) cls.push(`rounded-[${node.cornerRadius}px]`);
  if ("fills" in node && Array.isArray(node.fills) && node.fills[0]?.type === "SOLID") {
    const { r, g, b } = node.fills[0].color;
    const hex = [r, g, b].map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
    cls.push(`bg-[#${hex}]`);
  }
  return [{ title: node.name, language: "HTML", code: `<div class="${cls.join(" ")}"></div>` }];
});
```
Codegen must return within a few seconds (Figma enforces a timeout, from memory). Map Figma variables to your token names when bound (`node.boundVariables`) instead of raw hex so output matches the design system.

## Blender: preferences, properties and a progress bar
Not run — check before use.
```python
import bpy

class MyExtPrefs(bpy.types.AddonPreferences):
    bl_idname = __package__                     # extensions: the package name
    export_dir: bpy.props.StringProperty(name="Export folder", subtype="DIR_PATH", default="//exports/")
    def draw(self, context):
        self.layout.prop(self, "export_dir")

class MyExtSceneProps(bpy.types.PropertyGroup):
    apply_modifiers: bpy.props.BoolProperty(name="Apply modifiers", default=True)
    format: bpy.props.EnumProperty(name="Format", items=[("GLB", "glTF Binary", ""), ("FBX", "FBX", "")], default="GLB")

def register():
    bpy.utils.register_class(MyExtPrefs)
    bpy.utils.register_class(MyExtSceneProps)
    bpy.types.Scene.myext = bpy.props.PointerProperty(type=MyExtSceneProps)

def unregister():
    del bpy.types.Scene.myext
    bpy.utils.unregister_class(MyExtSceneProps)
    bpy.utils.unregister_class(MyExtPrefs)

# Progress in an operator:
# wm = context.window_manager; wm.progress_begin(0, total)
# for i, item in enumerate(items): ...; wm.progress_update(i)
# wm.progress_end()
```

## Roblox Studio: theme-aware widget and settings
Not run — check before use.
```lua
-- Theme-aware colours that update live
local Studio = settings().Studio
local function applyTheme(frame: Frame, label: TextLabel)
	local theme = Studio.Theme
	frame.BackgroundColor3 = theme:GetColor(Enum.StudioStyleGuideColor.MainBackground)
	label.TextColor3 = theme:GetColor(Enum.StudioStyleGuideColor.MainText)
end
-- applyTheme(root, title); Studio.ThemeChanged:Connect(function() applyTheme(root, title) end)

-- Per-user persistent settings
local snap = plugin:GetSetting("SnapStuds") or 1
plugin:SetSetting("SnapStuds", snap)

-- Only act on what the user selected, inside one undo step
local Selection = game:GetService("Selection")
local ChangeHistoryService = game:GetService("ChangeHistoryService")
local function anchorSelection()
	local recording = ChangeHistoryService:TryBeginRecording("Anchor selection")
	if not recording then warn("[MyPlugin] Could not start undo recording") return end
	local ok, err = pcall(function()
		for _, inst in Selection:Get() do
			if inst:IsA("BasePart") then inst.Anchored = true end
		end
	end)
	ChangeHistoryService:FinishRecording(recording, if ok then Enum.FinishRecordingOperation.Commit else Enum.FinishRecordingOperation.Cancel)
	if not ok then warn("[MyPlugin] " .. tostring(err)) end
end
```
Unload cleanly: connect `plugin.Unloading` to disconnect events and destroy widgets, or reloading the plugin duplicates them.

## Second worked example: Blender "batch export for game engines" (indie game pipeline)
A different audience: indie game developers exporting many props from one `.blend` to Godot, Unity or Roblox. One click exports every top-level collection as its own GLB/FBX, named `prefix_collection.glb`, with transforms applied in the export (not in the scene) and a report of what was exported.

Not run — check before use.
```python
# __init__.py of an extension; blender_manifest.toml as in the main example (blender_version_min = "4.2.0")
import bpy, os, re

def safe_name(s: str) -> str:
    return re.sub(r"[^A-Za-z0-9_-]+", "_", s).strip("_") or "unnamed"

class GAMEEXPORT_OT_batch(bpy.types.Operator):
    bl_idname = "gameexport.batch"
    bl_label = "Export Collections"
    bl_description = "Export each top-level collection to its own file"
    bl_options = {"REGISTER"}

    @classmethod
    def poll(cls, context):
        return bpy.data.is_saved and context.mode == "OBJECT"

    def execute(self, context):
        props = context.scene.myext
        prefs = context.preferences.addons[__package__].preferences
        out_dir = bpy.path.abspath(prefs.export_dir)
        os.makedirs(out_dir, exist_ok=True)
        view_layer = context.view_layer
        exported, skipped = [], []
        original_selection = [o for o in context.selected_objects]
        wm = context.window_manager
        cols = [c for c in context.scene.collection.children if not c.hide_render]
        wm.progress_begin(0, len(cols))
        try:
            for i, col in enumerate(cols):
                objs = [o for o in col.all_objects if o.type in {"MESH", "ARMATURE", "EMPTY"}]
                if not objs:
                    skipped.append(col.name); continue
                bpy.ops.object.select_all(action="DESELECT")
                for o in objs:
                    if o.name in view_layer.objects: o.select_set(True)
                view_layer.objects.active = objs[0]
                path = os.path.join(out_dir, f"{safe_name(bpy.path.basename(bpy.data.filepath)[:-6])}_{safe_name(col.name)}")
                if props.format == "GLB":
                    bpy.ops.export_scene.gltf(filepath=path + ".glb", export_format="GLB", use_selection=True,
                                              export_apply=props.apply_modifiers, export_yup=True)
                else:
                    bpy.ops.export_scene.fbx(filepath=path + ".fbx", use_selection=True, apply_scale_options="FBX_SCALE_ALL",
                                             use_mesh_modifiers=props.apply_modifiers, bake_anim=False)
                exported.append(os.path.basename(path))
                wm.progress_update(i + 1)
        finally:
            wm.progress_end()
            bpy.ops.object.select_all(action="DESELECT")
            for o in original_selection: o.select_set(True)
        self.report({"INFO"}, f"Exported {len(exported)} file(s); skipped {len(skipped)} empty collection(s)")
        return {"FINISHED"}

class GAMEEXPORT_PT_panel(bpy.types.Panel):
    bl_label = "Game Export"
    bl_space_type = "VIEW_3D"; bl_region_type = "UI"; bl_category = "Game Export"
    def draw(self, context):
        col = self.layout.column()
        col.use_property_split = True
        col.prop(context.scene.myext, "format")
        col.prop(context.scene.myext, "apply_modifiers")
        row = self.layout.row(); row.scale_y = 1.4
        row.operator("gameexport.batch", icon="EXPORT")
        if not bpy.data.is_saved: self.layout.label(text="Save the .blend first", icon="ERROR")
```
Register these two classes alongside the preference and property classes above. Operator keyword arguments for the glTF/FBX exporters change between Blender versions (**unverified** for 4.4+/5.x); check the exporter docs and test on the minimum version you declare. Roblox-specific export settings (scale, FBX vs GLB support) are in [[3D Modelling & Blender for Roblox]]. Licence: the add-on uses `bpy`, so ship it under a GPL-compatible licence and sell convenience (presets, support, updates) rather than the code itself.

## Common AI mistakes on creative-tool plugins
1. **Figma: touching the DOM in `code.ts`** (the sandbox has no DOM) or the `figma` global in `ui.html`.
2. **Figma: sync APIs with `documentAccess: "dynamic-page"`** (`getNodeById` instead of `getNodeByIdAsync`).
3. **Figma: `allowedDomains: ["*"]`**, which reviewers question; list exact hosts.
4. **Blender: calling `bpy.ops` in tight loops** instead of the data API, or ops that need a specific context from the wrong area.
5. **Blender: legacy `bl_info` add-on layout** for new work instead of an extension with `blender_manifest.toml`.
6. **Blender: closed-source licensing assumptions** for code that imports `bpy`.
7. **Roblox: edits without `ChangeHistoryService`**, so Ctrl+Z does nothing.
8. **Roblox: not cleaning up on `plugin.Unloading`**, duplicating widgets and connections on reload.
9. **Roblox: assuming `HttpService` works silently**; Studio prompts the user per domain.
10. **Hard-coded colours** that look wrong in the host's other theme.

---

## Pitfalls
- **Figma: using sync APIs** (`getNodeById`, `figma.root.findAll` without loading pages) with `dynamic-page` → runtime errors. Use the async versions.
- **Figma: forgetting `loadFontAsync`** before text edits → exceptions.
- **Figma: undeclared network domains** → requests blocked and review rejections.
- **Blender: assuming context** (`bpy.context.object`) in operators → fails in some editors. Use the `context` argument and `poll()`.
- **Blender: closed-source add-on** using `bpy` → GPL conflict. License the code GPL; sell the service around it.
- **Blender: not unregistering properties** → errors on reload.
- **Roblox: changes without ChangeHistoryService** → Ctrl+Z doesn't undo your plugin's edits; users hate it.
- **Roblox: group-owned plugin** you want to sell → not eligible. Publish from your own account.
- **Roblox: heavy work on every `Selection.SelectionChanged`** → Studio lag. Debounce.
- **All three:** no versioned settings → updates wipe user presets.
- **Figma codegen timeouts**: heavy work in `generate` fails; precompute or simplify.
- **Blender online access**: respect `bpy.app.online_access`; extensions that fetch data must declare network permission in the manifest.
- **Blender exporter argument drift** between versions; test on the minimum declared version.
- **Roblox plugin reloads** duplicate UI if `plugin.Unloading` is not handled.

## Checklist
- [ ] Figma: `dynamic-page`, async APIs, minimal `networkAccess`, theme colours in UI, icon + cover ready
- [ ] Blender: `extension validate` passes; GPL-compatible licence file; online access respected; unregister cleans up
- [ ] Roblox: every edit inside `TryBeginRecording`/`FinishRecording`; permissions minimal and explained; theme-aware UI
- [ ] Settings versioned and migrated
- [ ] Store listing: screenshots/GIF, clear description, support contact, changelog
- [ ] Selling: seller account set up (Figma payments / Superhive / Roblox Stripe), tax info done for your country (UK example: [[UK Tax and Business Basics for Selling Software]]; US and EU sellers check their own rules)
- [ ] Host theme followed (Figma `themeColors`, Blender layout, Studio theme colours)
- [ ] One undo step per user action in every host
- [ ] Network permissions minimal and explained
- [ ] Clean unload/unregister (no duplicate UI after reload)

## Quick reference
| Thing | Figma | Blender | Roblox Studio |
|---|---|---|---|
| Entry | `manifest.json` → `main` | `blender_manifest.toml` + `__init__.py` | Script in plugin model |
| UI | `figma.showUI(__html__)` iframe | `bpy.types.Panel` | `CreateDockWidgetPluginGui` |
| Messaging / commands | `figma.ui.postMessage` / `onmessage` | `bpy.types.Operator` | `toolbar:CreateButton` |
| Undo | Automatic per plugin run | `bl_options = {"REGISTER", "UNDO"}` | `ChangeHistoryService` recording |
| Settings | `figma.clientStorage` | `AddonPreferences` | `plugin:SetSetting` |
| Build | esbuild | `blender --command extension build` | `rojo build` |
| Store | Figma Community | extensions.blender.org / Superhive | Creator Store |

## FAQ
**Which of the three should I build first?**
Roblox Studio: you already know Luau, the Creator Store sells plugins for real USD, and builders search for exactly these tools. Blender tools for Roblox modellers are second.

**What does the Roblox Creator Store take from a plugin sale?**
Prices are USD 4.99–249.99, sales are held 30 days, and payout goes through a Stripe seller account. The exact fee split was not confirmed this session (**unverified**); check the "Sell on the Creator Store" page before pricing.

**Can I sell a Blender add-on that is closed source?**
No: code that imports `bpy` must be GPL-compatible. You can sell it (Superhive, Gumroad), but buyers may share the code, so sell updates, support, presets and bundled assets.

**Does extensions.blender.org allow paid extensions?**
No, it is free-only and reviewed. Link to your paid page from your own site instead, within the platform's rules.

**Can a Figma plugin call my server?**
Yes, if every domain is listed in `networkAccess.allowedDomains` with a reason. Reviewers reject undeclared or overly broad domains.

**How do updates reach users?**
Figma and Roblox: publish a new version and users get it on next launch or restart. Blender: bump `version` in `blender_manifest.toml` and upload; Blender offers the update in Get Extensions.

**Do Roblox plugins need special permissions?**
Editing scripts triggers Script Injection, and HTTP calls prompt per domain. A read-only plugin like Remote Auditor needs neither.

**Can a Roblox plugin be group-owned and sold?**
No, only individual-owned plugins can be sold on the Creator Store.
**What is a Figma Dev Mode codegen plugin?**
A plugin with `"capabilities": ["codegen"]` that returns code snippets for the selected node in Dev Mode's Inspect panel. It is a good fit for design-system and framework-specific output.

**Should a Blender extension use `bpy.ops` or the data API?**
The data API (`bpy.data`, object properties) for anything in a loop; operators for things only they do well (exporters, some modelling tools), with the context they expect.

**How do I make a Roblox plugin match the Studio theme?**
Read colours from `settings().Studio.Theme:GetColor(...)` and reapply on `ThemeChanged`.

---

## Unverified / changes fast
- Figma payments API names and whether new plugin sellers are being approved (fee, $2 minimum and 24-hour refunds confirmed 2026-12-01); Dev Mode plugin manifest keys; review times.
- Blender manifest permissions format per version, `wheels` key, FBX settings that import at the right scale in Roblox; Superhive's current fee.
- Rojo `--plugin` flag; Roblox Creator Store fee/revenue split, payout minimums per country, and whether the 18+ rule still applies (conflicting sources).
- Figma codegen manifest keys and timeout; `figma.commitUndo` behaviour.
- Blender exporter operator arguments in 4.4+/5.x; `bpy.app.online_access` and the manifest network permission key.
- Studio theme enum names.

## Real-world references
- [[Template - Roblox Rojo Project]] — the AI Build Kit starter for Rojo-built Studio plugins.
- [[Reference Repos - Roblox and Luau]] — Rojo, Studio plugins and Luau tooling to study.
- [[Cookbook - Luau and Roblox Recipes]] — Luau snippets the plugin code relies on.
- [[Platform Policies and Guidelines Directory]] — Roblox, Figma and Blender store rules.
- Roblox "Sell on the Creator Store": https://create.roblox.com/docs/production/sell-on-creator-store
- Figma plugin docs: https://www.figma.com/plugin-docs/
- Blender extensions getting started: https://docs.blender.org/manual/en/latest/advanced/extensions/getting_started.html

## Sources
- https://create.roblox.com/docs/production/sell-on-creator-store — USD 4.99–249.99 plugin prices, Stripe seller account, individual-owned only, 30-day escrow (search summary, checked 2026-11).
- https://create.roblox.com/docs/production/creator-store — 2-Step Verification and supported-country requirement (search summary, checked 2026-11).
- https://devforum.roblox.com/t/creator-store-buy-and-sell-plug-ins-with-real-world-currency/2923445 — launch of USD plugin sales (search result, checked 2026-11).
- https://help.figma.com/hc/en-us/articles/12067637274519-About-selling-Community-resources — flat 15% fee incl. processing and payouts, $2 minimum, one-time or subscription with 7-day trial, approved individual sellers, 24-hour automatic refunds, new paid-file sellers not being approved (search summary, checked 2026-12-01).
- https://www.figma.com/plugin-docs/ — Figma plugin API (not fetched this session).
- https://docs.blender.org/manual/en/latest/advanced/extensions/getting_started.html — Blender extensions (not fetched this session).
- https://www.figma.com/plugin-docs/codegen-plugins/ — codegen plugins (from memory, not re-fetched 2026-12-01).
- https://docs.blender.org/manual/en/latest/advanced/extensions/getting_started.html — extensions and manifest (from memory).
- https://docs.blender.org/api/current/bpy.ops.export_scene.html — exporter operators (from memory).
- https://create.roblox.com/docs/reference/engine/classes/ChangeHistoryService — undo recording API (from memory).

## Related
- [[Roblox Dev Tooling]] · [[3D Modelling & Blender for Roblox]] · [[Design & Prototyping Tools]]
- [[VS Code and Obsidian Plugins Build Guide]] · [[Plugin and Extension Architectures]] · [[Design Tokens Starter Kit - CSS, Tailwind and XAML]]
- [[Luau Language Essentials]] · [[Luau Strict Typing and the New Type Solver]] · [[Python for Tools and Automation]]
- [[Remotes and Networking Patterns]] · [[Accessibility Checklist]] · [[Selling Games and Roblox Items vs Selling Apps]]
- [[App Types Playbook MOC]]
