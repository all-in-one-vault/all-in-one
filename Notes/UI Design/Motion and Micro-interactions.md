---
created: 2026-11-27
updated: 2026-12-01
tags: [ui, motion]
source: claude-chat
cssclasses: [sec-uidesign]
type: reference
summary: "Exact motion specs: NN/g durations, the full Material 3 duration/easing/spring token set, Windows 11 Fluent curves (167/250/333 ms), Tailwind and SwiftUI equivalents, recipes for 15 common micro-interactions, choreography rules, reduced-motion handling and code for CSS, WPF, WinUI and Roblox."
use-when: ["adding animation to buttons, toggles, menus, sheets, toasts or page transitions", "choosing durations and easing curves", "making motion match Windows 11, Material or iOS", "implementing reduced motion"]
stack: [css, wpf, winui, xaml, swiftui, compose, luau]
level: intermediate
verified: 2026-11-27
---

# Motion and Micro-interactions

Durations, easing curves, springs and reduced-motion handling for UI animation. For game-specific "juice" (shake, hit-stop, particles) see [[Game Feel and Juice]]. States that trigger these animations are in [[Component State Matrix]].

> [!summary] TL;DR
> - **Durations:** ~100 ms feedback, 150–200 ms small changes, 200–300 ms modals/sheets, ≤ 400 ms for big moves; > 500 ms feels slow. **Exits ≈ 20–30 % faster than entrances.**
> - **Easing:** ease-out (decelerate) to enter, ease-in (accelerate) to exit, standard ease-in-out to move on screen, **never linear for movement**.
> - **Material 3:** standard `cubic-bezier(0.2, 0, 0, 1)`, emphasized decelerate `cubic-bezier(0.05, 0.7, 0.1, 1)`, emphasized accelerate `cubic-bezier(0.3, 0, 0.8, 0.15)`; 16 duration tokens from 50 to 1000 ms; springs default spatial damping 0.9 / stiffness 700.
> - **Windows 11:** entrance `cubic-bezier(0, 0, 0, 1)` at 167/250/333 ms, point-to-point `cubic-bezier(0.55, 0.55, 0, 1)`, exits 167 ms, fades 83 ms linear.
> - Animate **transform and opacity** only; honour **reduce motion** by swapping movement for fades, not by removing feedback.

## Use this note when
- You're animating anything in an app or game menu and want numbers, not vibes.
- You want your motion to feel native to Windows, Android or iOS.
- Read instead: [[Game Feel and Juice]] for gameplay feedback, [[Accessibility Checklist]] for vestibular and flashing rules.

## What motion is for

1. **Feedback:** confirm an input was received (press, toggle, success).
2. **Orientation:** show where something came from or went (a sheet slides up from a button, a card expands into a page).
3. **Hierarchy and attention:** draw the eye to what changed.
4. **Continuity:** connect states so the user never loses their place.
5. **Personality:** brand feel. This is the least important purpose and should never block the user.

## Duration (NN/g, with platform tokens)

| Animation | Duration | M3 token | Windows |
|---|---|---|---|
| Simple feedback (toggle, checkbox, button press) | **about 100 ms** | Short2 (100) | 83 ms fade |
| Small UI changes (tooltip, dropdown, fade) | 150–200 ms | Short3–Short4 | 167 ms |
| Larger changes (modal, sheet, page transition) | **200–300 ms** | Medium1–Medium2 | 250 ms |
| Big moves across large screens | up to about 400 ms | Medium4 | 333 ms |
| Ceiling | about **500 ms** feels sluggish | Long2 | — |
| Decorative / celebration | 500–1000 ms, skippable | Long–ExtraLong | — |

- **Entering is slightly slower than exiting.** Example: a popup appears in about 300 ms and disappears in 200–250 ms.
- Animations you see often should be shorter and subtler. Animations that are too long are a much more common mistake than ones that are too short.
- Keep the overall response under the Doherty threshold of about 400 ms (see [[Laws of UX]]).
- **Scale duration with distance/size:** a 40 px tooltip moves in 150 ms; a full-screen sheet in 300 ms. On large desktop screens, durations can be ~20 % longer than on phones; on watches ~30 % shorter (Material guidance, unverified exact percentages).

### Material 3 duration tokens (all 16)

| Token | ms | Token | ms |
|---|---|---|---|
| Short1 | 50 | Long1 | 450 |
| Short2 | 100 | Long2 | 500 |
| Short3 | 150 | Long3 | 550 |
| Short4 | 200 | Long4 | 600 |
| Medium1 | 250 | ExtraLong1 | 700 |
| Medium2 | 300 | ExtraLong2 | 800 |
| Medium3 | 350 | ExtraLong3 | 900 |
| Medium4 | 400 | ExtraLong4 | 1000 |

(Confirmed from the Material Components for Android motion docs, 2026-11.)

## Easing

- **Never linear** for UI movement, which looks mechanical. Linear is fine for opacity loops, spinners, progress bars and colour fades under ~100 ms.
- **Ease-out (decelerate)** is the default for things entering or responding.
- **Ease-in (accelerate)** is for things leaving the screen.
- **Ease-in-out** is for things moving from one on-screen spot to another.

### Material 3 easing tokens

| Token | Curve | Use |
|---|---|---|
| Standard | `cubic-bezier(0.2, 0, 0, 1)` | Utility motion that starts and ends on screen |
| Standard decelerate | `cubic-bezier(0, 0, 0, 1)` | Small elements entering |
| Standard accelerate | `cubic-bezier(0.3, 0, 1, 1)` | Small elements exiting |
| Emphasized | path `M 0,0 C 0.05,0 0.133333,0.06 0.166666,0.4 C 0.208333,0.82 0.25,1 1,1` | Hero transitions (needs a path or `linear()` approximation in CSS) |
| Emphasized decelerate | `cubic-bezier(0.05, 0.7, 0.1, 1)` | Elements entering |
| Emphasized accelerate | `cubic-bezier(0.3, 0, 0.8, 0.15)` | Elements exiting |
| Linear | `cubic-bezier(0, 0, 1, 1)` | Colour/opacity only |

