---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [ui, dataviz, charts, dashboards, accessibility]
source: claude-chat
cssclasses: [sec-uidesign]
type: guide
summary: "Buildable chart rules: which chart answers which question, contrast-checked categorical/sequential/diverging palettes for light and dark (hex values), labelling and number formatting, sparklines and FPS/temperature gauges, accessible charts, and setup code for Recharts, ECharts, Chart.js, LiveCharts2, ScottPlot and OxyPlot."
use-when: ["adding charts to a web dashboard or a WPF/WinUI utility", "picking chart colours that work in dark mode and for colour-blind users", "building an FPS, frametime or temperature gauge for a gaming overlay", "choosing a chart library for React or .NET", "making a chart accessible to keyboard and screen-reader users"]
stack: [css, react, recharts, echarts, chartjs, wpf, winui, csharp, livecharts2, scottplot, oxyplot]
level: intermediate
---

# Data Visualisation and Chart Design

Charts in desktop utilities, games and small web apps are mostly small and practical: FPS and frametime graphs, temperature gauges, usage over time, sales on a dashboard. This note gives the rules and colours so a chart is readable in a dark gaming UI, passes contrast, and doesn't lie. Screen-level layout (KPI row, chart, table) is in [[App Layout Patterns - Dashboards, Settings and Tray Popups]].

> [!summary] TL;DR
> - **Pick the chart from the question:** trend → line, compare → horizontal bar, part of whole (≤ 5 parts) → stacked bar, distribution → histogram, relationship → scatter, live value vs limit → bullet/arc gauge. No 3D, no pie with > 5 slices.
> - **Dark categorical palette (kit 400 steps)** on `#0F1217`: `#99B5FE`, `#3ECCE2`, `#66D282`, `#EEA74B`, `#FE8CC5`, `#FF958E` — all ≥ 8.7:1. **Light palette (kit 700 steps)** on white: `#3654CF`, `#02707E`, `#037835`, `#8A5600`, `#B00473`, `#BB011D` — all ≥ 5.6:1.
> - Both kit palettes share one lightness, so they depend on hue: **add direct labels, markers or dash patterns** when there are 3+ series. For the safest colour-blind set use Okabe–Ito.
> - **Gridlines faint, data bold:** grid `#23272C` on dark (1.25:1), axis text `#B4B7BE`, data lines 2 px, ≤ 5–7 series, title that states the takeaway.
> - **Live data:** refresh human-read numbers 1–2× per second, smooth with an exponential moving average, show 1 % lows for FPS, and pause animation under reduced motion.
> - **Libraries:** web → Recharts (React, simple), ECharts 6 (big data, themes), Chart.js 4 (small canvas). .NET → ScottPlot 5 (fast real-time), LiveCharts2 (MVVM, animated), OxyPlot (mature, plain).

## Use this note when
- You're adding any chart, sparkline or gauge to a site, dashboard, tray app or overlay.
- You need chart colours that pass contrast in both themes.
- Read instead: [[App Layout Patterns - Dashboards, Settings and Tray Popups]] for where charts go on the screen; [[FPS Counter and Frametime Capture with PresentMon]] for getting the FPS data; [[Overlays, Widgets and Desktop Skins Build Guide]] for drawing over games; [[Dark Mode, Glass and Neon Styles Done Right]] for glow effects.

## 1. Chart choice

| Question the user asks | Chart | Rules |
|---|---|---|
| How is it changing over time? | Line (area if one series) | Time on x, ≤ 5–7 lines, y-axis may start above 0 if labelled |
| Which is biggest? | Horizontal bar, sorted | Bars **must** start at 0; long labels fit on the left |
| How does it compare across a few time periods? | Vertical (column) bar, grouped | ≤ 3 groups × ≤ 12 periods |
| What share of the whole? | Stacked 100 % bar, or donut with ≤ 5 slices | Label percentages directly; largest slice first, clockwise from 12 o'clock |
| How are values spread? | Histogram, box plot | Frametime distribution, ping spread |
| Are two things related? | Scatter (bubble if 3rd variable) | Add a trend line only if it is meaningful |
| Is the current value OK? | Bullet chart, arc gauge, big number + delta | Show thresholds, not just colour |
| What happened in the last minute? | Sparkline (no axes) | Next to a number, never alone |
| Where are the hot spots? | Heatmap | Sequential palette, legend with values |
| How does it flow between stages? | Funnel or Sankey | Funnel for conversion, Sankey for many-to-many |
| Exact values needed | **Table**, not a chart | Right-aligned tabular numerals |

**Avoid:** 3D charts, dual y-axes (users mix them up; use two small charts instead), pie charts with many slices, rainbow colour scales, smoothed curves that overshoot the data (`monotone` interpolation is OK; `basis`/`cardinal` can invent peaks).

## 2. Colour palettes (contrast-checked)

Contrast values computed 2026-11-28 with the WCAG 2.x luminance formula against `#FFFFFF` (light card) and `#0F1217` (dark card from [[Design Tokens Starter Kit - CSS, Tailwind and XAML]]). Data marks that carry meaning need **3:1** against the background (WCAG 1.4.11).

### Categorical — light theme (kit 700 steps)

| Order | Name | Hex | On `#FFFFFF` |
|---|---|---|---|
| 1 | Indigo | `#3654CF` | 6.31 |
| 2 | Cyan | `#02707E` | 5.80 |
| 3 | Green | `#037835` | 5.61 |
| 4 | Amber | `#8A5600` | 6.16 |
| 5 | Pink | `#B00473` | 6.75 |
| 6 | Red | `#BB011D` | 6.70 |
| 7 | Violet | `#6929C4` | 7.74 |
| 8 | Grey ("other") | `#60636A` | 6.02 |

### Categorical — dark theme (kit 400 steps)

| Order | Name | Hex | On `#0F1217` |
|---|---|---|---|
| 1 | Indigo | `#99B5FE` | 9.29 |
| 2 | Cyan | `#3ECCE2` | 9.77 |
| 3 | Green | `#66D282` | 9.92 |
| 4 | Amber | `#EEA74B` | 9.17 |
| 5 | Pink | `#FE8CC5` | 8.73 |
| 6 | Coral | `#FF958E` | 8.88 |
| 7 | Lavender | `#C9A7FF` | 9.34 |
| 8 | Grey ("other") | `#B4B7BE` | 9.34 |

