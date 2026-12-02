"""Generate .obsidian/snippets/newtab-galaxy.css: Obsidian's empty "New tab" screen as a cinematic launch bay.

Layers (all behind the buttons, pointer-events off). Heavy artwork is drawn once as STATIC SVG (filters
are expensive to re-render), and all motion is done with cheap CSS transforms/opacity:
  tab background         : deep-space gradients + a painted nebula (static, turbulence filter) + twinkling stars
  tab ::before           : the planet: turbulent cloud bands, a storm, night-side city lights, terminator shading,
                           a glowing atmosphere, rings with gaps and a ring shadow, and a sunrise flare on the limb
  tab ::after            : a cratered moon on a tilted orbit
  view-content ::before  : aurora curtains (static SVG, swayed by CSS)
  view-content ::after   : slow parallax dust layer
  container ::before/after : holographic title + "system online" kicker
  action-list ::before/after: subtitle + HUD frame and orbit ring behind the buttons
Run:  python "Notes/.tools/make_newtab.py"  (from the vault folder)
"""
import math, random
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / ".obsidian" / "snippets" / "newtab-galaxy.css"
random.seed(11)

def enc(svg):
    s = svg.replace('"', "'").replace("%", "%25").replace("#", "%23").replace("<", "%3C").replace(">", "%3E")
    return "data:image/svg+xml," + s

def sparkle(x, y, s):
    return (f"M{x:.1f},{y-s:.1f} Q{x+s*.12:.1f},{y-s*.12:.1f} {x+s:.1f},{y:.1f} Q{x+s*.12:.1f},{y+s*.12:.1f} {x:.1f},{y+s:.1f} "
            f"Q{x-s*.12:.1f},{y+s*.12:.1f} {x-s:.1f},{y:.1f} Q{x-s*.12:.1f},{y-s*.12:.1f} {x:.1f},{y-s:.1f}Z")

COLS = ["#ffffff", "#e9d5ff", "#bae6fd", "#fbcfe8", "#fde68a", "#99f6e4", "#c4b5fd"]

# ---------------------------------------------------------------- stars (small tile, SMIL twinkle is cheap: no filters)
def starfield(animated=True):
    out = []
    for _ in range(55):
        x, y = random.uniform(0, 700), random.uniform(0, 700)
        r = random.choice([0.5, 0.7, 0.9, 1.1, 1.4])
        c = random.choice(COLS)
        if animated and random.random() < .55:
            out.append(f"<circle cx='{x:.0f}' cy='{y:.0f}' r='{r}' fill='{c}'><animate attributeName='opacity' values='1;.12;1' "
                       f"dur='{random.uniform(2.2,5.5):.1f}s' begin='{random.uniform(0,5):.1f}s' repeatCount='indefinite'/></circle>")
        else:
            out.append(f"<circle cx='{x:.0f}' cy='{y:.0f}' r='{r}' fill='{c}' opacity='.65'/>")
    for _ in range(7):
        x, y, s = random.uniform(20, 680), random.uniform(20, 680), random.uniform(3, 6)
        anim = (f"<animate attributeName='opacity' values='.1;1;.1' dur='{random.uniform(3,6):.1f}s' "
                f"begin='{random.uniform(0,4):.1f}s' repeatCount='indefinite'/>") if animated else ""
        out.append(f"<path d='{sparkle(x, y, s)}' fill='{random.choice(COLS)}' opacity='.5'>{anim}</path>")
    return f"<svg xmlns='http://www.w3.org/2000/svg' width='700' height='700' viewBox='0 0 700 700'>{''.join(out)}</svg>"

# ---------------------------------------------------------------- painted nebula (static)
def nebula():
    return ("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 900' preserveAspectRatio='xMidYMid slice'><defs>"
            "<filter id='n' x='0' y='0' width='100%' height='100%'>"
            "<feTurbulence type='fractalNoise' baseFrequency='0.0022 0.0035' numOctaves='5' seed='7' result='t'/>"
            "<feColorMatrix in='t' type='matrix' values='"
            "0 0 0 0 0.55  0 0 0 0 0.25  0 0 0 0 0.95  0 0 0 2.4 -1.35' result='violet'/>"
            "<feTurbulence type='fractalNoise' baseFrequency='0.003 0.004' numOctaves='4' seed='23' result='t2'/>"
            "<feColorMatrix in='t2' type='matrix' values='"
            "0 0 0 0 0.10  0 0 0 0 0.75  0 0 0 0 0.95  0 0 0 2.4 -1.45' result='cyan'/>"
            "<feTurbulence type='fractalNoise' baseFrequency='0.0028' numOctaves='4' seed='41' result='t3'/>"
            "<feColorMatrix in='t3' type='matrix' values='"
            "0 0 0 0 0.95  0 0 0 0 0.30  0 0 0 0 0.65  0 0 0 2.4 -1.5' result='pink'/>"
            "<feMerge><feMergeNode in='violet'/><feMergeNode in='cyan'/><feMergeNode in='pink'/></feMerge></filter>"
            "<radialGradient id='fade' cx='.5' cy='.35' r='.75'><stop offset='0' stop-color='#fff'/><stop offset='1' stop-color='#fff' stop-opacity='.25'/></radialGradient>"
            "<mask id='m'><rect width='1600' height='900' fill='url(#fade)'/></mask></defs>"
            "<rect width='1600' height='900' filter='url(#n)' mask='url(#m)' opacity='.22'/></svg>")

