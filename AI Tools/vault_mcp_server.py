#!/usr/bin/env python3
"""All-in-One Vault MCP server: lets AI coding tools search and read this vault.

Standard library only (Python 3.10+). Speaks the Model Context Protocol over stdio (JSON-RPC 2.0, one message
per line). Tools it offers:

  search_notes      find the best notes for a question (title, summary, use-when, tags, stack, then body text)
  get_note          read a note (whole, or one section by heading), frontmatter included
  list_sections     the 22 sections with note counts and their map (MOC) note
  get_reading_path  the ordered reading path for a build type (Discord bot, Roblox game, web app, ...)
  list_starters     the runnable starter projects in Starters/
  vault_info        version, note count and how to use the vault
  add_note          save a new note (default folder: My Notes) so the AI can keep what it learns

The vault is the user's own private copy. add_note is the only tool that writes, it only writes .md files inside
the vault, and it never overwrites an existing note unless asked to.

Run:   python "AI Tools/vault_mcp_server.py"                      (finds the vault from its own location)
       python vault_mcp_server.py --vault "C:/path/to/vault"
See "AI Tools/README.md" for Claude Code, Claude Desktop, Cursor and VS Code setup.
"""
from __future__ import annotations

import json
import math
import os
import re
import sys
from pathlib import Path

SERVER_NAME = "all-in-one-vault"
SERVER_VERSION = "1.0.0"
SKIP_DIRS = {".obsidian", ".trash", ".tools", "Attachments", "Archive", "Daily", "Inbox", "Projects", "node_modules", ".git", ".venv", "dist", "build", "claude-skill"}
SKIP_FILES = {"AI Index.md", "CLAUDE.md", "AGENTS.md", "About Me.md"}
WORD = re.compile(r"[a-z0-9][a-z0-9+#.\-]*")
STOP = set("a an and are as at be by can do for from how i in is it its of on or so that the this to use what when with you your my me we".split())


# ---------------------------------------------------------------- vault loading

def find_vault() -> Path:
    args = sys.argv[1:]
    if "--vault" in args:
        return Path(args[args.index("--vault") + 1]).expanduser().resolve()
    env = os.environ.get("AIO_VAULT")
    if env:
        return Path(env).expanduser().resolve()
    return Path(__file__).resolve().parents[1]


def parse_value(raw: str):
    raw = raw.strip()
    if not raw:
        return ""
    if raw.startswith("[") and raw.endswith("]"):
        inner = raw[1:-1].strip()
        if not inner:
            return []
        items = re.findall(r'\s*(?:"([^"]*)"|\'([^\']*)\'|([^,]+?))\s*(?:,|$)', inner)
        return [next(p for p in m if p).strip() for m in items if any(m)]
    if len(raw) > 1 and raw[0] == raw[-1] and raw[0] in "\"'":
        return raw[1:-1]
    return raw


def split_frontmatter(text: str) -> tuple[dict, str]:
    if not text.startswith("---"):
        return {}, text
    end = text.find("\n---", 3)
    if end == -1:
        return {}, text
    meta = {}
    for line in text[3:end].splitlines():
        m = re.match(r"^([A-Za-z_-]+):\s*(.*)$", line)
        if m:
            meta[m.group(1).lower()] = parse_value(m.group(2))
    body = text[end + 4:].lstrip("\n")
    return meta, body


def tokens(text: str) -> list[str]:
    return [t.strip(".-") for t in WORD.findall(text.lower()) if t.strip(".-") and t.strip(".-") not in STOP]


