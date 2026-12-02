---
created: 2026-11-28
updated: 2026-11-30
verified: 2026-11-28
tags: [ui, components, accessibility, keyboard, aria, navigation, overlays, data, reference-library]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "Exact behaviour specs for 19 navigation, overlay and data components (tabs, menu and menubar, context menu, toolbar, breadcrumb, tree view, accordion, dialog and alert dialog, drawer, popover, tooltip, toast, command palette, data grid, pagination and infinite scroll, carousel, progress and skeleton, empty states, drag and drop): anatomy, states, keyboard maps, WAI-ARIA APG roles, focus rules, pointer, WPF/WinUI/UIA and shadcn/Radix/Base UI equivalents, Roblox notes and common bugs."
use-when: ["building tabs, menus, dialogs, drawers, popovers, tooltips or toasts", "building a sortable, selectable or virtualised table", "adding a command palette or drag and drop", "an overlay traps focus wrongly or loses it on close", "mapping an overlay or data component between web and WPF/WinUI"]
stack: [html, aria, react, shadcn, radix, base-ui, cmdk, tanstack, wpf, winui, xaml, uia, luau, roblox]
level: intermediate
---

# UI Component Behaviour Specs — Navigation, Overlays and Data

> [!summary] TL;DR
> - Overlays have three focus rules: **move focus in** when it opens (modal dialog, menu, drawer), **trap** only if modal, **return focus** to the opener on close. Tooltips and toasts never take focus.
> - Escape closes the innermost overlay only. One Escape = one layer.
> - Composite widgets (tabs, menubar, toolbar, tree, grid, listbox) are one Tab stop with arrow keys inside, using roving `tabindex` or `aria-activedescendant`.
> - Tabs switch views in place; navigation to another page is links (`<nav>`), not `role="tab"`. Menus are for commands, not site navigation.
> - Use a plain `<table>` for read-only data; `role="grid"` only when cells are interactive. Sorting = a button inside the header + `aria-sort` on the header.
> - Prefer "Load more" over infinite scroll; pause carousels on hover/focus and give a stop button; toasts are for non-critical news (Fluent: 7s, Radix default 5s) and must be reachable (Radix F8).

## Use this note when
- You're building any of the 19 components listed in the summary, or reviewing an AI-built one.
- Focus gets lost after closing a dialog, Escape closes two things, or a table is unusable with a screen reader.

Read instead:
- Form controls (buttons, switches, combobox, sliders, pickers): [[UI Component Behaviour Specs - Inputs and Selection]] — it also has the shared rules for labels, focus rings, target size and the cross-platform equivalents table.
- Visual states: [[Component State Matrix]]. Motion: [[Motion and Micro-interactions]].
- Full screens: [[Screen Blueprints - Common App and Web Screens]].

## How an AI should use this note

- **Open it before building or reviewing navigation, overlays, feedback or data views:** tabs, menus, context menus, toolbars, breadcrumbs, trees, accordions, dialogs, drawers, popovers, tooltips, toasts, command palettes, data grids, pagination, carousels, progress, empty states, drag and drop.
- **Read "Overlay and focus rules (read first)" before any dialog, drawer, popover, menu or palette.** Most overlay bugs are focus bugs: where focus goes on open, whether it is trapped, and where it returns on close.
- **Turn the component section into acceptance criteria:** each keyboard-table row and state is a test, and "Common bugs" are regression tests.
- **Use the Windows/Web/Roblox paragraphs for the platform control** (e.g. WinUI `ContentDialog`, shadcn `Command` on cmdk) instead of guessing.
- **Check ARIA details against the WAI-ARIA APG** in Sources when a role or attribute matters, and the component library's current docs for API names.
- **Cite like this:** "Command palette spec, UI Component Behaviour Specs - Navigation, section 13".