Every colour in a kit palette has nearly the same lightness. That's good for equal visual weight, but colour-blind users may not tell green and coral apart. So with 3+ series: **label lines at their end**, give each series a **marker shape or dash pattern**, and put red and green far apart in the order (they are 3rd and 6th above on purpose).

### Okabe–Ito (colour-blind safe, 8 colours)

| Hex | On `#FFFFFF` | On `#0F1217` | Use |
|---|---|---|---|
| `#E69F00` orange | 2.25 | 8.33 | Dark only (or with outline on light) |
| `#56B4E9` sky blue | 2.31 | 8.13 | Dark only |
| `#009E73` bluish green | 3.42 | 5.48 | Both |
| `#F0E442` yellow | 1.32 | 14.19 | Dark only |
| `#0072B2` blue | 5.19 | 3.62 | Both |
| `#D55E00` vermilion | 3.87 | 4.85 | Both |
| `#CC79A7` reddish purple | 3.06 | 6.13 | Both |
| `#000000` black | 21.0 | 1.12 | Light only |

Okabe–Ito works best on **dark** surfaces here; on white, half of it fails 3:1, so add a 1 px darker outline to bars or use it only for fills with direct labels.

### IBM Carbon categorical (light, official order)

`#6929C4`, `#1192E8`, `#005D5D`, `#9F1853`, `#FA4D56`, `#570408`, `#198038`, `#002D9C`, `#EE538B`, `#B28600`, `#009D9A`, `#012749`, `#8A3800`, `#A56EFF`. Carbon says to use them **in this order** because neighbours were tuned to contrast with each other. Carbon also offers single-colour groups when the category count is fixed (purple `#6929C4`, blue `#002D9C`, cyan `#1192E8`, teal `#005D5D`).

### Sequential (one variable, low → high)

| Use | Stops |
|---|---|
| Viridis (perceptually even, CVD-safe) | `#440154` → `#3B528B` → `#21918C` → `#5EC962` → `#FDE725` |
| Indigo single hue, light theme | `#F0F4FE` → `#C2D3FF` → `#6C91FE` → `#3654CF` → `#223687` |
| Indigo single hue, dark theme (light = high) | `#13225C` → `#2A43AA` → `#466BF4` → `#99B5FE` → `#DCE6FF` |

Carbon's rule applies everywhere: in light themes the **darkest** colour is the largest value; in dark themes the **lightest** is.

### Diverging (below / above a midpoint)

- Cold–hot (temperatures, deltas): `#223687` → `#6C91FE` → `#E5E6E9` (light) or `#2B2E34` (dark) → `#FF5352` → `#7A0913`.
- Neutral meaning (performance vs target): purple–teal, e.g. `#6929C4` → `#E5E6E9` → `#005D5D`.
- The midpoint must be a real value (0, target, average) and labelled.

### Status colours are not series colours
Don't use `danger` red as series 1. Keep the kit's status roles (`success` `#037835`/`#66D282`, `warning` `#EEA74B`, `danger` `#BB011D`/`#FF958E`) for thresholds and alerts only, as Carbon does with its separate alert palette.

## 3. Dark-mode chart spec

| Part | Dark value | Light value |
|---|---|---|
| Chart background | transparent on `surface` `#0F1217` | `#FFFFFF` |
| Gridlines | `#23272C`, 1 px, horizontal only | `#E5E6E9` |
| Axis line | none, or `#2B2E34` | `#D1D4D8` |
| Axis labels / ticks text | `#B4B7BE`, 12 px, tabular numerals | `#60636A` |
| Data lines | 2 px (focal series 2.5 px), round joins | same |
| Area fill | series colour at 12–20 % opacity, or gradient to 0 % | 10–16 % |
| Tooltip | `#1C1F25` with 1 px `#2B2E34` border, 8 px radius, 12–14 px text | `#FFFFFF` + shadow-3 |
| Crosshair | 1 px `#767A82` dashed | same |
| Threshold line | 1 px dashed in status colour + text label | same |
| Glow (gaming look) | `drop-shadow(0 0 4px <series colour at 60 %>)` on **one** focal series only | none |

Don't draw pure white (`#FFFFFF`) lines on near-black: they bloom and look harsh. Use the 400 steps. Don't reuse the light palette in dark mode: the 700 steps drop to about 3:1 on `#0F1217`.

## 4. Labelling and numbers

- **Title states the point:** "FPS dropped after the 21:00 patch", not "FPS over time". Subtitle gives units and period.
- **Units once:** in the axis title or the tick format (`142 fps`, `68 °C`, `$1.2k`), never on every gridline plus the title.
- **Direct labels beat legends:** label line ends; legends only when > 4 series or space is tight, placed above the chart in series order.
- **Ticks:** 4–6 y ticks on "nice" numbers (0, 50, 100…), x ticks that don't overlap (rotate as a last resort, max 45°).
- **Formatting:** `Intl.NumberFormat(locale, { notation: 'compact' })` for 1.2K / 3.4M; `font-variant-numeric: tabular-nums` so numbers don't jitter; use the user's locale (see [[Localisation Layout - RTL and Text Expansion]]).
- **Missing data:** gap in the line (not a drop to 0); "—" in tooltips.
- **Truthful axes:** bars start at 0. Lines may zoom but show the axis minimum clearly.
- **Annotations:** mark events (patch, driver update, game launch) with a vertical dashed line and a 12 px label.

## 5. Sparklines

| Spec | Value |
|---|---|
| Size | 80–120 px wide × 24–32 px tall |
| Stroke | 1.5 px, series colour or `text-muted` |
| End point | 3 px dot at the latest value; optional min/max dots in `text-muted` |
| Axes / grid | none |
| Baseline | optional 1 px dashed line at target or average |
| Context | always next to the number and its label |

