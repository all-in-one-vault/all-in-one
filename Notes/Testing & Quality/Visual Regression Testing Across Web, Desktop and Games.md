---
created: 2026-12-01
updated: 2026-12-01
tags: [testing, visual-regression, screenshots, playwright, storybook, golden-tests, godot, unity, wpf, flutter]
source: claude-chat
cssclasses: [sec-testing]
type: guide
summary: "How to catch unintended UI changes with screenshot (visual regression) tests on the web (Playwright toHaveScreenshot, Storybook + Chromatic/Argos, BackstopJS), desktop (WPF/WinUI with Verify image comparers, Electron/Tauri via Playwright), mobile (Flutter goldens, Compose Roborazzi/Paparazzi, iOS SnapshotTesting) and games (Godot viewport captures, Unity Graphics Test Framework), with determinism rules, thresholds, baseline storage, review workflow and agent evidence."
use-when: ["adding screenshot tests to a website, design system or SaaS dashboard", "stopping CSS or theme changes from silently breaking other screens", "setting up golden tests for a Flutter, Compose or SwiftUI app", "capturing and comparing game menus or HUDs in CI", "making screenshot tests stable across machines and CI", "deciding between Playwright snapshots, Chromatic, Argos and Percy"]
stack: [typescript, playwright, storybook, csharp, verify, wpf, flutter, kotlin, swift, godot, unity]
level: intermediate
verified: 2026-12-01
---

# Visual Regression Testing Across Web, Desktop and Games

Visual regression testing takes screenshots of known UI states, compares them pixel by pixel with approved baselines, and fails when they differ beyond a threshold. It catches the bugs that unit tests and accessibility scans miss: a global CSS change that breaks the pricing table, a theme token that makes disabled buttons invisible, a font fallback on Linux, a HUD that overlaps at 1280×720. It is also the cheapest way for an AI agent to *show* that a UI change did what it claimed.

> [!summary] TL;DR
> - **Snapshot small, stable states, not whole flows.** Components (Storybook stories), key pages with seeded data, dialogs, empty/error/loading states, dark mode, one narrow and one wide viewport. Ten good snapshots beat two hundred flaky ones.
> - **Determinism first:** pinned browser and OS image (Playwright Docker image matching the version, 1.65.2 on npm 2026-12-01), bundled fonts, animations disabled, fixed clock and seeded data, masked dynamic regions. Generate baselines in the same environment that checks them (CI), never on a developer's Mac.
> - **Web tools:** Playwright `toHaveScreenshot` (free, in-repo baselines) is the default; add **Storybook 11** stories + **Chromatic** or **Argos** (hosted review UI, cross-browser) when a team reviews UI; BackstopJS / reg-suit / Lost Pixel are alternatives.
> - **Desktop/mobile/games:** WPF/WinUI via Verify + an image comparer; Flutter `matchesGoldenFile`; Android Compose Roborazzi or Paparazzi; iOS swift-snapshot-testing; Godot viewport capture under Xvfb with a software GL; Unity Graphics Test Framework `ImageAssert`. Roblox has no screenshot-in-test API: keep visual checks manual.
> - **Thresholds:** start strict (`maxDiffPixels` around 100 or `maxDiffPixelRatio` 0.001-0.01 plus a per-pixel colour `threshold` ~0.2) and only loosen per test with a comment explaining why.
> - **Review like code:** baseline updates go in the same PR as the change, are reviewed as images (diff viewer), and are never bulk-accepted by an agent with `--update-snapshots` without a human look.

## Use this note when

- A design system, marketing site, SaaS dashboard, desktop app, mobile app or game UI keeps breaking in places nobody tested.
- You are setting up screenshot or golden tests and they are flaky across machines.
- You need an AI agent to prove a UI change visually.
- **Read instead:** E2E flows in [[End-to-End Web Testing with Playwright]]; desktop automation in [[UI Automation for Desktop and Web]]; text/data snapshots in [[Snapshot Testing with Verify]]; accessibility checks in [[Accessibility Testing for Windows Apps]]; mobile E2E in [[Testing Mobile Companion Apps]] and [[Mobile Testing in Depth]]; general game testing in [[Testing in Game Engines]].

