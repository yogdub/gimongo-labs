# Press Check

A pre-publish review of the whole run of changes on a site: vision, navigation, hierarchy and rhythm, content and voice, offer clarity, accessibility and speed, and whether it looks tastefully modern. It catches drift, reversals and thrash from piecemeal edits, and returns a verdict (Ready, Ready with notes, Hold) with at most three fixes.

Works on any site. Gimongo Me runs it before every press. Start with `SKILL.md`.

## Use it

- **Claude (app or web):** upload this folder as a custom skill, then ask for a "press check".
- **Claude Code:** `/plugin marketplace add yogdub/gimongo-labs`, then `/plugin install press-check@gimongo-labs`. Or place this folder in `.claude/skills/`. The optional scripts live in the Gimongo Labs repo under `tools/press-check` and need Node and Playwright: `node snapshot.cjs <url> out.json`, then `node diff.cjs before.json after.json`.
- **Other agents:** point them at `SKILL.md`.

## License

Created by Gimongo LLC. The written material is licensed under CC BY 4.0 (`LICENSE`). The optional scripts, kept in the Gimongo Labs repo under `tools/press-check`, are MIT. Provided as is, without warranty. Gimongo LLC doesn't operate, host or maintain sites reviewed with it.