Not run — check before use.
```html
<!-- Inline SVG sparkline; JS fills the points. Works in any framework. -->
<figure class="kpi">
  <figcaption class="kpi-label">Average FPS</figcaption>
  <span class="kpi-value">142 <small>fps</small></span>
  <svg class="spark" viewBox="0 0 100 28" preserveAspectRatio="none" role="img"
       aria-label="FPS last 60 seconds, low 118, high 151, now 142">
    <polyline id="spark-line" fill="none" stroke="var(--chart-1)" stroke-width="1.5"
              stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
    <circle id="spark-end" r="1.8" fill="var(--chart-1)"/>
  </svg>
</figure>
<script>
  function drawSpark(values) {
    const min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
    const pts = values.map((v, i) => [i * 100 / (values.length - 1), 26 - (v - min) / span * 24]);
    document.getElementById('spark-line').setAttribute('points', pts.map(p => p.join(',')).join(' '));
    const [x, y] = pts.at(-1);
    const end = document.getElementById('spark-end'); end.setAttribute('cx', x); end.setAttribute('cy', y);
  }
  drawSpark([130, 138, 141, 136, 151, 149, 118, 133, 140, 142]);
</script>
```
`preserveAspectRatio="none"` stretches the circle into an ellipse at odd widths; for a perfect dot, draw it in a second, non-stretched SVG layer or compute pixel coordinates.

## 6. Gauges for FPS, frametime and temperatures

**Prefer a big number + bullet bar** over a car-dashboard dial: easier to read, smaller, more accessible. Use an arc gauge only when the space is square and the look matters (overlay, Roblox HUD).

| Gauge spec | Value |
|---|---|
| Arc sweep | 240° (from 210° to −30°), track 6–8 px, value arc same width, round caps |
| Number | centre, 28–40 px, 600–700 weight, tabular numerals; unit 12–14 px below |
| Thresholds | ticks or coloured track segments + text state ("Hot") |
| Update | display 1–2 Hz; smooth with EMA `s = s + 0.2 × (x − s)` |
| Min/max | small 12 px labels at arc ends |

**Suggested bands** (defaults the user can edit; **unverified** as universal — every CPU/GPU has its own limits):

| Metric | Good | Watch | Bad |
|---|---|---|---|
| FPS (vs monitor refresh `R`) | ≥ `R` (or ≥ 60) | 30 – `R` | < 30 |
| Frametime (ms) | ≤ 1000 / `R` | spikes > 2× median | > 33.3 ms |
| 1 % low FPS | ≥ 80 % of average | 50–80 % | < 50 % (stutter) |
| CPU temp (°C) | < 70 | 70–85 | > 85 (many CPUs throttle near 95–105) |
| GPU temp (°C) | < 75 | 75–85 | > 85 |
| GPU hotspot / memory junction | < 90 | 90–100 | > 100 |

For FPS show **average, 1 % low and a frametime graph** together; average FPS alone hides stutter. Frametime graphs read best as a line with a fixed y-range (e.g. 0–50 ms) so spikes stand out, plus a dashed target line at `1000 / R`.

### Arc gauge (CSS + SVG)

Not run — check before use.
```html
<div class="gauge" role="meter" aria-label="GPU temperature" aria-valuemin="30" aria-valuemax="100"
     aria-valuenow="72" aria-valuetext="72 degrees Celsius, warm">
  <svg viewBox="0 0 120 120">
    <!-- r=50, circumference 314.16; 240° sweep = 209.44 visible -->
    <circle class="track" cx="60" cy="60" r="50" pathLength="360"/>
    <circle class="value" cx="60" cy="60" r="50" pathLength="360" style="--pct:0.6"/>
  </svg>
  <div class="gauge-readout"><span class="num">72</span><span class="unit">°C · Warm</span></div>
</div>
<style>
  .gauge { position:relative; inline-size:120px; aspect-ratio:1; }
  .gauge svg { transform:rotate(150deg); }               /* start at 210° */
  .gauge circle { fill:none; stroke-width:8; stroke-linecap:round; }
  .gauge .track { stroke:var(--chart-grid); stroke-dasharray:240 360; }
  .gauge .value { stroke:var(--color-warning); stroke-dasharray:calc(240 * var(--pct)) 360;
                  transition:stroke-dasharray var(--dur-base) var(--ease-standard); }
  .gauge-readout { position:absolute; inset:0; display:grid; place-content:center; text-align:center; }
  .gauge .num { font:700 32px/1 var(--font-sans); font-variant-numeric:tabular-nums; color:var(--color-text); }
  .gauge .unit { font-size:12px; color:var(--color-text-muted); }
  @media (prefers-reduced-motion: reduce) { .gauge .value { transition:none; } }
</style>
```

## 7. Accessible charts

- **Text alternative:** `role="img"` + `aria-label` with the takeaway and key numbers, or a `<figcaption>`. Complex charts get a "View as table" toggle with the same data.
- **Not colour alone:** markers, dash patterns, direct labels, or textures for fills (WCAG 1.4.1).
- **Contrast:** data marks ≥ 3:1 against background; text ≥ 4.5:1. Adjacent stacked segments need a 1–2 px gap in the background colour.
- **Keyboard:** focusable chart, arrow keys move between points, tooltip shows on focus as well as hover; Esc hides it. ECharts has an `aria` option that generates a description; Highcharts has the most complete keyboard support if you need it (paid licence for commercial use).
- **Motion:** entrance animations ≤ 300–500 ms, off under `prefers-reduced-motion`; never animate every live tick.
- **High contrast (Windows):** WinUI/WPF charts drawn with SkiaSharp don't follow system colours automatically; read `SystemParameters.HighContrast` (WPF) or `AccessibilitySettings.HighContrast` (WinUI) and switch to system colours.

## 8. Library picks