Pairing guide (M3): emphasized decelerate + Medium4/Long2 for entering screens; emphasized accelerate + Short4/Medium1 for exits; standard + Medium2 for on-screen moves.

### Windows 11 / Fluent motion

| Purpose | Curve | Timing |
|---|---|---|
| Direct entrance ("fast in") | `cubic-bezier(0, 0, 0, 1)` | 167, 250, 333 ms (position, scale, rotation) |
| Existing elements, point to point | `cubic-bezier(0.55, 0.55, 0, 1)` | 167, 250, 333 ms |
| Direct exit ("fast out") | `cubic-bezier(0, 0, 0, 1)` | 167 ms — **always combine with fade out** |
| Gentle exit ("soft out") | `cubic-bezier(1, 0, 1, 1)` | 167 ms |
| Bare minimum fade | linear | 83 ms (opacity) |
| Strong entrance ("elastic in", 3 keyframes) | `(0.85,0,0,1)` 167 ms → `(0.85,0,0.75,1)` 167 ms → `(0.85,0,0,1)` 333 ms | position, scale |

Windows principles: connected, consistent (same entry point = same motion), responsive, delightful but brief, resourceful (use WinUI page transitions, connected animations and `AnimatedIcon` rather than custom motion) (Microsoft Learn, checked 2026-11).

### Other common curves

| Source | Name | Value |
|---|---|---|
| Tailwind v4 default | `ease-in` / `ease-out` / `ease-in-out` | `(0.4,0,1,1)` / `(0,0,0.2,1)` / `(0.4,0,0.2,1)` |
| CSS keywords | `ease` | `(0.25,0.1,0.25,1)` |
| "Quint out" (Roblox `Quint, Out`) | close to M3 emphasized decelerate | `(0.22,1,0.36,1)` |
| "Back out" (playful overshoot) | for game UI pops | `(0.34,1.56,0.64,1)` |

## Springs

**Springs (M3 Expressive, SwiftUI):** physics-based motion that responds to gesture velocity and can be interrupted naturally. M3 Expressive splits spring tokens into **spatial** (position and size, which can overshoot) and **effects** (colour and opacity, no overshoot), each fast/default/slow. Use springs for direct manipulation (drag, swipe, flick) and avoid bouncy overshoot on colour or opacity.

| M3 spring token | Damping ratio | Stiffness |
|---|---|---|
| Fast spatial | 0.9 | 1400 |
| Default spatial | 0.9 | 700 |
| Slow spatial | 0.9 | 300 |
| Fast effects | 1.0 | 3800 |
| Default effects | 1.0 | 1600 |
| Slow effects | 1.0 | 800 |

(Material Components for Android 1.13+, confirmed 2026-11. Damping 1.0 = no overshoot.)

**SwiftUI presets:** `.smooth` (no bounce), `.snappy` (small bounce), `.bouncy` (more bounce), each with a default perceptual duration of about 0.5 s; `.spring(duration:bounce:)` for custom (values from memory, **unverified** for iOS 27).

**CSS springs:** use `linear()` with sampled points to approximate a spring (supported in current Chromium, Firefox and Safari; check older WebViews).

## Choreography

- **One thing leads.** The element the user touched moves first; others follow.
- **Stagger** lists by 20–50 ms per item, cap at ~5–7 items (total stagger ≤ ~250 ms), then show the rest together.
- **Shared-element / container transform** for card → detail; **shared axis** (x for tabs/steps, y for nested lists, z for parent/child) for related pages; **fade through** for unrelated destinations (Material transition patterns).
- **Don't animate two different directions at once** (e.g. content sliding left while a header slides down).
- Keep the first frame of feedback under 100 ms even when the full transition is longer.

## Micro-interaction anatomy

Every micro-interaction has the same four parts:

| Part | Question | Example (like button) |
|---|---|---|
| Trigger | What starts it? | Tap |
| Rules | What happens? | Toggle liked state, increment count |
| Feedback | How do users know? | Heart fills, scales 1→1.2→1 in about 150 ms, haptic tick |
| Loops/modes | What about repeats or long-term? | Unlike reverses the motion. Count animates |

### Recipe table (copy these)

| Interaction | Spec |
|---|---|
| Button press | scale 1 → 0.97 in 50–80 ms on press; back in 100–150 ms ease-out (or a light spring) |
| Toggle switch | thumb slides 150–200 ms standard; track colour fade 100 ms |
| Checkbox | check stroke draws 150 ms ease-out; box fill 100 ms |
| Tooltip | delay 400–700 ms on hover (0 on focus); fade + 4 px slide 150 ms; hide 100 ms |
| Dropdown / menu | scale 0.95→1 + fade, origin at the trigger, 150–200 ms emphasized decelerate; close 100–150 ms |
| Modal dialog | scrim fade 200 ms; dialog scale 0.96→1 + fade 200–250 ms; close 150–200 ms |
| Bottom sheet / side drawer | slide from edge 250–300 ms emphasized decelerate; close 200 ms accelerate |
| Tray flyout (Windows) | slide up 8–16 px + fade, 250 ms `cubic-bezier(0,0,0,1)`; exit 167 ms + fade |
| Toast | slide in 16–24 px + fade 200 ms; stay 4–6 s (longer with actions); exit 150 ms |
| Tab indicator | slides and resizes to the new tab 200–250 ms standard |
| Page transition | 200–300 ms; Windows: entrance/drill-in page transitions from WinUI |
| List item insert / delete | height + fade 150–200 ms; neighbours shift with standard ease |
| Skeleton shimmer | 1.2–1.5 s linear loop, gradient sweep; static under reduced motion |
| Number count-up (stats, coins) | 300–800 ms ease-out, skippable; tabular numerals so width doesn't jump |
| Success check | circle + check draw 300–400 ms, then hold 1 s |
| Error shake | 300–400 ms, ±4–6 px, 3–4 oscillations; pair with message |
| Progress bar | determinate: ease width changes 200 ms; indeterminate: 1.5–2 s loop |