# ---------------------------------------------------------------- the planet (static, richly layered)
PCX, PCY, PR = 800, 1760, 1060   # centre below the frame; the top of the disc rises to y=700

def planet():
    lights = "".join(
        f"<circle cx='{random.uniform(80,1520):.0f}' cy='{random.uniform(790,900):.0f}' r='{random.choice([.7,.9,1.2,1.6])}' "
        f"fill='{random.choice(['#fde68a','#fef3c7','#a5f3fc','#f9a8d4'])}' opacity='{random.uniform(.35,.9):.2f}'/>" for _ in range(140))
    # thin ring lanes with gaps (rx, ry, width, colour, opacity)
    lanes = [(1560, 268, 3, "#e9d5ff", .35), (1530, 262, 16, "#c4b5fd", .30), (1495, 255, 7, "#f0abfc", .28),
             (1460, 249, 2, "#ffffff", .45), (1425, 243, 20, "#a78bfa", .26), (1385, 236, 4, "#67e8f9", .35),
             (1350, 230, 10, "#c4b5fd", .20)]
    def ring(front):
        parts = []
        for rx, ry, w, c, o in lanes:
            if front:   # lower half of the ellipse passes in front of the planet
                parts.append(f"<path d='M{PCX-rx},{PCY} A{rx},{ry} 0 0,0 {PCX+rx},{PCY}' fill='none' stroke='{c}' stroke-opacity='{o*1.25:.2f}' stroke-width='{w}'/>")
            else:
                parts.append(f"<ellipse cx='{PCX}' cy='{PCY}' rx='{rx}' ry='{ry}' fill='none' stroke='{c}' stroke-opacity='{o*.7:.2f}' stroke-width='{w}'/>")
        return f"<g transform='rotate(-7 {PCX} {PCY})'>{''.join(parts)}</g>"
    return (
        "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 900' preserveAspectRatio='xMidYMax slice'><defs>"
        f"<clipPath id='disc'><circle cx='{PCX}' cy='{PCY}' r='{PR}'/></clipPath>"
        # banded base colours
        "<linearGradient id='bands' x1='0' y1='0' x2='0' y2='1'>"
        "<stop offset='0' stop-color='#1e1b4b'/><stop offset='.04' stop-color='#5b21b6'/><stop offset='.07' stop-color='#c026d3'/>"
        "<stop offset='.095' stop-color='#f472b6'/><stop offset='.12' stop-color='#7c3aed'/><stop offset='.15' stop-color='#1e3a8a'/>"
        "<stop offset='.18' stop-color='#0891b2'/><stop offset='.205' stop-color='#67e8f9'/><stop offset='.225' stop-color='#1d4ed8'/>"
        "<stop offset='.26' stop-color='#4c1d95'/><stop offset='.3' stop-color='#a21caf'/><stop offset='.34' stop-color='#312e81'/>"
        "<stop offset='.4' stop-color='#0f172a'/><stop offset='1' stop-color='#020617'/></linearGradient>"
        # turbulence that warps the bands into swirling cloud belts
        "<filter id='warp' x='-5%' y='-5%' width='110%' height='110%'>"
        "<feTurbulence type='fractalNoise' baseFrequency='0.0016 0.016' numOctaves='4' seed='3' result='w'/>"
        "<feDisplacementMap in='SourceGraphic' in2='w' scale='70' xChannelSelector='R' yChannelSelector='G'/></filter>"
        # white wispy clouds
        "<filter id='clouds' x='0' y='0' width='100%' height='100%'>"
        "<feTurbulence type='fractalNoise' baseFrequency='0.004 0.03' numOctaves='5' seed='19' result='c'/>"
        "<feColorMatrix in='c' type='matrix' values='0 0 0 0 1  0 0 0 0 .95  0 0 0 0 1  0 0 0 2.4 -1.35'/></filter>"
        # lighting: sun from the upper left, night side lower right
        "<radialGradient id='lit' cx='.18' cy='.0' r='1.05'><stop offset='0' stop-color='#fff' stop-opacity='.30'/>"
        "<stop offset='.25' stop-color='#fff' stop-opacity='.05'/><stop offset='.55' stop-color='#000' stop-opacity='.15'/>"
        "<stop offset='1' stop-color='#000' stop-opacity='.92'/></radialGradient>"
        "<radialGradient id='limbdark' cx='.5' cy='.5' r='.5'><stop offset='.82' stop-color='#000' stop-opacity='0'/>"
        "<stop offset='1' stop-color='#000' stop-opacity='.55'/></radialGradient>"
        "<radialGradient id='atmo' cx='.5' cy='.5' r='.5'><stop offset='.94' stop-color='#22d3ee' stop-opacity='0'/>"
        "<stop offset='.962' stop-color='#67e8f9' stop-opacity='.9'/><stop offset='.975' stop-color='#a78bfa' stop-opacity='.55'/>"
        "<stop offset='.99' stop-color='#7c3aed' stop-opacity='.18'/><stop offset='1' stop-color='#7c3aed' stop-opacity='0'/></radialGradient>"
        "<radialGradient id='storm' cx='.5' cy='.5' r='.5'><stop offset='0' stop-color='#fff7ed'/><stop offset='.25' stop-color='#fb923c'/>"
        "<stop offset='.6' stop-color='#db2777' stop-opacity='.85'/><stop offset='1' stop-color='#7c3aed' stop-opacity='0'/></radialGradient>"
        "<radialGradient id='sun' cx='.5' cy='.5' r='.5'><stop offset='0' stop-color='#ffffff'/><stop offset='.12' stop-color='#fef9c3'/>"
        "<stop offset='.3' stop-color='#67e8f9' stop-opacity='.55'/><stop offset='1' stop-color='#a78bfa' stop-opacity='0'/></radialGradient>"
        "<linearGradient id='streak' x1='0' x2='1'><stop offset='0' stop-color='#fff' stop-opacity='0'/>"
        "<stop offset='.5' stop-color='#fff' stop-opacity='.9'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></linearGradient>"
        "<filter id='soft' x='-50%' y='-50%' width='200%' height='200%'><feGaussianBlur stdDeviation='18'/></filter>"
        "<filter id='soft2' x='-50%' y='-50%' width='200%' height='200%'><feGaussianBlur stdDeviation='5'/></filter>"
        "</defs>"
        # outer glow
        f"<circle cx='{PCX}' cy='{PCY}' r='{PR+60}' fill='#7c3aed' opacity='.25' filter='url(#soft)'/>"
        f"<circle cx='{PCX}' cy='{PCY}' r='{PR+18}' fill='#22d3ee' opacity='.22' filter='url(#soft)'/>"
        # rings: back lanes (behind the disc)
        + ring(False) +
        # disc
        f"<g clip-path='url(#disc)'>"
        f"<rect x='-200' y='{PCY-PR-20}' width='2000' height='{2*PR+40}' fill='url(#bands)' filter='url(#warp)'/>"
        f"<rect x='0' y='{PCY-PR}' width='1600' height='360' filter='url(#clouds)' opacity='.38'/>"
        # the great storm
        f"<ellipse cx='520' cy='790' rx='92' ry='30' fill='url(#storm)' filter='url(#soft2)' opacity='.95'/>"
        f"<ellipse cx='520' cy='790' rx='118' ry='40' fill='none' stroke='#fdba74' stroke-opacity='.35' stroke-width='3' filter='url(#soft2)'/>"
        f"<ellipse cx='520' cy='790' rx='60' ry='17' fill='none' stroke='#fff7ed' stroke-opacity='.45' stroke-width='2'/>"
        # ring shadow across the disc
        f"<path d='M-200,880 C300,860 1100,840 1800,820 L1800,850 C1100,872 300,892 -200,912Z' fill='#000' opacity='.45' filter='url(#soft2)'/>"
        # lighting and city lights on the night side
        f"<circle cx='{PCX}' cy='{PCY}' r='{PR}' fill='url(#lit)'/>"
        f"<circle cx='{PCX}' cy='{PCY}' r='{PR}' fill='url(#limbdark)'/>"
        f"<g opacity='.85'>{lights}</g>"
        "</g>"
        # atmosphere rim
        f"<circle cx='{PCX}' cy='{PCY}' r='{PR+16}' fill='url(#atmo)'/>"
        f"<circle cx='{PCX}' cy='{PCY}' r='{PR+1}' fill='none' stroke='#cffafe' stroke-opacity='.65' stroke-width='1.5'/>"
        # rings: front lanes (over the disc)
        + ring(True) +
        # sunrise flare on the limb, upper left
        "<g transform='translate(330 812)'>"
        "<circle r='150' fill='url(#sun)' opacity='.75'/>"
        "<rect x='-520' y='-2' width='1040' height='4' fill='url(#streak)' opacity='.8'/>"
        "<rect x='-260' y='-1' width='520' height='2' fill='url(#streak)' transform='rotate(-62)' opacity='.45'/>"
        "<rect x='-200' y='-1' width='400' height='2' fill='url(#streak)' transform='rotate(58)' opacity='.35'/>"
        "<circle r='9' fill='#fff'/></g>"
        # lens ghosts along the flare line
        "<circle cx='610' cy='700' r='26' fill='#67e8f9' opacity='.10'/><circle cx='760' cy='610' r='12' fill='#f0abfc' opacity='.14'/>"
        "<circle cx='930' cy='510' r='40' fill='none' stroke='#a5f3fc' stroke-opacity='.12' stroke-width='2'/>"
        "</svg>")