| Library | Stack | Renders | Best for | Watch out |
|---|---|---|---|---|
| **Recharts 3.x** | React | SVG | Dashboards with < ~1–5k points, easy theming via props | Slows with big data; SVG DOM per point |
| **Apache ECharts 6** | Any JS | Canvas or SVG | Large data, many chart types, dynamic themes (`setTheme`), built-in `aria` | Big bundle unless you import modules; ECharts 6 changed the default theme (old one in `echarts/theme/v5.js`) |
| **Chart.js 4.x** | Any JS | Canvas | Small, quick charts; plugins | Canvas = no DOM for screen readers, add your own text |
| uPlot | Any JS | Canvas | Real-time time series (very fast, ~50 KB) | Fewer chart types, manual styling |
| **ScottPlot 5** | WPF, WinForms, WinUI, Avalonia | Skia | Fast real-time plots (`DataStreamer`, `Signal`), scientific look | Styling takes code; less "app-like" by default |
| **LiveCharts2** | WPF, WinUI, Avalonia, MAUI, Blazor | SkiaSharp | MVVM binding, animated app-style charts, gauges | Version line confusing (core 2.0.x stable, some views still marked rc on NuGet in 2026-11); heavier for 60 Hz data |
| **OxyPlot** | WPF, WinForms, Avalonia | Own renderers | Mature, simple, permissive MIT licence | Slower development; dated defaults |

Rule of thumb: **ScottPlot** for overlays and frametime graphs, **LiveCharts2** for pretty dashboard widgets in WPF/WinUI, **Recharts** for React sites, **ECharts** for heavy web dashboards.

## 9. Code

### Chart tokens (CSS)

Not run — check before use.
```css
/* chart-tokens.css — extends tokens.css from the Design Tokens Starter Kit */
:root {
  --chart-1:#3654CF; --chart-2:#02707E; --chart-3:#037835; --chart-4:#8A5600;
  --chart-5:#B00473; --chart-6:#BB011D; --chart-7:#6929C4; --chart-other:#60636A;
  --chart-grid:#E5E6E9; --chart-axis:#60636A; --chart-tooltip-bg:#FFFFFF;
}
:root[data-theme="dark"] {
  --chart-1:#99B5FE; --chart-2:#3ECCE2; --chart-3:#66D282; --chart-4:#EEA74B;
  --chart-5:#FE8CC5; --chart-6:#FF958E; --chart-7:#C9A7FF; --chart-other:#B4B7BE;
  --chart-grid:#23272C; --chart-axis:#B4B7BE; --chart-tooltip-bg:#1C1F25;
}
/* repeat the dark block inside @media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) {…} } */
.chart text { font-variant-numeric: tabular-nums; }
```

### Recharts (React)

Not run — check before use.
```tsx
// FpsChart.tsx — line chart reading CSS variables so it follows the theme
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine } from 'recharts';

const reduced = typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function FpsChart({ data, refresh }: { data: { t: string; fps: number; low1: number }[]; refresh: number }) {
  return (
    <figure aria-label={`FPS over the session. Target ${refresh} fps.`}>
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={data} margin={{ top: 8, right: 48, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis dataKey="t" stroke="var(--chart-axis)" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} minTickGap={24} />
          <YAxis stroke="var(--chart-axis)" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} width={36} />
          <Tooltip contentStyle={{ background: 'var(--chart-tooltip-bg)', border: '1px solid var(--chart-grid)', borderRadius: 8 }} />
          <ReferenceLine y={refresh} stroke="var(--chart-other)" strokeDasharray="4 4" label={{ value: `${refresh} Hz`, fill: 'var(--chart-axis)', fontSize: 12, position: 'right' }} />
          <Line type="monotone" dataKey="fps" name="FPS" stroke="var(--chart-1)" strokeWidth={2} dot={false} isAnimationActive={!reduced} />
          <Line type="monotone" dataKey="low1" name="1% low" stroke="var(--chart-4)" strokeWidth={2} strokeDasharray="6 3" dot={false} isAnimationActive={!reduced} />
        </LineChart>
      </ResponsiveContainer>
    </figure>
  );
}
```

### Chart.js 4 dark defaults

Not run — check before use.
```js
import Chart from 'chart.js/auto';
const css = getComputedStyle(document.documentElement);
Chart.defaults.color = css.getPropertyValue('--chart-axis').trim();        // tick + legend text
Chart.defaults.borderColor = css.getPropertyValue('--chart-grid').trim();  // gridlines
Chart.defaults.font.family = css.getPropertyValue('--font-sans').trim();
Chart.defaults.font.size = 12;
Chart.defaults.elements.line.borderWidth = 2;
Chart.defaults.elements.point.radius = 0;
if (matchMedia('(prefers-reduced-motion: reduce)').matches) Chart.defaults.animation = false;
```

### ECharts 6 theme registration

Not run — check before use.
```js
import * as echarts from 'echarts';
echarts.registerTheme('galaxy-dark', {
  color: ['#99B5FE', '#3ECCE2', '#66D282', '#EEA74B', '#FE8CC5', '#FF958E', '#C9A7FF', '#B4B7BE'],
  backgroundColor: 'transparent',
  textStyle: { color: '#B4B7BE', fontFamily: 'Inter, Segoe UI, sans-serif' },
  categoryAxis: { axisLine: { show: false }, splitLine: { show: false }, axisLabel: { color: '#B4B7BE' } },
  valueAxis: { axisLine: { show: false }, splitLine: { lineStyle: { color: '#23272C' } }, axisLabel: { color: '#B4B7BE' } },
  tooltip: { backgroundColor: '#1C1F25', borderColor: '#2B2E34', textStyle: { color: '#FAFAFB' } },
});
const chart = echarts.init(document.getElementById('chart'), 'galaxy-dark', { renderer: 'canvas' });
chart.setOption({ aria: { enabled: true }, animation: !matchMedia('(prefers-reduced-motion: reduce)').matches /* …series… */ });
// ECharts 6: switch at runtime with chart.setTheme('galaxy-light') when the app theme changes
```

### ScottPlot 5 real-time frametime graph (WPF)

Not run — check before use.
```xml
<!-- NuGet: ScottPlot.WPF (5.x) -->
<Window xmlns:sp="clr-namespace:ScottPlot.WPF;assembly=ScottPlot.WPF" ...>
  <sp:WpfPlot x:Name="FrametimePlot" Height="180"/>
</Window>
```