## 1. What visual tests catch (and what they don't)

| Catches | Doesn't catch |
|---|---|
| Layout breaks, overlap, overflow, clipping | Behaviour (clicks, data saving) — use E2E/unit tests |
| Theme/token regressions (colours, spacing, radius) | Accessibility semantics (names, roles, focus order) — use axe / Accessibility Insights |
| Font fallback, icon set missing | Performance |
| Responsive breakpoints | Content correctness unless you assert text too |
| Dark mode, high-contrast, RTL mirroring | States you never render in a test |
| Game HUD scaling, safe areas, UI at resolutions | Animation feel, gameplay |

## 2. Determinism: the whole game

Most visual testing pain is flakiness from rendering differences. Remove sources of variation one by one.

| Source of noise | Fix |
|---|---|
| Different OS / font rendering (macOS vs Linux vs Windows) | Generate and check baselines in one pinned environment (CI Docker image). Playwright stores per-platform files (`-linux`, `-darwin`, `-win32` suffixes) by default; keep only the CI platform's |
| Browser version | Pin Playwright and its browsers; use the matching image `mcr.microsoft.com/playwright:v1.65.2-noble` (tag pattern; check it exists for your exact version) |
| Web fonts loading late | Self-host fonts; wait for `document.fonts.ready`; or block font CDN and use bundled fonts |
| Animations, transitions, carets | Playwright `animations: "disabled"`, `caret: "hide"`; a test stylesheet (`stylePath`) that sets `*{transition:none!important;animation:none!important}` |
| Time ("2 minutes ago", dates) | Playwright `page.clock.setFixedTime(...)`; fixed clock in app tests (`FakeTimeProvider`, `withClock`) |
| Random data, avatars, ads, maps | Seeded fixtures; mock network; `mask: [locator]` for regions that must vary |
| Scrollbars, cursor, focus rings | Hide scrollbars in the test stylesheet; move the mouse away; blur active element |
| Device pixel ratio | Fix `deviceScaleFactor`; Playwright `scale: "css"` |
| GPU differences (games, canvas, WebGL) | Software rendering in CI (Mesa llvmpipe / SwiftShader), fixed resolution, disable MSAA and post-processing in test mode |
| Lazy images | Wait for network idle *and* `img.complete`; or stub image responses |
| Sub-pixel anti-aliasing | Small per-pixel colour threshold (0.1-0.2); never a huge `maxDiffPixelRatio` |

## 3. Web: Playwright `toHaveScreenshot`

Playwright's built-in visual comparison stores PNG baselines next to tests, compares with pixelmatch-style diffing and writes `-actual`, `-expected` and `-diff` images into the report on failure.

### Config

Not run — check before use. Playwright 1.65.

```typescript
// playwright.config.ts
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  snapshotPathTemplate: "{testDir}/__screenshots__/{testFilePath}/{arg}-{projectName}{ext}",
  expect: {
    toHaveScreenshot: {
      maxDiffPixels: 100,          // absolute pixel budget per screenshot
      threshold: 0.2,              // per-pixel colour distance (0-1), YIQ space
      animations: "disabled",
      caret: "hide",
      scale: "css",
      stylePath: "./tests/visual/screenshot.css",
    },
  },
  use: {
    baseURL: "http://localhost:4173",
    colorScheme: "light",
    locale: "en-GB",
    timezoneId: "UTC",
    deviceScaleFactor: 1,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
    { name: "desktop-dark", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 }, colorScheme: "dark" } },
  ],
  webServer: { command: "npm run preview -- --port 4173", port: 4173, reuseExistingServer: !process.env.CI },
});
```

The custom `snapshotPathTemplate` drops the platform suffix on purpose: baselines are only ever produced in the CI container, so one file per project is enough. If developers also run visual tests locally on macOS or Windows, keep the default template (which includes `{platform}`) or run the same Docker image locally.

```css
/* tests/visual/screenshot.css */
*, *::before, *::after { transition: none !important; animation: none !important; caret-color: transparent !important; }
::-webkit-scrollbar { display: none; }
[data-visual="hide"] { visibility: hidden !important; }
```

### A visual spec

Not run — check before use.