Good micro-interaction checklist:
- Press state shows within about 100 ms (scale 0.96–0.98, darken or ripple).
- Loading: under about 1 s, show nothing or a subtle spinner. Over 1 s, use a skeleton or progress indicator. For long tasks, show determinate progress plus a way to cancel.
- Optimistic updates where it's safe, rolled back on error with a message.
- Keep easing and duration consistent by using motion tokens (see [[Design Systems and Tokens]]).
- Animate **transform and opacity**, not layout properties, so it stays smooth at 60/120 fps.

## Performance budget

- Frame budget: **16.7 ms at 60 Hz, 8.3 ms at 120 Hz, 6.9 ms at 144 Hz**. Gaming users notice dropped frames on high-refresh monitors.
- Web: animate `transform`, `opacity` (and `filter` sparingly). Avoid animating `width`, `height`, `top`, `left`, `box-shadow` and `backdrop-filter` blur radius. Use `will-change` only during the animation.
- WPF: animate `RenderTransform` (ScaleTransform/TranslateTransform) and `Opacity`, not `Width`/`Margin`. Avoid animating elements that have `DropShadowEffect`/`BlurEffect`.
- WinUI: prefer implicit/Composition animations (`Microsoft.UI.Composition`) which run off the UI thread.
- Roblox: tween `Position`/`Size` on few objects; prefer `UIScale.Scale` for pops; avoid tweening hundreds of frames at once.

## Reduced motion

- Respect the OS setting: CSS `@media (prefers-reduced-motion: reduce)`, SwiftUI `accessibilityReduceMotion`, Android "Remove animations" (animator duration scale 0), Windows "Animation effects" off (`SystemParameters.ClientAreaAnimation` in WPF / `UISettings.AnimationsEnabled` in WinUI). Browser support for the media query has been baseline since January 2020.
- Reduce motion doesn't mean removing all feedback. **Replace** big movement with fades or instant changes. Apple's list:
  - Tighten springs to reduce bounce.
  - Track animations directly to gestures.
  - Avoid animating z-depth changes.
  - Swap x/y/z slides for cross-fades.
  - Don't animate into or out of blurs.
- Reduce automatic, looping and parallax motion. Avoid large zooms and peripheral motion.
- WCAG 2.3.3 (AAA): motion triggered by interaction can be disabled unless essential. WCAG 2.2.2 (A): anything that moves, blinks or scrolls automatically for more than 5 s needs pause/stop/hide. WCAG 2.3.1: nothing flashes more than **3 times per second**.
- Games: offer separate toggles for screen shake, camera bob, motion blur and flashing effects (see [[Game Feel and Juice]]).

Not run — check before use.
```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```
(This is a common "nuclear" reset. Prefer per-component cross-fade replacements where possible.)

## Code

Not run — check before use.
```css
/* Motion tokens + a dialog that enters with emphasized decelerate and exits faster */
:root {
  --dur-short2: 100ms; --dur-short4: 200ms; --dur-medium1: 250ms; --dur-medium2: 300ms;
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
  --ease-emph-decel: cubic-bezier(0.05, 0.7, 0.1, 1);
  --ease-emph-accel: cubic-bezier(0.3, 0, 0.8, 0.15);
  --ease-win-enter: cubic-bezier(0, 0, 0, 1);
}
dialog[open] { animation: dlg-in var(--dur-medium1) var(--ease-emph-decel); }
dialog.closing { animation: dlg-out var(--dur-short4) var(--ease-emph-accel) forwards; }
dialog::backdrop { background: rgb(0 0 0 / 0.5); animation: fade-in var(--dur-short4) linear; }
@keyframes dlg-in  { from { opacity: 0; transform: scale(0.96) translateY(8px); } }
@keyframes dlg-out { to   { opacity: 0; transform: scale(0.98); } }
@keyframes fade-in { from { opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  dialog[open], dialog.closing { animation-name: fade-in; animation-duration: 150ms; }
}
/* Same-document page transition (View Transitions API) */
@view-transition { navigation: auto; }
::view-transition-old(root) { animation: 150ms var(--ease-emph-accel) both fade-out; }
::view-transition-new(root) { animation: 250ms var(--ease-emph-decel) both fade-in; }
@keyframes fade-out { to { opacity: 0; } }
```

Not run — check before use.
```xml
<!-- WPF: tray flyout entrance using the Windows 11 curve (0,0,0,1) as a KeySpline, 250 ms -->
<Window.Resources>
  <Storyboard x:Key="FlyoutIn">
    <DoubleAnimationUsingKeyFrames Storyboard.TargetName="Root" Storyboard.TargetProperty="Opacity">
      <LinearDoubleKeyFrame KeyTime="0:0:0" Value="0"/>
      <LinearDoubleKeyFrame KeyTime="0:0:0.083" Value="1"/>
    </DoubleAnimationUsingKeyFrames>
    <DoubleAnimationUsingKeyFrames Storyboard.TargetName="Slide" Storyboard.TargetProperty="Y">
      <DiscreteDoubleKeyFrame KeyTime="0:0:0" Value="16"/>
      <SplineDoubleKeyFrame KeyTime="0:0:0.25" Value="0" KeySpline="0,0 0,1"/>
    </DoubleAnimationUsingKeyFrames>
  </Storyboard>
</Window.Resources>
<Border x:Name="Root" CornerRadius="8">
  <Border.RenderTransform><TranslateTransform x:Name="Slide"/></Border.RenderTransform>
  <!-- content -->
</Border>
```
WPF `KeySpline` takes the two control points of a cubic bezier (`x1,y1 x2,y2`), so any CSS `cubic-bezier()` value maps directly. Skip the slide (keep the fade) when `SystemParameters.ClientAreaAnimation` is false.

