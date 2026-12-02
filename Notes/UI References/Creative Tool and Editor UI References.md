---
created: 2026-12-01
updated: 2026-11-30
tags: [ui-reference, editor, creative-tools, canvas, timeline, node-editor, inspector, daw, video-editor]
source: claude-chat
cssclasses: [sec-uiref]
type: reference
summary: "28 creative-tool and editor references with images and written specs (Penpot, Excalidraw, Pixelorama, GIMP/PhotoGIMP, Friction, Rnote, Xournal++, Shotcut, Olive, LosslessCut, OBS Studio, Zrythm, LMMS, Ardour, Tooll3, Natron, Godot, Blender, darktable, PhotoPrism, Immich), covering canvas + toolbar + inspector layouts, layer panels, timelines, mixers, node graphs, multiview and photo libraries, with hex palettes and React, Qt/WinUI and Godot rebuild hints."
use-when: ["designing a canvas editor, whiteboard, drawing or note-taking app", "building a video, audio or animation editor with a timeline", "laying out tool palettes, layer panels, property inspectors and docks", "designing a node-graph editor (shaders, VFX, automation, game logic)", "building a game-engine or level-editor tool UI", "designing a photo library or culling tool"]
stack: [html, css, tailwind, react, canvas, qt, winui, wpf, godot, gdscript]
level: advanced
verified: 2026-12-01
---

# Creative Tool and Editor UI References

Screens from open-source creative tools and editors, each with a written spec. Editors are the densest UIs people build: many tools, many panels, a central canvas that must stay large, and power users who work for hours with the keyboard. They share a remarkably stable anatomy — **tool strip, canvas, inspector, layers/outliner, timeline or bottom dock** — and the craft is in proportions, density, panel management and state feedback. Undo, selection and file handling behind these screens are in [[Undo Redo and Command History]] and [[Document Files - Open, Save, Recent Files and Autosave]]. Part of [[UI References MOC]].

> [!summary] TL;DR
> - **Canonical editor layout:** top menu/command bar → left **tool strip** (icons, 32–40 px) → centre **canvas** (60–75 % of width) → right **inspector/properties** (240–320 px) with **layers/outliner** above or below → bottom **timeline or dock** (video, audio, animation). Godot, Friction, Shotcut, Olive, Pixelorama, GIMP and Natron all follow it.
> - **Dark neutral chrome** (`#1A1A1A`–`#333333`) so the user's colours are judged correctly; accent only for selection, playhead and active tool. Light chrome is fine for document tools (Excalidraw, Xournal++, Rnote light).
> - **Small type, big targets:** 11–13 px labels, but 24–32 px hit areas for tools; numeric fields that scrub on drag; every tool has a shortcut and shows it in the tooltip.
> - **Panels are user-arranged:** dockable, collapsible, resizable with splitters, layouts saved per workspace (OBS layouts, Blender workspaces, Godot docks, Rnote workspaces).
> - **Timelines:** time ruler on top, tracks as rows with mute/solo/lock at the left, clips as rounded coloured blocks, a red/orange playhead line through everything (Shotcut, Olive, Ardour, LMMS, Friction).
> - **Node graphs:** typed, colour-coded ports, wires as curves, selected node outlined, parameters for the selected node in the inspector (Tooll3, Natron, Olive).

## Use this note when
- You are building an editor of any kind: image/vector, whiteboard, notes/ink, video, audio, animation, level/game editor, shader/VFX node tool, or a photo library.
- You need a reference for panel layout, tool palettes, inspectors, layer lists, timelines, mixers or node graphs.
- Read instead: [[Sleek Desktop App UI References]] and [[Desktop and Tray App UI References]] for general desktop apps; [[Terminal and TUI App UI References]] for terminal editors; [[Rich Text and Markdown Editors on the Web]] for text editors; [[Drag and Drop, Sortable Lists and Kanban Boards on the Web]] for drag mechanics; [[Large Lists, Virtualisation and Data Grids in Desktop Apps]] for long lists; [[Diagram and Whiteboard Tools - Mermaid, Excalidraw, draw.io, D2 and tldraw]] for choosing a diagram library.

Images are from each project's own GitHub README, official website or official store page and were checked to load on 2026-12-01. Hex values were measured from each image (6-colour quantise); by-eye accents are "(est.)". Artwork shown inside canvases belongs to its creators; specs describe the tool UI.

## Design, drawing and image editors

