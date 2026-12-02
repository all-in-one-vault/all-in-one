"""Generate .obsidian/snippets/graph-solar-system.css: an animated solar system around the graph.

Layers (all behind the graph canvas, pointer-events off):
  leaf background  : deep-space gradient
  leaf ::before    : tilted orbit rings, an asteroid belt, planets (one ringed, one with a moon) riding
                     the rings via SVG <animateMotion>, a faint core glow, and shooting stars
  leaf ::after     : a distant spiral galaxy in the top-right corner, turned slowly by CSS
  view-content ::before / ::after (from graph-galaxy.css): nebula drift + twinkling stars
"""
import math, random, urllib.parse
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / ".obsidian" / "snippets" / "graph-solar-system.css"
random.seed(7)
W, H = 1600, 1000
CX, CY = 800, 520
TILT = -13

RINGS = [  # rx, ry, colour, opacity, dash
    (300, 92, "#f472b6", .30, "5 7"),
    (430, 132, "#a78bfa", .34, None),
    (575, 176, "#38bdf8", .30, "2 8"),
    (760, 232, "#2dd4bf", .24, None),
]
BELT = (660, 202)   # asteroid belt between rings 3 and 4

def ell_path(rx, ry):
    return f"M{CX-rx},{CY} a{rx},{ry} 0 1,0 {2*rx},0 a{rx},{ry} 0 1,0 {-2*rx},0"

def enc(svg):
    s = svg.replace('"', "'").replace("%", "%25").replace("#", "%23").replace("<", "%3C").replace(">", "%3E")
    return "data:image/svg+xml," + s

def planet(pid, r, c1, c2, glow, ring=False, moon=False):
    g = [f"<circle r='{r*2.6:.1f}' fill='url(#glow{pid})'/>",
         f"<circle r='{r}' fill='url(#body{pid})'/>"]
    if ring:
        g.insert(1, f"<ellipse rx='{r*2.1:.1f}' ry='{r*0.55:.1f}' fill='none' stroke='{c1}' stroke-opacity='.75' stroke-width='{r*0.28:.1f}' transform='rotate(-18)'/>")
        g.append(f"<path d='M{-r*2.1:.1f},0 a{r*2.1:.1f},{r*0.55:.1f} 0 0,0 {r*4.2:.1f},0' fill='none' stroke='{c1}' stroke-opacity='.85' stroke-width='{r*0.28:.1f}' transform='rotate(-18)'/>")
    if moon:
        g.append(f"<g><circle cx='{r*2.4:.1f}' cy='0' r='{max(1.6, r*0.28):.1f}' fill='#e5e7ff'/>"
                 f"<animateTransform attributeName='transform' type='rotate' values='0;360' dur='9s' repeatCount='indefinite'/></g>")
    defs = (f"<radialGradient id='body{pid}' cx='.35' cy='.32' r='.8'><stop offset='0' stop-color='#ffffff'/>"
            f"<stop offset='.35' stop-color='{c1}'/><stop offset='1' stop-color='{c2}'/></radialGradient>"
            f"<radialGradient id='glow{pid}'><stop offset='.3' stop-color='{glow}' stop-opacity='.45'/>"
            f"<stop offset='1' stop-color='{glow}' stop-opacity='0'/></radialGradient>")
    return defs, "".join(g)

PLANETS = [  # ring index, radius, colours, period s, start offset (0..1), ringed, moon
    (0, 5.5, "#fbcfe8", "#be185d", "#f472b6", 46, .10, False, False),
    (1, 9.0, "#ddd6fe", "#5b21b6", "#a78bfa", 78, .55, True, False),
    (2, 7.0, "#bae6fd", "#0369a1", "#38bdf8", 112, .30, False, True),
    (3, 11.0, "#fde68a", "#b45309", "#fbbf24", 170, .80, True, False),
    (3, 4.5, "#99f6e4", "#0f766e", "#2dd4bf", 170, .30, False, False),
    (1, 4.0, "#fecaca", "#b91c1c", "#f87171", 78, .05, False, False),
    (2, 5.0, "#e0f2fe", "#4338ca", "#818cf8", 112, .78, False, False),
]