Not run — check before use.
```lua
-- Roblox: motion tokens as TweenInfo; Quint Out ≈ emphasized decelerate, Quad In ≈ accelerate
local TweenService = game:GetService("TweenService")
local Motion = {
	Enter = TweenInfo.new(0.25, Enum.EasingStyle.Quint, Enum.EasingDirection.Out),
	Exit  = TweenInfo.new(0.18, Enum.EasingStyle.Quad, Enum.EasingDirection.In),
	Pop   = TweenInfo.new(0.2, Enum.EasingStyle.Back, Enum.EasingDirection.Out),
}
local function openPanel(frame: Frame, scale: UIScale)
	frame.Visible = true
	scale.Scale = 0.9
	frame.GroupTransparency = 1 -- requires frame to be a CanvasGroup
	TweenService:Create(scale, Motion.Pop, { Scale = 1 }):Play()
	TweenService:Create(frame, Motion.Enter, { GroupTransparency = 0 }):Play()
end
```
(`GroupTransparency` only exists on `CanvasGroup`; for a plain `Frame`, tween `BackgroundTransparency` of each child or skip the fade.)

## Motion token table to paste into a project

One table per app keeps every screen consistent. These names match [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] style (role first, then size).

| Token | Value | Curve | Used for |
|---|---|---|---|
| `motion.instant` | 0 ms | — | Reduced-motion swaps, focus ring appearance |
| `motion.feedback` | 83–100 ms | linear (opacity) / standard | Hover fill, press scale, checkbox fill |
| `motion.small` | 150 ms | `cubic-bezier(0, 0, 0, 1)` | Tooltip, menu open, chip select |
| `motion.medium` | 250 ms | `cubic-bezier(0, 0, 0, 1)` | Flyout, dialog, page enter |
| `motion.large` | 333 ms | `cubic-bezier(0, 0, 0, 1)` | Full-window drill-in, navigation pane expand |
| `motion.exit` | 167 ms | `cubic-bezier(1, 0, 1, 1)` + fade | Anything leaving |
| `motion.move` | 250 ms | `cubic-bezier(0.55, 0.55, 0, 1)` | Reorder, tab indicator, reposition |
| `motion.celebrate` | 600–800 ms | Back out `(0.34, 1.56, 0.64, 1)` | Unlock, purchase success (skippable) |
| `motion.loop` | 1200–1500 ms | linear | Shimmer, indeterminate progress |

Rule of thumb for an AI writing code: if a value isn't in this table, it's probably wrong. Pick the nearest token rather than inventing `0.37s`.