## Contents
- [[#Overlay and focus rules (read first)]]
- [[#1. Tabs]]
- [[#2. Menu, menu button and menubar]]
- [[#3. Context menu]]
- [[#4. Toolbar]]
- [[#5. Breadcrumb]]
- [[#6. Tree view]]
- [[#7. Accordion and disclosure]]
- [[#8. Dialog (modal) and alert dialog]]
- [[#9. Drawer / sheet]]
- [[#10. Popover]]
- [[#11. Tooltip]]
- [[#12. Toast / notification]]
- [[#13. Command palette]]
- [[#14. Data grid and table]]
- [[#15. Pagination and infinite scroll]]
- [[#16. Carousel]]
- [[#17. Progress, spinner and skeleton]]
- [[#18. Empty states]]
- [[#19. Drag and drop]]
- [[#Decision guide]]
- [[#Pitfalls]]

---

## Overlay and focus rules (read first)

| Overlay | Modal? | Focus on open | Trap | Escape | Outside click | Return focus |
|---|---|---|---|---|---|---|
| Dialog | yes | first focusable, or title (`tabindex="-1"`) for long content, or least destructive button | yes | closes | closes (optional; off for forms with data) | opener |
| Alert dialog | yes | least destructive action (usually Cancel) | yes | closes (= Cancel) | does **not** close | opener |
| Drawer / sheet | usually yes | first focusable or title | if modal | closes | closes | opener |
| Menu / dropdown | no (but behaves as a temporary modal list) | first item (or last with Up Arrow) | no; Tab closes it | closes | closes | opener |
| Popover | no | first focusable inside, or stays on trigger for info-only | no | closes | closes | opener |
| Tooltip | no | never | no | hides | n/a | n/a |
| Toast | no | never (hotkey to jump in) | no | dismisses focused toast | n/a | where the user was |
| Command palette | yes (dialog) | search input | yes | closes (or back one page) | closes | opener / previous focus |

Implementation rules:
- **Web:** use `<dialog>.showModal()` or a library (Radix/Base UI) — they give the top layer, `inert` background, focus trap and Escape. If hand-rolling, set `inert` on everything outside, not just `aria-hidden`. APG: `aria-modal="true"` only when the outside is both blocked and visually obscured.
- **Stacking:** keep a stack of open layers; Escape and outside-click act on the top one. Stop propagation once handled.
- **Portals:** render overlays in a portal at the body root so `overflow: hidden` parents don't clip them; manage `z-index` tokens (e.g. dropdown 1000, sticky 1100, overlay 1300, modal 1400, toast 1500, tooltip 1600).
- **Scroll lock:** lock body scroll for modals without layout shift (`scrollbar-gutter: stable` on `html`).
- **WPF:** `Window.ShowDialog()` with `Owner` set (otherwise the dialog can hide behind the main window and the taskbar shows two apps). `Popup` has no focus management — handle it.
- **WinUI:** `ContentDialog` needs `XamlRoot = this.Content.XamlRoot` in desktop apps, and only one ContentDialog can be open at a time per thread (a second `ShowAsync` throws). `Flyout`/`MenuFlyout` light-dismiss automatically and return focus.
- **Roblox:** one modal at a time; when a modal opens, set `GuiService.SelectedObject` to its first button for gamepad, and restore the previous selection on close. Use `GuiButton.Modal = true` on a visible button if the mouse must be freed in first-person.

---

## 1. Tabs

**Purpose.** Switch between peer views inside the same context (Profile / Security / Billing panels; editor document tabs). Not for page navigation (use links in a `<nav>`) or steps in a sequence (use a stepper).

**Anatomy.** Tab list (horizontal or vertical) → tabs (label, optional icon, count badge, close button for document tabs) → selected indicator (underline/pill) → tab panels. Overflow: scroll buttons or "More" menu.

**States.** Tab: default, hover, focus-visible, selected, disabled, with unsaved-changes dot (documents). Panel: loading, empty, error.

**Keyboard (APG Tabs).**
| Key | Action |
|---|---|
| Tab | into the tab list, landing on the **selected** tab; next Tab goes to the panel (or its first focusable) |
| Left / Right Arrow | previous / next tab, wrapping (horizontal) |
| Up / Down Arrow | same, for vertical tab lists (ignored in horizontal so the page can scroll) |
| Home / End | (optional) first / last tab |
| Enter / Space | activate the focused tab (only needed with manual activation) |
| Delete | (optional) close a closable tab; focus moves to the next tab, or previous if last |
| Shift+F10 | open the tab's context menu if it has one |

**Activation.** APG recommends **automatic** activation (arrowing shows the panel) when panels render instantly; use **manual** (arrow moves focus, Enter/Space selects) when a panel load is slow or switching is costly. Radix `Tabs` has `activationMode="automatic" | "manual"`.

**ARIA.** `role="tablist"` (named; `aria-orientation="vertical"` if vertical), `role="tab"` with `aria-selected` and `aria-controls`, `role="tabpanel"` with `aria-labelledby` the tab. Panel gets `tabindex="0"` if it has no focusable content at the start. Tab with a menu: `aria-haspopup="menu"`.

**Focus.** Roving tabindex on tabs. Closing the active document tab selects the neighbour to the right (browser convention), or left if it was last.

**Touch/pointer.** Swipe between panels is optional, never the only way. Scrollable tab strips need visible overflow cues. Middle-click closes document tabs (desktop convention).

**Windows.** WPF `TabControl` (Ctrl+Tab / Ctrl+Shift+Tab cycle tabs; `TabItem`). WinUI `TabView` (document tabs: `TabCloseRequested`, `AddTabButtonClick`, drag to tear out with `CanTearOutTabs` — **unverified** for current SDK), `SelectorBar` (small set of views), `NavigationView PaneDisplayMode="Top"` for app sections; `Pivot` is older. UIA: Selection on the list, SelectionItem on each tab.

**Web.** shadcn `Tabs`, Radix `Tabs` (`orientation`, `activationMode`, `loop`), Base UI `Tabs` (animated indicator). Sync selected tab to the URL (`?tab=security`) for deep links.

**Roblox.** Row of `TextButton`s; selected state via `UIStroke`/colour; map `ButtonL1`/`ButtonR1` (LB/RB) to previous/next tab for gamepad.

**Common bugs.** Tabs used as page links (screen reader expects in-page switch); every tab a Tab stop; unmounting inactive panels loses form input (keep mounted or persist state); selected tab not restored after reload.

---

## 2. Menu, menu button and menubar

**Purpose.** A list of commands or choices that appears on demand ("More actions", File/Edit/View). Not for site navigation — a site nav "dropdown" of links is a disclosure with links, not `role="menu"`.

**Anatomy.** Trigger (menu button or menubar item) → menu panel → items (icon, label, shortcut hint right-aligned, submenu chevron), check items, radio items, separators, group labels, destructive item last.

**States.** Item: default, highlighted (keyboard/hover), disabled (focusable but inert per APG), checked, has-submenu open.

**Keyboard (APG Menu and Menubar + Menu Button).**
| Key | In menubar | In menu |
|---|---|---|
| Tab / Shift+Tab | into/out of menubar; leaving closes all menus | closes menus, moves on (doesn't move within menu) |
| Enter | open submenu, focus first item | activate item and close; or open submenu |
| Space | as Enter | toggle checkbox item / check radio item **without closing**; otherwise as Enter |
| Down Arrow | open submenu, focus first item | next item (optional wrap) |
| Up Arrow | (optional) open submenu, focus last item | previous item |
| Right Arrow | next menubar item | open submenu; if none, close and move to next menubar item |
| Left Arrow | previous menubar item | close submenu, return to parent item |
| Home / End | first / last item (if no wrap) | first / last item |
| Printable char | (optional) jump to item starting with it | same |
| Escape | — | close this menu, focus the opener |

Menu button: Enter, Space or Down Arrow opens with first item focused; Up Arrow (optional) opens with last item focused.

**ARIA.** `role="menubar"` / `role="menu"` (named; menus `aria-labelledby` their opener). Items `menuitem`, `menuitemcheckbox`, `menuitemradio` (`aria-checked`). Parent items `aria-haspopup="menu"` + `aria-expanded`. `role="separator"`. Disabled: `aria-disabled="true"`. Focus via roving `tabindex="-1"` items (first menubar item `0`) or `aria-activedescendant`.

**Focus.** Opening moves focus into the menu; closing returns to the trigger. Activating an item that opens a dialog: the dialog's return target is the original trigger.

**Touch/pointer.** Tap opens; tap item activates. Hover-open submenus need a "safe triangle"/delay (~300ms) so diagonal mouse moves don't close them. On touch, submenus open on tap, never hover.

**Windows.** WPF `Menu`/`MenuItem` (`_File` access keys, `InputGestureText` for shortcut hints, `IsCheckable`), `ContextMenu`. WinUI `MenuBar`/`MenuBarItem`/`MenuFlyoutItem`, `MenuFlyout`, `ToggleMenuFlyoutItem`, `RadioMenuFlyoutItem`, `MenuFlyoutSubItem`, `KeyboardAccelerator` (shows hint text automatically). Alt shows access keys (`AccessKey` property in WinUI). UIA: ExpandCollapse on parents, Invoke/Toggle on items.

**Web.** shadcn `Dropdown Menu`, `Menubar`, `Navigation Menu` (for site nav — links, not menu roles); Radix `Dropdown Menu`, `Menubar`; Base UI `Menu`, `Menubar`, `Navigation Menu`.

**Roblox.** Simple list frame; close on outside input; gamepad B closes; keep it shallow (no submenus on phone).

**Common bugs.** `role="menu"` on site navigation (screen readers switch to application mode and links stop behaving like links); Space closes the menu on checkbox items; focus not returned to the trigger; submenu closes when moving the mouse diagonally; disabled items removed instead of shown disabled (users can't learn they exist).

---

## 3. Context menu

**Purpose.** Right-click (or long-press) shortcuts for the thing under the pointer. Always a **shortcut**: every command must also be reachable elsewhere (toolbar, menu, keyboard), because context menus are hard to discover.

**Anatomy.** Same as a menu, positioned at the pointer (or at the focused element when opened from the keyboard), flipped to stay on screen.

**Keyboard.** Opens with **Shift+F10** or the **Menu (Application) key**, positioned at the focused item. Inside: menu keys (see section 2). Escape closes and returns focus to the item.

**ARIA.** `role="menu"` etc. The target has no special attribute; optionally `aria-haspopup="menu"` (some screen readers then say "has popup" on every row — usually skip).

**Touch/pointer.** Long-press (~500ms) on touch; ensure it doesn't also start text selection or a drag. Right-click on a non-selected row selects it first (Explorer convention), on a selected row keeps the multi-selection.

**Windows.** WPF `ContextMenu` on `FrameworkElement.ContextMenu` (opens with Shift+F10 and the Menu key automatically). WinUI: set `ContextFlyout` on the element — keyboard, mouse, pen and touch (press-and-hold) all handled. For the Windows 11 Explorer context menu itself see [[Windows Shell Extensions and Context Menus Build Guide]].

**Web.** shadcn `Context Menu`, Radix `Context Menu`, Base UI `Context Menu`. The browser `contextmenu` event fires for right-click, Shift+F10 and the Menu key. Don't block the native menu on text fields or links unless you replace their commands (copy, open in new tab).

**Roblox.** `MouseButton2Click`/`InputBegan` with `MouseButton2`; long-press on touch via `TouchLongPress`; on gamepad use a button prompt (e.g. X for options) instead.

**Common bugs.** Only reachable by right-click; menu opens at the pointer's last position when triggered from the keyboard; native browser menu suppressed everywhere.

---

## 4. Toolbar

**Purpose.** A row of frequently used controls for a view (editor formatting, list actions).

**Anatomy.** Container → groups (separators) → buttons, toggle buttons, menu buttons, small selects/spin buttons → overflow "More" menu when narrow.

**Keyboard (APG Toolbar).**
| Key | Action |
|---|---|
| Tab / Shift+Tab | into/out of the toolbar (one Tab stop); first entry → first enabled control; re-entry → (optional) last focused control |
| Left / Right Arrow | previous / next control (wrap optional) |
| Home / End | (optional) first / last control |
| Up / Down | vertical toolbar: as Left/Right. Horizontal: leave for controls that use them (spin button, menu button) |

**ARIA.** `role="toolbar"` with `aria-label` ("Text formatting") or `aria-labelledby`, `aria-orientation="vertical"` if vertical. Toggle items use `aria-pressed`. Disabled controls are usually not focusable, but APG notes keeping them focusable can help discoverability.

**Focus.** Roving tabindex. After using a toolbar command in an editor, return focus to the editor content if that's what the user expects (e.g. Bold).

**Touch/pointer.** Icon buttons ≥ 40px on touch; always provide tooltips (and accessible names) for icon-only buttons.

**Windows.** WPF `ToolBar` in `ToolBarTray` (built-in overflow). WinUI `CommandBar` (`PrimaryCommands`, `SecondaryCommands` in the "..." overflow, `AppBarButton` with `Label` + `Icon`, `AppBarToggleButton`, `DefaultLabelPosition`), `CommandBarFlyout` for selection mini-toolbars. UIA: ToolBar control type.

**Web.** Radix `Toolbar` (roving focus, `Toolbar.ToggleGroup`), Base UI `Toolbar`. shadcn has no Toolbar; use `Button Group` / `Toggle Group` and add `role="toolbar"` + roving focus yourself.

**Common bugs.** Every icon a Tab stop (20 Tab presses to get past); icon buttons without names; overflow menu missing so commands vanish on narrow windows.

---

## 5. Breadcrumb

**Purpose.** Show where the current page sits in a hierarchy and let users go up (Settings › Display › Profiles).

**Anatomy.** `nav` → ordered list → links for ancestors → separators (decorative) → current page (last, not a link or a link with `aria-current`). Long trails collapse the middle into "…" (a menu button).

**Keyboard.** Just links: Tab through, Enter follows.

**ARIA (APG Breadcrumb).** `<nav aria-label="Breadcrumb">`, `<ol>`, last item `aria-current="page"`. Separators via CSS (`::before`) or `aria-hidden="true"` so they aren't read.

**Touch/pointer.** On mobile, show only the parent ("‹ Display") as a back link.

**Windows.** WinUI `BreadcrumbBar` (`ItemsSource`, `ItemClicked`; collapses into an ellipsis flyout automatically). WPF: none; `ItemsControl` of `Hyperlink`s.

**Web.** shadcn `Breadcrumb` (`BreadcrumbList`, `BreadcrumbItem`, `BreadcrumbLink`, `BreadcrumbPage`, `BreadcrumbSeparator`, `BreadcrumbEllipsis`).

**Common bugs.** Breadcrumb used as a history trail (it's hierarchy, not back-history); separators read aloud ("greater than"); current page is a link to itself without `aria-current`.

---

## 6. Tree view

**Purpose.** Navigate and select in a hierarchy (file explorer, settings categories, scene hierarchy).

**Anatomy.** Tree container → nodes (expand chevron, optional checkbox, icon, label, badge) → nested groups → indentation guides.

**States.** Node: collapsed, expanded, leaf, focused, selected, checked/mixed (multi-select with checkboxes), loading children, drag-over (drop target), disabled.

**Keyboard (APG Tree View, vertical).**
| Key | Action |
|---|---|
| Tab into tree | focus the selected node (single) / first selected (multi), else first node |
| Down / Up Arrow | next / previous visible node (no expand/collapse) |
| Right Arrow | closed node: expand (focus stays). Open node: focus first child. Leaf: nothing |
| Left Arrow | open node: collapse. Child: focus parent. Root closed/leaf: nothing |
| Home / End | first / last visible node |
| Enter | default action (open file, toggle expand, or select) |
| Type-ahead | jump to next node starting with typed chars (recommended, especially over 7 roots) |
| * (asterisk) | (optional) expand all siblings |
| Multi-select (recommended model) | Space toggles; Shift+Up/Down move and toggle; Shift+Space range; Ctrl+Shift+Home/End range to ends; Ctrl+A all |

Alternative multi-select model: plain arrows select only the focused node; Ctrl+arrows move without selecting; Ctrl+Space toggles.

**ARIA.** `role="tree"` (named, `aria-multiselectable` if multi), nodes `role="treeitem"`, children inside `role="group"`. `aria-expanded` on parents only (omit on leaves). `aria-selected` (single) or `aria-checked` (multi), not both. Lazy loading/virtualising: `aria-level`, `aria-setsize`, `aria-posinset` on every node. Focus via roving tabindex or `aria-activedescendant`.

**Focus.** Collapsing a parent while a child is focused moves focus to the parent.

**Touch/pointer.** Chevron and row both need ≥ 24px height (40px on touch). Single click selects; double-click or chevron click expands (Explorer convention). Lazy children show a loading row.

**Windows.** WPF `TreeView` (`HierarchicalDataTemplate`; enable `VirtualizingPanel.IsVirtualizing="True"` and `VirtualizationMode="Recycling"` for big trees; no built-in multi-select). WinUI `TreeView` (`SelectionMode="Multiple"` shows tri-state checkboxes, `ItemsSource`, `CanDragItems`, `CanReorderItems`, `Expanding` event for lazy load). UIA: ExpandCollapse + SelectionItem; Tree control type.

**Web.** No shadcn/Radix/Base UI tree. Options: React Aria `Tree`, Headless Tree, or build from the APG example. For a settings sidebar with sections, a simple nav list is better than a tree.

**Roblox.** Explorer-style trees are rare; use nested `Frame`s with `UIListLayout` and indent padding.

**Common bugs.** Each node a Tab stop; `aria-expanded="false"` on leaves (announced as collapsible); virtualised tree without `aria-level`/`setsize` (screen reader says "1 of 12" wrongly); WPF tree with 10k nodes and virtualisation off freezes.

---

## 7. Accordion and disclosure

**Purpose.** Show/hide sections to keep a page short (FAQ, advanced settings, filter groups). A **disclosure** is one show/hide toggle; an **accordion** is a stack of them.

**Anatomy.** Heading → button (title + chevron) → panel. Optional "Expand all" control.

**Keyboard (APG Accordion / Disclosure).**
| Key | Action |
|---|---|
| Enter / Space | expand/collapse the focused header (single-open accordions collapse the other one) |
| Tab / Shift+Tab | through headers and any focusable content in open panels (all in page tab order) |
| Down / Up, Home / End | optional header-to-header movement (only add if you implement it consistently) |

**ARIA.** Button inside a heading of the right level (the button must be the only thing in the heading), `aria-expanded`, `aria-controls` → panel id. If a panel can't be collapsed (single-open with one always open), `aria-disabled="true"` on its open header. Optional `role="region"` + `aria-labelledby` on panels — avoid when many panels can be open (APG suggests roughly more than 6 makes landmark noise).

**Native.** `<details><summary>` works without JS; give several `<details>` the same `name` attribute for an exclusive accordion (supported in current evergreen browsers). Find-in-page (Ctrl+F) can open closed `<details>`; with custom panels use `hidden="until-found"` (Chromium) for the same effect.

**Focus.** Stays on the header button after toggling.

**Touch/pointer.** Whole header row is the target. Animate height with care (`interpolate-size: allow-keywords` or measure) and respect reduced motion.

**Windows.** WPF `Expander` (`IsExpanded`, `ExpandDirection`). WinUI `Expander` (`Header`, `Content`, `ExpandDirection`; the Settings-card style expanders in Windows 11 Settings are built on it — see Community Toolkit `SettingsExpander`). UIA: ExpandCollapse.

**Web.** shadcn `Accordion`, `Collapsible`; Radix `Accordion` (`type="single" | "multiple"`, `collapsible`), `Collapsible`; Base UI `Accordion`, `Collapsible`.

**Roblox.** Toggle `Visible` on the panel and let `UIListLayout` + `AutomaticSize` reflow; tween `Size` for polish.

**Common bugs.** Clickable `div` headers; heading levels skipped; important content (prices, errors) hidden inside collapsed panels; validation errors inside a collapsed panel the user can't see (auto-expand panels containing errors).

---

## 8. Dialog (modal) and alert dialog

**Purpose.** Dialog: a focused task that blocks the page (edit item, settings sub-form). Alert dialog: an urgent message needing a response (confirm delete, unsaved changes).

**Anatomy.** Backdrop (dimmed, e.g. `#0A0D13` at 70% with optional blur) → container → title → description → content → footer buttons (primary right on Windows and web; destructive styled red) → close button (top-right, named "Close").

**States.** Opening (fade/scale 150–200ms), open, submitting (buttons pending), error (inline in dialog), closing. Alert dialog has no close X — use explicit buttons.

**Keyboard (APG Dialog Modal; alert dialog uses the same).**
| Key | Action |
|---|---|
| Tab / Shift+Tab | cycle through focusable elements inside, wrapping |
| Escape | close (alert dialog: equals Cancel) |
| Enter | activates the focused button; in a single-field form dialog, submits |

**Initial focus (APG).** First focusable element by default; a static element at the top (title with `tabindex="-1"`) when content is long; the **least destructive** button for irreversible actions; the most likely action (OK/Continue) for information dialogs.

**Return focus.** To the opener; if it no longer exists (you deleted the row), to a logical place (next row, list heading).

**ARIA.** `role="dialog"` or `role="alertdialog"`, `aria-modal="true"`, `aria-labelledby` → title. Alert dialog **must** have `aria-describedby` → the message. Dialog `aria-describedby` is optional (omit for long structured content).

**Copy (confirm dialogs).** Title states the action as a question ("Delete 3 profiles?"); body says the consequence ("This can't be undone."); buttons use verbs ("Delete profiles" / "Cancel"), never "Yes/No/OK". Offer undo instead of confirm when the action is reversible.

**Touch/pointer.** Full-screen dialog on phones (< 600px). Backdrop tap closes non-critical dialogs only. Don't close a dialog with unsaved input on backdrop tap; ask or ignore.

**Windows.** WPF: `Window` with `ShowDialog()`, `Owner = Application.Current.MainWindow`, `WindowStartupLocation="CenterOwner"`, `IsDefault`/`IsCancel` buttons; `MessageBox` for simple alerts (looks dated; style your own). WinUI `ContentDialog` (`Title`, `PrimaryButtonText`, `SecondaryButtonText`, `CloseButtonText` — Escape and B map to Close, `DefaultButton`, `PrimaryButtonClick` with deferral for async validation; set `XamlRoot`). UIA: Window control type, `IsModal`.

**Web.** shadcn `Dialog` and `Alert Dialog`; Radix `Dialog` (`modal` prop), `Alert Dialog` (no outside-click close; `Cancel` gets focus); Base UI `Dialog`, `Alert Dialog`. Native `<dialog>` with `showModal()` and `closedby="any"` (light dismiss) where supported.

**Roblox.** Full-screen dimmer `Frame` (`BackgroundTransparency` 0.4) under the dialog to absorb clicks; set `GuiService.SelectedObject` to Cancel for destructive prompts; close on gamepad B.

**Common bugs.** Focus left behind the dialog; background still scrollable/clickable; Escape closes a nested popover *and* the dialog; two dialogs stacked (redesign as one with steps); WinUI "Only a single ContentDialog can be open at any time" exception; WPF dialog without `Owner` opening on the wrong monitor.

---

## 9. Drawer / sheet

**Purpose.** A panel that slides from an edge: filters, details, mobile navigation, cart. Side sheet on desktop, bottom sheet on mobile.

**Anatomy.** Backdrop (modal) → panel (edge-attached, 320–480px wide on desktop; bottom sheet up to 90% height) → header (title, close) → scroll body → sticky footer actions. Bottom sheets add a grab handle.

**Keyboard.** Same as modal dialog when modal. Non-modal side panels (inspector) are regions: Tab moves in and out naturally, F6 can cycle panes in desktop apps.

**ARIA.** Modal drawer = `role="dialog"` + `aria-modal="true"` + name. Non-modal panel = `<aside aria-label="Details">` or `role="region"`.

**Focus.** Into the panel on open; back to the trigger on close. Non-modal: don't steal focus on open unless the user asked for it.

**Touch/pointer.** Swipe down (bottom) or toward the edge to close, plus a visible close button (swipe is a path gesture — WCAG 2.5.1 needs a single-pointer alternative). Snap points for bottom sheets (peek, half, full). Prevent scroll chaining (`overscroll-behavior: contain`).

**Windows.** WinUI `NavigationView` (pane), `SplitView` (`DisplayMode="Overlay|Inline|CompactOverlay"`), or a `Popup`/`Grid` column animated with `Translation`. WPF: `Grid` column or `Popup` with a slide animation; there's no built-in drawer.

**Web.** shadcn `Sheet` (side; built on Dialog) and `Drawer` (bottom sheet with drag; historically built on Vaul — check which primitive your shadcn variant uses); Base UI `Drawer`. Radix: use `Dialog` styled as a sheet.

**Roblox.** Side panels for shop/inventory; tween `Position` from off-screen; respect `ScreenGui.ScreenInsets` so content clears the notch and Roblox top bar.

**Common bugs.** Drawer content scrolls the page behind; swipe-only close; focus not trapped in a modal drawer; mobile nav drawer that doesn't close on route change.

---

## 10. Popover

**Purpose.** Non-modal floating content anchored to a trigger: quick settings, a mini form, account switcher, colour picker.

**Anatomy.** Trigger → floating panel (arrow optional) → content → optional close button.

**Keyboard.**
| Key | Action |
|---|---|
| Enter / Space on trigger | toggle open |
| Tab | moves through popover content; tabbing past the end closes it (or continues to next page element) |
| Escape | close, focus trigger |

**ARIA.** Trigger `aria-expanded`, `aria-controls`; `aria-haspopup="dialog"` if it contains interactive content. Panel `role="dialog"` (non-modal, no `aria-modal`) with a name. Pure info popovers can be a region with `aria-describedby`.

**Native web.** The `popover` attribute (`popover="auto"` = light dismiss + only one open; `"manual"` = stays) with `popovertarget` on a button gives top-layer rendering, Escape and light dismiss with no JS. CSS anchor positioning (`anchor-name`, `position-anchor`, `position-try`) handles placement in current Chromium; use Floating UI where unsupported.

**Focus.** Move focus into it only if the user opened it to interact (form). Return to trigger on close.

**Touch/pointer.** Tap trigger toggles; tap outside closes. Never open on hover alone (use a hover card for previews, and make the same info available on click).

**Windows.** WinUI `Flyout` (`ShowAt`, light dismiss, `Placement`), `TeachingTip` (onboarding callouts; light-dismiss option). WPF `Popup` (`StaysOpen="False"` for light dismiss, `PlacementTarget`; no focus management, no Escape — add a `KeyDown` handler).

**Web.** shadcn `Popover`, `Hover Card`; Radix `Popover`, `Hover Card`; Base UI `Popover`, `Preview Card`.

**Common bugs.** Popover clipped by overflow parents; content repositioning on scroll jitters; hover card holding the only copy of important info; popover opens off-screen on small windows (enable flip/shift).

---

## 11. Tooltip

**Purpose.** A short text label or hint for a control, mostly icon buttons. Not for essential info, rich content or anything interactive (use a popover or toggletip).

**Anatomy.** Trigger → bubble (text only, 1–2 lines, max ~250px wide) → optional arrow → optional shortcut hint ("Save  Ctrl+S").

**Behaviour (APG Tooltip, marked work in progress).**
- Appears on hover **and** keyboard focus, after a short delay. Radix default `delayDuration` 700ms, and once one tooltip is shown, neighbours open instantly within `skipDelayDuration` (300ms).
- Hides on Escape, pointer leave, or trigger blur.
- Stays open while the pointer is over the trigger or the tooltip (WCAG 1.4.13: dismissible, hoverable, persistent).
- Never receives focus.

**Keyboard.**
| Key | Action |
|---|---|
| Tab to trigger | show (after delay) |
| Escape | hide (and must not close the surrounding dialog in the same press) |

**ARIA.** Bubble `role="tooltip"`; trigger `aria-describedby` → tooltip id. For icon-only buttons the **name** should be `aria-label` and the tooltip a visual copy (or use the tooltip as the label via `aria-labelledby`), so screen readers don't hear it twice.

**Touch/pointer.** Touch has no hover: tooltips don't appear on tap (or appear on long-press on Windows/Android). So never hide needed info in tooltips. For "?" info icons use a toggletip (button that opens a popover on click).

**Windows.** WPF `ToolTip` / `ToolTipService` (`InitialShowDelay`, `ShowDuration`, `ShowOnDisabled`). WinUI `ToolTipService.ToolTip` (also shown on keyboard focus; `KeyboardAccelerator` adds shortcut text automatically). Tooltips on disabled controls: WPF needs `ToolTipService.ShowOnDisabled="True"`.

**Web.** shadcn `Tooltip` (needs `TooltipProvider`), Radix `Tooltip`, Base UI `Tooltip`. Disabled buttons don't fire pointer events, so wrap them in a `span` trigger or use `aria-disabled` instead of `disabled`.

**Roblox.** Hover labels via `MouseEnter`/`MouseLeave`; on touch and gamepad show the info in a details panel or on `SelectionGained` instead.

**Common bugs.** Tooltip only on hover (no focus); tooltip containing links; native `title` attribute as the only label (not shown on touch/keyboard, inconsistent in screen readers); tooltip covers the thing you're pointing at.

---

## 12. Toast / notification

**Purpose.** Brief, non-blocking feedback: "Profile saved", "Export finished — Open folder". Not for errors the user must fix (inline error), critical warnings (dialog or banner), or anything they must act on before continuing.

**Anatomy.** Container region (corner, consistent) → toast: icon (intent) → title → optional body → optional action (one or two words, a verb: "Undo", "Open") → close button → optional progress bar. Stack with newest at the edge.

**Placement and timing.**
| Source | Guidance |
|---|---|
| Fluent 2 (web) | one consistent corner (usually top- or bottom-right), up to 4 visible, 16px gap; timed toasts dismiss after **7 seconds**, pause on hover; toasts without actions don't take keyboard focus; body under ~60 chars, action label under 36 chars |
| Radix Toast | default `duration` **5000ms**; pauses on hover, focus and window blur; **F8** focuses the toast viewport; swipe right to dismiss; `type="foreground"` (announced immediately) vs `"background"` (announced at next pause); actions need `altText` describing another way to do it |
| WCAG 2.2.1 Timing Adjustable | if a toast holds an action, users must be able to reach it (pause on hover/focus, or keep it until dismissed, or put the action somewhere permanent too) |

Recommended defaults: 5–7s for info, no auto-dismiss for toasts with actions people might need (or copy the action into a notification centre), max 3 visible, dedupe identical toasts.

**Keyboard.**
| Key | Action |
|---|---|
| F8 (or your chosen hotkey) | move focus into the toast region |
| Tab / Shift+Tab | through toast actions |
| Enter / Space | on action or close: run it and dismiss |
| Escape | dismiss focused toast, return focus to where the user was |

**ARIA.** Live region container: `role="status"` / `aria-live="polite"` for info and success, `role="alert"` / `aria-live="assertive"` only for urgent errors (Fluent uses assertive for all non-informational intents — avoid flooding). The region must exist in the DOM **before** messages are inserted or screen readers miss them. WCAG 4.1.3 Status Messages.

**Touch/pointer.** Swipe to dismiss plus a close button. Keep toasts clear of bottom navigation and the on-screen keyboard.

**Windows.** In-app: WinUI `InfoBar` (inline, persistent, severity Informational/Success/Warning/Error — better than a toast for status), `TeachingTip` for tips; a custom toast host for transient messages. WPF: custom overlay or WPF UI `Snackbar`. Out-of-app: Windows App SDK app notifications (`AppNotificationManager`, `AppNotificationBuilder`) for when the app is in the tray; see [[Notifications Settings Logging and System Integration]].

**Web.** shadcn `Toast` (docs point to `sonner`), Radix `Toast`, Base UI `Toast`.

**Roblox.** `StarterGui:SetCore("SendNotification", {Title=..., Text=..., Duration=5})` for simple ones, or a custom queue in a `ScreenGui` with `DisplayOrder` above HUD; avoid covering the top bar and thumbstick areas.

**Common bugs.** Live region created at the same time as the message (not announced); toasts stacking 10 deep from a loop; important errors shown only as a toast that vanishes; action toast disappearing before keyboard users can reach it; toast covering the Save button it reports on.

---

## 13. Command palette

**Purpose.** Keyboard-first search across commands, pages and items (Ctrl+K / Ctrl+Shift+P). Power-user accelerator; every command must still exist in the normal UI. Build blueprint: [[Reusable Feature Blueprints]] section 11.

**Anatomy.** Modal dialog → search input (placeholder "Type a command or search…") → results list grouped (Recent, Commands, Pages, Items) → item (icon, label, matched text highlighted, keywords hidden, shortcut keycaps right) → empty state → loading row → footer hints (↑↓ to move, Enter to run, Esc to close). Optional nested pages (e.g. "Theme ›" opens a sub-list) with a breadcrumb chip in the input.

**States.** Empty query (show recent + suggestions), typing, results, no results ("No results for 'xyz'"), loading async results, error, running a command (spinner on item), nested page.

**Keyboard.**
| Key | Action |
|---|---|
| Ctrl+K (web), Ctrl+Shift+P or a configurable shortcut (desktop) | open; if open, close |
| Typing | filter (fuzzy, ranked; keywords as aliases) |
| Down / Up Arrow | move highlight (optionally loop) |
| Home / End | first / last result (optional) |
| Enter | run highlighted command, close (unless it opens a sub-page) |
| Ctrl+Enter / Shift+Enter | optional secondary action (open in new tab, run without closing) |
| Backspace on empty input | go back one nested page |
| Escape | close (or back one page if nested) |

**ARIA.** Dialog (`role="dialog"`, named "Command palette") containing a combobox input (`aria-controls` → listbox, `aria-activedescendant` → highlighted option, `aria-expanded="true"`) and a `role="listbox"` with groups (`role="group"` + `aria-label`). Live region: "12 results".

**Focus.** Input gets focus on open; DOM focus stays there. On close, focus returns to where it was; if the command navigated, focus the new page's heading.

**Touch/pointer.** Hover highlights (cmdk activates items on pointer enter), click runs. On mobile, open from a search button.

**Windows.** No built-in control: `ContentDialog`/`Popup` + `AutoSuggestBox` or `TextBox` + `ListView`. For extending the system-wide palette see [[Raycast and PowerToys Command Palette Extensions]].

**Web.** shadcn `Command` (built on **cmdk**: `Command`, `Command.Dialog`, `Command.Input`, `Command.List`, `Command.Empty`, `Command.Group heading`, `Command.Item` with `keywords` and `onSelect`, `Command.Separator`, `Command.Loading`; `shouldFilter={false}` for server/virtualised filtering; `loop`). cmdk doesn't register Ctrl+K itself — add the listener.

**Roblox.** Rare in games; admin panels sometimes use a chat-style command bar ([[Admin, Moderation and Reporting Tools]]); check permissions on the server.

**Common bugs.** Ctrl+K hijacked inside text editors where it already means something; results reorder while the user is arrowing (debounce async); commands that need context (selection) shown when they can't run (hide or explain); palette as the only way to reach a feature.

---

## 14. Data grid and table

**Purpose.** Show rows of structured data; sort, filter, select, edit, act on rows. Use a plain **table** for read-only data (links/buttons in cells are fine as normal Tab stops). Use a **grid** (`role="grid"`) only for spreadsheet-like keyboard navigation (editable cells, many actions per row, big datasets).

**Anatomy.** Toolbar (search, filters, column picker, density, export, bulk actions appearing on selection) → header row (select-all checkbox, sortable headers with sort icons, resize handles, column menus) → body rows (selection checkbox, cells, row actions "⋯") → sticky header/first column → footer (row count "1–50 of 1,284", pagination or load more) → empty/no-results/error/loading states.

**States.** Row: default, hover, focused, selected, expanded (detail row), editing, error (failed save), disabled. Header: unsorted, ascending, descending, filtered. Table: loading (skeleton rows), empty, no results for filter, error, partial (some rows failed).

**Keyboard — plain table.** Tab through interactive elements in cells; nothing else needed.

**Keyboard — data grid (APG Grid).**
| Key | Action |
|---|---|
| Arrow keys | move one cell (stop at edges) |
| Page Down / Page Up | move by a page of rows |
| Home / End | first / last cell in row |
| Ctrl+Home / Ctrl+End | first cell of first row / last cell of last row |
| Shift+Space | select row |
| Ctrl+Space | select column |
| Ctrl+A | select all |
| Shift+Arrow | extend selection |
| Enter or F2 | enter the cell (edit, or focus its widget); F2 again or Escape returns to navigation |
| Escape | leave cell editing, may undo the edit |
| Printable char | start editing an editable cell |
| Tab / Shift+Tab | (inside a cell in edit mode) next / previous widget; otherwise leave the grid |

Only one cell in the grid is in the Tab sequence; manage focus with roving tabindex.

**Sorting.** Header text is a `<button>` ("Name"); click/Enter cycles ascending → descending (→ unsorted if you support it). Put `aria-sort="ascending|descending"` on the sorted `th`/`columnheader` only (`none` or absent on others). Announce "Sorted by Name, ascending" via a polite live region. Shift+click for multi-column sort (desktop convention) — show sort order numbers.

**Selection.** Checkbox column; header checkbox tri-state (checked/mixed/unchecked; label "Select all rows"). Shift+click range select. Show "3 selected" with bulk action bar and "Select all 1,284" escalation link. `aria-selected` on rows (grid) or rely on checkbox state (table). Selection survives sorting and paging (key by row id, not index).

**Virtualisation.** Render only visible rows (+ overscan). For accessibility set `aria-rowcount` on the grid (total, or `-1` if unknown) and `aria-rowindex` on each rendered row (1-based, header = 1). Same for columns with `aria-colcount`/`aria-colindex`. Keep row heights stable or measure; preserve focus when the focused row scrolls out (keep it rendered).

**ARIA.** `<table>` semantics or `role="grid"` → `row` → `columnheader`/`rowheader`/`gridcell`. Name with `<caption>` or `aria-label`. `aria-readonly` on non-editable cells in editable grids. Spans: HTML `rowspan`/`colspan` for tables.

**Touch/pointer.** On narrow screens, switch to a card list (each row a card with label/value pairs) instead of horizontal scroll, or pin the first column. Row actions in a "⋯" menu, not swipe-only.

**Windows.** WPF `DataGrid` (`EnableRowVirtualization="True"` default, `EnableColumnVirtualization`, `VirtualizingPanel.VirtualizationMode="Recycling"`; virtualisation breaks if `ScrollViewer.CanContentScroll="False"` or with grouping unless `VirtualizingPanel.IsVirtualizingWhenGrouping="True"`; `CanUserSortColumns`, `SelectionMode="Extended"`, `SelectionUnit="FullRow"`). WinUI: no DataGrid in the core library; Microsoft Learn lists an **experimental TableView** ("editable, sortable, resizable rows and columns") in experimental Windows App SDK releases; otherwise `ListView`/`ItemsView` with a header row, or the older Windows Community Toolkit DataGrid. UIA: Grid + Table patterns (headers exposed via `GetColumnHeaders`).

**Web.** shadcn `Table` (styled HTML table) and `Data Table` (recipe on **TanStack Table**: sorting, filtering, pagination, row selection, column visibility); virtualise with TanStack Virtual. For spreadsheet-grade grids, AG Grid or Glide Data Grid (check licences for paid features).

**Roblox.** Leaderboards and trade logs: `ScrollingFrame` + `UIListLayout`; for long lists recycle row frames instead of creating thousands of instances ([[Performance, Streaming and Mobile]]).

**Common bugs.** `role="grid"` on a read-only table (forces app-mode navigation for no benefit); sort button is the whole `th` with `onClick` but not focusable; `aria-sort` on every header; selection lost after sorting; virtualised list where Ctrl+F can't find off-screen rows (offer the app's own search); column widths jumping as rows load.

---

## 15. Pagination and infinite scroll

**Purpose.** Split long result sets. Pagination for tasks where position matters (admin tables, search results people compare and return to). "Load more" for feeds and galleries. True infinite scroll only for endless browsing feeds — and never above a footer people need.

**Anatomy — pagination.** `nav` → Previous → page numbers with ellipses (1 … 4 5 **6** 7 8 … 42) → Next → optional page size select and "Go to page" field → result range text ("Showing 101–150 of 2,094").

**Anatomy — load more.** List → "Load more results" button (with count "Showing 50 of 284") → loading state on the button → end message ("You've reached the end").

**Keyboard.** Links/buttons, Tab and Enter. After loading more, keep focus on the button (it stays in place) or move to the first new item, and announce "50 more results loaded".

**ARIA.** Pagination: `<nav aria-label="Pagination">`, current page link `aria-current="page"`, Previous/Next with clear names ("Previous page"). GOV.UK pagination component follows this. Infinite feeds: APG **Feed** pattern — `role="feed"` containing `role="article"` items with `aria-posinset`/`aria-setsize` (`-1` if unknown), `aria-busy="true"` while loading; keys Page Down / Page Up move between articles, Ctrl+End / Ctrl+Home move past / before the feed.

**Focus.** Changing page: move focus to the results heading or table caption, and scroll to top of results.

**State and URLs.** Put page/cursor in the URL (`?page=6` or `?cursor=…`) so Back and refresh work. Restore scroll position on Back for load-more lists.

**Windows.** WinUI `PipsPager` (dots, for small sets like onboarding pages), `ListView` incremental loading (`ISupportIncrementalLoading`) for load-on-scroll; WPF: virtualising `ListBox`/`DataGrid` + paged queries.

**Web.** shadcn `Pagination` (`PaginationPrevious`, `PaginationLink isActive`, `PaginationEllipsis`, `PaginationNext`). Data via cursor-based APIs (stable under inserts). TanStack Query `useInfiniteQuery` for load more.

**Common bugs.** Infinite scroll making the footer unreachable; focus lost to the top of the page after "Load more"; offset pagination showing duplicates when new rows arrive (use cursors); page numbers as tiny 16px targets.

---

## 16. Carousel

**Purpose.** Rotate through a small set of peer items in limited space (screenshots, featured items). Low engagement in most studies; prefer a static grid where possible. In game shops a "featured" rotator is common.

**Anatomy.** Region → rotation control (pause/play) → previous / next buttons → slides (each labelled "3 of 5") → optional slide picker (dots or tabs).

**Behaviour (APG Carousel).**
- Previous/next buttons required; slide picker optional.
- Auto-rotation stops when keyboard focus enters the carousel and doesn't restart unless the user presses play; also pauses while hovered.
- Rotation control is the **first** Tab stop in the carousel. Activating prev/next/rotation buttons does not move focus.
- WCAG 2.2.2: anything that moves automatically for more than 5 seconds needs pause/stop.

**Keyboard.** Buttons with Enter/Space. Tabbed carousels (dots as tabs) use the Tabs pattern: arrows between dots.

**ARIA.** Container `role="region"` (or `group`) with `aria-roledescription="carousel"` and a label without the word "carousel" ("Featured skins"). Slides `role="group"` + `aria-roledescription="slide"` + name ("3 of 5"). Rotation button label switches "Stop slide rotation" / "Start slide rotation" (no `aria-pressed`). Optional live region on the slide wrapper: `aria-live="off"` while rotating, `"polite"` when stopped. Tabbed variant: slides `role="tabpanel"`, dots `role="tab"` ("Slide 3").

**Touch/pointer.** Swipe plus visible buttons (WCAG 2.5.7 example lists carousels). Snap with `scroll-snap-type: x mandatory` for CSS-only carousels.

**Windows.** WinUI `FlipView` (+ `PipsPager`). WPF: custom.

**Web.** shadcn `Carousel` (built on Embla; `CarouselPrevious`, `CarouselNext`, `opts={{ loop }}`, plugins for autoplay — wire autoplay pause to focus/hover).

**Roblox.** `UIPageLayout` (built-in paging with `Animated`, `Circular`, `GamepadInputEnabled`, `TouchInputEnabled`, `:Next()`/`:Previous()`).

**Common bugs.** Autoplay that never stops; dots as tiny 8px targets; hidden slides still focusable (set `inert` on off-screen slides); text in slides too long to read before rotation.

---

## 17. Progress, spinner and skeleton

**Purpose.** Show that work is happening and, when possible, how much is left.

| Wait | Show |
|---|---|
| < ~300ms | nothing (avoid flash) |
| ~300ms–2s | spinner or skeleton |
| > 2s, measurable | determinate bar with % or "3 of 12 files" |
| > 10s | determinate bar + time estimate + cancel; let them leave and notify on finish |
| Unknown layout content | skeleton matching final layout |

(Thresholds follow the classic 0.1s / 1s / 10s response-time limits; tune per app.)

**Anatomy.** Bar: label ("Exporting video"), track, fill, value text ("45%"), secondary text ("About 2 minutes left"), cancel button. Ring/spinner: small, inline next to the thing loading. Skeleton: grey blocks shaped like the content (`#15181E` → `#1C1F25` shimmer on dark), no fake text.

**States.** Indeterminate, determinate, paused, error (bar turns red, message + Retry), complete (brief success then replace with content).

**Keyboard.** None for the indicator; Cancel is a normal button.

**ARIA.** `role="progressbar"` with `aria-valuenow`, `aria-valuemin="0"`, `aria-valuemax="100"`, `aria-valuetext` ("45%, about 2 minutes left"), name via `aria-label`/`aria-labelledby`. Indeterminate: omit `aria-valuenow`. Region being loaded: `aria-busy="true"` until done, then announce "Loaded" via a polite live region if the wait was long. Skeleton blocks: `aria-hidden="true"`. Gauges that aren't progress (CPU %, disk space) use `role="meter"` (APG Meter), not progressbar.

**Motion.** Respect reduced motion: replace shimmer with a static block or slow pulse.

**Windows.** WPF `ProgressBar` (`IsIndeterminate`, `Value`). WinUI `ProgressBar` (`IsIndeterminate`, `ShowPaused`, `ShowError`), `ProgressRing` (`IsActive`, `IsIndeterminate`). Taskbar progress: `TaskbarItemInfo.ProgressState` (WPF) / `ITaskbarList3` for long jobs. UIA: RangeValue.

**Web.** shadcn `Progress`, `Skeleton`, `Spinner`; Radix `Progress`; Base UI `Progress`, `Meter`. React `Suspense` fallbacks for skeletons.

**Roblox.** Loading screens via `ReplicatedFirst` + `ContentProvider:PreloadAsync` with a progress bar; spinners with `TweenService` rotation.

**Common bugs.** Spinner flashing for 50ms on fast responses; progress bar that jumps to 90% and sits (fake progress); skeleton that doesn't match the final layout (layout shift, CLS); no cancel for long jobs; screen reader announcing every 1% change (throttle `aria-valuetext` updates or announce at 25% steps).

---

## 18. Empty states

**Purpose.** Explain an empty area and point to the next step. Art direction: [[Illustration and Empty-State Art Direction]].

| Type | Example copy | Primary action |
|---|---|---|
| First use | "No habits yet. Add one and tick it off each day to build a streak." | "Add habit" |
| No results | "No results for 'invoice'. Check the spelling or clear filters." | "Clear filters" |
| Cleared / done | "You're all caught up." | none, or "View archive" |
| Error | "Couldn't load your habits. Check your connection and try again." | "Try again" |
| No permission | "You don't have access to billing. Ask the account owner." | "Request access" |
| Offline | "You're offline. Changes will sync when you reconnect." | none |
| Locked / Pro | "Scheduling is part of Pro." | "See Pro features" (no dark patterns) |

**Anatomy.** Illustration/icon (optional, decorative) → heading (what this area is) → one-line explanation (why it's empty, what it'll show) → one primary action → optional secondary link ("Learn more", "Import").

**States.** Never show an empty state while loading — show skeleton/spinner first; distinguish "empty" from "failed to load".

**ARIA.** Heading in the normal hierarchy; illustration `alt=""`/`aria-hidden`. When a filter produces no results, announce "No results" via a polite live region.

**Windows.** Show a `StackPanel` with icon + text when the collection is empty (bind `Visibility` to `Count == 0`). No built-in empty template in WPF `ItemsControl` (use a `DataTrigger` on `HasItems`).

**Web.** shadcn `Empty` component (`EmptyHeader`, `EmptyMedia`, `EmptyTitle`, `EmptyDescription`, `EmptyContent` — **unverified** sub-part names; check docs).

**Roblox.** Empty inventory: show what to do ("Hatch an egg to get your first pet") and a button that teleports/guides there.

**Common bugs.** Blank white panel; "No data" with no explanation; the same empty state for "no results" and "error"; empty state flashing before data arrives.

---

## 19. Drag and drop

**Purpose.** Reorder items, move items between containers (kanban, inventory slots), drop files, resize/split panes.

**Anatomy.** Drag handle (⋮⋮ grip, or whole item) → drag preview (ghost, slightly raised, 0.9 opacity) → placeholder/gap at the drop position → drop zones (highlight when valid, dimmed/"no" cursor when invalid) → auto-scroll near edges → result announcement.

**States.** Idle, hover on handle (cursor `grab`), pressed (`grabbing`), dragging, over valid target, over invalid target, dropped (settle animation 150–200ms), cancelled (animate back).

**Accessibility requirements.**
- WCAG 2.5.7 Dragging Movements (AA): every drag action must also work with a **single pointer without dragging** — e.g. select an item then press "Move up/down" buttons, or a "Move to…" menu listing columns/slots. Keyboard support alone doesn't satisfy 2.5.7.
- Keyboard: provide a keyboard path too (2.1.1).
- `aria-grabbed` and `aria-dropeffect` are deprecated (ARIA 1.1) — don't use them; use live-region announcements instead.

**Keyboard (common pattern, as in dnd-kit's keyboard sensor and many sortable lists).**
| Key | Action |
|---|---|
| Space / Enter on handle | pick up ("Picked up Profile 3. Position 3 of 8.") |
| Arrow keys | move ("Moved to position 2 of 8.") |
| Space / Enter | drop ("Dropped Profile 3 at position 2.") |
| Escape | cancel, return to original position |

Alternative without modes: "Move up" / "Move down" buttons or Alt+Up/Down on the focused item.

**ARIA.** Handle is a `<button>` with a name ("Reorder Profile 3") and `aria-describedby` pointing to instructions ("Press Space to pick up, arrows to move, Space to drop, Escape to cancel"). Polite live region for announcements. Lists keep `role="list"`/`listitem` semantics.

**Focus.** Keep focus on the moved item after the drop.

**Touch/pointer.** Long-press (≈ 200–300ms) to start drag on touch so scrolling still works; auto-scroll containers near edges; larger drop targets on touch. Use pointer events + `setPointerCapture`; the HTML5 drag-and-drop API doesn't work on most touch browsers and can't style the preview well — fine for file drops from the OS.

**Windows.** WPF: `DragDrop.DoDragDrop(source, data, DragDropEffects.Move)`, `AllowDrop="True"`, `DragOver` (set `e.Effects`), `Drop`; adorner for preview; `ListBox` reorder is manual (GongSolutions.WPF.DragDrop library is common). WinUI: `ListView CanDragItems="True" CanReorderItems="True" AllowDrop="True"` gives reordering with keyboard-free UI; `DragItemsStarting`, `DragOver` (`e.AcceptedOperation`), `Drop`. Provide "Move up/down" commands in the item's context flyout for 2.5.7. UIA: no drag pattern widely used — the commands are the accessible path.

**Web.** dnd-kit (pointer, touch and keyboard sensors, `announcements` and `screenReaderInstructions`, sortable preset) or Pragmatic drag and drop (Atlassian; native DnD based, with accessibility guidance). shadcn has no DnD component.

**Roblox.** `UIDragDetector` for dragging GUI objects; inventory moves should also work by tap-to-select then tap-slot (touch and gamepad). Always validate the move on the server (item ownership, slot rules) — the client drag is just a request ([[Client-Server Architecture and Remote Security]]).

**Common bugs.** Drag-only reorder; drop zones that only appear during drag (no way to discover); page scroll fighting drag on touch; drop index off by one when dragging downward (account for the removed item); file drops onto the page navigating away to the file (call `preventDefault()` on `dragover` and `drop` at the window level).

---

## Decision guide

| If you need… | Use | Not |
|---|---|---|
| Switch views within a page | Tabs | Links styled as tabs, or a menu |
| Site/app navigation | `nav` with links (NavigationView, sidebar) | `role="menu"`, tabs |
| List of commands on demand | Menu button + menu | Select |
| Shortcut commands on an item | Context menu (+ same commands elsewhere) | Context-menu-only actions |
| Row of view commands | Toolbar / CommandBar | Many Tab stops of icons |
| Show/hide extra content | Disclosure / accordion | Tabs, modal |
| Block the page for a task | Modal dialog | Popover |
| Confirm a destructive action | Alert dialog, or better: undo toast | Toast with no undo |
| Quick, light interaction near a control | Popover / Flyout | Modal dialog |
| Label an icon button | Tooltip + accessible name | Tooltip only |
| Non-critical feedback | Toast / InfoBar | Alert dialog |
| Critical error the user must fix | Inline error / banner / dialog | Toast |
| Read-only data | `<table>` | `role="grid"` |
| Editable spreadsheet-like data | Grid (APG) / DataGrid | Plain table with inputs everywhere |
| Long results to compare | Pagination | Infinite scroll |
| Endless browsing feed | Load more / feed pattern | Infinite scroll above a footer |

## Worked example

**Task:** spec a clipboard-history manager's command palette (WPF) from section 13, plus the "copied" toast it shows, as acceptance criteria.

1. **Open/close:** Ctrl+Shift+P (configurable) opens a modal palette; pressing it again or Escape closes it. On open, focus goes to the search box; on close, focus returns to where it was, or to the opened item's heading if the command navigated.
2. **Anatomy:** search box ("Type a command or search…") → grouped results: Recent, Commands (Pause history, Clear history, Paste as plain text), Items (clipboard entries by their first line) → each row has icon, label with matched letters highlighted, and shortcut keycaps on the right → footer hints (↑↓ move, Enter run, Esc close).
3. **Keyboard:** typing filters with fuzzy ranking (scoring from [[Algorithms for App Developers - Search, Text and Diff]] section 1); Up/Down move the highlight; Enter runs and closes; Shift+Enter on an item copies it as plain text without closing; Backspace on an empty box leaves a nested page ("Paste as ›" → plain text, Markdown, HTML).
4. **Rules from "Common bugs":** results do not reorder while the user is arrowing; commands that cannot run now (e.g. "Paste as plain text" with no item selected) are hidden; every command also exists in normal menus; entries the source app marked as excluded from clipboard history (for example copied passwords) are never stored or shown.
5. **WPF build:** a `Popup` or borderless window with a `TextBox` + `ListView`; expose the list as a UIA list with the highlighted item selected, and announce "12 results" politely.
6. **The toast (section 12):** "Copied to clipboard." appears without stealing focus, is announced politely, and stays long enough to read. Clipboard handling itself follows [[Clipboard Managers Build Guide]].
7. **Hand-off:** [[Reusable Feature Blueprints]] section 11 for the build; review with [[UI Review Checklist]].

## Pitfalls
- **Lost focus after closing overlays.** Fix: store `document.activeElement` (or the XAML element) on open, restore on close; if it was removed, focus a sensible neighbour.
- **Escape closes everything.** Fix: layer stack; handle Escape in the top layer and stop propagation.
- **Menus for navigation.** Fix: links in `nav`; use `Navigation Menu` (shadcn/Radix/Base UI) for mega-menus.
- **Toasts as the only error channel.** Fix: inline errors for fixable problems; InfoBar/banner for persistent ones.
- **Grids everywhere.** Fix: `<table>` unless you need cell navigation.
- **Virtualisation without counts.** Fix: `aria-rowcount`/`aria-rowindex` (grids), `aria-setsize`/`aria-posinset` (lists, trees).
- **Drag-only features.** Fix: Move up/down buttons or a "Move to" menu; keyboard pick-up/drop.
- **WinUI ContentDialog without XamlRoot, or two at once.** Fix: set `XamlRoot`; queue dialogs.
- **Roblox modals that ignore gamepad.** Fix: set `GuiService.SelectedObject` on open, B closes, restore selection on close.

## Checklist
- [ ] Every overlay: focus in, trap only if modal, Escape closes top layer, focus returns.
- [ ] Composite widgets are one Tab stop with arrow keys.
- [ ] Tooltips on hover and focus, dismissible, not the only label.
- [ ] Toast region exists before messages; actions reachable (F8 or similar); durations ≥ 5s.
- [ ] Tables: caption/name, sortable headers are buttons, `aria-sort` on one header, selection keyed by id.
- [ ] Loading, empty, no-results and error states all designed and distinct.
- [ ] Drag and drop has single-pointer and keyboard alternatives.
- [ ] Tested with keyboard only, a screen reader, touch, and (Roblox) gamepad.

## FAQ

**Dialog or drawer?**
A dialog for a short, blocking decision or form; a drawer (sheet) for a longer side task where seeing the page behind helps. Both trap focus while modal.

**Tooltip or popover?**
A tooltip only for a short label or hint on hover/focus, never interactive content. Anything with links, buttons or inputs is a popover.

**When should I use a toast?**
For brief confirmation of something that already happened ("Copied"). Never for errors the user must act on or for the only copy of important information.

**Pagination or infinite scroll?**
Pagination (or "Load more") when users need to find their place again or reach the footer; infinite scroll only for casual feeds. Admin tables should paginate.

**Where should focus go when a dialog closes?**
Back to the control that opened it, unless the action removed that control; then to a sensible nearby element. The overlay rules section covers the edge cases.

**Is a command palette enough navigation on its own?**
No. Every command must also be reachable in the normal UI; the palette is an accelerator.

**How do I make drag and drop accessible?**
Always offer a keyboard or menu alternative (Move up/down, "Move to…"), and announce the result. Section 19 has the pattern.

**Skeleton or spinner?**
A skeleton when the layout of the coming content is known and loading takes more than a moment; a spinner for short or unknown-shape waits; a progress bar when progress can be measured.

## Unverified / changes fast
- Radix Tooltip `delayDuration` 700ms / `skipDelayDuration` 300ms defaults are from memory of the Radix docs — **unverified** this session. Radix Toast 5000ms, F8, swipe right, foreground/background **were** checked 2026-11-28.
- Fluent 2 toast guidance (7s, 4 visible, 16px, assertive for non-info intents) checked 2026-11-28; Material 3 snackbar durations could not be confirmed (the M3 site didn't render for fetching) so none are quoted.
- WinUI `TableView` is experimental in Windows App SDK experimental releases (Microsoft Learn, 2026-11-13 page date). `TabView` tear-out property name **unverified**.
- shadcn Drawer's underlying primitive (Vaul vs Base UI Drawer) varies by the chosen primitive library; check the component page.
- shadcn `Empty` sub-component names — **unverified**.
- dnd-kit and Pragmatic drag and drop APIs change between majors; check current docs.
- Native `<dialog closedby>`, exclusive `<details name>`, CSS anchor positioning and `hidden="until-found"` support differs by browser; check Baseline status before relying on them.

## Sources
- WAI-ARIA APG Tabs — https://www.w3.org/WAI/ARIA/apg/patterns/tabs/ (keys, automatic vs manual activation, Delete). Checked 2026-11.
- APG Menu and Menubar — https://www.w3.org/WAI/ARIA/apg/patterns/menubar/ and Menu Button — https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/ (full key map, item roles, focus methods). Checked 2026-11.
- APG Toolbar — https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/ (one Tab stop, re-entry, disabled focusability). Checked 2026-11.
- APG Breadcrumb — https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/ (nav label, `aria-current`).
- APG Tree View — https://www.w3.org/WAI/ARIA/apg/patterns/treeview/ (keys, two multi-select models, lazy-load properties). Checked 2026-11.
- APG Accordion — https://www.w3.org/WAI/ARIA/apg/patterns/accordion/ and Disclosure — https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/ (heading + button, region threshold ~6). Checked 2026-11.
- APG Dialog (Modal) — https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/ (initial and return focus rules, `aria-modal`). Checked 2026-11.
- APG Alert and Message Dialogs — https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/ (`aria-describedby` required). Checked 2026-11.
- APG Tooltip — https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/ (work in progress; Escape; hover persistence). Checked 2026-11.
- APG Grid — https://www.w3.org/WAI/ARIA/apg/patterns/grid/ (data grid keys, editing keys, `aria-rowcount`/`aria-rowindex`, `aria-sort`). Checked 2026-11.
- APG Carousel — https://www.w3.org/WAI/ARIA/apg/patterns/carousel/ (rotation control first, pause on focus/hover, roledescription). Checked 2026-11.
- APG Feed — https://www.w3.org/WAI/ARIA/apg/patterns/feed/ and Meter — https://www.w3.org/WAI/ARIA/apg/patterns/meter/ (pattern list confirmed 2026-11; details from APG knowledge).
- WCAG 2.2 Understanding 2.5.7 Dragging Movements — https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html (sortable, kanban, carousel examples; keyboard not sufficient). Checked 2026-11.
- Radix Toast — https://www.radix-ui.com/primitives/docs/components/toast (5000ms, F8, swipe, foreground/background, `altText`). Checked 2026-11.
- Fluent 2 Toast usage — https://fluent2.microsoft.design/components/web/react/core/toast/usage (placement, 7s, 4 max, copy lengths, assertive intents). Checked 2026-11.
- cmdk README — https://github.com/pacocoursey/cmdk (components, `shouldFilter`, `keywords`, `loop`, no built-in ⌘K). Checked 2026-11.
- Microsoft Learn, Windows controls and patterns — https://learn.microsoft.com/en-us/windows/apps/design/controls/ (BreadcrumbBar, CommandBar, TabView, SelectorBar, InfoBar, TeachingTip, PipsPager, FlipView, experimental TableView). Checked 2026-11.
- shadcn/ui components — https://ui.shadcn.com/docs/components (Sheet, Drawer, Command, Data Table, Pagination, Empty, Spinner, Carousel…). Checked 2026-11.
- Base UI — https://base-ui.com/react/overview/quick-start (Drawer, Toast, Menubar, Navigation Menu, Preview Card, Meter, Toolbar). Checked 2026-11.
- Roblox `GuiService` — https://create.roblox.com/docs/reference/engine/classes/GuiService (`SelectedObject`, `Select()`). Checked 2026-11.

## Related
- [[UI Component Behaviour Specs - Inputs and Selection]] — shared rules and form controls
- [[Screen Blueprints - Common App and Web Screens]]
- [[Component State Matrix]]
- [[Motion and Micro-interactions]]
- [[Accessibility Checklist]] and [[Web Accessibility WCAG 2.2 AA]]
- [[Accessibility for Desktop Apps]]
- [[App Layout Patterns - Dashboards, Settings and Tray Popups]]
- [[Cookbook - WPF and WinUI UI Recipes]] and [[Cookbook - React and Frontend Recipes]]
- [[Reusable Feature Blueprints]] — command palette, what's new dialog
- [[Data Visualisation and Chart Design]]
- [[UI Development]] — Roblox UI engineering