```typescript
// tests/visual/pricing.visual.spec.ts
import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-01T10:00:00Z"));
  await page.route("**/api/plans", (route) =>
    route.fulfill({ json: [
      { id: "free", name: "Free", priceMonthly: 0, features: ["1 project"] },
      { id: "pro", name: "Pro", priceMonthly: 12, features: ["Unlimited projects", "Priority support"] },
      { id: "team", name: "Team", priceMonthly: 29, features: ["SSO", "Audit log", "Seats"] },
    ] }));
});

test("pricing page", async ({ page }) => {
  await page.goto("/pricing");
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByRole("heading", { name: "Pricing" })).toBeVisible();
  await expect(page).toHaveScreenshot("pricing.png", {
    fullPage: true,
    mask: [page.getByTestId("testimonial-carousel")],
  });
});

test("pricing card: hover and focus states", async ({ page }) => {
  await page.goto("/pricing");
  const pro = page.getByRole("article", { name: "Pro" });
  await pro.getByRole("button", { name: "Choose Pro" }).focus();
  await expect(pro).toHaveScreenshot("pro-card-focused.png");
});

test("empty and error states", async ({ page }) => {
  await page.route("**/api/plans", (r) => r.fulfill({ status: 500 }));
  await page.goto("/pricing");
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.locator("main")).toHaveScreenshot("pricing-error.png");
});
```

Commands:

```bash
npx playwright test tests/visual                       # check
npx playwright test tests/visual --update-snapshots    # regenerate ALL baselines touched by these tests
npx playwright show-report                             # see expected / actual / diff side by side
```

Recent Playwright versions also accept `--update-snapshots=changed|missing|all|none` (mode names as known; verify with `npx playwright test --help`). Prefer `missing` for new tests and `changed` for intentional updates so untouched baselines are not rewritten.

### CI job (GitHub Actions)

Not run — check before use. Action major versions **unverified** for late 2026.

```yaml
name: visual
on: [pull_request]
jobs:
  visual:
    runs-on: ubuntu-latest
    container:
      image: mcr.microsoft.com/playwright:v1.65.2-noble
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with: { node-version: 24 }
      - run: npm ci
      - run: npm run build
      - run: npx playwright test tests/visual
      - if: failure()
        uses: actions/upload-artifact@v5
        with: { name: visual-report, path: playwright-report, retention-days: 14 }
```

To update baselines for a PR without a local Linux machine, add a manually triggered workflow (`workflow_dispatch` with a branch input) that runs `--update-snapshots=changed` in the same container and commits the PNGs to the branch. A human reviews the commit.

## 4. Web: component-level with Storybook

For design systems and apps with many components, snapshot **stories** instead of pages: each story is a state (`Button/Disabled`, `Table/Empty`, `Modal/LongContent`).

| Option | How it works | Pros | Cons |
|---|---|---|---|
| Chromatic (by the Storybook team; `@chromatic-com/storybook` 5.6.1) | Uploads built Storybook, renders in cloud browsers, review UI, PR checks | Best review workflow, TurboSnap only re-tests changed stories | Paid beyond a free snapshot quota; cloud dependency |
| Argos (`@argos-ci/playwright` 8.0.0) | Upload screenshots from Playwright or Storybook runs; hosted diff review | Works with existing Playwright tests; open-source core | Paid tiers for teams |
| Percy (BrowserStack) | Hosted snapshots from many SDKs | Cross-browser rendering | Paid |
| Storybook test runner + Playwright screenshots | Run stories as tests locally/CI with your own comparison | Free, in-repo | You build the review flow |
| Lost Pixel, reg-suit (0.14.5), BackstopJS (6.3.25) | Self-hosted / OSS runners | Free | More setup, smaller communities |

Prices and quotas change; check current pages before choosing (**unverified** here). Storybook's major on npm was **11.0.0** on 2026-12-01.

Good story hygiene for visual tests:

- One story per meaningful state, with fixed props (no `Math.random`, no `Date.now`).
- Decorators that set theme, locale and viewport explicitly.
- Long-text and RTL stories (`"Überweisungsbestätigung"`, Arabic) for layout robustness; see [[Localisation Layout - RTL and Text Expansion]].
- Mark intentionally dynamic stories (`parameters: { chromatic: { disableSnapshot: true } }` or your tool's equivalent).

## 5. Desktop apps

| Stack | Approach | Tools |
|---|---|---|
| WPF | Render a view off-screen to a bitmap (`RenderTargetBitmap`) in an STA test, compare | Verify.Xunit + `Verify.ImageSharp.Compare` (3.1.0 on NuGet 2026-12-01) or `Verify.ImageMagick`; Codeuctivity.ImageSharpCompare (4.1.390) |
| WinUI 3 | Off-screen rendering is harder; capture the running window via FlaUI/`Graphics.CopyFromScreen` on a fixed-DPI runner | FlaUI.UIA3 5.0.0 + image compare; interactive self-hosted runner |
| Electron | Playwright `_electron.launch()` then `page.screenshot()` / `toHaveScreenshot` | Playwright |
| Tauri | WebDriver (tauri-driver on Windows/Linux, WebdriverIO service on macOS) screenshots, or test the frontend in a browser with mocked IPC | WebdriverIO, Playwright for the web layer |
| Avalonia | Headless platform renders to bitmaps | Avalonia.Headless + Verify |

### WPF: off-screen render + Verify

Not run — check before use. xUnit v3, Verify.XunitV3, Verify.ImageSharp.Compare. WPF tests need an STA thread.

```csharp
using System.IO;
using System.Windows;
using System.Windows.Media;
using System.Windows.Media.Imaging;

public static class WpfSnapshot
{
    /// Renders an element at a fixed size and 96 DPI to PNG bytes.
    public static byte[] Render(FrameworkElement element, int width, int height)
    {
        element.Width = width;
        element.Height = height;
        element.Measure(new Size(width, height));
        element.Arrange(new Rect(0, 0, width, height));
        element.UpdateLayout();

        var bmp = new RenderTargetBitmap(width, height, 96, 96, PixelFormats.Pbgra32);
        bmp.Render(element);

        var encoder = new PngBitmapEncoder();
        encoder.Frames.Add(BitmapFrame.Create(bmp));
        using var ms = new MemoryStream();
        encoder.Save(ms);
        return ms.ToArray();
    }

    /// Runs a function on a fresh STA thread (WPF requirement) and returns its result.
    public static T OnSta<T>(Func<T> work)
    {
        T result = default!;
        Exception? error = null;
        var t = new Thread(() => { try { result = work(); } catch (Exception e) { error = e; } });
        t.SetApartmentState(ApartmentState.STA);
        t.Start();
        t.Join();
        if (error is not null) throw error;
        return result;
    }
}

public class SettingsViewVisualTests
{
    [ModuleInitializer]   // in a separate static class in real code
    public static void Init() => VerifyImageSharpCompare.RegisterComparers(threshold: 5); // tolerance semantics: check package docs

    [Fact]
    public Task Settings_view_dark_theme()
    {
        var png = WpfSnapshot.OnSta(() =>
        {
            var app = Application.Current ?? new Application();
            app.Resources.MergedDictionaries.Add(new ResourceDictionary { Source = new Uri("pack://application:,,,/MyApp;component/Themes/Dark.xaml") });
            var view = new SettingsView { DataContext = SettingsViewModelFixtures.Typical() };
            return WpfSnapshot.Render(view, 640, 480);
        });
        return Verify(new MemoryStream(png), "png");
    }
}
```

Fonts differ between Windows builds and machines that lack the font; ship the font with the app (`FontFamily="pack://application:,,,/Fonts/#Inter"`) so renders are identical. ClearType vs greyscale anti-aliasing also differs with `RenderTargetBitmap`; compare in the same CI image. Verify 33.x needs the sponsorship MSBuild property; see [[Snapshot Testing with Verify]].

## 6. Mobile

| Stack | Golden/snapshot tool | Notes |
|---|---|---|
| Flutter | `matchesGoldenFile` in widget tests; `flutter test --update-goldens`; community packages (alchemist, golden_toolkit successor packages) for multi-scenario grids | Load real fonts (`loadAppFonts`-style helpers) or text renders as boxes ("Ahem" test font); run goldens on one OS in CI |
| Android (Compose/Views) | **Roborazzi** (Robolectric-based, runs on JVM) or **Paparazzi** (layoutlib) | No emulator needed; fast; pin SDK level and fonts |
| iOS (SwiftUI/UIKit) | **swift-snapshot-testing** (Point-Free) `assertSnapshot(of:as: .image(layout:))` | Pin simulator model and iOS version; snapshots differ per OS version |
| React Native / Expo | Component screenshots via Storybook for RN + device capture, or Maestro screenshots compared externally | Less mature; see [[Mobile Testing in Depth]] |

Flutter example (not run — check before use):

```dart
// test/golden/paywall_golden_test.dart
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:my_app/paywall/paywall_screen.dart';

void main() {
  testWidgets('paywall: trial available, light, 390x844', (tester) async {
    tester.view.physicalSize = const Size(390 * 3, 844 * 3);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);

    await tester.pumpWidget(MaterialApp(
      theme: ThemeData(useMaterial3: true, fontFamily: 'Inter'),
      home: const PaywallScreen(state: PaywallState.trialAvailable(price: '£4.99')),
    ));
    await tester.pumpAndSettle();

    await expectLater(find.byType(PaywallScreen), matchesGoldenFile('goldens/paywall_trial_light.png'));
  });
}
```

## 7. Games

### Godot 4.x

Godot's `--headless` mode uses a dummy renderer and produces no images, so visual tests need a real (software) renderer: run under **Xvfb** on Linux with the Compatibility renderer (`--rendering-driver opengl3`) on Mesa llvmpipe. Capture after the frame is drawn.

Not run — check before use. Godot 4.7 (4.7.2-stable seen 2026-12-01). Flag behaviour **unverified**; confirm locally.

```gdscript
# res://tests/visual/capture_scenes.gd
# Run: xvfb-run -a -s "-screen 0 1280x720x24" godot --path . --rendering-driver opengl3 \
#        --resolution 1280x720 -s res://tests/visual/capture_scenes.gd -- --out=build/screens
extends SceneTree

const SCENES := {
	"main_menu": "res://ui/main_menu.tscn",
	"pause_menu": "res://ui/pause_menu.tscn",
	"hud_low_health": "res://tests/visual/fixtures/hud_low_health.tscn",
	"shop_long_names": "res://tests/visual/fixtures/shop_long_names.tscn",
}

func _initialize() -> void:
	var out_dir := "build/screens"
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--out="):
			out_dir = arg.substr(6)
	DirAccess.make_dir_recursive_absolute(out_dir)
	_capture_all(out_dir)

func _capture_all(out_dir: String) -> void:
	Engine.max_fps = 0
	seed(12345)                                  # deterministic random UI bits
	for name in SCENES:
		var scene: Node = load(SCENES[name]).instantiate()
		root.add_child(scene)
		# Let layout settle: containers resize over a couple of frames.
		for i in 3:
			await process_frame
		await RenderingServer.frame_post_draw
		var img := root.get_viewport().get_texture().get_image()
		img.save_png("%s/%s.png" % [out_dir, name])
		scene.queue_free()
		await process_frame
	quit(0)
```

Compare `build/screens/*.png` with committed baselines using a small Node script (pixelmatch 8 / odiff) or Python (Pillow). Freeze game state in fixture scenes (fixed health, fixed shop items with long names, no particles), disable post-processing and MSAA in a `visual_test` project feature tag.

### Unity

Unity's **Graphics Test Framework** (`com.unity.testframework.graphics`) provides `ImageAssert.AreEqual(expected, camera, settings)` with reference images per platform/graphics API and tolerance settings, used by Unity's own render pipeline tests. For UI, capture a camera into a `RenderTexture` at a fixed resolution in a Play Mode test, with Time.captureFramerate fixed and animations paused. Package names and API from Unity's repos as known; **unverified** for Unity 6.3+.

### Roblox

There is no API to capture rendered frames inside a test run. Keep UI layout logic testable (pure functions that compute sizes and positions; see [[Testing Roblox Games]]), and do visual checks manually with a device-emulator checklist (phone, tablet, console, 4K) in Studio before release.

## 8. Comparing images yourself

When a tool does not include comparison (game captures, desktop captures), use a tiny script. Not run — check before use. Node 22+, `pixelmatch` 8 (ESM) and `pngjs`.

```typescript
// tools/compare-screens.ts  — usage: npx tsx tools/compare-screens.ts baselines build/screens build/diff
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { PNG } from "pngjs";
import pixelmatch from "pixelmatch";

const [baseDir, actualDir, diffDir] = process.argv.slice(2);
const maxDiffRatio = Number(process.env.MAX_DIFF_RATIO ?? "0.001");
mkdirSync(diffDir, { recursive: true });

let failures = 0;
for (const file of readdirSync(actualDir).filter((f) => f.endsWith(".png"))) {
  const basePath = join(baseDir, file);
  if (!existsSync(basePath)) { console.log(`NEW      ${file} (no baseline)`); failures++; continue; }
  const a = PNG.sync.read(readFileSync(basePath));
  const b = PNG.sync.read(readFileSync(join(actualDir, file)));
  if (a.width !== b.width || a.height !== b.height) {
    console.log(`SIZE     ${file} ${a.width}x${a.height} vs ${b.width}x${b.height}`); failures++; continue;
  }
  const diff = new PNG({ width: a.width, height: a.height });
  const changed = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.15 });
  const ratio = changed / (a.width * a.height);
  if (ratio > maxDiffRatio) {
    writeFileSync(join(diffDir, file), PNG.sync.write(diff));
    console.log(`CHANGED  ${file} ${(ratio * 100).toFixed(3)}% (${changed} px)`);
    failures++;
  } else {
    console.log(`OK       ${file}`);
  }
}
console.log(`VISUAL_SUMMARY failures=${failures}`);
process.exit(failures ? 1 : 0);
```

`odiff` (odiff-bin 4.5.0) is a much faster native alternative for large images; ImageMagick `compare -metric AE` works in shell scripts.

## 9. Baselines: storage and review

| Question | Answer |
|---|---|
| Where do baselines live? | In the repo next to tests (small sets) or Git LFS (hundreds of large PNGs); hosted tools keep them server-side |
| Who updates them? | The PR that intentionally changes UI, in the same PR |
| How are updates reviewed? | As images: GitHub's image diff (swipe/onion skin), the Playwright HTML report, or the hosted tool's review UI |
| How many per page? | One per meaningful state × viewport × theme you support; resist combinatorial explosion |
| What about cross-browser? | Run visual tests in one engine (Chromium) by default; add WebKit/Firefox only for pages with known engine-specific CSS |

## 10. Visual tests and AI agents

Screenshots are the best evidence an agent can give for UI work, and the easiest to fake by regenerating baselines. Rules:

1. An agent may run `--update-snapshots` only for tests it added or for UI it was asked to change, and must list each updated image in its report.
2. The PR description includes before/after images (or the diff images from the report) for every changed baseline.
3. A failing visual test the agent did not expect is a finding, not something to re-baseline. It must explain the cause.
4. Agents print a summary line (`VISUAL_SUMMARY failures=0`) so reviewers can see the run happened; see "Make an AI agent prove its work" in [[Solo Developer Testing Strategy]].

## What great looks like

- [ ] Baselines produced and checked in one pinned environment (CI container); developers can reproduce it locally with the same image.
- [ ] Animations, carets, scrollbars, clocks, random data and web fonts are controlled; masks used only for truly dynamic regions.
- [ ] Snapshots cover component states (empty, loading, error, long text, RTL, dark mode) and two viewports, not every page × every browser.
- [ ] Thresholds are strict by default; any loosened threshold has a comment.
- [ ] Failures upload expected/actual/diff images as CI artefacts.
- [ ] Baseline changes appear only in PRs that change UI, and are reviewed as images.
- [ ] Visual suite runs in under 5 minutes; sharded if larger.
- [ ] Games and native apps have a fixture scene/view per screen with frozen state.

## Worked example A: SaaS dashboard design-system refresh

**Situation:** A Next.js SaaS is moving to new design tokens (radius 6 → 8 px, new neutral palette). Last time a token change made disabled buttons invisible in dark mode and nobody noticed for a week.

1. **Inventory states:** 40 Storybook stories already exist; add missing ones for disabled/loading/error states of Button, Input, Select, Table (empty, 1 row, 200 rows with sticky header), Modal (long content), Toast stack. Each in light and dark via a theme decorator.
2. **Page-level snapshots:** five Playwright visual tests (dashboard home, billing, settings, pricing, sign-in) with mocked APIs and a fixed clock, in `desktop`, `mobile` and `desktop-dark` projects. Total ≈ 15 page images + ≈ 120 story images.
3. **Baseline run:** before touching tokens, generate baselines on `main` in CI and commit them. This is the "known good".
4. **Token change PR:** CI fails on 97 images, as expected. The reviewer opens the hosted review (or Playwright report), approves the radius and palette changes, and spots `Button/Disabled - dark` where text contrast collapsed (text `#4B5563` on `#374151`). That is a real bug; fix the token, rerun: 96 changed, all intended.
5. **Accept:** run the update workflow (`--update-snapshots=changed`) in the CI container, commit the new PNGs, reviewer checks the commit's image diffs, merge.
6. **Guard for the future:** add an axe contrast check for the same stories (visual tests show the problem, axe names it); see [[Accessibility Testing for Windows Apps]] (axe section).

## Worked example B: Godot game menus and HUD at four resolutions

**Situation:** A Godot 4.7 roguelite ships on Steam (Steam Deck verified target) and itch.io. Bugs reported: the shop's item names overflow in German; the HUD health bar overlaps the minimap at 1280×800 (Steam Deck).

1. **Fixture scenes:** `hud_low_health.tscn` (health 12/100, 3 buffs, boss bar visible), `shop_long_names.tscn` (German locale forced via `TranslationServer.set_locale("de")`, longest item names), `pause_menu.tscn`, `main_menu.tscn`. No particles; `visual_test` feature tag disables glow and MSAA.
2. **Resolutions:** the capture script runs four times: 1280×720, 1280×800 (Steam Deck), 1920×1080, 2560×1440, with the project's stretch mode settings unchanged (that's what is being tested).
3. **CI:** Ubuntu runner, `apt-get install xvfb mesa-utils libgl1-mesa-dri`, download the pinned Godot 4.7.2 Linux binary, run the capture under `xvfb-run`, compare with `tools/compare-screens.ts`, upload diffs on failure.
4. **First run** produces baselines; the reviewer opens `hud_low_health@1280x800.png` and sees the overlap: the HUD anchors assumed 16:9. Fix anchors, regenerate, confirm the overlap is gone and the other three resolutions are unchanged.
5. **German shop:** baseline shows text overflowing the item card. Fix with `autowrap_mode` and `clip_text`, plus a max font-size shrink; regenerate and approve.
6. **Determinism check:** run the capture twice on the same commit; any diff between the two runs means hidden nondeterminism (time-based shader uniforms, random idle animations). Freeze them in test mode before trusting the suite.