Not run — check before use.
```csharp
// FrametimeWindow.xaml.cs — 300-sample rolling frametime line, redrawn at 20 Hz
using System.Windows;
using System.Windows.Threading;
using ScottPlot;
using ScottPlot.Plottables;

public partial class FrametimeWindow : Window
{
    private readonly DataStreamer _stream;
    private readonly DispatcherTimer _timer = new() { Interval = TimeSpan.FromMilliseconds(50) };

    public FrametimeWindow(double refreshHz)
    {
        InitializeComponent();
        var plt = FrametimePlot.Plot;
        plt.FigureBackground.Color = Color.FromHex("#0F1217");
        plt.DataBackground.Color = Color.FromHex("#0F1217");
        plt.Axes.Color(Color.FromHex("#B4B7BE"));
        plt.Grid.MajorLineColor = Color.FromHex("#23272C");

        _stream = plt.Add.DataStreamer(300);
        _stream.Color = Color.FromHex("#99B5FE");
        _stream.LineWidth = 2;
        _stream.ViewScrollLeft();

        var target = plt.Add.HorizontalLine(1000.0 / refreshHz);
        target.Color = Color.FromHex("#767A82");
        target.LinePattern = LinePattern.Dashed;

        plt.Axes.SetLimitsY(0, 50); // fixed range so spikes stand out
        _timer.Tick += (_, _) => { if (_stream.HasNewData) FrametimePlot.Refresh(); };
        _timer.Start();
    }

    // Call from the capture thread via Dispatcher, or buffer and drain on the timer tick
    public void AddFrametime(double ms) => _stream.Add(ms);
}
```

### LiveCharts2 line (WPF, MVVM)

Not run — check before use.
```xml
<!-- NuGet: LiveChartsCore.SkiaSharpView.WPF -->
<lvc:CartesianChart xmlns:lvc="clr-namespace:LiveChartsCore.SkiaSharpView.WPF;assembly=LiveChartsCore.SkiaSharpView.WPF"
                    Series="{Binding Series}" YAxes="{Binding YAxes}" Height="240"
                    AutomationProperties.Name="CPU temperature, last 10 minutes"/>
```

Not run — check before use.
```csharp
using LiveChartsCore;
using LiveChartsCore.SkiaSharpView;
using LiveChartsCore.SkiaSharpView.Painting;
using SkiaSharp;
using System.Collections.ObjectModel;

public partial class TempsViewModel
{
    public ObservableCollection<double> Cpu { get; } = new();
    public ISeries[] Series { get; }
    public Axis[] YAxes { get; } =
    {
        new Axis { MinLimit = 20, MaxLimit = 100, LabelsPaint = new SolidColorPaint(SKColor.Parse("#B4B7BE")),
                   SeparatorsPaint = new SolidColorPaint(SKColor.Parse("#23272C")) { StrokeThickness = 1 },
                   Labeler = v => $"{v:0} °C" }
    };

    public TempsViewModel() =>
        Series = new ISeries[]
        {
            new LineSeries<double>
            {
                Name = "CPU", Values = Cpu, GeometrySize = 0, LineSmoothness = 0.3,
                Stroke = new SolidColorPaint(SKColor.Parse("#99B5FE")) { StrokeThickness = 2 },
                Fill = new SolidColorPaint(SKColor.Parse("#99B5FE").WithAlpha(36)),
            }
        };

    public void Push(double value) { Cpu.Add(value); if (Cpu.Count > 600) Cpu.RemoveAt(0); }
}
```
OxyPlot equivalent: `PlotModel` with `LineSeries { Color = OxyColor.Parse("#99B5FE"), StrokeThickness = 2 }`, `PlotAreaBorderColor = OxyColors.Transparent`, axes with `MajorGridlineStyle = LineStyle.Solid` and `MajorGridlineColor = OxyColor.Parse("#23272C")`, bound to `<oxy:PlotView Model="{Binding Model}"/>`.

## Worked example

**A. Godot platformer — playtest performance panel (WPF dev tool, dark, 760 × 420 card inside the main window).**

Question the panel answers: "Did the playtest run smoothly, and did the quality preset change anything?" So: KPIs for average and 1 % low, one frametime line, events marked.

| Part | Spec |
|---|---|
| Card | `#0F1217`, radius 8, padding 24, title "Level 3 · last playtest" 20/28 Semibold `#FAFAFB`, subtitle "21:04–22:31 · 165 Hz monitor" 12 px `#B4B7BE` |
| KPI row | 3 tiles 200 × 88: **Avg FPS 158**, **1 % low 121** (77 % of avg → "Watch" band, amber `#EEA74B` text label "Some stutter" + icon), **Frametime p99 9.8 ms**; value 32 px tabular, label 12 px `#B4B7BE` |
| Chart | Frametime line, y fixed 0–25 ms (so spikes stand out), x = session time; line 1.5 px kit cyan 400 `#3ECCE2`; target dashed 1 px at 1000 / 165 = 6.06 ms labelled "165 Hz target" |
| Spikes | Points > 2 × median drawn as 4 px dots in `#FF958E`; tooltip "22:12:40 · 31.4 ms" |
| Events | Vertical dashed `#767A82` line + 12 px label at "Quality → High" and "Shader cache rebuilt" |
| Grid | Horizontal only, `#23272C`, ticks at 0/5/10/15/20/25 ms, labels `#B4B7BE` 12 px |
| Glow | One focal series only: `drop-shadow`-equivalent omitted in WPF (cost); the gaming look comes from the cyan line on near-black |
| Empty | "No playtest recorded yet. Run a debug build with the profiler on to see frame times." + "How it works" link |
| Live mode | While the build runs: 1 Hz KPI refresh with EMA (α 0.2), chart scrolls last 120 s; pause scrolling while the pointer is over the chart |
| Accessibility | `AutomationProperties.Name` "Frametime chart: median 6.3 ms, 14 spikes over 20 ms"; "View as table" button exports the samples (time, ms, FPS) |

ScottPlot 5 settings (extends the frametime code above; **check method names against your ScottPlot version**):

Not run — check before use.
```csharp
// Styling only — data plumbing is in the ScottPlot block above
plot.FigureBackground.Color = ScottPlot.Color.FromHex("#0F1217");
plot.DataBackground.Color   = ScottPlot.Color.FromHex("#0F1217");
plot.Axes.Color(ScottPlot.Color.FromHex("#B4B7BE"));
plot.Grid.MajorLineColor    = ScottPlot.Color.FromHex("#23272C");
plot.Axes.SetLimitsY(0, 25);
var target = plot.Add.HorizontalLine(1000.0 / 165);
target.LineColor = ScottPlot.Color.FromHex("#767A82");
target.LinePattern = ScottPlot.LinePattern.Dashed;
target.Text = "165 Hz target";
```