class Vault:
    def __init__(self, root: Path):
        self.root = root
        self.notes: list[dict] = []
        self.by_title: dict[str, dict] = {}
        self.df: dict[str, int] = {}
        self._load()

    def _load(self):
        for path in sorted(self.root.rglob("*.md")):
            rel = path.relative_to(self.root)
            if any(part in SKIP_DIRS for part in rel.parts[:-1]) or rel.name in SKIP_FILES:
                continue
            # code projects: only their index notes are searchable (use list_starters for the rest)
            if rel.parts[0] in ("Starters", "Examples") and rel.name not in ("Starters Index.md", "Examples Gallery.md"):
                continue
            self.add_file(path)

    def add_file(self, path: Path):
            rel = path.relative_to(self.root)
            try:
                text = path.read_text(encoding="utf-8")
            except (OSError, UnicodeDecodeError):
                return
            meta, body = split_frontmatter(text)
            section = rel.parts[1] if len(rel.parts) > 2 and rel.parts[0] == "Notes" else (rel.parts[0] if len(rel.parts) > 1 else "Vault root")
            use_when = meta.get("use-when", [])
            if isinstance(use_when, str):
                use_when = [use_when]
            listify = lambda v: v if isinstance(v, list) else ([v] if v else [])
            note = {
                "title": path.stem, "path": rel.as_posix(), "section": section,
                "type": meta.get("type", ""), "summary": meta.get("summary", ""), "use_when": use_when,
                "stack": listify(meta.get("stack", [])), "tags": listify(meta.get("tags", [])),
                "level": meta.get("level", ""), "verified": meta.get("verified", ""), "updated": meta.get("updated", ""),
                "words": len(body.split()),
            }
            head = " ".join([note["title"]] * 3 + [note["summary"]] * 2 + note["use_when"] + note["stack"] + note["tags"])
            note["_head"] = tokens(head)
            note["_body"] = tokens(body[:60000])
            old = self.by_title.get(note["title"].lower())
            if old is not None and old["path"] == note["path"]:
                self.notes.remove(old)
                for t in set(old["_head"]) | set(old["_body"]):
                    self.df[t] = max(0, self.df.get(t, 1) - 1)
            for t in set(note["_head"]) | set(note["_body"]):
                self.df[t] = self.df.get(t, 0) + 1
            self.notes.append(note)
            self.by_title[note["title"].lower()] = note

    # ------------------------------------------------------------ helpers
    def find(self, name: str) -> dict | None:
        key = name.strip().removesuffix(".md").strip("[]").lower()
        if key in self.by_title:
            return self.by_title[key]
        for n in self.notes:
            if n["path"].lower().removesuffix(".md") == key or n["path"].lower() == key:
                return n
        cands = [n for n in self.notes if key in n["title"].lower()]
        return min(cands, key=lambda n: len(n["title"])) if cands else None

    def search(self, query: str, section: str = "", note_type: str = "", limit: int = 10) -> list[dict]:
        q = tokens(query)
        if not q:
            return []
        n_docs = max(len(self.notes), 1)
        results = []
        for n in self.notes:
            if section and section.lower() not in n["section"].lower():
                continue
            if note_type and note_type.lower() != str(n["type"]).lower():
                continue
            score = 0.0
            head, body = n["_head"], n["_body"]
            for t in q:
                idf = math.log(1 + n_docs / (1 + self.df.get(t, 0)))
                hc = head.count(t)
                bc = body.count(t)
                if hc:
                    score += idf * (3.0 + math.log(1 + hc))
                if bc:
                    score += idf * math.log(1 + bc) * 0.6
            phrase = query.lower().strip()
            if phrase and phrase in n["title"].lower():
                score += 12
            elif phrase and phrase in str(n["summary"]).lower():
                score += 5
            if n["type"] == "moc":
                score *= 0.85
            if score > 0:
                results.append((score, n))
        results.sort(key=lambda x: -x[0])
        return [r[1] for r in results[:max(1, min(limit, 50))]]

    def read(self, note: dict, heading: str = "", max_chars: int = 40000) -> str:
        text = (self.root / note["path"]).read_text(encoding="utf-8")
        if heading:
            lines = text.splitlines()
            # callout blocks such as "> [!summary] TL;DR" are matched too
            for i, line in enumerate(lines):
                if line.startswith("> [!") and heading.lower() in line.lower():
                    j = i
                    while j < len(lines) and lines[j].startswith(">"):
                        j += 1
                    return "\n".join(lines[i:j])
            start, level = None, 0
            for i, line in enumerate(lines):
                m = re.match(r"^(#{1,6})\s+(.*)$", line)
                if m and heading.lower() in m.group(2).lower():
                    start, level = i, len(m.group(1))
                    break
            if start is None:
                heads = [re.sub(r"^#+\s+", "", l) for l in lines if re.match(r"^#{1,3}\s", l)]
                return f"Heading '{heading}' not found in {note['title']}. Headings: " + " | ".join(heads[:60])
            end = len(lines)
            for j in range(start + 1, len(lines)):
                m = re.match(r"^(#{1,6})\s", lines[j])
                if m and len(m.group(1)) <= level:
                    end = j
                    break
            text = "\n".join(lines[start:end])
        if len(text) > max_chars:
            text = text[:max_chars] + f"\n\n[... truncated at {max_chars} characters; call get_note with a heading to read a specific section]"
        return text