def build(animated: bool) -> str:
    defs, body = [], []
    defs.append("<radialGradient id='core'><stop offset='0' stop-color='#fff7d6' stop-opacity='.20'/>"
                "<stop offset='.35' stop-color='#c4b5fd' stop-opacity='.10'/><stop offset='1' stop-color='#7c3aed' stop-opacity='0'/></radialGradient>"
                "<linearGradient id='trail' x1='0' x2='1'><stop offset='0' stop-color='#fff' stop-opacity='0'/>"
                "<stop offset='1' stop-color='#fff' stop-opacity='.95'/></linearGradient>")
    body.append(f"<circle cx='{CX}' cy='{CY}' r='300' fill='url(#core)'/>")
    sys_ = [f"<g transform='rotate({TILT} {CX} {CY})'>"]
    for i, (rx, ry, col, op, dash) in enumerate(RINGS):
        d = f" stroke-dasharray='{dash}' stroke-linecap='round'" if dash else ""
        sys_.append(f"<path id='o{i}' d='{ell_path(rx, ry)}' fill='none' stroke='{col}' stroke-opacity='{op}' stroke-width='1.3'{d}/>")
        # faint wide halo so rings read as glowing lanes
        sys_.append(f"<ellipse cx='{CX}' cy='{CY}' rx='{rx}' ry='{ry}' fill='none' stroke='{col}' stroke-opacity='{op*0.25:.3f}' stroke-width='7'/>")
    # asteroid belt: scattered rocks on an ellipse, the whole belt turning slowly
    belt = ["<g>"]
    for k in range(70):
        a = random.uniform(0, 2 * math.pi)
        jit = random.uniform(-14, 14)
        x = CX + (BELT[0] + jit) * math.cos(a)
        y = CY + (BELT[1] + jit * 0.3) * math.sin(a)
        r = random.choice([0.8, 1.0, 1.2, 1.6, 2.0])
        o = random.uniform(.35, .8)
        belt.append(f"<circle cx='{x:.1f}' cy='{y:.1f}' r='{r}' fill='#d6ccff' fill-opacity='{o:.2f}'/>")
    if animated:
        # rotating an ellipse-shaped belt about its centre looks like slow drift along the belt
        belt.append(f"<animateTransform attributeName='transform' type='rotate' values='0 {CX} {CY};2 {CX} {CY};0 {CX} {CY}' dur='60s' repeatCount='indefinite'/>")
    belt.append("</g>")
    sys_.extend(belt)
    for n, (ri, r, c1, c2, glow, period, start, ring, moon) in enumerate(PLANETS):
        d, g = planet(n, r, c1, c2, glow, ring, moon and animated)
        defs.append(d)
        rx, ry = RINGS[ri][0], RINGS[ri][1]
        if animated:
            begin = -start * period
            sys_.append(f"<g>{g}<animateMotion dur='{period}s' begin='{begin:.1f}s' repeatCount='indefinite'>"
                        f"<mpath href='#o{ri}'/></animateMotion></g>")
        else:
            a = math.pi + start * 2 * math.pi  # path starts at the left end and runs counter-clockwise on screen
            x, y = CX + rx * math.cos(a), CY - ry * math.sin(a)
            sys_.append(f"<g transform='translate({x:.1f} {y:.1f})'>{g}</g>")
    sys_.append("</g>")
    body.extend(sys_)
    if animated:
        # two shooting stars, each visible for ~1.2 s of a long cycle
        for (x0, y0, x1, y1, dur, begin) in [(-200, 120, 700, 420, 13, 3), (900, -60, 1750, 260, 19, 11)]:
            ang = math.degrees(math.atan2(y1 - y0, x1 - x0))
            body.append(
                f"<g opacity='0'><g transform='rotate({ang:.1f})'><rect x='-140' y='-1' width='140' height='2' rx='1' fill='url(#trail)'/>"
                f"<circle r='2.2' fill='#fff'/></g>"
                f"<animateMotion path='M{x0},{y0} L{x1},{y1}' dur='{dur}s' begin='{begin}s' repeatCount='indefinite' keyPoints='0;0;1;1' keyTimes='0;.80;.88;1' calcMode='linear'/>"
                f"<animate attributeName='opacity' values='0;0;1;0;0' keyTimes='0;.80;.83;.88;1' dur='{dur}s' begin='{begin}s' repeatCount='indefinite'/></g>")

    # ---- extra scenery ----
    # gas giant rising from the bottom-left corner, with bands and a glowing atmosphere
    defs.append("<clipPath id='gg'><circle cx='-40' cy='1130' r='430'/></clipPath>"
                "<linearGradient id='bands' x1='0' y1='0' x2='.35' y2='1'>"
                "<stop offset='0' stop-color='#4c1d95'/><stop offset='.18' stop-color='#7c3aed'/><stop offset='.26' stop-color='#c026d3'/>"
                "<stop offset='.34' stop-color='#6d28d9'/><stop offset='.46' stop-color='#1e3a8a'/><stop offset='.55' stop-color='#0e7490'/>"
                "<stop offset='.63' stop-color='#312e81'/><stop offset='.78' stop-color='#581c87'/><stop offset='1' stop-color='#0b0620'/></linearGradient>"
                "<radialGradient id='ggshade' cx='.78' cy='.12' r='.95'><stop offset='0' stop-color='#fff' stop-opacity='.18'/>"
                "<stop offset='.45' stop-color='#000' stop-opacity='0'/><stop offset='1' stop-color='#000' stop-opacity='.75'/></radialGradient>"
                "<radialGradient id='atmo'><stop offset='.86' stop-color='#22d3ee' stop-opacity='0'/>"
                "<stop offset='.93' stop-color='#38bdf8' stop-opacity='.45'/><stop offset='.97' stop-color='#a78bfa' stop-opacity='.25'/>"
                "<stop offset='1' stop-color='#a78bfa' stop-opacity='0'/></radialGradient>")
    gas = ["<g opacity='.62'><circle cx='-40' cy='1130' r='470' fill='url(#atmo)'/>",
           "<g clip-path='url(#gg)'><rect x='-470' y='700' width='900' height='900' fill='url(#bands)'>"]
    if animated:
        gas.append("<animateTransform attributeName='transform' type='translate' values='0 0;-40 18;0 0' dur='80s' repeatCount='indefinite'/>")
    gas.append("</rect><circle cx='-40' cy='1130' r='430' fill='url(#ggshade)'/></g>"
               "<ellipse cx='-40' cy='1130' rx='640' ry='96' transform='rotate(-24 -40 1130)' fill='none' stroke='#c4b5fd' stroke-opacity='.35' stroke-width='14'/>"
               "<ellipse cx='-40' cy='1130' rx='600' ry='86' transform='rotate(-24 -40 1130)' fill='none' stroke='#f0abfc' stroke-opacity='.22' stroke-width='6'/></g>")
    body.insert(0, "".join(gas))

    # four-point sparkle stars that flare in turn
    for k, (sx, sy, s, col, dur) in enumerate([(240, 140, 9, "#ffffff", 4.2), (1380, 760, 7, "#bae6fd", 5.1),
            (1080, 90, 6, "#fbcfe8", 3.7), (420, 820, 6, "#fde68a", 4.8), (1500, 420, 8, "#ffffff", 6.0),
            (700, 60, 5, "#c4b5fd", 4.4), (980, 930, 6, "#99f6e4", 5.6), (130, 520, 5, "#ffffff", 3.9)]):
        star = (f"<path d='M{sx},{sy-s} Q{sx+s*.12},{sy-s*.12} {sx+s},{sy} Q{sx+s*.12},{sy+s*.12} {sx},{sy+s} "
                f"Q{sx-s*.12},{sy+s*.12} {sx-s},{sy} Q{sx-s*.12},{sy-s*.12} {sx},{sy-s}Z' fill='{col}'")
        if animated:
            body.append(star + f" opacity='.2'><animate attributeName='opacity' values='.15;1;.15' dur='{dur}s' begin='{k*0.7:.1f}s' repeatCount='indefinite'/></path>")
        else:
            body.append(star + " opacity='.6'/>")

    if animated:
        # the core breathes
        body.append(f"<circle cx='{CX}' cy='{CY}' r='190' fill='url(#core)'><animate attributeName='opacity' values='.3;1;.3' dur='9s' repeatCount='indefinite'/></circle>")
        # light sparks racing along the rings
        sp = [f"<g transform='rotate({TILT} {CX} {CY})'>"]
        for ri, dur, col, beg in [(0, 14, "#fbcfe8", 0), (1, 19, "#ddd6fe", -6), (2, 26, "#bae6fd", -3), (3, 34, "#99f6e4", -20), (1, 19, "#ddd6fe", -15)]:
            sp.append(f"<g><circle r='5' fill='{col}' fill-opacity='.18'/><circle r='1.8' fill='{col}'/>"
                      f"<animateMotion dur='{dur}s' begin='{beg}s' repeatCount='indefinite'><mpath href='#o{ri}'/></animateMotion></g>")
        sp.append("</g>")
        body.extend(sp)
        # a comet on a long, off-centre orbit; its tail always trails behind it
        defs.append("<linearGradient id='ctail' x1='0' x2='1'><stop offset='0' stop-color='#67e8f9' stop-opacity='0'/>"
                    "<stop offset='.7' stop-color='#a5f3fc' stop-opacity='.5'/><stop offset='1' stop-color='#ffffff' stop-opacity='.95'/></linearGradient>"
                    "<radialGradient id='chead'><stop offset='0' stop-color='#fff'/><stop offset='.4' stop-color='#cffafe' stop-opacity='.8'/>"
                    "<stop offset='1' stop-color='#22d3ee' stop-opacity='0'/></radialGradient>")
        body.append("<g><path d='M-170,0 Q-60,-7 0,-3 L0,3 Q-60,7 -170,0Z' fill='url(#ctail)'/>"
                    "<path d='M-110,0 Q-40,-14 0,-4 L0,4 Q-40,14 -110,0Z' fill='url(#ctail)' opacity='.45'/>"
                    "<circle r='9' fill='url(#chead)'/><circle r='2.4' fill='#fff'/>"
                    "<animateMotion dur='48s' repeatCount='indefinite' rotate='auto' "
                    "path='M1700,80 C1300,180 900,250 520,520 C260,700 380,980 760,940 C1150,900 1500,600 1700,80'/></g>")
    return (f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {W} {H}' preserveAspectRatio='xMidYMid slice'>"
            f"<defs>{''.join(defs)}</defs>{''.join(body)}</svg>")