**B. Invoicing SaaS — invoice health (web settings page or WPF dashboard).**

| Element | Spec |
|---|---|
| Score | "Invoice health 82 / 100" 36 px; bullet bar 320 × 12: track `#23272C`, value `#66D282` (good ≥ 80), `#EEA74B` (60–79), `#FF958E` (< 60), target tick at 90 |
| Breakdown | Horizontal bars (not a donut): Overdue 6 · Unsent drafts 4 · Older than 90 days 11 · Disputed 1; bars share one colour `#99B5FE`, **disputed** row gets `#FF958E` + warning icon + "Fix now" |
| Sort | Largest problem first; each row is a link to the filtered invoice list |
| Copy | Title "4 invoices are still unsent drafts" (the takeaway), not "Invoice statistics" |

Not run — check before use.
```css
.bullet { position: relative; inline-size: 320px; block-size: 12px; border-radius: 6px; background: #23272C; }
.bullet > .value { block-size: 100%; border-radius: 6px; inline-size: calc(var(--score) * 1%); background: #66D282; }
.bullet[data-band="watch"] > .value { background: #EEA74B; }
.bullet[data-band="bad"]   > .value { background: #FF958E; }
.bullet > .target { position: absolute; inset-block: -4px; inset-inline-start: 90%; inline-size: 2px; background: #FAFAFB; }
```
```html
<div class="bullet" data-band="good" style="--score:82" role="meter" aria-label="Invoice health"
     aria-valuemin="0" aria-valuemax="100" aria-valuenow="82" aria-valuetext="82 out of 100, good">
  <div class="value"></div><div class="target" aria-hidden="true"></div>
</div>
```

## What great looks like (chart acceptance)

- [ ] **The title states the takeaway** and the chart answers exactly one question.
- [ ] **One accent for the focal series**; others neutral greys or a checked categorical palette — the sleek monochrome-plus-accent look used by Vercel/Linear-style dashboards ([[Sleek SaaS and Web App UI References]]).
- [ ] **Every mark ≥ 3:1** against its background in light and dark; text ≥ 4.5:1; computed, not guessed.
- [ ] **Series distinguishable without colour** (direct labels, markers, dashes) when there are 3+.
- [ ] **Numbers formatted for the locale**, tabular, with units once; deltas say whether up is good.
- [ ] **States designed:** loading skeleton in the chart frame, empty ("No sessions in this range" + change range), error with retry, partial data marked.
- [ ] **Accessible:** text alternative with the takeaway, keyboard tooltips, "View as table".
- [ ] **Performance:** live charts throttled; no full re-render per tick; canvas for > ~5k points.
- [ ] **Truthful:** bars start at 0, gaps for missing data, no smoothing that invents peaks, no dual axes.

## KPI delta semantics (the bug most dashboards ship)

| Metric | Up is | Delta display |
|---|---|---|
| Revenue, active users, FPS, uptime | Good | `▲ 8 %` success colour + "vs last week" |
| Errors, latency, frametime, churn, temperature | Bad | `▲ 8 %` **danger** colour (arrow still up — direction is a fact, colour is the judgement) |
| Neutral counts (sessions, messages) | Neither | Neutral muted colour, arrow only |
| Small samples (< ~30) or new metric | Unknown | No colour; show "—" or "Not enough data" |

Always show the comparison period, and never colour a delta without the sign and arrow (colour-blind users and greyscale printouts).

## Native charts: Swift Charts and Compose

Swift Charts (iOS 16+). Not run — check before use.
```swift
import Charts

struct FrameTimeChart: View {
    let samples: [Sample]           // (t: Date, ms: Double)
    let targetMs: Double            // 1000 / refresh
    var body: some View {
        Chart {
            ForEach(samples) { s in
                LineMark(x: .value("Time", s.t), y: .value("Frame time (ms)", s.ms))
                    .interpolationMethod(.monotone)
                    .foregroundStyle(.tint)
            }
            RuleMark(y: .value("Target", targetMs))
                .lineStyle(StrokeStyle(lineWidth: 1, dash: [4, 4]))
                .foregroundStyle(.secondary)
                .annotation(position: .top, alignment: .leading) { Text("Target").font(.caption2) }
        }
        .chartYScale(domain: 0...25)
        .chartYAxis { AxisMarks(values: [0, 5, 10, 15, 20, 25]) }
        .frame(height: 200)
        .accessibilityLabel("Frame time, median 6.3 ms, 14 spikes over 20 ms")
    }
}
```

Compose: there is no first-party chart library; common choices are Vico (Compose-native) or drawing on `Canvas`. A minimal bar chart with `Canvas` keeps full control. Not run — check before use.
```kotlin
@Composable
fun SimpleBars(values: List<Float>, labels: List<String>, modifier: Modifier = Modifier) {
    val bar = MaterialTheme.colorScheme.primary
    val grid = MaterialTheme.colorScheme.outlineVariant
    val max = (values.maxOrNull() ?: 1f).coerceAtLeast(1f)
    Canvas(modifier.fillMaxWidth().height(160.dp).semantics {
        contentDescription = labels.zip(values).joinToString { (l, v) -> "$l ${v.toInt()}" }
    }) {
        val w = size.width / (values.size * 1.5f)
        for (i in 0..4) { val y = size.height * i / 4; drawLine(grid, Offset(0f, y), Offset(size.width, y), 1f) }
        values.forEachIndexed { i, v ->
            val h = size.height * v / max
            drawRoundRect(bar, Offset(i * w * 1.5f + w * 0.25f, size.height - h), Size(w, h), CornerRadius(4f, 4f))
        }
    }
}
```

## Charts in games and Roblox