## Common AI mistakes

| Mistake | Why it is wrong | Fix |
|---|---|---|
| Running `--update-snapshots` to "fix" a failing test | Erases the evidence of a regression | Inspect the diff first; update only intended changes |
| Generating baselines on macOS and checking on Linux CI | Font rendering differs; permanent failures | Generate in the CI image |
| `maxDiffPixelRatio: 0.2` to stop flakes | Hides real regressions | Fix nondeterminism; keep thresholds tight |
| `waitForTimeout(2000)` before screenshots | Slow and still flaky | Wait for specific conditions, fonts, network |
| Full-page snapshots of pages with live data | Every run differs | Mock data, fixed clock, masks |
| Snapshotting every page in three browsers | Slow, noisy, rarely useful | Chromium by default; others for specific CSS |
| Using `--headless` Godot for screenshots | Dummy renderer, blank images | Xvfb + software GL |
| Treating visual tests as accessibility tests | Looks fine ≠ usable with a screen reader | Add axe / Accessibility Insights |
| Committing `-actual` and `-diff` images | Repo noise | Ignore test-results folders |

## FAQ

**Hosted service or in-repo baselines?** In-repo (Playwright) for solo developers and small sets; a hosted service when several people review UI or you need many browsers. You can start in-repo and add Argos/Chromatic later without rewriting tests.