*(Screenshot `creative-tool-and-editor-ui-references-01-penpot-design-editor-with-token-sidebar-component-.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/cce75ad6-f783-473f-8803-da9eb8255fef -->

> [!example]- Spec: Penpot — design canvas with tokens and code panel
> **What:** Penpot (open-source design tool) editing a course-app mock-up, with design tokens and the Inspect/Code tab.
> **Layout:** Left sidebar with tabs LAYERS / ASSETS / TOKENS (active): THEMES select, SETS list with checkboxes (globals, color: blue/purple/pinky/green, mode: dark/light), "TOKENS · GLOBALS" colour list with swatches (black, blue-greyish, green-dark, lilac-dark, nord-0…). Centre: grey canvas with rulers, a floating top toolbar of tool icons, artboards (an icon-component set in a violet frame, a dashboard "Welcome back"). A floating "COMPONENT Main" panel shows variant properties. Right floating panel: INFO / CODE tabs, "COPY ALL CODE", generated CSS (`@font-face` rules).
> **Palette:** `#21194D` deep violet frame, `#E3E5E9`/`#C9CCD8` canvas greys, `#FDFDFD` panels, violet `#6911D4` (est.) selection and active tab, lilac tints for selected sets.
> **Type:** Work Sans 11–12 px in panels; uppercase 10 px section labels.
> **Components:** Token sets with enable checkboxes, theme switcher, component property panel, code inspector with copy-all.
> **Why it works:** Tokens and generated code sit next to the canvas, so design and implementation share one source of truth.
> **Rebuild:** Left panel `w-64 overflow-y-auto`; token rows `grid grid-cols-[16px_1fr] gap-2 text-xs`; code panel `font-mono text-[11px]`. See [[Design Systems and Tokens]].

Source: [GitHub: penpot/penpot](https://github.com/penpot/penpot)

*(Screenshot `creative-tool-and-editor-ui-references-02-excalidraw-whiteboard-banner-with-hand-drawn-flowc.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/excalidraw/excalidraw/HEAD/.github/assets/banner-light.png -->

> [!example]- Spec: Excalidraw — infinite whiteboard
> **What:** Excalidraw README banner: feature list + a canvas with a hand-drawn architecture flowchart.
> **Layout:** Left: logo, "whiteboard" in script, bullet features (Hand-drawn like diagrams, Real-time collaboration, End-to-end encrypted, Free and open source) and a terminal chip `npm install @excalidraw/excalidraw`. Right: the app in a rounded card — floating top toolbar centred (lock, hand, select active in lilac, rectangle, diamond, ellipse, arrow, line, pencil, text, image, eraser, ⋯), collaborator avatars + Share button top-right, a compact vertical style panel at the left, zoom "100%" and undo/redo bottom-left. Canvas: dotted background, sketchy boxes (Web app, API, Database, Workers), a diamond "Signed in?", sticky notes ("Ship v2 by Friday!"), red handwritten annotation "add a cache?", named collaborator cursors (Maya, Tom).
> **Palette:** `#FFFFFF`/`#F9FAFB` canvas, `#AFADB8` dots and borders, lilac `#6965DB` (est., Excalidraw primary) active tool, pastel fills (blue `#A5D8FF`, yellow `#FFEC99`, pink `#FFC9C9`, green `#B2F2BB`, est.).
> **Type:** Virgil/Excalifont hand-drawn font on canvas; UI in Assistant-like sans 12–13 px.
> **Components:** Floating toolbar with numbered shortcuts, contextual style panel (only when something is selected), live cursors with names, zoom control.
> **Why it works:** Floating chrome leaves the whole window to the canvas; the sketchy style signals "draft", lowering the bar to contribute.
> **Rebuild:** Embed `@excalidraw/excalidraw` (React) or `tldraw`; for your own canvas, toolbar `fixed top-3 left-1/2 -translate-x-1/2 rounded-xl shadow-md bg-white p-1 flex gap-0.5`, tool buttons `size-9 rounded-lg aria-pressed:bg-indigo-100`.

Source: [GitHub: excalidraw/excalidraw](https://github.com/excalidraw/excalidraw)

*(Screenshot `creative-tool-and-editor-ui-references-03-pixelorama-pixel-art-editor-with-hue-saturation-di.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2779170/ss_54395040c25b243cb82a3bd68778e19e04b43ade.1920x1080.jpg -->

> [!example]- Spec: Pixelorama — pixel art editor
> **What:** Pixelorama (Godot-built pixel editor) with an Adjust Hue/Saturation/Value dialog open.
> **Layout:** Menu bar (File…Help) with zoom "701 %", canvas size "[120×64]" and cursor position in the top bar; "Current frame: 1/1" right. Left: narrow tool column (two tool slots — left and right mouse — highlighted). Centre: rulers, the pixel-art canvas on dark grey. Floating dialog with live preview, Hue/Saturation/Value spin sliders, "Only affect selection" and "All frames" options, OK/Cancel. Right: HSV colour picker (square + hue strip), two colour wells, hex "571124", layer toolbar, Blend mode select, Opacity 100, layers list (eye, lock, link icons, thumbnail, name; Layer 1 selected with an orange border). Bottom: palette strip of ~60 swatches.
> **Palette:** `#242424` chrome, `#38282D`/`#261B20` panels (measured with canvas art), `#927263` art tones, orange `#E8743B` (est.) selection.
> **Type:** 11 px UI (Godot default font).
> **Components:** Dual-tool (left/right click) slots, filter dialog with preview, layer rows with visibility/lock/link, palette strip.
> **Why it works:** Assigning two tools to the two mouse buttons halves tool switching in pixel art; the palette is always visible because pixel art uses fixed palettes.
> **Rebuild:** Godot `HSplitContainer` → tool `VBoxContainer`, canvas `SubViewportContainer`, right `VBoxContainer` with `ColorPicker` and an `ItemList`/`Tree` for layers.

Source: [Steam: Pixelorama store page](https://store.steampowered.com/app/2779170/Pixelorama/) · [GitHub: Orama-Interactive/Pixelorama](https://github.com/Orama-Interactive/Pixelorama)

*(Screenshot `creative-tool-and-editor-ui-references-04-gimp-3-with-photogimp-layout-toolbox-left-image-ce.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/Diolinux/PhotoGIMP/HEAD/screenshots/photogimp_3_-_diolinux.png -->

> [!example]- Spec: GIMP 3 (PhotoGIMP patch) — raster editor single-window
> **What:** GIMP 3 with the PhotoGIMP configuration (Photoshop-like layout and shortcuts), editing a splash image.
> **Layout:** Menu bar; image tab strip; left single-column toolbox (move, selections, crop, paint, clone, text…), foreground/background colour wells at its bottom. Rulers around the canvas. Right dock: tool options for Rectangle Select (Mode, Antialiasing, Feather edges, Rounded corners, Expand from centre, Fixed Aspect ratio 1:1, Position px, Size px, Highlight, guides, Auto Shrink), then a layers panel (Mode Normal, Opacity 100.0, layer row with thumbnail). Status bar: cursor position, unit "px", zoom "89.4 %", file name and size.
> **Palette:** `#1B1B1E`/`#3D3C3D` chrome (measured), `#7B7E83` icons and text-2, purple artwork in the canvas.
> **Type:** 12 px UI; field labels left-aligned.
> **Components:** Tool options that change with the active tool, layer mode/opacity header, unit select in the status bar.
> **Why it works:** The PhotoGIMP patch shows how much layout and shortcut familiarity matter: same engine, but users switching from Photoshop find tools where they expect.
> **Rebuild:** Make tool options a context panel bound to the active tool (`ToolOptionsView(tool)`), not a fixed form; ship a "keymap preset" choice on first run.

Source: [GitHub: Diolinux/PhotoGIMP](https://github.com/Diolinux/PhotoGIMP)

*(Screenshot `creative-tool-and-editor-ui-references-05-friction-motion-graphics-editor-with-colour-wheel-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://friction.graphics/assets/screenshots/100/friction-100-linux-screenshot.png?v=2 -->

> [!example]- Spec: Friction — 2D motion graphics editor
> **What:** Friction 1.0 (open-source motion graphics, fork of enve) animating a title card.
> **Layout:** Menu + toolbar (New, Open, Save, Import, Link, Render, Preview SVG, Export SVG; Fill/Stroke/Background toggles right). Second row: numeric transform fields (x −715.427, y −231.646, rotation, scale 1.643…). Left: tool column + Fill/Stroke panel with a triangle colour wheel, RGB/HSV/HSL sliders, hex `#ffd02ba7`-style field, colour bookmarks. Centre: violet canvas with a selected group (bounding box, pivot). Right: object tree (Group 21, Group 20, transform, path, Text 3, RectangleBox 2…) with eye/lock icons and blend mode "SrcOver", expanded properties (translation, rotation, scale, shear, pivot, opacity, fill, color red/green/blue/alpha, outline thickness, corner radii). Bottom: scene "IntroState", layer list with eye/lock, and a dopesheet with blue diamond keyframes and a playhead; transport and frame counter "87"; status bar (memory, width 1920, height 1080, resolution 50 %, layout).
> **Palette:** `#211E25` chrome, `#0D0D10` darkest, `#2E0361` violet canvas (project), `#625A67` dim text, blue `#3D8BFD` (est.) keyframes and playhead, pink/yellow content.
> **Type:** 11 px UI; numeric fields monospace-like.
> **Components:** Property tree with keyframe toggles per property, dopesheet, scrubbable numeric fields, colour wheel.
> **Why it works:** Every animatable property is in one tree and has a matching row in the dopesheet, so "what is animated" is visible at a glance.
> **Rebuild:** Qt `QTreeView` + custom `QGraphicsView` dopesheet; web: a virtualised tree with rows aligned 1:1 to timeline rows (same row height, shared scroll).

Source: [Friction: official site](https://friction.graphics/) · [GitHub: friction2d/friction](https://github.com/friction2d/friction)

## Notes, ink and whiteboards

*(Screenshot `creative-tool-and-editor-ui-references-06-rnote-light-overview-with-tabs-colour-bar-handwrit.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/flxzt/rnote/HEAD/crates/rnote-ui/data/screenshots/overview.png -->

> [!example]- Spec: Rnote — handwritten notes (light)
> **What:** Rnote (GTK4/libadwaita, stylus-first notes) showing a document with handwriting, images and an embedded PDF page.
> **Layout:** Header bar: sidebar toggle, new tab, settings icon; centred title "overview" + path; export, ⋯ and close right. Document tabs (overview, lecture_note_1, lecture_note_2, pdf_annotation). Floating colour bar top-centre (pen style selector, transparent, black, white, checker, blue, dark blue, green, yellow, orange, red, colour picker). Left floating vertical tool strip (pen/shape options, zoom + "2.4" − , stroke widths as dots). Bottom floating bar: pen, shapes, text, eraser, selection, tools, undo/redo.
> **Palette:** `#FFFFFF` canvas, `#FBFBFB` header, `#CACACA` borders, black ink, accent blue `#3584E4` (GNOME, est.).
> **Type:** Cantarell/Inter 13 px UI; handwriting in content.
> **Components:** Floating colour bar, stroke-width presets as dots, endless canvas, tabs.
> **Why it works:** Tools are reachable by a pen held in the right hand without crossing the page; presets (not sliders) suit stylus use.
> **Rebuild:** Floating bars `position: absolute` over the canvas with `pointer-events: auto` only on the bars; use Pointer Events with `pointerType === "pen"` and `pressure` for stroke width.

Source: [GitHub: flxzt/rnote](https://github.com/flxzt/rnote)

*(Screenshot `creative-tool-and-editor-ui-references-07-rnote-dark-lecture-note-with-lasso-selection-and-s.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/flxzt/rnote/HEAD/crates/rnote-ui/data/screenshots/selection.png -->

> [!example]- Spec: Rnote — dark mode with selection
> **What:** The same app in dark mode with a rectangular selection around a diagram.
> **Layout:** As above; the canvas is dark with a subtle grid; a selection box with square handles and a side column of selection tools (select modes, resize lock, duplicate, invert colours, delete in red).
> **Palette:** `#000000`/`#171717` canvas, `#272727` bars, `#47494A` grid and borders, light ink; selection blue `#62A0EA` (est.); delete red `#E01B24` (est.).
> **Type:** As above.
> **Components:** Selection handles, contextual tool column that appears only with a selection.
> **Why it works:** Contextual tools appear next to the selection, so the main bars stay small.
> **Rebuild:** Render handles at 8–10 px but give them 24 px hit areas; destructive action at the end of the column in red.

Source: [GitHub: flxzt/rnote](https://github.com/flxzt/rnote)

*(Screenshot `creative-tool-and-editor-ui-references-08-rnote-workspace-browser-with-file-list-and-workspa.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/flxzt/rnote/HEAD/crates/rnote-ui/data/screenshots/workspaces.png -->

> [!example]- Spec: Rnote — workspace sidebar
> **What:** Sidebar open on the Workspace tab.
> **Layout:** Sidebar with tabs "Workspace" and "Settings"; current folder path; file list (svg, png, pdf, .rnote files) with ⋮ menus; selected file highlighted in light blue; a right-edge column of coloured workspace shortcuts (folder icons in blue, green, orange, yellow); up/down/add/delete/edit buttons.
> **Palette:** `#FFFFFF`/`#F1F1F1`, `#CECFD1` borders, selected `#DCE8F8` (est.), workspace colours blue/green/orange/yellow.
> **Type:** 13 px file names.
> **Components:** Coloured workspace quick-switch column, file list with type icons.
> **Why it works:** Coloured workspaces (school, work, personal) are recognised faster than names.
> **Rebuild:** Each workspace `{name, path, color, icon}`; switching swaps the file list root.

Source: [GitHub: flxzt/rnote](https://github.com/flxzt/rnote)

*(Screenshot `creative-tool-and-editor-ui-references-09-xournal-with-page-thumbnails-and-handwritten-physi.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/xournalpp/xournalpp/HEAD/readme/main.png -->

> [!example]- Spec: Xournal++ — classic toolbar note editor
> **What:** Xournal++ (C++/GTK) editing a multi-page handwritten physics note.
> **Layout:** Classic menu bar (File, Edit, View, Navigation, Journal, Tools, Help); toolbar row 1: file actions, undo/redo, page navigation arrows, font "Sans Regular 12", red record button; row 2: pen, eraser, highlighter, image, text, shapes, select tools, then a row of colour dots (black, green, teal, blue, red, magenta, yellow, white, custom). Left: page thumbnails (current page outlined red). Centre: lined paper page with a red margin. Status bar: "Page 115 of 468", layer "Layer 1", zoom slider.
> **Palette:** `#FFFFFF` page, `#F0F2F5` chrome, `#B0ACB0` borders, blue `#2A5DB0` lines (est.), red margin `#E04040` (est.).
> **Type:** System 12 px.
> **Components:** Page thumbnails, layer select in status bar, colour dots, audio record (notes synced to audio).
> **Why it works:** Paper metaphors (lined page, margin) make it instantly familiar to students; page count and current page are always visible for long documents.
> **Rebuild:** Thumbnails rendered lazily at low resolution; status bar `flex justify-between text-xs`.

Source: [GitHub: xournalpp/xournalpp](https://github.com/xournalpp/xournalpp)

*(Screenshot `creative-tool-and-editor-ui-references-10-xournal-layers-menu-with-show-and-hide-toggles-per.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/xournalpp/xournalpp/HEAD/readme/layer.png -->

> [!example]- Spec: Xournal++ — layers per page
> **What:** Layer controls: sidebar showing each page with its layers, and a layer popup.
> **Layout:** Left sidebar lists Layer 3, Layer 2, Layer 1, Background with checkboxes and page previews. Popup menu from the status-bar layer selector: Show all, Hide all, Create new layer, then each layer with a "show" checkbox (one highlighted in orange on hover).
> **Palette:** `#FFFFFF`, `#F1F3F6`, `#B9B2B2` borders, orange `#F28C28` (est.) hover.
> **Type:** 12 px.
> **Components:** Per-layer visibility, Show all / Hide all, create layer from the same menu.
> **Why it works:** Bulk actions (show/hide all) sit above individual toggles, the order users need when isolating one layer.
> **Rebuild:** Layer list with `role="list"` and checkbox per row; bulk actions as menu items above a separator.

Source: [GitHub: xournalpp/xournalpp](https://github.com/xournalpp/xournalpp)

## Video editing, capture and live production

*(Screenshot `creative-tool-and-editor-ui-references-11-shotcut-video-editor-with-playlist-preview-scopes-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://www.shotcut.org/assets/img/screenshots/Shotcut-18.11.18.png -->

> [!example]- Spec: Shotcut — non-linear video editor
> **What:** Shotcut (Qt/MLT) editing a bike-show video.
> **Layout:** Toolbar of labelled icon buttons (Open File, Open Other, Save, Undo, Redo, Peak Meter, Properties, Recent, Playlist, History, Filters, Keyframes, Timeline, Export). Left: Filters panel (Video: Crop, Size and Position; Audio: Fade In) with a filter's position/size fields; Playlist of clip thumbnails; Keyframes panel. Centre: preview with title overlay ("A Bike Show"), transport and timecode. Right: audio peak meter (green bars) and Recent files list. Bottom: timeline toolbar (add, remove, lift, overwrite, split, snap, ripple, zoom), tracks V4…V1 and A1 with eye/mute/lock icons, clips in blue/teal with thumbnails, playhead, and a waveform scope in the bottom-right.
> **Palette:** `#313233`/`#1C1C1C` chrome, `#4E5A5B` panel headers, teal `#3BA7C4` (est.) video clips, green `#4CAF50` (est.) audio, `#ACB8AF` light text.
> **Type:** 11–12 px; timecodes monospace.
> **Components:** Labelled toolbar (good for beginners), docks for every panel, track headers with eye/mute/lock, scopes.
> **Why it works:** Every dock can be shown/hidden from the toolbar, so beginners start simple and add panels as needed.
> **Rebuild:** Qt `QDockWidget` per panel with `saveState()`/`restoreState()`; web: a docking library (e.g. Dockview, FlexLayout) with layout JSON persisted.

Source: [Shotcut: screenshots](https://www.shotcut.org/) · [GitHub: mltframework/shotcut](https://github.com/mltframework/shotcut)

*(Screenshot `creative-tool-and-editor-ui-references-12-olive-video-editor-with-node-editor-sequence-viewe.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://olivevideoeditor.org/img/020-2.png -->

> [!example]- Spec: Olive 0.2 — node-based video editor
> **What:** Olive 0.2 showing the node graph for a clip above a timeline.
> **Layout:** Top-left: node editor with coloured nodes (Video grey, Time grey, Math magenta, Ortho yellow, Polygon yellow, Blur cyan, output violet) and wires. Top-right: "Sequence Viewer: Sequence 1" with the image, a ruler with in/out marks, transport and timecodes. Bottom-left: project bin (Name, Duration, Rate) with a search field. Bottom tool column (pointer, edit, ripple, razor, slip, slide, zoom, hand, record). Bottom-right: timeline with Video 1 and Audio 1 (violet clip and waveform), red playhead.
> **Palette:** `#363536`/`#191919` chrome, `#040404` viewer, `#575866` borders, node colours by category: magenta `#C845C8`, yellow `#E0C040`, cyan `#40C8D0`, violet `#6A4FD8` (est.), red playhead.
> **Type:** 11 px.
> **Components:** Category-coloured nodes, timeline + node view of the same clip, tool column.
> **Why it works:** Simple edits stay on the timeline; complex effects open as nodes — two depths of the same model.
> **Rebuild:** Node colour = category token; keep the timeline as the default view and the graph as an advanced panel.

Source: [Olive: official site](https://olivevideoeditor.org/) · [GitHub: olive-editor/olive](https://github.com/olive-editor/olive)

*(Screenshot `creative-tool-and-editor-ui-references-13-losslesscut-with-video-preview-segment-list-and-se.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://static.mifi.no/media/InHeghy_4DwVeujK/2000.jpg -->

> [!example]- Spec: LosslessCut — single-purpose cutter
> **What:** LosslessCut (Electron) cutting a landscape clip into segments.
> **Layout:** Top bar: "Tracks (2/2)", "Keep audio", working-directory button, format "mp4 – MP4", "Separate files" select, settings. Centre-left: video. Right: "Segments to export:" list — numbered cards with start–end times, editable names in cyan ("My first segment", "Subfolder/segment1"), duration in ms and frames, an emoji tag; buttons (+, −, reorder, tag, split); "Segments total: 00:00:21.556". Bottom: segment timeline with coloured segment blocks and delete icons, big timecode "00:00:05.354"; transport row with in/out markers and timecodes; bottom row: speed, zoom, fps "23.976", snapshot format "png", camera, and a bright cyan "✂ Export" button.
> **Palette:** `#272624`/`#41433C` chrome, segment colours (brown `#8A6A4A`, teal `#3A6C66`, green `#4E8A4E`, pink, est.), cyan `#1EA7D8` (est.) Export and segment names.
> **Type:** 13–15 px; timecodes large.
> **Components:** Segment list ⇄ timeline blocks with matching colours and numbers, single primary Export.
> **Why it works:** One job, one primary button; segment numbers and colours link the list and the timeline.
> **Rebuild:** Segment `{start, end, name, color}`; list and timeline render from the same array; Export disabled until at least one segment exists (with a tooltip saying why).

Source: [GitHub: mifi/lossless-cut](https://github.com/mifi/lossless-cut)

*(Screenshot `creative-tool-and-editor-ui-references-14-obs-studio-main-window-with-scenes-sources-preview.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://obsproject.com/assets/images/features-new/hero_32_1_1.png -->

> [!example]- Spec: OBS Studio — main window docks
> **What:** OBS Studio 32 main window (Yami theme).
> **Layout:** Menu (File, Edit, View, Docks, Profile, Scene Collection, Tools, Help). Large preview top-centre. Bottom row of docks: Scenes (Demo selected in blue, Starting Soon, Gameplay, Full Cam, Be Right Back, Outro; +/−/up/down), Sources (Logo, OBS Color Bars, Browser, Factorio, Video Loop, Background — each with eye and lock), a source toolbar ("No source selected · Properties · Filters"), Audio Mixer (vertical meters), Scene Transitions (Stinger, duration), Controls (Start Streaming, Start Recording, Start Replay Buffer, Start Virtual Camera, Studio Mode, Settings). Status bar: dropped frames, timers, CPU 2.0 %, "60.00 / 60.00 FPS".
> **Palette:** `#292A33`/`#131932` chrome (measured), `#1E2B66` selection blue, `#687C8D` text-2, `#453B4C` borders.
> **Type:** 11–12 px.
> **Components:** Scene/source lists with visibility and lock, controls dock with state-changing buttons ("Stop Streaming" when live), status bar health metrics.
> **Why it works:** Everything needed while live is visible at once; health (FPS, dropped frames, CPU) is always on screen.
> **Rebuild:** Live state colour on the Start buttons (red when live), confirm before "Stop Streaming" (optional), status bar metrics updated ≤ 1 Hz to avoid flicker. See [[Stream Deck and OBS Plugins Build Guide]].

Source: [OBS Studio: features](https://obsproject.com/)

*(Screenshot `creative-tool-and-editor-ui-references-15-obs-audio-mixer-with-vertical-meters-faders-and-mo.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://obsproject.com/assets/images/features-new/mixer.png -->

> [!example]- Spec: OBS Studio — vertical audio mixer
> **What:** Audio Mixer dock (OBS 32 redesign) in vertical layout.
> **Layout:** Columns per source, grouped by header chips (Global, Global, Active, Active, Active, Inactive). Each column: name with ▾ menu (Desktop Audio, Mic/Aux, Alerts, Game, Webcam, Intro Video), level in dB (−3.2 dB, 0.0 dB, −inf dB), blue fader beside a green→yellow→red meter with a dB scale (0 to −60), mute (speaker) and monitor (headphones; active one in green) buttons. Footer: "1 hidden", layout toggle, settings, Options ▾.
> **Palette:** `#272A33`/`#2F3342` (measured), blue fader `#3D7BF7` (est.), meter green `#4CC24A`, yellow `#D8C43A`, red `#D83A3A` (est.), muted icons red.
> **Type:** 13 px names; 12 px dB values.
> **Components:** Meter + fader pair, mute/monitor toggles, Active/Inactive grouping, hidden count.
> **Why it works:** Inactive sources are separated and dimmed, so the live sources are obvious; "−inf dB" plus a red muted icon makes silence unambiguous.
> **Rebuild:** Meters drawn on canvas at display refresh, values smoothed (peak hold ~1.5 s); fader as `<input type="range" orient="vertical">` or `writing-mode: vertical-lr` with `aria-valuetext="−3.2 decibels"`.

Source: [OBS Studio: features](https://obsproject.com/)

*(Screenshot `creative-tool-and-editor-ui-references-16-obs-multiview-with-preview-program-and-numbered-sc.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://obsproject.com/assets/images/features-new/multiview.png -->

> [!example]- Spec: OBS Studio — multiview
> **What:** Multiview window used in Studio Mode.
> **Layout:** Top half: large "Preview" (green-outlined label) and "Program" (red label) side by side. Bottom: grid of numbered scene tiles ("1 – Scene" with red border = on air, "2 – Starting Soon", "3 – Be Right Back", "4 – Just Chatting") and empty slots.
> **Palette:** `#000000` background, tile content; red `#E02020` (est.) program border, green `#20C040` (est.) preview.
> **Type:** 12 px bold labels on dark plates.
> **Components:** Tally colours (red = live, green = next), numbered tiles (keyboard 1–8 to cue).
> **Why it works:** Broadcast tally conventions (red live, green preview) are universal for operators.
> **Rebuild:** Keep tally semantics if you build any live tool; never use red for anything else in that UI.

Source: [OBS Studio: features](https://obsproject.com/)

*(Screenshot `creative-tool-and-editor-ui-references-17-obs-browser-source-properties-form-with-url-size-c.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://obsproject.com/assets/images/features-new/properties.png -->

> [!example]- Spec: OBS Studio — source properties form
> **What:** Properties for a Browser source.
> **Layout:** Right-aligned labels and full-width fields: URL, Width 960, Height 540, checkboxes (Use custom frame rate, Control audio via OBS), Custom CSS multi-line monospace field, more checkboxes (Shutdown source when not visible, Refresh browser when scene becomes active), "Page permissions" select ("Read access to OBS status information"), button "Refresh cache of current page".
> **Palette:** `#1F212A` background, `#454953` fields, `#333741` borders, light text.
> **Type:** 15 px labels (large for readability), monospace CSS.
> **Components:** Right-aligned label column, permission select, action button inside a properties form.
> **Why it works:** Right-aligned labels keep label–field pairs tight in a wide dialog; permissions are explicit.
> **Rebuild:** `grid grid-cols-[max-content_1fr] gap-x-4 gap-y-3 items-center`, labels `text-right`.

Source: [OBS Studio: features](https://obsproject.com/)

## Audio: DAWs and sequencers

*(Screenshot `creative-tool-and-editor-ui-references-18-zrythm-daw-with-arrangement-instrument-plugin-ui-p.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://www.zrythm.org/static/images/screenshots/screenshot-20260729.png -->

> [!example]- Spec: Zrythm — DAW with plugin and piano roll
> **What:** Zrythm v2 alpha with the Surge XT synth open.
> **Layout:** Top toolbar (tools, snap, transport with tempo and time, CPU). Left inspector: track properties (name, colour, MIDI input, channel, inserts, fader with meter). Centre-top: arrangement with tracks (chords, audio and instrument tracks) and coloured regions (orange MIDI, green audio). Centre: the plugin's own UI (Surge XT panel). Bottom: piano roll with a keyboard, notes in violet, and a velocity lane; right browser panel listing plugins/presets with the selected one in orange.
> **Palette:** `#2D2E30`/`#131313`/`#222020` chrome (measured), `#404347` borders, orange `#F5A000` (est.) accent and selection, green `#5CC45C` (est.) audio regions, violet notes.
> **Type:** 11 px.
> **Components:** Inspector for the selected track, embedded plugin window, piano roll + velocity lane, browser.
> **Why it works:** Inspector, arrangement and editor all react to one selection (the track), a pattern to copy in any editor.
> **Rebuild:** One `selection` store drives inspector + editor panels; plugin UIs hosted in their own native window or a sandboxed iframe on the web.

Source: [Zrythm: official site](https://www.zrythm.org/) · [GitHub: zrythm/zrythm](https://github.com/zrythm/zrythm)

*(Screenshot `creative-tool-and-editor-ui-references-19-lmms-song-editor-with-tempo-display-track-list-wit.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://lmms.io/img/screen.png -->

> [!example]- Spec: LMMS — song editor
> **What:** LMMS song editor close-up.
> **Layout:** Menu; toolbar with big file icons; an LCD-style display (TEMPO/BPM 94, MIN 0, SEC 10, MSEC 859, TIME SIG 4/4) and CPU meter; editor toolbar (play/stop, add tracks, draw/select tools, zoom 100 %). Track list: gear, mute/solo LEDs, instrument icon + name (Equinox_Grand_Pianos, Smooth saw, Automation track, Carla Rack, Vocals, Bass, Street_noise.wav), VOL and PAN knobs; to the right, bar ruler and green pattern blocks, a violet automation block, an orange audio clip with waveform.
> **Palette:** `#344947`/`#323542`/`#181C1F` (measured), green `#4C9B60` blocks, LCD green `#3CE05A` (est.), orange `#E08A2A` (est.) audio clip, violet automation.
> **Type:** 12 px; LCD 7-segment digits.
> **Components:** LCD display (skeuomorphic but readable), knobs for VOL/PAN, coloured block types.
> **Why it works:** Block colour = block type (pattern, automation, audio), readable across the whole song.
> **Rebuild:** Knobs need drag (vertical), wheel and keyboard support and must show the value on hover; never knobs-only on touch.

Source: [LMMS: official site](https://lmms.io/)

*(Screenshot `creative-tool-and-editor-ui-references-20-ardour-editor-with-tracks-of-midi-and-audio-region.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://ardour.org/images/editor4.png -->

> [!example]- Spec: Ardour — editor window
> **What:** Ardour (professional DAW) editor.
> **Layout:** Top transport bar (transport buttons, big clocks "00:00:35:25", "014|01|0000", selection and punch ranges, mode buttons). Rulers (Timecode, Meter, Tempo, Range/Loop/Punch, CD Markers, Location Markers). Tracks with name, record/mute/solo buttons and coloured regions (MIDI note regions in blue-grey, audio waveforms green and blue). Right: editor list (tracks & busses with visibility and active checkboxes). Left: a strip of the selected track's mixer strip.
> **Palette:** `#505E74` region blue-grey, `#1B1E1F`/`#3C3E44` chrome (measured), green waveforms, red record buttons.
> **Type:** 10–11 px; clocks large.
> **Components:** Multiple time rulers, editor mixer strip, track visibility list.
> **Why it works:** Dense but consistent; pros get every ruler and list, each can be hidden.
> **Rebuild:** Make rulers toggleable via a context menu on the ruler area.

Source: [Ardour: official site](https://ardour.org/)

*(Screenshot `creative-tool-and-editor-ui-references-21-ardour-mixer-window-with-many-channel-strips-plugi.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://ardour.org/images/mixer4.png -->

> [!example]- Spec: Ardour — mixer window
> **What:** Ardour mixer: many channel strips.
> **Layout:** Left: strips list and groups with checkboxes. Main: channel strips, each with coloured name header, input button, plugin slots (processor box) with plugin names, record/mute/solo, pan, fader and meter, comments button; master strip at the right.
> **Palette:** `#121212`/`#363636` (measured), strip colour headers (purple, green, cyan…), green meters.
> **Type:** 9–10 px (very dense).
> **Components:** Processor box (insert slots), strip colour headers, groups.
> **Why it works:** Strip colours match track colours in the editor, linking the two windows.
> **Rebuild:** Strip width 80–100 px; virtualise horizontally for 64+ channels.

Source: [Ardour: official site](https://ardour.org/)

## Node graphs, game engines and 3D

*(Screenshot `creative-tool-and-editor-ui-references-22-tooll3-node-graph-with-outputs-parameters-panel-an.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://user-images.githubusercontent.com/1732545/173256422-a4ef9894-d954-4bc3-8c24-000bfbe1c3ad.png -->

> [!example]- Spec: Tooll3 — real-time motion graphics node editor
> **What:** Tooll3 (real-time VFX/motion tool) with a fire logo effect (README image has a video play button overlay).
> **Layout:** Top: two pinned output views ("RenderTarget (pinned)", "WaveForm2 (pinned)", camera, 1080p selectors). Right-top: Variations (Presets, Snapshots tabs) with thumbnails. Right: Parameters for the selected operator ("DrawLines": GPoints, Color 1.000…, Size 0.128, ShrinkWithDistance, TransitionProgress 0.228 highlighted orange, UseWForWidth, UseWAsTexCoord ✓, EnableTest ✓, EnableDepthWrite ✓, BlendMode Normal) with animation markers (red) on animated parameters. Bottom-left: Graph ("FluidFireLogo · user pixtur examples") with teal operator nodes, red/pink wires, a selected node outlined. Bottom: timeline with BPM-based bars, dope-sheet rows (DrawLines TransitionProgress, Transform Translation, Layer2d Color).
> **Palette:** `#1A1A1A`/`#040B14` (measured), teal `#2FA6A6` (est.) operators, red `#E0405A` (est.) animated markers, orange `#E89A2A` (est.) active value.
> **Type:** 11 px; parameter values right-aligned.
> **Components:** Pinned outputs, parameter inspector with per-parameter animation toggles, snapshots, beat-based timeline.
> **Why it works:** Pinning an output lets the user edit any node while watching the final result.
> **Rebuild:** Graph: React Flow / xyflow (web), Godot `GraphEdit`, Qt Nodes; inspector rows `grid grid-cols-[16px_1fr_auto]` with an animate toggle in column 1.

Source: [GitHub: tooll3/t3](https://github.com/tooll3/t3)

*(Screenshot `creative-tool-and-editor-ui-references-23-natron-compositing-node-graph-with-coloured-nodes-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://natrongithub.github.io/img/natron-screenshot.png -->

> [!example]- Spec: Natron — compositing node graph
> **What:** Natron (open-source compositor) node graph on a monitor render.
> **Layout:** Node graph fills the main area: nodes coloured by type (blue read/write, orange/red filters, pink), long vertical chains, **backdrops** (coloured translucent rectangles — tan, green, pink — grouping nodes), a mini-map bottom-right. Properties panel at the upper right with sliders and colour fields.
> **Palette:** `#303030`/`#000000` (measured), backdrop colours tan `#7A6A3A`, olive `#6A7A3A`, magenta `#D020A0` (est.), node blue `#3050C0` (est.).
> **Type:** 9–10 px node labels.
> **Components:** Backdrops for grouping, mini-map, type-coloured nodes.
> **Why it works:** Backdrops give big graphs a readable structure without hiding nodes in sub-graphs.
> **Rebuild:** Backdrop = a resizable rectangle node behind others, dragging it moves contained nodes; mini-map draws node rects scaled to a 160×120 viewport.

Source: [Natron: official site](https://natrongithub.github.io/)

*(Screenshot `creative-tool-and-editor-ui-references-24-godot-4-editor-with-scene-tree-file-system-3d-view.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/godotengine/godot-design/master/screenshots/editor_tps_demo_1920x1080.jpg -->

> [!example]- Spec: Godot 4 — game engine editor
> **What:** Godot 4.x editor with the TPS demo open in the 3D view.
> **Layout:** Top: menu (Scene, Project, Debug, Editor, Help), centred workspace switcher (2D, 3D active, Script, Game, AssetLib), run buttons and renderer select right. Left dock: Scene tree (MultiplayerSpawner, Core, Structure, Props, Lights, WorldEnvironment, VoxelGI, ReflectionProbes expanded with ReflectionProbe2 selected, SoundOutside, CollisionShape3D…) with visibility eyes and script/signal icons; FileSystem dock below (Favorites, res:// tree). Centre: tabs (menu, level, player), viewport toolbar (select, move, rotate, scale, snapping, Transform, View), 3D viewport with a gizmo. Right: Inspector (ReflectionProbe: Update Mode "Once (Fast)", Intensity 1.0, Blend Distance, Max Distance, Size x/y/z, Origin Offset, Box Projection, Interior, Enable Shadows, Cull Mask bit grid 1–20, Reflection Mask, Mesh LOD Threshold, Ambient; VisualInstance3D Layers; Node3D Transform Position/Rotation). Bottom panel tabs: Output, Debugger, Audio, Animation, Shader Editor; version "4.6.stable".
> **Palette:** `#262B27`/`#181814` chrome (measured; Godot default dark `#21262E`-ish, est.), blue `#478CBF` (est.) selection and bit toggles, red `#E05050` (est.) x axis, green y, blue z.
> **Type:** Noto Sans 12–13 px; inspector labels left, values right.
> **Components:** Scene tree with node-type icons, inspector with sections per class (inheritance order), layer bit grids, reset-to-default arrows next to changed values, bottom panel tabs.
> **Why it works:** Inspector sections follow the class hierarchy (ReflectionProbe → VisualInstance3D → Node3D), so every property has a predictable place; a reset arrow appears only on non-default values.
> **Rebuild:** For your own engine tool or in-game level editor, copy: tree left, viewport centre, inspector right, output bottom; show "changed from default" markers. Godot editor plugins add docks via `add_control_to_dock()` (second worked example).

Source: [GitHub: godotengine/godot-design](https://github.com/godotengine/godot-design) · [Godot Engine](https://godotengine.org/)

*(Screenshot `creative-tool-and-editor-ui-references-25-blender-2-8-spring-production-file-with-viewport-t.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://code.blender.org/wp-content/uploads/2018/12/springrg.jpg -->

> [!example]- Spec: Blender — character animation workspace
> **What:** Blender 2.8-era screenshot from the "Spring" open movie (blog image, cropped/tilted).
> **Layout:** 3D viewport with a character, rig wireframe and motion paths; a camera preview viewport bottom-right; dopesheet/timeline with diamond keyframes across many channels; properties editor top-right (Simplify, Motion Blur: Position "Center on Frame", Shutter 0.50, Rolling Shutter, Shutter Curve, Film Exposure); header menus (View, Select, Add, Object, Object Mode).
> **Palette:** `#3C3F41`/`#15191C` (measured), orange `#F5A030` (est.) selection/active, white keyframe diamonds, blue playhead `#4772B3` (est.).
> **Type:** DejaVu/Inter 11 px.
> **Components:** Area-split layout (every area can become any editor), keyframe diamonds, properties with checkbox-headed panels.
> **Why it works:** Any area can switch editor type, so users build the layout for the task; workspaces save those layouts.
> **Rebuild:** Treat panels as "editor slots" with a type picker in their header; save layouts as named workspaces.

Source: [Blender Developers Blog](https://code.blender.org/)

## Photo libraries and culling

*(Screenshot `creative-tool-and-editor-ui-references-26-darktable-lighttable-with-thumbnail-grid-star-rati.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://user-images.githubusercontent.com/45535283/148689197-e53dd75f-32f1-4297-9a0f-a9547fd4e7c7.jpg -->

> [!example]- Spec: darktable — lighttable (culling and library)
> **What:** darktable's lighttable view.
> **Layout:** Top-right view switcher: "lighttable | darkroom | other". Header: "1 image of 20 (#2) in current collection is selected". Left: modules — import (image, folder), collect images (by colour label: purple, blue, green, yellow…), recently used collections, image information (filmroll, image id, file name, dates, exposure, aperture, focal length, ISO, camera maker/model, lens, dimensions). Centre: 5-column thumbnail grid on grey, each with format badge "RW2", star rating row and colour-label dots; selected thumbnail lighter with overlay EXIF line. Right: select (all, none, invert, film roll, untouched), selected image(s) actions (remove, copy, move, trash, create HDR, duplicate, rotate, reset rotation, copy locally, resync), history stack, styles, metadata editor, tagging, geotagging, export (storage options, format JPEG, quality). Bottom: star filter and colour-label filters, "file manager" layout select, zoom.
> **Palette:** `#29272A`/`#43433D` (measured) mid-greys (neutral for colour judgement), `#7C7672` text, photos supply colour.
> **Type:** 11 px; mostly lowercase labels.
> **Components:** Ratings and colour labels, collection filters, EXIF panel, batch actions on selection.
> **Why it works:** Mid-grey chrome avoids biasing colour perception; rating and labels are on every thumbnail for fast culling.
> **Rebuild:** Keyboard culling: 0–5 to rate, F1–F5 colour labels, arrows to move; grid virtualised; selection count in the header.

Source: [GitHub: darktable-org/darktable](https://github.com/darktable-org/darktable)

*(Screenshot `creative-tool-and-editor-ui-references-27-photoprism-search-results-grid-with-violet-metadat.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://dl.photoprism.app/img/ui/2025/desktop-search.jpg -->

> [!example]- Spec: PhotoPrism — photo search grid with metadata cards
> **What:** PhotoPrism (self-hosted photo library) search results.
> **Layout:** Icon rail left (search, albums, videos, people, favourites, places, calendar, moments, labels, folders, library, settings). Top: search field, view toggles (cards, mosaic, list), ⋮. 4-column grid of cards: photo with favourite star and selection check, then a violet caption block with title ("Botanical Garden / Dahlem / 2013"), date-time, camera and lens line, resolution and size, location. Floating action stack on selection (bottom-right: red, orange, green, blue, violet round buttons with a count badge "2").
> **Palette:** `#191A1C` background, violet `#604371`/`#6A4C93` (measured/est.) caption blocks, photo colours.
> **Type:** 13 px titles, 11 px metadata with small icons.
> **Components:** Metadata cards, multi-select with floating action stack and count.
> **Why it works:** For a library, metadata is the search UI — showing it on cards teaches users what they can search for.
> **Rebuild:** Card = image + `bg-violet-900/80 p-3 text-xs`; floating action stack `fixed bottom-6 right-6 flex flex-col gap-2` appears only with a selection.

Source: [GitHub: photoprism/photoprism](https://github.com/photoprism/photoprism)

*(Screenshot `creative-tool-and-editor-ui-references-28-immich-web-and-mobile-screenshots-timeline-map-pho.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/immich-app/immich/HEAD/design/immich-screenshots.png -->

> [!example]- Spec: Immich — photo timeline, map and backup (web + mobile)
> **What:** Immich (self-hosted photo backup) collage of web and phone screens.
> **Layout:** Web: left nav (Photos, Explore, Map, Sharing, Favourites, Albums, Archive, Trash; storage usage at the bottom), search bar, timeline grouped by date headers, a map view with clustered photo pins, and a photo detail with an info side panel (date, file, camera, location mini-map). Mobile: timeline grid by month, explore (people faces, places, categories), album list, backup screen (Backup Albums, Total 165, Backup 153, Remainder 12, "Start Backup" button).
> **Palette:** `#000000` dark theme, `#2B2B2E` surfaces, Immich blue/violet `#4250AF` (est.) primary buttons, photo colours.
> **Type:** Overpass/Inter 13–14 px.
> **Components:** Date-grouped virtualised timeline, map clusters, info side panel, backup counters.
> **Why it works:** Backup state as three numbers (total, done, remaining) answers the only question users have about backup.
> **Rebuild:** Justified-row grid (aspect-preserving) with sticky date headers; virtualise by month blocks. See [[Camera, Photos and Media Uploads in Mobile Apps]].

Source: [GitHub: immich-app/immich](https://github.com/immich-app/immich)

## Patterns across these references

| Pattern | Seen in | Rule to copy |
|---|---|---|
| Tool strip left, inspector right | GIMP, Pixelorama, Friction, Godot, Olive, Shotcut | Tools 32–40 px column; inspector 240–320 px; canvas gets the rest |
| Context-sensitive inspector | GIMP tool options, Godot, Tooll3, Zrythm | Inspector shows the selected object/tool; empty state says "Select something to edit its properties" |
| Floating chrome on canvas | Excalidraw, Rnote, Penpot | For canvas-first apps: toolbar and panels float; Esc or a key hides all chrome |
| Tree ↔ timeline row alignment | Friction, Tooll3, Blender, Ardour | Same row height and shared vertical scroll between the property tree and the dopesheet |
| Timeline anatomy | Shotcut, Olive, LMMS, Ardour, LosslessCut | Ruler top; track headers (name, mute, solo, lock) left; clips coloured by type; one bright playhead |
| Typed, coloured nodes | Olive, Tooll3, Natron | Colour by category, ports by data type; backdrops for grouping; mini-map for big graphs |
| Docking + saved layouts | OBS, Shotcut, Blender, Godot | Every panel dockable/closable; layouts saved and resettable ("Reset layout") |
| Neutral grey chrome | darktable, GIMP, Blender, Godot | Mid/dark neutral greys so user colours are judged correctly |
| Live-state colour | OBS (red live, green preview) | Reserve red for "live/recording" in production tools |
| Batch selection actions | darktable, PhotoPrism, Immich | Selection count + contextual action bar |

## What great looks like (acceptance checklist)
- [ ] The canvas/viewport keeps ≥ 60 % of the window at 1366×768; panels collapse to icons or tabs before the canvas shrinks below that.
- [ ] Every tool has a single-key shortcut shown in its tooltip ("Brush (B)"); a searchable command palette lists all actions.
- [ ] Undo/redo covers every document change (including panel property edits) and shows the action name ("Undo Move Layer").
- [ ] Numeric fields accept typing, arrow keys (±1, Shift ±10), drag-to-scrub, and simple maths ("100/2").
- [ ] Panels are resizable with visible splitters (≥ 4 px hit area), collapsible, and the layout persists; "Reset layout" exists.
- [ ] Selection is visible in canvas, outliner/layers and inspector at the same time.
- [ ] Zoom shows a percentage, supports Ctrl/⌘ + wheel, pinch, "fit" and "100 %" commands.
- [ ] Long operations (render, export, import) show progress and can be cancelled; the app stays responsive.
- [ ] Autosave and crash recovery exist ([[Document Files - Open, Save, Recent Files and Autosave]]).
- [ ] Keyboard focus is visible on every control; canvas tools have keyboard alternatives where feasible; colour pickers show hex/RGB values as text.

## Common AI mistakes

| Mistake | Why it's wrong | Fix |
|---|---|---|
| Fixed-width side panels with no splitters | Users can't make room for the canvas or the inspector | Resizable panels with min/max and persisted sizes |
| Inspector that shows every property of every type | Overwhelming; irrelevant fields | Context-sensitive sections by selection type |
| Undo only for canvas strokes | Property changes and layer reorders can't be undone | Command pattern for all document mutations ([[Undo Redo and Command History]]) |
| Icons with no tooltips or shortcuts | Undiscoverable tools | Tooltip "Name (Key)"; command palette |
| Re-rendering the whole canvas on every React state change | Laggy drawing | Draw on `<canvas>`/WebGL via refs; keep React for chrome only; batch with `requestAnimationFrame` |
| Timelines with different row heights from the track list | Rows drift apart while scrolling | Shared row-height token and one scroll container |
| Bright saturated chrome | Distorts colour judgement; tiring | Neutral grey chrome; accent only for selection/playhead |
| Modal dialogs for every setting | Breaks flow | Non-modal panels with live preview; modal only for destructive or blocking actions |
| No "unsaved changes" indicator | Data loss | Dot or asterisk in the tab/title; prompt on close |
| Sliders without numeric input | Imprecise | Slider + number field pair |

## Worked example — editor shell with resizable panels (React + Tailwind v4)

**Goal:** the shell for an example browser-based sprite and tilemap editor ("Tilebay"): tool strip, canvas, inspector + layers, bottom timeline; resizable panels with persisted sizes; keyboard shortcuts with tooltips. Pattern sources: Pixelorama (tools + palette), Godot (tree/inspector), Shotcut (docks), Excalidraw (tool buttons).

**Tokens:** chrome `#1E1F22`, panel `#26272B`, border `#34363C`, text `#E4E5E7`, text-2 `#9A9CA3`, accent `#4C8DFF` (on `#26272B` ≈ 5.0:1, computed), playhead `#FF6B3D`, row height 28 px.

Not run — check before use.

```tsx
// useSplit.ts — a minimal persisted splitter hook
import { useCallback, useEffect, useRef, useState } from "react";

export function useSplit(key: string, initial: number, min: number, max: number, axis: "x" | "y", invert = false) {
  const [size, setSize] = useState(() => {
    try { const v = Number(localStorage.getItem(key)); return v >= min && v <= max ? v : initial; } catch { return initial; }
  });
  const start = useRef<{ pos: number; size: number } | null>(null);

  useEffect(() => { try { localStorage.setItem(key, String(size)); } catch { /* private mode */ } }, [key, size]);

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture(e.pointerId);
    start.current = { pos: axis === "x" ? e.clientX : e.clientY, size };
  }, [axis, size]);
  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!start.current) return;
    const delta = (axis === "x" ? e.clientX : e.clientY) - start.current.pos;
    setSize(Math.min(max, Math.max(min, start.current.size + (invert ? -delta : delta))));
  }, [axis, min, max, invert]);
  const onPointerUp = useCallback(() => { start.current = null; }, []);
  const onKeyDown = useCallback((e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 40 : 10;
    const dec = axis === "x" ? "ArrowLeft" : "ArrowUp", inc = axis === "x" ? "ArrowRight" : "ArrowDown";
    if (e.key === dec) setSize(s => Math.max(min, s + (invert ? step : -step)));
    if (e.key === inc) setSize(s => Math.min(max, s + (invert ? -step : step)));
  }, [axis, min, max, invert]);

  const handleProps = {
    role: "separator", tabIndex: 0, "aria-orientation": axis === "x" ? "vertical" : "horizontal",
    "aria-valuenow": size, "aria-valuemin": min, "aria-valuemax": max,
    onPointerDown, onPointerMove, onPointerUp, onKeyDown,
  } as const;
  return { size, handleProps };
}
```

```tsx
// EditorShell.tsx
import { useEffect, useState } from "react";
import { useSplit } from "./useSplit";

const TOOLS = [
  { id: "select", label: "Select", key: "V", icon: "⬚" },
  { id: "pencil", label: "Pencil", key: "B", icon: "✎" },
  { id: "eraser", label: "Eraser", key: "E", icon: "⌫" },
  { id: "fill", label: "Fill", key: "G", icon: "◧" },
  { id: "picker", label: "Colour picker", key: "I", icon: "⊙" },
] as const;
type ToolId = (typeof TOOLS)[number]["id"];

export function EditorShell() {
  const [tool, setTool] = useState<ToolId>("pencil");
  const inspector = useSplit("tilebay.inspector", 280, 220, 420, "x", true);
  const timeline = useSplit("tilebay.timeline", 180, 96, 360, "y", true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      const t = TOOLS.find(t => t.key.toLowerCase() === e.key.toLowerCase());
      if (t) setTool(t.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="grid h-dvh select-none bg-[#1E1F22] text-[13px] text-[#E4E5E7]"
      style={{ gridTemplateColumns: `44px 1fr 4px ${inspector.size}px`, gridTemplateRows: `36px 1fr 4px ${timeline.size}px 24px` }}>
      {/* Menu / command bar */}
      <header className="col-span-4 flex items-center gap-4 border-b border-[#34363C] px-3">
        <span className="font-semibold">Tilebay</span>
        <nav className="flex gap-3 text-[#9A9CA3]"><button>File</button><button>Edit</button><button>View</button></nav>
        <span className="ml-auto text-[#9A9CA3]">forest.tiles ●</span>{/* ● = unsaved */}
      </header>

      {/* Tool strip */}
      <aside role="toolbar" aria-label="Tools" aria-orientation="vertical" className="row-span-3 flex flex-col items-center gap-1 border-r border-[#34363C] py-2">
        {TOOLS.map(t => (
          <button key={t.id} title={`${t.label} (${t.key})`} aria-label={`${t.label} (${t.key})`} aria-pressed={tool === t.id}
            onClick={() => setTool(t.id)}
            className="grid size-9 place-items-center rounded-md text-base hover:bg-white/5 aria-pressed:bg-[#4C8DFF]/20 aria-pressed:text-[#4C8DFF] focus-visible:outline-2 focus-visible:outline-[#4C8DFF]">
            {t.icon}
          </button>
        ))}
      </aside>

      {/* Canvas */}
      <main className="relative overflow-hidden bg-[#141517]" aria-label="Canvas">
        <canvas className="absolute inset-0 size-full" /* draw via ref + requestAnimationFrame, not React state */ />
        <div className="absolute bottom-2 left-2 rounded bg-black/50 px-2 py-0.5 text-xs tabular-nums text-[#9A9CA3]">400 % · 32×32 · x 12 y 7</div>
      </main>

      {/* Vertical splitter */}
      <div {...inspector.handleProps} aria-label="Resize inspector" className="cursor-col-resize bg-[#34363C] hover:bg-[#4C8DFF] focus-visible:bg-[#4C8DFF]" />

      {/* Inspector + layers */}
      <aside className="flex min-h-0 flex-col border-l border-[#34363C] bg-[#26272B]">
        <section className="border-b border-[#34363C] p-3">
          <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#9A9CA3]">Pencil</h2>
          <NumberField label="Size" value={1} min={1} max={64} unit="px" />
          <NumberField label="Opacity" value={100} min={0} max={100} unit="%" />
        </section>
        <section className="min-h-0 flex-1 overflow-y-auto p-3">
          <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#9A9CA3]">Layers</h2>
          <ul role="listbox" aria-label="Layers" className="space-y-px">
            {["Foreground", "Props", "Ground", "Background"].map((l, i) => (
              <li key={l} role="option" aria-selected={i === 1} className="flex h-7 items-center gap-2 rounded px-2 aria-selected:bg-[#4C8DFF]/20">
                <button aria-label={`Hide ${l}`} className="text-[#9A9CA3]">👁</button><span>{l}</span>
              </li>
            ))}
          </ul>
        </section>
      </aside>

      {/* Horizontal splitter + timeline */}
      <div {...timeline.handleProps} aria-label="Resize timeline" className="col-span-3 cursor-row-resize bg-[#34363C] hover:bg-[#4C8DFF] focus-visible:bg-[#4C8DFF]" />
      <section aria-label="Timeline" className="col-span-3 grid grid-cols-[160px_1fr] overflow-auto border-t border-[#34363C] bg-[#26272B]">
        {["Walk", "Idle", "Jump"].map(row => (
          <div key={row} className="contents">
            <div className="flex h-7 items-center border-b border-[#34363C] px-2">{row}</div>
            <div className="relative h-7 border-b border-[#34363C]">
              <div className="absolute inset-y-1 left-8 w-24 rounded bg-[#4C8DFF]/40" />
            </div>
          </div>
        ))}
      </section>

      {/* Status bar */}
      <footer className="col-span-4 flex items-center gap-4 border-t border-[#34363C] px-3 text-xs text-[#9A9CA3]">
        <span>Tool: {TOOLS.find(t => t.id === tool)!.label}</span><span className="ml-auto">Autosaved 12:04</span>
      </footer>
    </div>
  );
}

function NumberField({ label, value, min, max, unit }: { label: string; value: number; min: number; max: number; unit: string }) {
  const [v, setV] = useState(value);
  return (
    <label className="mb-2 grid grid-cols-[72px_1fr_auto] items-center gap-2">
      <span className="text-[#9A9CA3]">{label}</span>
      <input type="range" min={min} max={max} value={v} onChange={e => setV(Number(e.target.value))} className="accent-[#4C8DFF]" />
      <input type="number" min={min} max={max} value={v} onChange={e => setV(Number(e.target.value))}
        aria-label={`${label} (${unit})`} className="h-7 w-14 rounded border border-[#34363C] bg-[#1E1F22] px-1 text-right tabular-nums" />
    </label>
  );
}
```

Next steps for a real editor: route every change through a command stack (undo/redo), put the canvas renderer in its own module driven by `requestAnimationFrame`, add a ⌘K palette (see [[Search UX - Search Boxes, Results and Filters]]) and a "Reset layout" command that clears the `tilebay.*` keys.

## Second worked example — a Godot 4 editor plugin dock for a level tool (GDScript)

**Goal:** an indie game team adds a "Spawn Painter" dock to the Godot editor: choose an enemy scene, set density, paint spawn points in the 3D viewport. Pattern sources: Godot inspector (label left/value right, sections), Pixelorama (tool slots), OBS properties (right-aligned labels), darktable (selection count).

Not run — check before use. API names (`EditorPlugin.add_control_to_dock`, `DOCK_SLOT_RIGHT_UL`, `_forward_3d_gui_input`, `EditorUndoRedoManager`) are from Godot 4 docs as remembered; check against your Godot version.

```gdscript
# addons/spawn_painter/plugin.gd
@tool
extends EditorPlugin

var dock: Control
var painting := false

func _enter_tree() -> void:
	dock = preload("res://addons/spawn_painter/spawn_dock.tscn").instantiate()
	add_control_to_dock(DOCK_SLOT_RIGHT_UL, dock)

func _exit_tree() -> void:
	remove_control_from_docks(dock)
	dock.queue_free()

func _handles(object: Object) -> bool:
	return object is Node3D

func _forward_3d_gui_input(camera: Camera3D, event: InputEvent) -> int:
	if not dock.is_active():
		return EditorPlugin.AFTER_GUI_INPUT_PASS
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
		var from := camera.project_ray_origin(event.position)
		var to := from + camera.project_ray_normal(event.position) * 1000.0
		var hit := camera.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(from, to))
		if hit:
			_place_spawn(hit.position)
		return EditorPlugin.AFTER_GUI_INPUT_STOP
	return EditorPlugin.AFTER_GUI_INPUT_PASS

func _place_spawn(pos: Vector3) -> void:
	var root := get_editor_interface().get_edited_scene_root()
	var marker := Marker3D.new()
	marker.name = "Spawn_%s" % dock.enemy_name()
	marker.position = pos
	marker.set_meta("enemy_scene", dock.enemy_path())
	marker.set_meta("density", dock.density())
	var ur := get_undo_redo()
	ur.create_action("Paint Spawn Point")               # shows as "Undo Paint Spawn Point"
	ur.add_do_method(root, "add_child", marker)
	ur.add_do_property(marker, "owner", root)            # so it saves with the scene
	ur.add_do_reference(marker)
	ur.add_undo_method(root, "remove_child", marker)
	ur.commit_action()
	dock.set_count(root.find_children("Spawn_*", "Marker3D", true, false).size())
```

```gdscript
# addons/spawn_painter/spawn_dock.gd — attached to the dock's root VBoxContainer
@tool
extends VBoxContainer

@onready var toggle: Button = %PaintToggle        # toggle_mode = true, text "Paint (P)"
@onready var enemy: OptionButton = %EnemySelect
@onready var density: SpinBox = %Density          # min 0.1, max 10, step 0.1, suffix "/m²"
@onready var count_label: Label = %Count

const ENEMIES := {
	"Slime": "res://enemies/slime.tscn",
	"Bat": "res://enemies/bat.tscn",
	"Golem": "res://enemies/golem.tscn",
}

func _ready() -> void:
	name = "Spawn Painter"                         # dock tab title
	for k in ENEMIES.keys():
		enemy.add_item(k)
	toggle.tooltip_text = "Click in the 3D view to place spawn points. Shortcut: P"
	toggle.toggled.connect(func(on): toggle.text = "Painting… (P)" if on else "Paint (P)")

func is_active() -> bool: return toggle.button_pressed
func enemy_name() -> String: return enemy.get_item_text(enemy.selected)
func enemy_path() -> String: return ENEMIES[enemy_name()]
func density() -> float: return density.value
func set_count(n: int) -> void: count_label.text = "%d spawn points in scene" % n
```

Dock scene layout (build in the editor): `VBoxContainer` → a `Label` styled as a section header ("SPAWN"), a `GridContainer` (columns = 2) with right-aligned labels ("Enemy", "Density") and controls, the `Button` toggle (accent when pressed via the editor theme), an `HSeparator`, and the count `Label`. Keeping labels left/values right and using the editor theme makes the dock look native (Godot inspector pattern); every placement is undoable with a named action.

## FAQ

**Dark or light UI for an editor?** Dark neutral grey for image, video, 3D and audio tools (colour judgement, long sessions); light is fine for document-like tools (whiteboards, notes, diagrams). Offer both if users work in bright rooms.

**How big should tool icons be?** 16–20 px glyphs in 32–40 px buttons; tooltips with name and shortcut after ~500 ms.

**Floating or docked panels?** Docked by default (predictable); floating toolbars for canvas-first apps (Excalidraw, Rnote) where the canvas is the product.

**Which library for node graphs?** Web: React Flow/xyflow, Rete.js, litegraph.js; Godot: `GraphEdit`/`GraphNode`; Qt: QtNodes; Unity: GraphView/Graph Toolkit (check current Unity status). Pick one with zoom, mini-map, typed ports and undo hooks.

**How do I make timelines performant?** Virtualise rows and clips, draw waveforms/thumbnails to canvas at the current zoom level, cache tiles per zoom level, and avoid layout thrash during playback (transform the playhead, don't re-render rows).

**How do I handle shortcuts across keyboard layouts?** Bind by `KeyboardEvent.code` for physical positions (WASD-like), by `key` for letters with meaning (B = brush); show the user's actual key labels; let users rebind.

**Do editors need a command palette?** Yes for anything with more than ~40 actions; it doubles as documentation of shortcuts.

**How do I keep the inspector from getting huge?** Sections per object type, collapsible with remembered state, "show advanced" toggle, and a search field at the top (Godot and Blender both filter properties).

## Pitfalls
- **Losing work**: no autosave, no crash recovery, no unsaved marker.
- **Panel layouts that can't be reset** after a user drags everything off-screen; ship "Reset layout".
- **Splitters with 1 px hit areas**: give 4–6 px hit areas and a hover colour.
- **Scrubbable fields with no typing**: always allow precise input.
- **Colour pickers without numeric entry** (hex/RGB/HSV): required for brand colours and accessibility.
- **Assuming a mouse**: pen pressure and touch gestures (pinch zoom, two-finger pan) matter for drawing and note apps; Pointer Events cover all three.
- **Live tools using red decoratively**: red means "live/recording" in production software.
- **High-DPI blur**: scale canvases by `devicePixelRatio` and redraw on DPI change.

## Unverified / changes fast
- OBS images are from obsproject.com's feature section (OBS 32 era per file name `hero_32_1_1.png`); the version label is inferred, **unverified**.
- Zrythm screenshot file is named `screenshot-20260729.png` (v2 alpha shown in the title bar); release status changes quickly.
- The Blender image is from a 2018 blog post (2.8 era); today's UI differs in detail but the layout model is the same.
- Godot API names in the second worked example are from memory of Godot 4 docs — **check** before use; version shown in the screenshot status bar is "4.6.stable".
- Unity graph tooling status (GraphView vs newer Graph Toolkit) — **unverified**.
- Hex accents marked "(est.)" are by eye.

## Real-world references
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — editors and dev tools to study.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — how editors are structured inside.
- [[Undo Redo and Command History]], [[Document Files - Open, Save, Recent Files and Autosave]], [[Clipboard and Drag-and-Drop Data Exchange in Desktop Apps]].
- Blender Human Interface Guidelines (developer.blender.org), Godot editor design repo (godotengine/godot-design), OBS UI/UX docs.

## Sources
- GitHub READMEs and repo media: penpot/penpot, excalidraw/excalidraw, Diolinux/PhotoGIMP, flxzt/rnote, xournalpp/xournalpp, mifi/lossless-cut, tooll3/t3, darktable-org/darktable, photoprism/photoprism, immich-app/immich, godotengine/godot-design — images loaded and measured 2026-12-01.
- Official sites: friction.graphics, shotcut.org, olivevideoeditor.org, obsproject.com, zrythm.org, lmms.io, ardour.org, natrongithub.github.io, code.blender.org; Steam store page for Pixelorama — images loaded 2026-12-01.

## Related
- [[UI References MOC]] · [[Sleek Desktop App UI References]] · [[Desktop and Tray App UI References]] · [[Dashboard and Settings Screen References]]
- [[Media Player and Streaming App UI References]] · [[Terminal and TUI App UI References]] · [[Game Launcher, Library and Mod Manager UI References]]
- [[App Layout Patterns - Dashboards, Settings and Tray Popups]] · [[Component State Matrix]] · [[Motion and Micro-interactions]] · [[Accessibility Checklist]]
- [[Undo Redo and Command History]] · [[Document Files - Open, Save, Recent Files and Autosave]] · [[Large Lists, Virtualisation and Data Grids in Desktop Apps]] · [[Diagram and Whiteboard Tools - Mermaid, Excalidraw, draw.io, D2 and tldraw]] · [[Stream Deck and OBS Plugins Build Guide]]