# ---------------------------------------------------------------- aurora curtains (static, swayed by CSS)
def aurora():
    curt = []
    for i, (y, h, c1, c2, o) in enumerate([(230, 120, "#34d399", "#22d3ee", .30), (190, 150, "#a78bfa", "#f472b6", .20), (260, 100, "#22d3ee", "#a78bfa", .24)]):
        pts = " ".join(f"{x},{y + 40*math.sin(x/170 + i*1.7) + 18*math.sin(x/53 + i)}" for x in range(-100, 1701, 50))
        curt.append(
            f"<linearGradient id='g{i}' x1='0' y1='1' x2='0' y2='0'><stop offset='0' stop-color='{c1}' stop-opacity='{o}'/>"
            f"<stop offset='.35' stop-color='{c2}' stop-opacity='{o*.55:.2f}'/><stop offset='1' stop-color='{c2}' stop-opacity='0'/></linearGradient>")
    paths = []
    for i, (y, h, *_rest) in enumerate([(230, 120), (190, 150), (260, 100)]):
        top = [(x, y - h + 30*math.sin(x/140 + i)) for x in range(-100, 1701, 50)]
        bot = [(x, y + 40*math.sin(x/170 + i*1.7) + 18*math.sin(x/53 + i)) for x in range(1700, -101, -50)]
        d = "M" + " L".join(f"{x:.0f},{yy:.0f}" for x, yy in top + bot) + "Z"
        paths.append(f"<path d='{d}' fill='url(#g{i})'/>")
    # vertical striations make it read as a curtain
    rays = "".join(f"<rect x='{x}' y='40' width='{random.choice([2,3,5])}' height='260' fill='#e0f2fe' opacity='{random.uniform(.02,.06):.3f}'/>"
                   for x in range(-80, 1700, 23))
    return ("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 900' preserveAspectRatio='xMidYMid slice'><defs>"
            + "".join(curt) +
            "<filter id='b' x='-10%' y='-30%' width='120%' height='160%'><feGaussianBlur stdDeviation='10 4'/></filter></defs>"
            f"<g filter='url(#b)'>{''.join(paths)}{rays}</g></svg>")