**How do I handle anti-aliasing noise in canvas/WebGL charts?** Render charts with animation off and a fixed size; compare with a slightly higher per-pixel `threshold` for that test only; or assert the chart's data and accessibility table instead and snapshot the surrounding layout.

**Should visual tests block merges?** Yes once stable (two weeks without flakes). Until then, run them as non-blocking and fix every flake.

**What about emails and PDFs?** Render emails in a browser page and snapshot with Playwright; render PDFs to PNG (pdftoppm, pdf.js) and compare. Text snapshots of the HTML/PDF text catch most issues more cheaply.

**Can I test hover states?** Yes: `locator.hover()` then snapshot the element. Keep hover tests few; they are the flakiest.

## Pitfalls

- **Platform suffix confusion:** Playwright's default path includes the OS; a custom template without `{platform}` assumes one OS. Be explicit.
- **Git LFS quotas** on hosted git; prune old baselines; keep images small (crop to elements).
- **Large full-page screenshots** hit image-size limits in some services and slow comparison; prefer element screenshots.
- **Dark mode via OS emulation only:** if the app has its own theme toggle, test that path too.
- **Locale-dependent fonts:** CJK and Arabic text needs fonts installed in the CI image; otherwise tofu boxes become the baseline.
- **GPU-dependent shaders** in games differ between llvmpipe and real GPUs; baselines from llvmpipe only test layout, not final look.