# ---------------------------------------------------------------- tools

def brief(n: dict) -> str:
    uw = "; ".join(n["use_when"][:3])
    return (f"- **{n['title']}** ({n['section']}, {n['type'] or 'note'}{', ' + n['level'] if n['level'] else ''}, {n['words']} words)\n"
            f"  {n['summary']}\n" + (f"  Use when: {uw}\n" if uw else "") + f"  Path: {n['path']}")


TOOLS = [
    {"name": "search_notes",
     "description": "Search the All-in-One vault (a reference library for building Discord bots, Roblox games, web apps, mobile and desktop apps, indie games, tools and AI apps). Returns the best-matching notes with summary and 'use when'. Search first, then read the top notes with get_note.",
     "inputSchema": {"type": "object", "properties": {
         "query": {"type": "string", "description": "What you need, e.g. 'discord.js economy daily reward anti-exploit' or 'Roblox DataStore session locking'"},
         "section": {"type": "string", "description": "Optional section filter, e.g. 'Roblox Development', 'App Types Playbook', 'AI Build Kit'"},
         "type": {"type": "string", "description": "Optional note type filter: guide, reference, walkthrough, checklist, teardown, template, moc"},
         "limit": {"type": "integer", "description": "Max results (default 8, max 50)"}},
         "required": ["query"]}},
    {"name": "get_note",
     "description": "Read a vault note by title (or path). Pass 'heading' to read only one section (e.g. 'TL;DR', 'What great looks like', 'Worked example', 'Pitfalls'). Long notes are truncated; read by heading instead.",
     "inputSchema": {"type": "object", "properties": {
         "title": {"type": "string", "description": "Note title, e.g. 'Discord Bot Architecture and Scaling'"},
         "heading": {"type": "string", "description": "Optional heading text to return just that section"},
         "max_chars": {"type": "integer", "description": "Max characters to return (default 40000)"}},
         "required": ["title"]}},
    {"name": "list_sections",
     "description": "List the vault's sections with note counts and each section's map note (MOC).",
     "inputSchema": {"type": "object", "properties": {}}},
    {"name": "get_reading_path",
     "description": "Get the ordered list of notes to read for a build type, from the vault's AI Reference Guide. Examples: 'discord bot', 'roblox game', 'web app', 'website', 'mobile app', 'windows desktop', 'indie game', 'browser extension', 'cli', 'ai feature', 'backend', 'security app', 'selling'.",
     "inputSchema": {"type": "object", "properties": {
         "build_type": {"type": "string"}}, "required": ["build_type"]}},
    {"name": "list_starters",
     "description": "List the runnable starter projects (copy-and-run project folders) shipped in the vault's Starters folder, with their README summary and build-check status.",
     "inputSchema": {"type": "object", "properties": {}}},
    {"name": "vault_info",
     "description": "Vault version, note count and the rules for using it (save new notes to My Notes; check 'unverified' facts; code labelled 'Not run' must be tested).",
     "inputSchema": {"type": "object", "properties": {}}},
    {"name": "add_note",
     "description": "Save a new Markdown note into the user's own private copy of the vault (default folder 'My Notes'), e.g. a lesson, fix or decision learned while building. Use it when the user asks or something is clearly worth keeping, and tell them what you saved. Never save passwords, keys or tokens. It won't replace an existing note unless overwrite is true (only when the user asked).",
     "inputSchema": {"type": "object", "properties": {
         "title": {"type": "string", "description": "Note title, used as the file name, e.g. 'discord.js - interaction already acknowledged fix'"},
         "content": {"type": "string", "description": "Markdown body. Frontmatter is added if missing. Use [[wikilinks]] to related vault notes."},
         "folder": {"type": "string", "description": "Folder inside the vault (default 'My Notes')"},
         "overwrite": {"type": "boolean", "description": "Replace a note with the same title in that folder (default false)"}},
         "required": ["title", "content"]}},
]

