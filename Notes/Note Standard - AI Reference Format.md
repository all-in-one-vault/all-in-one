---
created: 2026-11-27
updated: 2026-11-30
tags: [vault, standard]
source: claude-chat
type: reference
summary: "The format every reference note in this vault follows, so an AI (or a person) can find the right note fast and trust what it says."
use-when: ["writing or rewriting a note", "checking what a note's frontmatter fields mean"]
---

# Note Standard — AI Reference Format

This vault is a reference library that AI assistants read before building a tool, website, program, app or game.
Every reference note follows the same shape so an AI can skim the top, decide if the note is relevant, then jump to the part it needs.

## Frontmatter

```yaml
---
created: 2026-11-27          # keep the original date
updated: 2026-11-27          # date of the last real change
tags: [topic, subtopic]      # lowercase, no spaces
source: claude-chat
cssclasses: [sec-…]          # section colour class (see CLAUDE.md)
type: guide                  # guide | reference | walkthrough | checklist | teardown | concept | template | moc
summary: "One sentence: what this note gives you."
use-when: ["building a Discord bot", "picking a database"]   # 2–6 situations, written as tasks
stack: [csharp, dotnet, wpf] # optional: languages, frameworks, platforms the note is about
level: intermediate          # beginner | intermediate | advanced
verified: 2026-11-27         # date the fast-changing facts were last checked
---
```

- `summary` and `use-when` are what an AI reads first. Make them specific ("DataStore retry and session-lock code for a Roblox simulator"), not vague ("about saving data").
- Quote any value that contains a colon.

## Body layout

| Part | Required | What goes in it |
|---|---|---|
| `> [!summary] TL;DR` callout | yes | 3–6 bullets: the answers and decisions, not an intro |
| `## Use this note when` | yes | Situations, and what to read instead if it's the wrong note |
| Core sections | yes | The real content: explanations, numbers, names, versions, trade-offs |
| `## Decision guide` | when there's a choice | "If X → do Y" table |
| `## Step by step` / `## Code` | when it's buildable | Complete code in fenced blocks with the language named. One line above saying whether it was compiled |
| `## Pitfalls` | yes | Mistakes people make, with the fix |
| `## Checklist` | when useful | `- [ ]` items to tick before shipping |
| `## Quick reference` | when useful | Tables of commands, APIs, limits, prices, shortcuts |
| `## Unverified / changes fast` | yes, if any | Claims that couldn't be confirmed, or that change often (prices, policies, versions) |
| `## Sources` | yes | Links, with what each one confirmed and the month it was checked |
| `## Related` | yes | `[[wikilinks]]` to the notes to read next |

## Writing rules

- Plain English, short sentences. Name exact APIs, packages, versions, settings and numbers.
- Absolute dates (2026-11-27), never "recently" or "last year".
- Put colour codes in code (`#58CC02`) so Obsidian doesn't turn them into tags.
- Mark anything not confirmed as **unverified**.
- Never store passwords, API keys, card or bank numbers, or ID numbers — use placeholders like `YOUR_API_KEY`.
- Link only to notes that exist.
- MOCs (`type: moc`) list every note in the section with its one-line summary, a "Start here" order, and build paths.

## Related
- [[AI Reference Guide]] — where to start when building something
- [[App Building Hub]]
- [[Home]]