## Unverified / changes fast

- Playwright `--update-snapshots` mode names and the exact Docker image tag for 1.65.2.
- Chromatic, Argos and Percy pricing and free quotas.
- Godot capture under Xvfb flags (`--rendering-driver opengl3`, `-s` script mode) on 4.7; Unity Graphics Test Framework package version for Unity 6.x.
- Verify.ImageSharp.Compare `RegisterComparers` parameter semantics.
- Code in this note was not run.
- Versions seen 2026-12-01: `@playwright/test` 1.65.2, `storybook` 11.0.0, `@chromatic-com/storybook` 5.6.1, `@argos-ci/playwright` 8.0.0, `backstopjs` 6.3.25, `reg-suit` 0.14.5, `pixelmatch` 8.0.0, `odiff-bin` 4.5.0 (npm); Verify.ImageSharp.Compare 3.1.0, Codeuctivity.ImageSharpCompare 4.1.390, FlaUI.UIA3 5.0.0 (NuGet); Godot 4.7.2-stable (GitHub).

## Real-world references

- Playwright's visual comparison docs and the Storybook visual testing docs are the canonical starting points.
- Large design systems (GitHub Primer, Shopify Polaris, GitLab) run visual tests on stories; see [[Reference Repos - Websites and Web Apps]].
- Game examples: [[Reference Repos - Godot, Unity and Indie Games]].
- Build Kit: [[Definition of Done Checklists per App Type]] (UI rows), [[Template - Vite React SPA]], [[Template - Godot 4 Project]].

