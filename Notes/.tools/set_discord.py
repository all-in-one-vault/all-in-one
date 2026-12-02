"""Set the community Discord invite link everywhere in the vault in one go.

Run from the vault folder:
    python "Notes/.tools/set_discord.py" https://discord.gg/yourcode

It replaces the placeholder YOUR_DISCORD_INVITE_LINK (or a previously set discord.gg / discord.com/invite link) in:
  - Home.md (the Join the Discord button), Start Here.md and any other note that contains it
  - .obsidian/plugins/aio-community/data.json (the badge on the graph and new tabs, and "Suggest a fix")
Then rebuild the public copy:  python "Notes/.tools/export_public.py"
"""
import json
import re
import sys
from pathlib import Path

VAULT = Path(__file__).resolve().parents[2]
PLACEHOLDER = "YOUR_DISCORD_INVITE_LINK"
OLD_LINK = re.compile(r"https?://(?:www\.)?(?:discord\.gg|discord\.com/invite)/[A-Za-z0-9-]+")


def main() -> int:
    if len(sys.argv) != 2 or not re.match(r"^https?://(www\.)?(discord\.gg|discord\.com/invite)/[A-Za-z0-9-]+/?$", sys.argv[1]):
        print("Usage: python Notes/.tools/set_discord.py https://discord.gg/yourcode")
        return 1
    link = sys.argv[1].rstrip("/")
    changed = 0
    for md in [*VAULT.rglob("*.md"), *(VAULT / "Notes" / ".tools" / "github").rglob("*.yml")]:
        if any(p in (".obsidian", ".trash") for p in md.parts):
            continue
        t = md.read_text(encoding="utf-8")
        u = t.replace(PLACEHOLDER, link)
        if md.name in ("Home.md", "Start Here.md"):
            u = OLD_LINK.sub(link, u)
        if u != t:
            md.write_text(u, encoding="utf-8")
            changed += 1
            print("updated", md.relative_to(VAULT))
    data = VAULT / ".obsidian" / "plugins" / "aio-community" / "data.json"
    cfg = json.loads(data.read_text(encoding="utf-8")) if data.exists() else {}
    cfg["discordInvite"] = link
    data.write_text(json.dumps(cfg, indent=2), encoding="utf-8")
    print(f"set the plugin's invite link; {changed} notes updated. Reload Obsidian, then rebuild the public copy.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