- **Stat bars, not charts:** player stats (damage, speed, luck) read best as horizontal bars with numbers and a comparison delta ("+12 ▲") — see [[Game Menus Inventory Shop and Onboarding]].
- **Leaderboards are tables:** rank, avatar, name, value right-aligned with tabular-style digits; highlight the player's own row; show the player's rank even if outside the top 10 (sticky bottom row).
- **Roblox bar chart:** Frames inside a `UIListLayout` (horizontal), each bar's `Size = UDim2.fromScale(1/n - gap, value/max)` anchored bottom (`AnchorPoint = Vector2.new(0, 1)`), labels as TextLabels; tween height on open only.
- **Godot:** draw with `_draw()` (`draw_polyline`, `draw_rect`) in a Control; update on data change, not every frame.
- **Unity:** UI Toolkit `generateVisualContent` + `Painter2D` for lines; uGUI with a custom `Graphic` mesh for many points.

## Discord bot charts (images in messages)

Discord cannot render interactive charts, so bots send **images**:
- Render server-side (Chart.js via a Node canvas package, Vega-Lite, or a headless browser) at **2×** (e.g. 1600 × 900 for a 800 × 450 display), dark theme by default because most Discord users use dark — but test on light too.
- Keep text ≥ 24 px at 2× (≥ 12 px displayed); 1–3 series; title with the takeaway.
- Always include the key numbers as **message text** (or embed fields) and give the attachment a description (alt text) — images alone fail screen readers and search.
- Cache images; regenerate at most every few minutes for busy servers.

Not run — check before use (`chartjs-node-canvas` or similar; check package status).
```ts
import { ChartJSNodeCanvas } from "chartjs-node-canvas";
import { AttachmentBuilder } from "discord.js";

const canvas = new ChartJSNodeCanvas({ width: 1600, height: 900, backgroundColour: "#1A1B1E" });
export async function activityChart(days: string[], counts: number[]) {
  const png = await canvas.renderToBuffer({
    type: "bar",
    data: { labels: days, datasets: [{ data: counts, backgroundColor: "#7C8CFF", borderRadius: 6 }] },
    options: {
      plugins: { legend: { display: false }, title: { display: true, text: "Messages per day (last 7 days)", color: "#EDEEF0", font: { size: 40 } } },
      scales: { x: { ticks: { color: "#A7AAB1", font: { size: 28 } }, grid: { display: false } },
                y: { beginAtZero: true, ticks: { color: "#A7AAB1", font: { size: 28 } }, grid: { color: "rgba(255,255,255,0.06)" } } },
    },
  });
  return new AttachmentBuilder(png, { name: "activity.png", description: `Messages per day: ${days.map((d, i) => `${d} ${counts[i]}`).join(", ")}` });
}
```

## Second worked example: Discord bot server analytics (dashboard + in-Discord)

| Surface | Spec |
|---|---|
| Dashboard KPI row | Members 12,480 (▲ 2.1 % vs last 30 days, success), Messages/day 3,912 (▼ 6 %, **neutral** colour — fewer messages is not necessarily bad), Joins − leaves +214 (success), Mod actions 37 (▲ 12 %, **danger-tinted** because more incidents is bad) |
| Focal chart | Messages per day, 30 days, area line in accent `#7C8CFF` with 12 % fill, other series off by default; annotation "Event: Game night" on the spike day |
| Breakdown | Top channels as sorted horizontal bars (one colour), each row links to the channel's stats |
| Heatmap | Activity by weekday × hour, single-hue sequential (dark: low = `#1F2230`, high = `#C9CFFF`; check contrast of labels on each cell), legend with numbers |
| Table | Top members: rank, name (with `<bdi>`), messages (right-aligned, tabular), last active (relative time via `Intl.RelativeTimeFormat`) |
| States | Bot newly added: "Collecting data — stats appear after 24 hours" with a progress hint; analytics module off: ghost preview + Turn on |
| In Discord | `/stats` sends the 7-day bar image (2× PNG, alt text with values) + 3 embed fields: Members, Messages today, Most active channel |

References: [[Discord Bot Dashboard and Website UI References]] (Statbot-style dashboards), [[Discord Bot Features That Make a Great Bot]].

## Common AI mistakes with charts

| AI tends to… | Fix |
|---|---|
| Use a pie chart for 8 categories | Sorted horizontal bars |
| Colour every series with a random bright palette | Focal accent + neutral, or the checked palettes above |
| Put a legend far from the lines | Direct labels |
| Colour deltas green when up regardless of metric | Delta semantics table |
| Animate on every data update | Animate on first render only (≤ 500 ms) |
| Leave default library tooltips/fonts (Arial 12 px, black tooltips in dark mode) | Theme fonts, colours and tooltip surface from tokens |
| Start bar axes at the minimum value | Bars from 0 |
| Show `0` for missing data | Gaps / "—" |
| Send chart images to Discord without text | Values in text + attachment description |

## Pitfalls

| Mistake | Fix |
|---|---|
| Light palette reused in dark mode | Switch to the 400 steps; 700 steps are ~3:1 on `#0F1217` |
| Rainbow or red/green-only encoding | Okabe–Ito or viridis; add labels/markers |
| Legend far from the data | Direct labels at line ends |
| Bar chart y-axis starting at 80 | Bars start at 0; use a line or dot plot to show small differences |
| Re-rendering a React chart on every frame | Throttle to 1–2 Hz for numbers, 20–30 Hz for graphs; use canvas libraries for > 5k points |
| Average FPS only | Add 1 % lows and a frametime graph |
| Gauge colour as the only state | Text state ("Hot") + threshold ticks |
| Tooltip only on hover | Also on keyboard focus; offer a table |
| Dual y-axes | Two aligned small charts |
| Glow on every series | Glow one focal series at most; keep gridlines plain |
| Temperature bands hard-coded as universal | Make thresholds settings; read hardware limits where available |

## Checklist
- [ ] Chart type matches the question; title states the takeaway.
- [ ] Palette from this note, checked ≥ 3:1 on the actual background in both themes.
- [ ] 3+ series have labels, markers or dashes, not colour alone.
- [ ] Gridlines faint, axis text `text-muted`, numbers tabular and locale-formatted.
- [ ] Missing data shows as gaps; bars start at 0.
- [ ] Live charts throttled; animations off under reduced motion.
- [ ] Text alternative and a table view exist; keyboard can reach tooltips.
- [ ] Windows high contrast handled for Skia-drawn charts.