SECRET_PATTERNS = re.compile(r"(-----BEGIN [A-Z ]*PRIVATE KEY-----|\bsk-[A-Za-z0-9_-]{20,}|\bghp_[A-Za-z0-9]{30,}|\bxox[baprs]-[A-Za-z0-9-]{10,}"
                             r"|\bAKIA[0-9A-Z]{16}\b|[MN][A-Za-z\d]{23,25}\.[\w-]{6}\.[\w-]{27,})")


def add_note(v: "Vault", args: dict) -> str:
    import datetime
    title = re.sub(r'[<>:"/\\|?*\x00-\x1f]', " ", str(args.get("title", ""))).strip().strip(".")
    title = re.sub(r"\s+", " ", title).strip(" .")[:120].strip(" .")
    if not title:
        raise ValueError("title is empty after removing characters that can't be in a file name")
    content = str(args.get("content", ""))
    if not content.strip():
        raise ValueError("content is empty")
    if SECRET_PATTERNS.search(content):
        raise ValueError("content looks like it contains a key or token; remove it (the vault never stores secrets)")
    folder = str(args.get("folder") or "My Notes").strip().strip("/\\") or "My Notes"
    target_dir = (v.root / folder).resolve()
    root = v.root.resolve()
    if target_dir != root and root not in target_dir.parents:
        raise ValueError("folder must be inside the vault")
    rel_parts = target_dir.relative_to(root).parts
    if any(part.startswith(".") for part in rel_parts) or any(part in ("node_modules",) for part in rel_parts):
        raise ValueError("can't write into hidden or settings folders")
    path = target_dir / f"{title}.md"
    if path.exists() and not args.get("overwrite"):
        raise ValueError(f"a note called '{title}' already exists in {folder}; pick another title or pass overwrite=true if the user asked to replace it")
    today = datetime.date.today().isoformat()
    if not content.lstrip().startswith("---"):
        content = (f"---\ncreated: {today}\nupdated: {today}\ntags: [my-notes]\nsource: ai-assistant\n---\n\n"
                   f"# {title}\n\n" + content.strip() + "\n")
    target_dir.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")
    v.add_file(path)
    return f"Saved '{title}' to {path.relative_to(root).as_posix()} (private to this copy of the vault; it is now searchable)."



def call_tool(v: Vault, name: str, args: dict) -> str:
    if name == "search_notes":
        hits = v.search(str(args.get("query", "")), str(args.get("section", "")), str(args.get("type", "")), int(args.get("limit", 8) or 8))
        if not hits:
            return "No matching notes. Try fewer or different words, or call list_sections."
        return f"Top {len(hits)} notes for '{args.get('query')}':\n\n" + "\n\n".join(brief(h) for h in hits) + \
               "\n\nNext: call get_note on the most relevant titles (start with the 'TL;DR' heading for long notes)."
    if name == "get_note":
        n = v.find(str(args.get("title", "")))
        if not n:
            sugg = v.search(str(args.get("title", "")), limit=5)
            return "Note not found." + (" Did you mean: " + "; ".join(s["title"] for s in sugg) if sugg else "")
        return f"# {n['title']}  ({n['path']})\n\n" + v.read(n, str(args.get("heading", "")), int(args.get("max_chars", 40000) or 40000))
    if name == "list_sections":
        counts: dict[str, list] = {}
        for n in v.notes:
            counts.setdefault(n["section"], []).append(n)
        out = []
        for s in sorted(counts):
            mocs = [n["title"] for n in counts[s] if n["type"] == "moc" or n["title"].endswith(" MOC")]
            out.append(f"- {s}: {len(counts[s])} notes" + (f" (map: {mocs[0]})" if mocs else ""))
        return "\n".join(out)
    if name == "get_reading_path":
        guide = v.find("AI Reference Guide")
        if not guide:
            return "AI Reference Guide not found."
        text = (v.root / guide["path"]).read_text(encoding="utf-8")
        blocks = re.split(r"\n(?=### )", text)
        want = tokens(str(args.get("build_type", "")))
        aliases = {"bot": ["bot", "discord"], "saas": ["web", "app", "saas"], "game": ["game"], "site": ["website"], "extension": ["browser", "extension"]}
        best, best_score = None, 0
        for b in blocks:
            if not b.startswith("### "):
                continue
            head = b.splitlines()[0].lower()
            score = sum(2 for t in want if t in head)
            score += sum(1 for t in want for a in aliases.get(t, []) if a in head)
            if score > best_score:
                best, best_score = b, score
        if not best:
            heads = [b.splitlines()[0][4:] for b in blocks if b.startswith("### ")]
            return "No matching build type. Available: " + " | ".join(heads)
        return best.strip() + "\n\nAlso read the 'Every build (read first)' list: call get_note('AI Reference Guide', heading='Every build')."
    if name == "list_starters":
        root = v.root / "Starters"
        if not root.exists():
            return "No Starters folder in this copy of the vault."
        out = []
        for d in sorted(p for p in root.iterdir() if p.is_dir()):
            readme = d / "README.md"
            first = ""
            status = ""
            if readme.exists():
                t = readme.read_text(encoding="utf-8")
                _, body = split_frontmatter(t)
                paras = [p.strip() for p in body.split("\n\n") if p.strip() and not p.strip().startswith("#")]
                first = paras[0][:220] if paras else ""
                m = re.search(r"(Build-checked[^\n]*|Not built[^\n]*)", t)
                status = m.group(1)[:160] if m else ""
            out.append(f"- **{d.name}** (Starters/{d.name}/)\n  {first}" + (f"\n  {status}" if status else ""))
        return "\n".join(out) or "Starters folder is empty."
    if name == "add_note":
        return add_note(v, args)
    if name == "vault_info":
        ver = ""
        vf = v.root / "VERSION.txt"
        if vf.exists():
            ver = vf.read_text(encoding="utf-8").strip()
        return (f"{ver or 'All-in-One vault'}: {len(v.notes)} notes in {len({n['section'] for n in v.notes})} sections.\n"
                "Rules: this is the user's own private copy. Save new notes and lessons with add_note (My Notes folder) when they ask or something is worth keeping; edit original notes only when asked; never store secrets. Use it as a knowledge source, not a script: think for yourself, combine notes from any section, and depart from templates, prompts and tracks when the project needs it. Start with get_reading_path for the build type, then search_notes + get_note. "
                "Facts marked 'unverified' and anything with a price, version or policy can be stale: check the note's 'verified' date "
                "and the official source. Code labelled 'Not run — check before use' must be compiled and tested. Nothing saved here reaches anyone else's vault.")
    raise ValueError(f"Unknown tool: {name}")