# ---------------------------------------------------------------- moon (static)
def moon():
    craters = "".join(f"<circle cx='{x}' cy='{y}' r='{r}' fill='#3b2a6b' opacity='.45'/><circle cx='{x-r*.25:.1f}' cy='{y-r*.25:.1f}' r='{r*.75:.1f}' fill='#c4b5fd' opacity='.12'/>"
                      for x, y, r in [(38, 40, 7), (62, 58, 5), (45, 68, 4), (66, 34, 3.5), (30, 58, 3)])
    return ("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><defs>"
            "<radialGradient id='m' cx='.32' cy='.28' r='.85'><stop offset='0' stop-color='#f5f3ff'/><stop offset='.45' stop-color='#a78bfa'/>"
            "<stop offset='1' stop-color='#1e1b4b'/></radialGradient><clipPath id='c'><circle cx='50' cy='50' r='40'/></clipPath></defs>"
            f"<circle cx='50' cy='50' r='40' fill='url(#m)'/><g clip-path='url(#c)'>{craters}</g>"
            "<circle cx='50' cy='50' r='40' fill='none' stroke='#cffafe' stroke-opacity='.5' stroke-width='1.2'/></svg>")

# ---------------------------------------------------------------- HUD ring behind the buttons
def hud_ring(animated=True):
    spark = ("<g><circle r='12' fill='#a5f3fc' fill-opacity='.18'/><circle r='3.2' fill='#fff'/>"
             "<animateMotion dur='11s' repeatCount='indefinite'><mpath href='#ring'/></animateMotion></g>"
             "<g><circle r='8' fill='#f0abfc' fill-opacity='.18'/><circle r='2.2' fill='#fdf4ff'/>"
             "<animateMotion dur='17s' begin='-6s' repeatCount='indefinite' keyPoints='1;0' keyTimes='0;1'><mpath href='#ring2'/></animateMotion></g>") if animated else ""
    ticks = "".join(f"<rect x='399' y='18' width='2' height='{10 if k % 5 == 0 else 5}' fill='#a5f3fc' opacity='{.55 if k % 5 == 0 else .25}' transform='rotate({k*6} 400 200)'/>" for k in range(60))
    return ("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 400'>"
            "<g transform='translate(0 0) scale(1 .5) translate(0 200)'>"
            f"<g opacity='.55'>{ticks}</g>"
            "<circle cx='400' cy='200' r='182' fill='none' stroke='#a78bfa' stroke-opacity='.25' stroke-width='1' stroke-dasharray='2 6'/></g>"
            "<g transform='rotate(-8 400 200)'>"
            "<path id='ring' d='M30,200 a370,124 0 1,0 740,0 a370,124 0 1,0 -740,0' fill='none' stroke='#a78bfa' stroke-opacity='.4' stroke-width='1.4' stroke-dasharray='3 7' stroke-linecap='round'/>"
            "<path id='ring2' d='M95,200 a305,100 0 1,0 610,0 a305,100 0 1,0 -610,0' fill='none' stroke='#22d3ee' stroke-opacity='.28' stroke-width='1.2'/>"
            "<ellipse cx='400' cy='200' rx='370' ry='124' fill='none' stroke='#a78bfa' stroke-opacity='.07' stroke-width='12'/>"
            f"{spark}</g></svg>")