## FAQ

**Which chart do I use for FPS?**
A frametime line (fixed y-range, target line at 1000 / refresh rate) plus KPI numbers for average and 1 % low. Average FPS alone hides stutter.

**Donut or bar for a breakdown?**
Horizontal bars, almost always — easier to compare and to label. Use a donut only for 2–3 parts where the "share of whole" is the point.

**How often should a live chart update?**
Numbers 1–2 times per second; graph lines 20–30 Hz at most. Smooth readouts with an exponential moving average so they don't jitter.

**Can I use the neon cyan for chart lines?**
For one focal series on dark backgrounds, yes (it is very high contrast). For several series use the kit's 400-step palette or Okabe–Ito so the series are distinguishable.

**Which .NET chart library for a WPF utility or game dev tool?**
ScottPlot 5 for fast real-time frametime graphs; LiveCharts2 if you want MVVM bindings and animation (check its WPF package status first). See section 8.

**How do I make a chart accessible?**
A text alternative stating the takeaway, keyboard-reachable tooltips, a "View as table" option, and series that differ by more than colour. See [[Accessibility Checklist]].

**Should temperature thresholds be fixed?**
No — make them settings with sensible defaults; hardware limits vary. Read the GPU's limits where the API exposes them ([[GPU Telemetry - Temps, Clocks and Power]]).
**How do I make charts look "sleek" like premium SaaS dashboards?**
Monochrome greys for context, one accent for the focal series, no chart borders, horizontal gridlines at 6–8 % contrast, tabular numbers, tooltips styled like the app's popovers, and generous whitespace around the chart. See [[What Makes a UI Feel Sleek - Patterns and Recipes]].

**Should tables be preferred over charts?**
When users need exact values or will look up specific rows, yes. Use charts for shape (trend, comparison, distribution) and tables for lookup; often a chart with a "View as table" toggle serves both.

**Can Swift Charts and Compose charts share a design with the web dashboard?**
Share tokens (colours, gridline contrast, type sizes) and chart choice rules; let each platform render natively.

## Unverified / changes fast
- ScottPlot styling calls in the worked example (`FigureBackground`, `DataBackground`, `HorizontalLine.Text`) are from memory — **unverified** for your version.
- Library versions as of 2026-11: Recharts 3.x, ECharts 6.0 (released 2025), Chart.js 4.x, ScottPlot 5.x, LiveCharts2 core 2.0.x (WPF view package listed as rc on some NuGet pages), OxyPlot 2.x. Check NuGet/npm before installing.
- ScottPlot 5 API names (`DataStreamer`, `ViewScrollLeft`, `Axes.Color`) and LiveCharts2 property names are from memory of current docs; check against your version.
- FPS/temperature bands are defaults, not hardware specs.
- Carbon's dark-theme categorical order was not read on 2026-11-28; only the light order above is confirmed.
- `chartjs-node-canvas` maintenance status and native canvas dependency on your host — check before deploying a bot.
- Vico (Compose charts) API changes between major versions.
- Discord attachment `description` (alt text) support in your discord.js version.

## Real-world references
- [[Dashboard and Settings Screen References]] — NZXT CAM, Stripe and Vercel dashboards.
- [[Screen Blueprints - Common App and Web Screens]] — dashboard blueprint with KPI row and states.
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — PresentMon, CapFrameX and LibreHardwareMonitor for frametime and sensor data.
- [[Reference Repos - Websites and Web Apps]] — Umami and Plausible for web analytics charts.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — data grid and tooltip behaviour.
- IBM Carbon data visualisation — https://carbondesignsystem.com/data-visualization/color-palettes/
- Fluent 2 — https://fluent2.microsoft.design/
- GOV.UK Design System (plain-language data and tables) — https://design-system.service.gov.uk/
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] — tabular numbers, borders vs shadows and density rules for dashboards.
- [[Sleek SaaS and Web App UI References]] — Vercel, Supabase, Dub and Mercury dashboards with restrained charts.
- [[Discord Bot Dashboard and Website UI References]] — Statbot and similar server-analytics dashboards.
- [[Sleek Mobile App UI References]] — mobile charts in Oura, Copilot and Flighty.

## Sources
- IBM Carbon – Data visualisation colour palettes (categorical order and hex, sequential/diverging rules, separate alert colours; checked 2026-11): https://carbondesignsystem.com/data-visualization/color-palettes/
- Okabe & Ito – Color Universal Design (CUD) palette: https://jfly.uni-koeln.de/color/
- W3C – Understanding SC 1.4.11 Non-text Contrast: https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
- W3C – Understanding SC 1.4.1 Use of Color: https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html
- Apache ECharts 6 new features (default theme change, dynamic theme switching; checked 2026-11): https://echarts.apache.org/handbook/en/basics/release-note/v6-feature
- LiveCharts2 releases and NuGet (version status; checked 2026-11): https://github.com/beto-rodriguez/LiveCharts2/releases · https://www.nuget.org/packages/LiveChartsCore.SkiaSharpView.WPF
- ScottPlot 5 cookbook: https://scottplot.net/cookbook/5/ · Recharts: https://recharts.org · Chart.js: https://www.chartjs.org/docs/latest/ · OxyPlot: https://oxyplot.github.io
- Palette contrast values: computed locally 2026-11-28 (WCAG 2.x relative luminance).
- Apple Developer – Swift Charts: https://developer.apple.com/documentation/charts
- Vico (Compose charts): https://github.com/patrykandpatrick/vico
- Chart.js – Configuration: https://www.chartjs.org/docs/latest/configuration/

## Related
- [[App Layout Patterns - Dashboards, Settings and Tray Popups]] — KPI tiles and dashboard layout
- [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] — where the palette steps come from
- [[Dark Mode, Glass and Neon Styles Done Right]] — glow and neon rules
- [[FPS Counter and Frametime Capture with PresentMon]] · [[Overlays, Widgets and Desktop Skins Build Guide]]
- [[Accessibility Checklist]] · [[Motion and Micro-interactions]]
- [[Dashboard and Settings Screen References]] · [[UI Design MOC]]
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] · [[Discord Bot Dashboard and Website UI References]] · [[Sleek SaaS and Web App UI References]]