def galaxy() -> str:
    pts = []
    for arm in range(2):
        for i in range(140):
            t = i / 140
            ang = arm * math.pi + t * 3.4 * math.pi
            rad = 6 + t * 92
            x = 100 + rad * math.cos(ang) + random.uniform(-4, 4) * t
            y = 100 + rad * math.sin(ang) + random.uniform(-4, 4) * t
            r = random.choice([0.6, 0.8, 1.0, 1.3]) * (1.2 - t * 0.5)
            col = random.choice(["#ffffff", "#e9d5ff", "#bae6fd", "#fbcfe8", "#c4b5fd"])
            pts.append(f"<circle cx='{x:.1f}' cy='{y:.1f}' r='{r:.2f}' fill='{col}' fill-opacity='{(1 - t) * 0.85 + 0.1:.2f}'/>")
    return ("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'><defs><radialGradient id='c'>"
            "<stop offset='0' stop-color='#fff8e1' stop-opacity='.95'/><stop offset='.25' stop-color='#f5d0fe' stop-opacity='.55'/>"
            "<stop offset='1' stop-color='#a78bfa' stop-opacity='0'/></radialGradient><radialGradient id='h'>"
            "<stop offset='0' stop-color='#8b5cf6' stop-opacity='.25'/><stop offset='1' stop-color='#8b5cf6' stop-opacity='0'/></radialGradient></defs>"
            "<circle cx='100' cy='100' r='98' fill='url(#h)'/>" + "".join(pts) +
            "<circle cx='100' cy='100' r='26' fill='url(#c)'/></svg>")