L = '.workspace-leaf-content[data-type="empty"]'
VC = f"{L} > .view-content"
U = {k: enc(v) for k, v in {
    "stars": starfield(True), "stars_s": starfield(False), "nebula": nebula(), "planet": planet(),
    "aurora": aurora(), "moon": moon(), "hud": hud_ring(True), "hud_s": hud_ring(False)}.items()}

css = f"""/* New Tab Galaxy v2: Obsidian's empty "New tab" screen as a cinematic launch bay. A painted ringed gas giant
   with storms, city lights and a sunrise flare rises over the bottom edge; aurora curtains sway above it; a cratered
   moon orbits the holographic console buttons. Turn off in Settings -> Appearance -> CSS snippets (newtab-galaxy).
   Generated file: edit Notes/.tools/make_newtab.py and run it, not this CSS. */

{L} {{
  position: relative; isolation: isolate; overflow: hidden;
  background:
    url("{U['stars']}") 0 0 / 700px 700px repeat,
    url("{U['nebula']}") center / cover no-repeat,
    radial-gradient(ellipse 50% 40% at 16% 20%, rgba(124, 58, 237, .28), transparent 70%),
    radial-gradient(ellipse 45% 35% at 86% 16%, rgba(56, 189, 248, .14), transparent 70%),
    radial-gradient(ellipse at 50% 30%, #120d2c 0%, #070512 58%, #020107 100%) !important;
}}
{VC} {{ background: transparent !important; position: relative; z-index: 1; overflow: hidden !important; }}

/* the planet */
{L}::before {{
  content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none;
  background: url("{U['planet']}") center bottom / cover no-repeat;
  transform-origin: 50% 160%;
  animation: aio-nt-rise 1.8s cubic-bezier(.16, .84, .24, 1) both, aio-nt-turn 60s ease-in-out 1.8s infinite alternate;
}}
@keyframes aio-nt-rise {{ from {{ opacity: 0; translate: 0 18%; filter: brightness(.4); }} to {{ opacity: 1; translate: 0 0; filter: none; }} }}
@keyframes aio-nt-turn {{ from {{ rotate: -1.2deg; }} to {{ rotate: 1.2deg; }} }}

/* a cratered moon on a tilted orbit around the console (x and y on offset timings = an ellipse) */
{L}::after {{
  content: ""; position: absolute; left: 50%; top: 48%; width: 34px; height: 34px; margin: -17px 0 0 -17px;
  z-index: 0; pointer-events: none;
  background: url("{U['moon']}") center / contain no-repeat;
  filter: drop-shadow(0 0 14px rgba(167, 139, 250, .65));
  animation: aio-nt-ox 18s ease-in-out infinite alternate, aio-nt-oy 18s ease-in-out -9s infinite alternate;
}}
@keyframes aio-nt-ox {{ from {{ translate: -min(32vw, 420px) 0; }} to {{ translate: min(32vw, 420px) 0; }} }}
@keyframes aio-nt-oy {{ from {{ transform: translateY(-110px) scale(.55); }} to {{ transform: translateY(110px) scale(1.2); }} }}

/* aurora curtains */
{VC}::before {{
  content: ""; position: absolute; inset: -6% -4% 0; z-index: -1; pointer-events: none;
  background: url("{U['aurora']}") center 35% / cover no-repeat;
  mix-blend-mode: screen; transform-origin: 50% 100%;
  -webkit-mask-image: linear-gradient(180deg, #000 0%, #000 30%, transparent 48%); mask-image: linear-gradient(180deg, #000 0%, #000 30%, transparent 48%);
  animation: aio-nt-aurora 16s ease-in-out infinite alternate, aio-nt-fade 2.2s ease .4s both;
}}
@keyframes aio-nt-aurora {{
  0%   {{ transform: translateX(-2%) skewX(-4deg) scaleY(1);    opacity: .55; }}
  50%  {{ transform: translateX(1%)  skewX(3deg)  scaleY(1.12); opacity: .8; }}
  100% {{ transform: translateX(3%)  skewX(-2deg) scaleY(.95);  opacity: .6; }}
}}

/* drifting dust (a second, slower star layer = parallax) */
{VC}::after {{
  content: ""; position: absolute; inset: -20%; z-index: -1; pointer-events: none; opacity: .45;
  background: url("{U['stars']}") 120px 60px / 1100px 1100px repeat;
  animation: aio-nt-drift 120s linear infinite;
}}
@keyframes aio-nt-drift {{ to {{ transform: translate(-6%, 4%); }} }}

/* ---------------------------------------------------------------- centre stage */
{L} .empty-state {{ position: relative; }}
{L} .empty-state-container {{
  position: relative; display: flex; flex-direction: column; align-items: center;
  padding: 34px 0 0; transform: translateY(-9vh);
}}
{L} .empty-state-title {{ display: none; }}

/* kicker above the title */
{L} .empty-state-container::after {{
  content: "◉  SYSTEM ONLINE   ·   BUILDER'S UNIVERSE   ·   v1.0";
  position: absolute; top: 0; left: 50%; translate: -50% 0; white-space: pre;
  font: 700 11px/1 var(--font-interface, system-ui), system-ui, sans-serif; letter-spacing: .34em;
  color: #a5f3fc; padding: 7px 16px; border-radius: 999px;
  background: linear-gradient(90deg, rgba(34, 211, 238, .14), rgba(167, 139, 250, .14));
  border: 1px solid rgba(165, 243, 252, .28);
  box-shadow: 0 0 18px rgba(34, 211, 238, .25), inset 0 0 12px rgba(34, 211, 238, .08);
  text-shadow: 0 0 10px rgba(34, 211, 238, .8);
  animation: aio-nt-fade 1s ease .2s both, aio-nt-pulse 3.2s ease-in-out 1.2s infinite;
}}
@keyframes aio-nt-pulse {{ 50% {{ box-shadow: 0 0 30px rgba(34, 211, 238, .45), inset 0 0 16px rgba(34, 211, 238, .16); }} }}

/* holographic title: chrome gradient, a light sweep, chromatic fringes and a bloom */
{L} .empty-state-container::before {{
  content: "ALL-IN-ONE";
  display: block; margin: 18px 0 4px;
  font: 900 clamp(48px, 7.4vw, 112px) / .95 var(--font-interface, system-ui), system-ui, sans-serif;
  letter-spacing: .06em; text-align: center;
  background:
    linear-gradient(100deg, transparent 38%, rgba(255, 255, 255, .95) 50%, transparent 62%) -180% 0 / 60% 100% no-repeat,
    linear-gradient(180deg, #ffffff 0%, #e9e4ff 38%, #b9a6ff 52%, #7dd3fc 70%, #f0abfc 100%);
  -webkit-background-clip: text; background-clip: text; color: transparent;
  text-shadow:
    -3px 0 0 rgba(34, 211, 238, .45), 3px 0 0 rgba(244, 114, 182, .45),
    0 0 24px rgba(167, 139, 250, .55), 0 0 70px rgba(34, 211, 238, .25), 0 8px 40px rgba(0, 0, 0, .6);
  animation: aio-nt-title-in 1.3s cubic-bezier(.16, .84, .24, 1) both, aio-nt-shine 6s ease-in-out 1.6s infinite,
             aio-nt-fringe 7s steps(1) 2s infinite;
}}
@keyframes aio-nt-title-in {{ from {{ opacity: 0; letter-spacing: .6em; filter: blur(14px); }} to {{ opacity: 1; letter-spacing: .06em; filter: none; }} }}
@keyframes aio-nt-shine {{ 0%, 55% {{ background-position: -180% 0, 0 0; }} 85%, 100% {{ background-position: 260% 0, 0 0; }} }}
/* a brief glitch flicker of the colour fringes every few seconds */
@keyframes aio-nt-fringe {{
  0%, 92%, 100% {{ text-shadow: -3px 0 0 rgba(34, 211, 238, .45), 3px 0 0 rgba(244, 114, 182, .45), 0 0 24px rgba(167, 139, 250, .55), 0 0 70px rgba(34, 211, 238, .25), 0 8px 40px rgba(0, 0, 0, .6); }}
  94% {{ text-shadow: -7px 1px 0 rgba(34, 211, 238, .7), 6px -1px 0 rgba(244, 114, 182, .7), 0 0 30px rgba(167, 139, 250, .7), 0 0 80px rgba(34, 211, 238, .35), 0 8px 40px rgba(0, 0, 0, .6); }}
  96% {{ text-shadow: 4px 0 0 rgba(34, 211, 238, .6), -5px 0 0 rgba(244, 114, 182, .6), 0 0 24px rgba(167, 139, 250, .55), 0 0 70px rgba(34, 211, 238, .25), 0 8px 40px rgba(0, 0, 0, .6); }}
}}

/* subtitle line with glowing rules either side */
{L} .empty-state-action-list::before {{
  content: "BUILD APPS  ·  GAMES  ·  BOTS  ·  WEBSITES  ·  WITH AI";
  display: block; text-align: center; margin: 0 0 26px; padding: 0 70px;
  font: 600 12.5px/1 var(--font-interface, system-ui), system-ui, sans-serif; letter-spacing: .3em;
  color: #e0e7ff; text-shadow: 0 0 10px rgba(167, 139, 250, .8);
  background:
    linear-gradient(90deg, transparent, rgba(34, 211, 238, .8)) left center / 56px 1px no-repeat,
    linear-gradient(90deg, rgba(244, 114, 182, .8), transparent) right center / 56px 1px no-repeat;
  animation: aio-nt-fade 1s ease .6s both;
}}

/* HUD: orbit rings + tick dial behind the console, and corner brackets around it */
{L} .empty-state-action-list {{
  position: relative; display: flex; flex-direction: column; align-items: stretch; gap: 10px; min-width: 340px;
  padding: 20px 22px 22px;
  background:
    linear-gradient(#a5f3fc, #a5f3fc) left 0 top 0 / 18px 2px no-repeat, linear-gradient(#a5f3fc, #a5f3fc) left 0 top 0 / 2px 18px no-repeat,
    linear-gradient(#f0abfc, #f0abfc) right 0 top 0 / 18px 2px no-repeat, linear-gradient(#f0abfc, #f0abfc) right 0 top 0 / 2px 18px no-repeat,
    linear-gradient(#f0abfc, #f0abfc) left 0 bottom 0 / 18px 2px no-repeat, linear-gradient(#f0abfc, #f0abfc) left 0 bottom 0 / 2px 18px no-repeat,
    linear-gradient(#a5f3fc, #a5f3fc) right 0 bottom 0 / 18px 2px no-repeat, linear-gradient(#a5f3fc, #a5f3fc) right 0 bottom 0 / 2px 18px no-repeat,
    radial-gradient(ellipse at 50% 55%, rgba(124, 58, 237, .16), transparent 70%);
  animation: aio-nt-fade 1s ease .5s both;
}}
{L} .empty-state-action-list::after {{
  content: ""; position: absolute; z-index: -1; pointer-events: none;
  left: 50%; top: 60%; width: min(96vw, 900px); aspect-ratio: 2; translate: -50% -50%;
  background: url("{U['hud']}") center / contain no-repeat;
  animation: aio-nt-fade 1.6s ease .9s both;
}}

/* holographic console buttons */
{L} .empty-state-action {{
  --c: #a78bfa;
  position: relative; display: flex; align-items: center; gap: 14px; justify-content: flex-start;
  padding: 11px 18px 11px 14px !important; border-radius: 14px !important;
  font-size: 15px; font-weight: 650; letter-spacing: .03em; color: #f8f7ff !important;
  border: 1px solid transparent !important;
  background:
    linear-gradient(90deg, color-mix(in srgb, var(--c) 9%, rgba(15, 11, 36, .85)), rgba(15, 11, 36, .85) 45%, rgba(10, 8, 26, .85)) padding-box,
    linear-gradient(120deg, var(--c), rgba(255, 255, 255, .06) 40%, rgba(255, 255, 255, .04) 60%, color-mix(in srgb, var(--c) 60%, transparent)) border-box !important;
  backdrop-filter: blur(14px) saturate(1.3);
  box-shadow: inset 3px 0 0 var(--c), 0 12px 34px rgba(0, 0, 0, .5), inset 0 1px 0 rgba(255, 255, 255, .07),
              0 0 22px color-mix(in srgb, var(--c) 18%, transparent);
  transition: transform .28s cubic-bezier(.2, .8, .2, 1), box-shadow .28s ease, letter-spacing .28s ease;
  animation: aio-nt-btn .8s cubic-bezier(.16, .84, .24, 1) both;
  overflow: hidden;
}}
{L} .empty-state-action:nth-child(1) {{ --c: #a78bfa; animation-delay: .7s; }}
{L} .empty-state-action:nth-child(2) {{ --c: #22d3ee; animation-delay: .82s; }}
{L} .empty-state-action:nth-child(3) {{ --c: #f472b6; animation-delay: .94s; }}
{L} .empty-state-action:nth-child(4) {{ --c: #fbbf24; animation-delay: 1.06s; }}
{L} .empty-state-action:nth-child(5) {{ --c: #34d399; animation-delay: 1.18s; }}
@keyframes aio-nt-btn {{ from {{ opacity: 0; transform: translateX(-26px) skewX(-8deg); filter: blur(6px); }} to {{ opacity: 1; transform: none; filter: none; }} }}
@keyframes aio-nt-fade {{ from {{ opacity: 0; }} to {{ opacity: 1; }} }}

/* scanlines + light sweep */
{L} .empty-state-action::before {{
  content: ""; position: absolute; inset: 0; pointer-events: none; border-radius: inherit; opacity: .35;
  background: repeating-linear-gradient(0deg, rgba(255, 255, 255, .05) 0 1px, transparent 1px 4px);
}}
{L} .empty-state-action::after {{
  content: "→"; position: absolute; right: 16px; top: 50%; translate: 10px -50%; opacity: 0;
  font-size: 16px; color: var(--c); text-shadow: 0 0 10px var(--c);
  transition: opacity .25s ease, translate .25s ease;
}}
{L} .empty-state-action:hover {{
  transform: translateX(6px) scale(1.025); letter-spacing: .06em;
  box-shadow: inset 4px 0 0 var(--c), 0 16px 44px rgba(0, 0, 0, .55), 0 0 34px color-mix(in srgb, var(--c) 55%, transparent),
              inset 0 0 26px color-mix(in srgb, var(--c) 18%, transparent);
}}
{L} .empty-state-action:hover::after {{ opacity: 1; translate: 0 -50%; }}
{L} .empty-state-action:hover > :nth-child(3):last-child {{ opacity: 0; }}
{L} .empty-state-action:active {{ transform: translateX(4px) scale(.99); }}
{L} .empty-state-action:focus-visible {{ outline: 2px solid var(--c); outline-offset: 3px; }}

/* icon chip */
{L} .empty-state-action svg {{
  color: var(--c); width: 30px !important; height: 30px !important; padding: 6px; border-radius: 9px; flex: none;
  background: radial-gradient(circle at 50% 40%, color-mix(in srgb, var(--c) 22%, #0b0820), #07051a);
  border: 1px solid color-mix(in srgb, var(--c) 55%, transparent);
  box-shadow: 0 0 14px color-mix(in srgb, var(--c) 40%, transparent), inset 0 0 8px color-mix(in srgb, var(--c) 25%, transparent);
  filter: drop-shadow(0 0 4px color-mix(in srgb, var(--c) 80%, transparent));
}}
/* the shortcut pill (a third child, present only on actions that have a hotkey) */
{L} .empty-state-action > :nth-child(3):last-child {{
  margin-left: auto; padding: 4px 10px; border-radius: 8px; transition: opacity .2s ease;
  font: 700 11.5px/1 ui-monospace, "Cascadia Code", Consolas, monospace; letter-spacing: .06em;
  color: color-mix(in srgb, var(--c) 65%, white);
  background: color-mix(in srgb, var(--c) 14%, rgba(0, 0, 0, .3));
  border: 1px solid color-mix(in srgb, var(--c) 40%, transparent);
  box-shadow: inset 0 -2px 0 color-mix(in srgb, var(--c) 30%, transparent);
}}

/* still version for anyone who asks Windows for less motion */
@media (prefers-reduced-motion: reduce) {{
  {L} {{ background-image: url("{U['stars_s']}"), url("{U['nebula']}"), radial-gradient(ellipse at 50% 30%, #120d2c 0%, #070512 58%, #020107 100%) !important;
        background-size: 700px 700px, cover, auto !important; }}
  {L}::before, {L}::after, {VC}::before, {VC}::after,
  {L} .empty-state-container::before, {L} .empty-state-container::after,
  {L} .empty-state-action-list, {L} .empty-state-action-list::before, {L} .empty-state-action-list::after,
  {L} .empty-state-action {{ animation: none !important; }}
  {L}::after {{ translate: min(26vw, 340px) -60px; }}
  {L} .empty-state-action-list::after {{ background-image: url("{U['hud_s']}"); }}
}}
"""
OUT.write_text(css, encoding="utf-8")
print(f"wrote {OUT} ({len(css)/1024:.0f} KB)")
