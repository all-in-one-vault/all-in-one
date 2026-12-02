# Suggesting changes

Your downloaded copy of the vault is yours: edit anything, add notes, let your AI save what it learns. None of that
reaches anyone else. This page is only about improving the **shared** version that everyone downloads.

Only the maintainer changes the shared vault. You can suggest changes in three ways, easiest first:

1. **Discord:** post in the feedback channel (the "Suggest a fix" button in any note copies the note name for you).
2. **GitHub issue:** [open an issue](https://github.com/all-in-one-vault/all-in-one/issues/new/choose) with the "Fix a note", "New note idea" or "Starter or tool problem" form.
3. **Pull request:** fork [the repository](https://github.com/all-in-one-vault/all-in-one), make the change, and open a pull request. The maintainer reviews it, and
   checks run automatically. Nothing reaches the shared vault until it is merged.

## What makes a good change
- One topic per pull request: a fix to one note, or one new note.
- Follow [[Note Standard - AI Reference Format]]: frontmatter with `summary` and `use-when`, a TL;DR, pitfalls,
  sources and related links. Put the note in the matching section folder and link it from that section's map (MOC).
- Cite a source for facts, and set `verified:` to the date you checked prices, versions, limits or policies.
- Show UK, US and EU side by side for anything about law, tax or money.
- Run code before calling it tested; otherwise label it "Not run — check before use".
- Write in plain English and use absolute dates (2026-12-02), never "last week".

## Never include
- Passwords, API keys, tokens or other secrets (the checks reject common key formats).
- Personal details about yourself or anyone else.
- Anything from your `My Notes` folder (it's ignored by git on purpose).
- Copied text, images or code you don't have the rights to share. Short quotes with a link are fine.

## Licence
By opening a pull request you agree that your contribution is shared under the vault's licence
([[LICENSE]]): notes under CC BY-NC 4.0, code under MIT.