anim, still, gal = enc(build(True)), enc(build(False)), enc(galaxy())
L = '.workspace-leaf-content[data-type="graph"]'
css = f"""/* Graph Solar System: planets orbit the graph on tilted rings, with an asteroid belt, shooting stars
   and a slowly turning spiral galaxy in the corner. Sits behind the graph (graph-galaxy.css keeps the
   nebula and twinkling stars). Turn off in Settings -> Appearance -> CSS snippets (graph-solar-system).
   Generated file: edit Notes/.tools/make_solar.py and run it, not this CSS. */

{L} {{
  position: relative;
  isolation: isolate;
  background:
    radial-gradient(ellipse 55% 45% at 20% 28%, rgba(124, 58, 237, 0.26), transparent 70%),
    radial-gradient(ellipse 50% 42% at 80% 72%, rgba(236, 72, 153, 0.16), transparent 70%),
    radial-gradient(ellipse 45% 35% at 60% 8%, rgba(56, 189, 248, 0.14), transparent 70%),
    radial-gradient(ellipse at 50% 50%, #0e0b24 0%, #05040c 78%) !important;
}}
{L} > .view-content {{ background: transparent !important; }}
{L} .view-header {{ position: relative; z-index: 2; }}

/* the solar system: rings, belt, planets, shooting stars */
{L}::before {{
  content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none; opacity: .9;
  background: url("{anim}") center 52% / cover no-repeat;
  animation: aio-solar-sway 36s ease-in-out infinite alternate;
}}
@keyframes aio-solar-sway {{ from {{ rotate: -1.5deg; scale: 1; }} to {{ rotate: 1.5deg; scale: 1.04; }} }}

/* a distant spiral galaxy, turning slowly */
{L}::after {{
  content: ""; position: absolute; z-index: -1; pointer-events: none;
  width: min(30vmin, 300px); aspect-ratio: 1; right: 4%; top: 7%;
  background: url("{gal}") center / contain no-repeat;
  opacity: .75; transform-origin: center;
  rotate: -24deg; scale: 1 .46;          /* tilt the disc: applied after the spin below */
  animation: aio-galaxy-spin 240s linear infinite;
}}
@keyframes aio-galaxy-spin {{ from {{ transform: rotate(0deg); }} to {{ transform: rotate(360deg); }} }}

/* still version for anyone who asks Windows for less motion */
@media (prefers-reduced-motion: reduce) {{
  {L}::before {{ background-image: url("{still}"); animation: none; }}
  {L}::after {{ animation: none; }}
}}
"""
OUT.write_text(css, encoding="utf-8")
print(f"wrote {OUT} ({len(css)/1024:.0f} KB)")