### Hover and press timing on desktop (mouse)
- **Hover in:** 83–100 ms colour/opacity change. Hover must feel instant; a 300 ms hover fade makes an app feel laggy.
- **Hover out:** 100–150 ms (slightly slower so the pointer passing over a list doesn't flicker).
- **Press:** immediate visual (≤ 50 ms) — scale to 0.97–0.98 or darken the fill one surface step. WinUI's default buttons don't scale; they change fill (`ControlFillColorTertiary`), so match that in a Windows app and save scale for game-style or web UI.
- **Release:** return in 100–150 ms ease-out. The click action fires on release (pointer up inside the control), not press.
- **Keyboard focus:** the focus ring appears instantly (no fade). Animating focus makes keyboard users lose track.

### When *not* to animate
- Data that updates often (FPS, temperatures, clock). Animate the **first** appearance, then update in place without tweening, or tween only if the update rate is below ~2 Hz. A tweened FPS counter lies about the current value.
- Values the user is dragging (slider thumb, colour picker). The thumb must track the pointer 1:1 with zero easing; only the *readout* or a preview may follow.
- Errors on every keystroke. Shake once on submit, not on each invalid character (see [[Forms and Validation UX]]).
- Anything inside a game overlay while the game is running — every animated frame in an overlay costs the game time. Keep overlay motion to show/hide only.

## Worked example

**Screen:** an audio-switcher tray flyout (360 × 520 px, bottom-right above the taskbar) — a header with the app name, a list of output devices, a 0–100 % volume slider for the active device, a global on/off toggle, and a toast when a device is switched. Tokens from the galaxy-neon set in [[Design Tokens Starter Kit - CSS, Tailwind and XAML]]: flyout surface `#1C1F25`, border `#23272C`, text `#FAFAFB` / `#B4B7BE`, accent cyan `#03EDF7` with `#0A0D13` text on fills, success lime `#8CF834`.

### Motion spec

| Moment | What moves | Duration | Curve | Reduced motion |
|---|---|---|---|---|
| Flyout opens (tray icon click) | Root translates Y 16 → 0 px, opacity 0 → 1 (opacity done by 83 ms) | 250 ms | `cubic-bezier(0, 0, 0, 1)` | Opacity only, 83 ms |
| Device rows appear | Each row fades + Y 8 → 0 px, staggered 30 ms, first 6 rows only | 167 ms each, total ≤ 330 ms | same | All at once, no translate |
| Flyout closes (focus lost / Esc) | Opacity 1 → 0, Y 0 → 8 px | 167 ms | `cubic-bezier(1, 0, 1, 1)` | Opacity 83 ms |
| Hover a device row | Fill `transparent` → `rgb(255 255 255 / 0.06)` | 83 ms | linear | Same (colour change isn't movement) |
| Press a device row | Fill → `rgb(255 255 255 / 0.04)` | 0 ms | — | Same |
| Select a device | Left 3 × 16 px cyan pill slides to the new row | 250 ms | `cubic-bezier(0.55, 0.55, 0, 1)` | Jump, no slide |
| Global toggle | Thumb slides 20 px; track fill `#23272C` → `#03EDF7` | 167 ms / 100 ms | standard | Thumb jumps; colour still fades |
| Slider drag | Thumb tracks pointer 1:1; percentage readout updates every frame, **no tween** | 0 ms | — | Same |
| Volume applied | Readout label flashes lime `#8CF834` for 600 ms then back to `#B4B7BE` | 100 ms in / 400 ms out | linear | Same (no movement) |
| Toast "Switched to: Headphones" | Slides up 16 px + fade inside flyout bottom | 200 ms in, 4 s hold, 150 ms out | Win enter / exit | Fade only |

Not run — check before use.
```xml
<!-- WinUI 3: tray flyout content with built-in theme transitions (they honour the OS animation setting automatically) -->
<Grid x:Name="FlyoutRoot" Width="360" Height="520" CornerRadius="8"
      Background="#1C1F25" BorderBrush="#23272C" BorderThickness="1" Padding="12">
  <Grid.RowDefinitions>
    <RowDefinition Height="40"/>   <!-- header -->
    <RowDefinition Height="*"/>    <!-- device list -->
    <RowDefinition Height="Auto"/> <!-- slider + toggle -->
  </Grid.RowDefinitions>

  <TextBlock Text="Audio Switch" FontSize="14" FontWeight="SemiBold" Foreground="#FAFAFB" VerticalAlignment="Center"/>

  <ListView x:Name="Devices" Grid.Row="1" SelectionMode="Single">
    <!-- Stagger entrance; reorder uses Reposition (point-to-point curve) -->
    <ListView.ItemContainerTransitions>
      <TransitionCollection>
        <EntranceThemeTransition IsStaggeringEnabled="True" FromVerticalOffset="8"/>
        <RepositionThemeTransition/>
      </TransitionCollection>
    </ListView.ItemContainerTransitions>
  </ListView>

  <StackPanel Grid.Row="2" Spacing="8">
    <Grid ColumnDefinitions="*,48">
      <Slider x:Name="VolumeSlider" Minimum="0" Maximum="100" StepFrequency="1"/>
      <TextBlock x:Name="Readout" Grid.Column="1" Text="{x:Bind VolumeSlider.Value, Mode=OneWay}"
                 FontFeatures="tnum" HorizontalAlignment="Right" VerticalAlignment="Center" Foreground="#B4B7BE"/>
    </Grid>
    <ToggleSwitch Header="Enabled" IsOn="True"/>
  </StackPanel>
</Grid>
```
`FontFeatures` is not a WinUI property — if your WinUI version has no tabular-figures switch, use a monospaced-digit font such as Segoe UI Variable with `Typography.NumeralAlignment="Tabular"` (**unverified** in WinUI 3; it exists in WPF). Delete that attribute if it fails to compile.

Not run — check before use.
```csharp
// WinUI 3: decide whether to run custom (non-theme) animations, and play the open animation with Composition
using Microsoft.UI.Composition;
using Microsoft.UI.Xaml.Hosting;
using System.Numerics;
using Windows.UI.ViewManagement;

bool AnimationsOn() => new UISettings().AnimationsEnabled;

void PlayOpen(UIElement root)
{
    var visual = ElementCompositionPreview.GetElementVisual(root);
    var c = visual.Compositor;
    var enter = c.CreateCubicBezierEasingFunction(new Vector2(0f, 0f), new Vector2(0f, 1f)); // (0,0,0,1)

    var fade = c.CreateScalarKeyFrameAnimation();
    fade.InsertKeyFrame(0f, 0f);
    fade.InsertKeyFrame(1f, 1f, c.CreateLinearEasingFunction());
    fade.Duration = TimeSpan.FromMilliseconds(83);
    visual.StartAnimation("Opacity", fade);

    if (!AnimationsOn()) return; // reduced motion: fade only

    var slide = c.CreateVector3KeyFrameAnimation();
    slide.InsertKeyFrame(0f, new Vector3(0, 16, 0));
    slide.InsertKeyFrame(1f, Vector3.Zero, enter);
    slide.Duration = TimeSpan.FromMilliseconds(250);
    visual.StartAnimation("Offset", slide); // note: Offset may be overwritten by XAML layout; use "Translation" with ElementCompositionPreview.SetIsTranslationEnabled(root, true) if so
}
```

Same flyout in WPF: use the `FlyoutIn` storyboard above (KeySpline `0,0 0,1`, 250 ms) and gate the slide on `SystemParameters.ClientAreaAnimation`.

### Same idea on a landing page (CSS)

A Windows tray tool's landing page hero has a before/after screenshot slider and a "Download for Windows" button.

Not run — check before use.
```css
.cta {
  background: #03EDF7; color: #0A0D13; border-radius: 8px; height: 48px; padding-inline: 24px;
  transition: transform 100ms cubic-bezier(0.2, 0, 0, 1), box-shadow 150ms linear;
}
.cta:hover  { box-shadow: 0 0 0 1px #03EDF7, 0 0 24px rgb(3 237 247 / 0.35); }
.cta:active { transform: scale(0.97); transition-duration: 50ms; }
.cta:focus-visible { outline: 2px solid #FAFAFB; outline-offset: 2px; } /* no transition on focus */

.reveal { opacity: 0; transform: translateY(12px); }
.reveal.in { opacity: 1; transform: none;
  transition: opacity 250ms linear, transform 333ms cubic-bezier(0, 0, 0, 1); }
@media (prefers-reduced-motion: reduce) {
  .reveal { transform: none; }
  .reveal.in { transition: opacity 150ms linear; }
  .cta:active { transform: none; }
}
```
(`box-shadow` transition is acceptable here because it's one element on hover, not a list; see the performance budget above.)

## What great looks like (motion acceptance)

- [ ] **Three durations, two curves** actually used across the product (e.g. 120 / 200 / 300 ms; enter `(0,0,0,1)`, exit `(.4,0,1,1)`), matching [[What Makes a UI Feel Sleek - Patterns and Recipes]] and the token table above.
- [ ] **Every animation has a purpose** from the "What motion is for" list; decorative loops are opt-in or limited to marketing pages.
- [ ] **Interruptible:** opening a menu while it is closing reverses smoothly; rapid clicks never queue animations.
- [ ] **Never blocks input:** the UI accepts the next click during an exit animation.
- [ ] **Reduced motion path tested** (OS setting on): movement replaced by fades, state feedback still visible.
- [ ] **60 fps on the lowest target** and no layout-property animation in lists; checked with the browser Performance panel / WPF Perfview / Roblox MicroProfiler.
- [ ] **Platform-correct feel:** Fluent curves on Windows, springs on iOS/Android, short ease-out on the web, Back/overshoot only in game UI.

## React: Motion (motion.dev) recipes

Not run — check before use (`npm i motion`; import path `motion/react` in current versions).
```tsx
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

const enter = [0, 0, 0, 1] as const;          // cubic-bezier(0,0,0,1)
const exit = [0.4, 0, 1, 1] as const;

export function Popover({ open, children }: { open: boolean; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
          animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.18, ease: enter } }}
          exit={reduce ? { opacity: 0, transition: { duration: 0.1 } } : { opacity: 0, scale: 0.98, transition: { duration: 0.12, ease: exit } }}
          style={{ transformOrigin: "top left" }}
          className="rounded-[10px] border border-line bg-panel p-1 shadow-[0_8px_24px_-4px_rgb(0_0_0/.12)]">
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Sliding tab / nav indicator shared between items
export function Tabs({ items, current, onSelect }: { items: string[]; current: string; onSelect: (s: string) => void }) {
  return (
    <div role="tablist" className="flex gap-1">
      {items.map(t => (
        <button key={t} role="tab" aria-selected={t === current} onClick={() => onSelect(t)}
                className="relative h-8 px-3 text-sm">
          {t === current && (
            <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-md bg-black/5 dark:bg-white/10"
                         transition={{ type: "spring", stiffness: 500, damping: 40 }} />
          )}
          <span className="relative">{t}</span>
        </button>
      ))}
    </div>
  );
}
```

## CSS spring with `linear()` (no JavaScript)

Not run — check before use. The points approximate a lightly damped spring (small overshoot); generate your own with a spring-to-`linear()` tool.
```css
:root {
  --spring-snappy: linear(0, 0.22 7%, 0.6 16%, 0.89 26%, 1.03 35%, 1.06 42%, 1.04 52%, 1.01 64%, 0.995 78%, 1);
}
.sheet { transform: translateY(100%); transition: transform 450ms var(--spring-snappy); }
.sheet[data-open="true"] { transform: translateY(0); }
@media (prefers-reduced-motion: reduce) { .sheet { transition: opacity 150ms linear; transform: none; } }
```

## SwiftUI and Compose recipes

SwiftUI matched-geometry card → detail. Not run — check before use.
```swift
struct Gallery: View {
    @Namespace private var ns
    @State private var selected: Item?
    var body: some View {
        ZStack {
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 140))], spacing: 12) {
                ForEach(items) { item in
                    Thumb(item: item)
                        .matchedGeometryEffect(id: item.id, in: ns, isSource: selected?.id != item.id)
                        .onTapGesture { withAnimation(.snappy(duration: 0.35)) { selected = item } }
                }
            }
            if let item = selected {
                Detail(item: item)
                    .matchedGeometryEffect(id: item.id, in: ns)
                    .onTapGesture { withAnimation(.smooth(duration: 0.3)) { selected = nil } }
            }
        }
    }
}
```

Compose enter/exit with M3 motion scheme values. Not run — check before use.
```kotlin
@Composable
fun Banner(visible: Boolean, text: String) {
    AnimatedVisibility(
        visible = visible,
        enter = fadeIn(tween(100)) + slideInVertically(spring(dampingRatio = 0.9f, stiffness = 700f)) { -it / 4 },
        exit = fadeOut(tween(150, easing = CubicBezierEasing(0.3f, 0f, 0.8f, 0.15f))),
    ) {
        Surface(tonalElevation = 2.dp, shape = RoundedCornerShape(12.dp)) {
            Text(text, Modifier.padding(16.dp))
        }
    }
}
```
Respect the system: Compose animations follow the developer-options animator scale automatically; check `Settings.Global.ANIMATOR_DURATION_SCALE` (0 = animations off) if you run custom frame-by-frame motion.

## Godot and Unity tokens

Godot 4 (`Tween`). Not run — check before use.
```gdscript
# motion.gd — autoload "Motion"
extends Node
const FAST := 0.12
const BASE := 0.2
const SLOW := 0.3
var reduce := false   # bind to your settings menu

func open_panel(panel: Control) -> void:
	panel.show()
	panel.pivot_offset = panel.size / 2
	if reduce:
		panel.modulate.a = 0.0
		create_tween().tween_property(panel, "modulate:a", 1.0, FAST)
		return
	panel.scale = Vector2(0.96, 0.96); panel.modulate.a = 0.0
	var t := create_tween().set_parallel(true).set_trans(Tween.TRANS_QUINT).set_ease(Tween.EASE_OUT)
	t.tween_property(panel, "scale", Vector2.ONE, BASE)
	t.tween_property(panel, "modulate:a", 1.0, FAST)
```
Unity: for uGUI use a small coroutine or a tween library; for UI Toolkit use USS transitions (`transition-property: scale, opacity; transition-duration: 0.2s; transition-timing-function: ease-out-quint;`) and toggle classes — set `Time.timeScale`-independent motion for pause menus (UI Toolkit transitions use real time).

## Second worked example: a SaaS command palette (web, Tailwind + Motion)

| Moment | Motion | Duration / curve | Reduced motion |
|---|---|---|---|
| Ctrl/⌘+K | Scrim fades to `rgb(0 0 0/.4)`; palette scales 0.98 → 1 + fades, origin top-centre, 20 % from top | 150 ms `(0,0,0,1)`; scrim 120 ms linear | Fade 100 ms |
| Typing | Results update **instantly** (no animation on filter) | 0 ms | — |
| Arrow keys | Highlight moves instantly; no sliding highlight in long lists (lag) | 0 ms | — |
| Group headers | Static | — | — |
| Enter on a "navigate" command | Palette closes 100 ms, then the page transition | 100 ms ease-in | Instant close |
| Esc | Palette fades + scale 0.98 | 100 ms `(.4,0,1,1)` | Fade 80 ms |
| Empty results | "No results for 'xyz'" fades in after 150 ms (avoids flashing while typing) | 120 ms | Same |

Rules learned: filtering must never animate (users read as they type); the palette must open within one frame of the shortcut so typing is never lost (focus the input before the animation finishes). Reference screens: command palettes in [[Sleek SaaS and Web App UI References]] and [[Sleek Desktop App UI References]] (Files, Notion Calendar, Flow Launcher).

## Common AI mistakes with motion

| AI tends to… | Fix |
|---|---|
| `transition: all 0.3s ease` everywhere | List properties; 100–200 ms; token curves |
| Fade-in-on-scroll on every section of an app | Only on marketing pages, once, behind reduced-motion |
| Animate list filtering/search results | Instant updates |
| Use 500–800 ms page transitions | 200–300 ms enter, faster exit |
| Bouncy springs on opacity/colour | Effects springs with damping 1.0 or plain fades |
| Animate `height: auto` with JS measuring on every frame | Grid-rows trick (`grid-template-rows: 0fr → 1fr`) or `interpolate-size` where supported, or Motion `layout` |
| Forget exit animations (element just disappears) | `AnimatePresence` / exit classes, shorter than entry |
| Ignore reduced motion | `useReducedMotion` / media query / OS setting checks |

## Pitfalls

| Mistake | Fix |
|---|---|
| 500–800 ms transitions on routine UI | 150–300 ms; exits faster |
| Linear movement | Ease-out to enter, ease-in to exit |
| Same duration for a tooltip and a full-screen sheet | Scale duration with distance |
| Spinner shown for 50 ms responses | Delay spinners 300–500 ms |
| Bouncy overshoot on colour/opacity | Effects springs (damping 1.0) |
| Animating `width`/`height`/`box-shadow` | Transform/opacity; animate a pseudo-element's opacity for shadow changes |
| Reduce motion = no feedback at all | Cross-fades and instant state changes |
| Stagger of 100 ms × 20 items | 20–50 ms, cap 5–7 items |
| Custom animations that fight the platform | Use WinUI/Material/SwiftUI built-in transitions first |

## Checklist
- [ ] Every animation uses a duration and easing token.
- [ ] Feedback visible in < 100 ms; transitions 150–400 ms; exits faster than entrances.
- [ ] Only transform/opacity animated in hot paths; smooth at 60 and 120/144 Hz.
- [ ] Reduced motion swaps movement for fades; looping motion can be paused.
- [ ] Nothing flashes > 3 times per second.

## FAQ

**What's the single safest default if I don't know what to pick?**
250 ms with `cubic-bezier(0, 0, 0, 1)` for things entering, 167 ms with a fade for things leaving, 100 ms for hover/press. That matches Windows 11 and is close to Material's emphasized decelerate.

**Should my Windows app use Material curves or Fluent curves?**
Fluent (`(0,0,0,1)` and `(0.55,0.55,0,1)`, 167/250/333 ms) so it feels native next to Settings and File Explorer. Use the built-in WinUI theme transitions first; they already use these curves. See [[Platform Design Languages]].

**Does reduced motion mean I turn off all animation?**
No. Replace movement (slides, zooms, parallax, bounces) with short fades or instant changes, and keep colour/state feedback. Users still need to see that a press registered.

**How do I check reduced motion in each stack?**
CSS `prefers-reduced-motion: reduce`; WPF `SystemParameters.ClientAreaAnimation`; WinUI `UISettings.AnimationsEnabled`; SwiftUI `accessibilityReduceMotion`; Android animator duration scale. Roblox has `GuiService.ReducedMotionEnabled` (**unverified** name and availability — check the Creator Docs before relying on it; otherwise offer an in-game toggle).

**Springs or bezier curves?**
Springs for things the user drags or flicks (sheets, cards, carousels) because they keep the gesture's velocity and can be interrupted. Bezier curves with fixed durations for everything triggered by a click, which is most desktop UI.

**Why does my animation stutter on a 144 Hz monitor?**
Usually you're animating layout (`Width`, `Margin`, `height`, `top`) or something with a blur/shadow effect, which forces layout or re-rasterising each frame. Switch to transform/opacity and test with the frame budgets in the performance section.

**How long should a toast stay?**
4–6 s for plain text, longer (or until dismissed) when it has an action like Undo; pause the timer while hovered or focused. Behaviour details are in [[UI Component Behaviour Specs - Navigation, Overlays and Data]].

**Should I stagger list items every time a list loads?**
Only on first appearance of a screen, cap at 5–7 items and 20–50 ms each. Never stagger on filter or search updates; results should appear instantly.

**How do I convert a CSS `cubic-bezier()` to WPF or Roblox?**
WPF `KeySpline="x1,y1 x2,y2"` takes the same four numbers. Roblox `TweenInfo` only has named styles, so pick the closest: Quint/Quart Out ≈ decelerate, Quad In ≈ accelerate, Back Out = overshoot.
**How do I animate an accordion's height without layout jank?**
Use `display: grid; grid-template-rows: 0fr` → `1fr` with an inner `overflow: hidden` wrapper and a 200 ms transition, or Motion's `layout`/`height: "auto"` support. Keep it under 250 ms and skip it under reduced motion.

**Should a Discord bot "animate" anything?**
Only via message edits (progress bars in text, updated counts) — keep edits ≤ 1 per few seconds to stay within rate limits, and avoid animated GIFs for routine replies.

**What timing makes a UI feel "sleek"?**
Hover 100–150 ms, menus 150–200 ms, dialogs 200–250 ms, page-level ≤ 350 ms, exits faster, all decelerating — see [[What Makes a UI Feel Sleek - Patterns and Recipes]].

## Unverified / changes fast
- SwiftUI spring preset values for iOS 27.
- Material's percentage adjustments for large screens and watches.
- M3 Expressive is moving components from duration+easing tokens to springs; which components use which varies by library version.
- Roblox `GuiService.ReducedMotionEnabled` and WinUI tabular-figures property in the worked example.
- Motion (motion.dev) package import path (`motion/react`) and API names; check current docs.
- `interpolate-size: allow-keywords` browser support (Chromium first; **check** others).
- `linear()` spring point list above is an approximation, not generated from exact spring physics.

## Real-world references
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — show/hide timing for tooltips, toasts, dialogs, drawers and popovers, with WAI-ARIA focus rules.
- [[UI Component Behaviour Specs - Inputs and Selection]] — press, toggle and slider behaviour the motion must not break (e.g. thumb tracks 1:1).
- [[Screen Blueprints - Common App and Web Screens]] — the tray flyout and dialog blueprints this note's worked example animates.
- [[Desktop and Tray App UI References]] — how Windows 11, PowerToys and Raycast flyouts look and move.
- WinUI Gallery (Motion pages: connected animation, theme transitions, implicit animations, easing functions): https://github.com/microsoft/WinUI-Gallery
- Fluent 2 design system (motion guidance across Fluent platforms): https://fluent2.microsoft.design/
- Material 3 – Motion: https://m3.material.io/styles/motion/overview
- Apple HIG – Motion: https://developer.apple.com/design/human-interface-guidelines/motion
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] — the timing table this note agrees with (hover 100–150 ms, menus 150–200 ms, dialogs 200–250 ms, Windows 167/250/333 ms).
- [[Sleek SaaS and Web App UI References]] — command palettes, menus and nav indicators in Linear, Vercel, Raycast-style products.
- [[Sleek Mobile App UI References]] — spring-heavy mobile apps (Flighty, Opal) and Liquid Glass motion.
- [[Sleek Game and Roblox UI References]] — menu transitions in stylish game UIs (Persona 5 Royal, Metaphor).

## Sources
- NN/g – Executing UX Animations: Duration and Motion Characteristics: https://www.nngroup.com/articles/animation-duration/
- Material Components for Android – Motion theming (16 durations, 7 easings, 6 springs; confirmed 2026-11): https://github.com/material-components/material-components-android/blob/master/docs/theming/Motion.md
- Flutter API – Easing class (M3 curves): https://api.flutter.dev/flutter/material/Easing-class.html
- Android Developers – Wear OS M3 Expressive (motion and springs): https://developer.android.com/design/ui/wear/guides/get-started/apply
- Microsoft Learn – Motion in Windows (curves and timings; confirmed 2026-11): https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/motion
- Microsoft Learn – Page transitions: https://learn.microsoft.com/en-us/windows/apps/develop/motion/page-transitions
- Tailwind CSS – Theme variables (default easings; checked 2026-11): https://tailwindcss.com/docs/theme
- Apple HIG – Accessibility (reduce motion practices): https://developer.apple.com/design/human-interface-guidelines/accessibility
- Apple HIG – Motion: https://developer.apple.com/design/human-interface-guidelines/motion
- MDN – prefers-reduced-motion: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion
- MDN – linear() easing function: https://developer.mozilla.org/en-US/docs/Web/CSS/easing-function/linear
- MDN – View Transition API: https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API
- Laws of UX – Doherty Threshold: https://lawsofux.com/
- Motion (formerly Framer Motion) – documentation: https://motion.dev/docs
- Apple Developer – matchedGeometryEffect: https://developer.apple.com/documentation/swiftui/view/matchedgeometryeffect(id:in:properties:anchor:issource:)
- Android Developers – Animation in Compose (AnimatedVisibility, spring): https://developer.android.com/develop/ui/compose/animation/introduction
- Godot – Tween class: https://docs.godotengine.org/en/stable/classes/class_tween.html
- Unity – USS transitions: https://docs.unity3d.com/Manual/UIE-Transitions.html

## Related
- [[Component State Matrix]] · [[Game Feel and Juice]] · [[Accessibility Checklist]]
- [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] · [[Design Systems and Tokens]]
- [[Modern Windows Look and Fluent Design]] · [[Platform Design Languages]]
- [[Delight and Polish Details]] · [[UI Design MOC]]
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] · [[Sleek SaaS and Web App UI References]] · [[Sleek Mobile App UI References]]