## Sources

- npm registry `latest` versions listed above, checked 2026-12-01.
- NuGet flat-container indexes for Verify.ImageSharp.Compare, Codeuctivity.ImageSharpCompare, FlaUI.UIA3, checked 2026-12-01.
- Playwright docs "Visual comparisons" and `toHaveScreenshot` options (`maxDiffPixels`, `maxDiffPixelRatio`, `threshold`, `animations`, `caret`, `mask`, `scale`, `stylePath`, `snapshotPathTemplate`), as known; not re-fetched 2026-12-01: https://playwright.dev/docs/test-snapshots
- Godot docs on `--headless` (dummy rendering) and `Viewport.get_texture()`, as known; not re-fetched: https://docs.godotengine.org/en/stable/tutorials/editor/command_line_tutorial.html

## Related

- [[End-to-End Web Testing with Playwright]] · [[Snapshot Testing with Verify]] · [[UI Automation for Desktop and Web]]
- [[Testing in Game Engines]] · [[Testing Mobile Companion Apps]] · [[Mobile Testing in Depth]] · [[Testing Roblox Games]]
- [[Accessibility Testing for Windows Apps]] · [[Localisation Layout - RTL and Text Expansion]] · [[Solo Developer Testing Strategy]]
- [[Testing & Quality MOC]]
