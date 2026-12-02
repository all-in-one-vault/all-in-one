"""Generate Obsidian Canvas "build maps": one visual flowchart per build type, from the AI Reference Guide.

Run from the vault folder:  python "Notes/.tools/make_build_maps.py"
Writes  Build Maps/<Build type> Build Map.canvas  plus  Build Maps/Build Maps.md (the index note).
Each map: a title card, the main reading path as a snake of note cards joined by arrows (in order), and a side
panel of "also useful" notes. Cards are coloured by section. Re-run after editing the AI Reference Guide.
"""
from __future__ import annotations

import json
import re
from pathlib import Path

VAULT = Path(__file__).resolve().parents[2]
OUT = VAULT / "Build Maps"
GUIDE = VAULT / "Notes" / "AI Reference Guide.md"
CARD_W, CARD_H, GAP_X, GAP_Y, PER_ROW = 380, 230, 90, 110, 4

SEC_COLOURS = {}
css = (VAULT / ".obsidian" / "snippets" / "notes-galaxy.css").read_text(encoding="utf-8")
for cls, hexv in re.findall(r"\.(sec-[a-z]+)\s*\{\s*--sec:\s*(#[0-9a-fA-F]{6})", css):
    SEC_COLOURS[cls] = hexv


def index_notes() -> dict[str, tuple[str, str]]:
    """title -> (vault-relative path, colour)"""
    out = {}
    for p in (VAULT / "Notes").rglob("*.md"):
        if ".tools" in p.parts:
            continue
        head = p.read_text(encoding="utf-8", errors="ignore")[:1500]
        m = re.search(r"cssclasses:\s*\[([^\]]*)\]", head)
        colour = ""
        if m:
            for c in re.findall(r"sec-[a-z]+", m.group(1)):
                colour = SEC_COLOURS.get(c, "")
        out[p.stem] = (p.relative_to(VAULT).as_posix(), colour)
    for name in ("Home", "Start Here"):
        if (VAULT / f"{name}.md").exists():
            out[name] = (f"{name}.md", "")
    return out


def slug(s: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[^A-Za-z0-9 &+-]", " ", s)).strip()


def main():
    notes = index_notes()
    text = GUIDE.read_text(encoding="utf-8")
    blocks = re.split(r"\n(?=### )", text[text.index("## Reading paths by build type"):text.index("## Hard rules")])
    OUT.mkdir(exist_ok=True)
    made = []
    for b in blocks:
        if not b.startswith("### "):
            continue
        heading = b.splitlines()[0][4:].strip()
        title = re.sub(r"^[^\w]+", "", heading).split("(")[0].strip()
        body = "\n".join(b.splitlines()[1:])
        # main path = links in the first sentence chain joined by arrows; the rest are extras
        first = re.split(r"\.\s", body, maxsplit=1)
        main_links = re.findall(r"\[\[([^\]|#]+)", first[0])
        extra_links = [l for l in re.findall(r"\[\[([^\]|#]+)", body) if l not in main_links]
        main_links = [l for l in dict.fromkeys(main_links) if l in notes]
        extra_links = [l for l in dict.fromkeys(extra_links) if l in notes]
        if not main_links:
            continue
        nodes, edges = [], []
        nodes.append({"id": "title", "type": "text", "x": 0, "y": -260, "width": PER_ROW * (CARD_W + GAP_X) - GAP_X, "height": 150,
                      "color": "6", "text": f"# {heading}\nRead the cards in arrow order, then the side panel. Open any card to read the note.\n"
                                            f"Start every build with [[AI Reference Guide]] → *Every build (read first)*."})
        for i, l in enumerate(main_links):
            row, col = divmod(i, PER_ROW)
            if row % 2 == 1:                     # snake: odd rows run right-to-left
                col = PER_ROW - 1 - col
            path, colour = notes[l]
            node = {"id": f"m{i}", "type": "file", "file": path, "x": col * (CARD_W + GAP_X), "y": row * (CARD_H + GAP_Y),
                    "width": CARD_W, "height": CARD_H}
            if colour:
                node["color"] = colour
            nodes.append(node)
            if i:
                prev_row = (i - 1) // PER_ROW
                same = prev_row == row
                fs, ts = ("right", "left") if same and row % 2 == 0 else (("left", "right") if same else ("bottom", "top"))
                edges.append({"id": f"e{i}", "fromNode": f"m{i-1}", "fromSide": fs, "toNode": f"m{i}", "toSide": ts,
                              "toEnd": "arrow", "label": str(i + 1) if i < 2 else ""})
        if extra_links:
            px = PER_ROW * (CARD_W + GAP_X) + 60
            rows = (len(main_links) + PER_ROW - 1) // PER_ROW
            nodes.append({"id": "extras", "type": "group", "x": px - 30, "y": -60, "width": 2 * 320 + 90,
                          "height": max(rows * (CARD_H + GAP_Y), ((len(extra_links) + 1) // 2) * 120 + 90), "label": "Also useful"})
            for j, l in enumerate(extra_links[:40]):
                path, colour = notes[l]
                node = {"id": f"x{j}", "type": "file", "file": path, "x": px + (j % 2) * 350, "y": (j // 2) * 120,
                        "width": 320, "height": 96}
                if colour:
                    node["color"] = colour
                nodes.append(node)
        canvas = OUT / f"{slug(title)} Build Map.canvas"
        canvas.write_text(json.dumps({"nodes": nodes, "edges": edges}, indent=1), encoding="utf-8")
        made.append((heading, canvas.name, len(main_links), len(extra_links)))
    lines = ["---", "created: 2026-12-02", "updated: 2026-12-02", "tags: [build-maps, moc]", "source: claude-chat",
             "type: moc", 'summary: "Visual flowcharts (Obsidian Canvas) of the reading path for each kind of build, from idea to launch."',
             'use-when: ["you want to see a whole build path at a glance", "planning what to read next"]', "---", "",
             "# 🗺️ Build Maps", "",
             "> [!summary] TL;DR", "> One canvas per kind of project. Follow the arrows in order; the side panel holds extra notes. "
             "Cards are coloured by section. Click a card to open the note, or zoom with Ctrl/Cmd + scroll.", "",
             "| Build | Map | Main steps | Extra notes |", "|---|---|---|---|"]
    for heading, name, n_main, n_extra in made:
        lines.append(f"| {heading} | [[{name}|Open map]] | {n_main} | {n_extra} |")
    lines += ["", "## Related", "- [[AI Reference Guide]] (the same paths as text) · [[Prompts and Tracks MOC]] · [[Starters Index]] · [[Home]]",
              "", "*Generated by `Notes/.tools/make_build_maps.py` from the AI Reference Guide; re-run it after changing the guide.*"]
    (OUT / "Build Maps.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"made {len(made)} maps in {OUT.relative_to(VAULT)}")
    for m in made:
        print(" ", m)


if __name__ == "__main__":
    main()