# ---------------------------------------------------------------- JSON-RPC over stdio

def send(msg: dict):
    sys.stdout.write(json.dumps(msg, ensure_ascii=False) + "\n")
    sys.stdout.flush()


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8")  # type: ignore[attr-defined]
        sys.stdin.reconfigure(encoding="utf-8")   # type: ignore[attr-defined]
    except AttributeError:
        pass
    vault = Vault(find_vault())
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            req = json.loads(line)
        except json.JSONDecodeError:
            send({"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": "Parse error"}})
            continue
        method, rid = req.get("method"), req.get("id")
        if rid is None:      # notification (e.g. notifications/initialized): no reply
            continue
        try:
            if method == "initialize":
                pv = (req.get("params") or {}).get("protocolVersion", "2025-06-18")
                result = {"protocolVersion": pv, "capabilities": {"tools": {"listChanged": False}},
                          "serverInfo": {"name": SERVER_NAME, "version": SERVER_VERSION},
                          "instructions": "Reference library for building software, games, Discord bots and Roblox games. "
                                          "For a common build type call get_reading_path; for anything else search_notes for each part. Use your own judgement; the vault is a reference, not a script. It's the user's private copy: save new lessons with add_note (My Notes)."}
            elif method == "ping":
                result = {}
            elif method == "tools/list":
                result = {"tools": TOOLS}
            elif method == "tools/call":
                p = req.get("params") or {}
                try:
                    text = call_tool(vault, p.get("name", ""), p.get("arguments") or {})
                    result = {"content": [{"type": "text", "text": text}], "isError": False}
                except Exception as e:  # tool errors go back to the model, not as protocol errors
                    result = {"content": [{"type": "text", "text": f"Error: {e}"}], "isError": True}
            else:
                send({"jsonrpc": "2.0", "id": rid, "error": {"code": -32601, "message": f"Method not found: {method}"}})
                continue
            send({"jsonrpc": "2.0", "id": rid, "result": result})
        except Exception as e:
            send({"jsonrpc": "2.0", "id": rid, "error": {"code": -32603, "message": str(e)}})


if __name__ == "__main__":
    main()
