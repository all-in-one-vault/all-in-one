---
created: 2026-12-02
updated: 2026-12-02
tags: [ai-tools, mcp, setup]
source: claude-chat
cssclasses: [sec-buildkit]
type: guide
summary: "Connect Claude Code, Claude Desktop, Cursor or VS Code to this vault so your AI can search and read the notes itself, plus a ready-made Claude Code skill."
use-when: ["setting up an AI coding tool to use this vault", "the AI keeps missing the right note"]
level: beginner
---

# 🤖 AI Tools — let your AI search the vault

> [!summary] TL;DR
> - `vault_mcp_server.py` is a tiny **MCP server** (Python 3.10+, no installs). It gives any MCP-capable AI tool six tools: `search_notes`, `get_note`, `get_reading_path`, `list_sections`, `list_starters`, `vault_info`.
> - `claude-skill/all-in-one-vault/` is a **Claude Code skill** that teaches Claude *how* to use the vault (reading path → search → read → build → check).
> - The server only **reads** the vault. Nothing is sent anywhere: it runs on your computer and talks to your AI tool over stdin/stdout.

## 1. Check Python
Open a terminal and run `python --version` (or `python3 --version` on macOS/Linux). You need 3.10 or newer. Get it from [python.org](https://www.python.org/downloads/) if needed.

## 2. Connect your tool
Replace `/path/to/All-in-One Vault` with the folder you unzipped the vault into. On Windows use forward slashes or doubled backslashes in JSON.

### Claude Code
```bash
claude mcp add all-in-one-vault -- python "/path/to/All-in-One Vault/AI Tools/vault_mcp_server.py"
```
Or put this in your project's `.mcp.json`:
```json
{
  "mcpServers": {
    "all-in-one-vault": {
      "command": "python",
      "args": ["/path/to/All-in-One Vault/AI Tools/vault_mcp_server.py"]
    }
  }
}
```

### Claude Desktop
Settings → Developer → Edit Config, then add the same `mcpServers` block to `claude_desktop_config.json` and restart Claude Desktop.

### Cursor
Settings → MCP → Add new MCP server (or edit `~/.cursor/mcp.json` / `.cursor/mcp.json` in your project) with the same `mcpServers` block.

### VS Code (Copilot agent mode)
Add to `.vscode/mcp.json` in your project:
```json
{
  "servers": {
    "all-in-one-vault": {
      "type": "stdio",
      "command": "python",
      "args": ["/path/to/All-in-One Vault/AI Tools/vault_mcp_server.py"]
    }
  }
}
```

> [!tip] If your tool can't find Python, use the full path to `python.exe` (Windows) or `python3` (macOS/Linux) as the `command`.

## 3. Install the Claude Code skill (optional, recommended)
Copy the folder `AI Tools/claude-skill/all-in-one-vault` into `~/.claude/skills/` (all projects) or `<your project>/.claude/skills/` (one project). Claude Code picks it up automatically and will use the vault whenever you ask it to build something.

## 4. Try it
Ask your AI: *"Use the all-in-one-vault tools: get the reading path for a Discord bot, then help me build a moderation bot with an economy."*
It should call `get_reading_path`, then `search_notes` and `get_note`, and follow the vault's templates and checklists.

## Tools reference
| Tool | What it does |
|---|---|
| `search_notes(query, section?, type?, limit?)` | Ranks notes by title, summary, use-when, tags, stack and body text |
| `get_note(title, heading?, max_chars?)` | Reads a note, or one section (e.g. `TL;DR`, `What great looks like`, `Worked example`) |
| `get_reading_path(build_type)` | The ordered notes for a build type, from the AI Reference Guide |
| `list_sections()` | Sections, note counts and their map notes |
| `list_starters()` | The runnable starter projects in `Starters/` |
| `vault_info()` | Version, note count and the rules (save new notes to My Notes, check unverified facts, test "Not run" code) |

## Troubleshooting
- **Tool shows as failed/disconnected:** run the command from step 2 in a terminal. It should sit silently waiting for input (press Ctrl+C to stop). An error there tells you what's wrong (usually the path).
- **No results:** use plainer words (`roblox datastore` rather than a full sentence), or call `list_sections`.
- **Slow first call:** the server reads every note at start-up (a few seconds), then answers instantly.

## Related
- [[Start Here]] · [[AI Reference Guide]] · [[Prompts and Tracks MOC]] · [[Starters Index]]
