# Changelog

## Unreleased

- Signature: the heat map now rings, in cyan, the moves only a site makes (a chosen face, a second voice in the headline, its own mark, a drawn layer, its own colour), and reads heat and signature together. New reading: "Clean but generic".
- Review page: compact hover cards on every mark; keep, dismiss or reject each finding with live rescoring and undo; export decisions and feed them back with `--decisions`.
- Press Check heat map: `tools/press-check/heatmap.cjs` paints warm red where a page reads as generated (stock phrasing, contrast framing, emoji labels, gradient text, violet glows, frosted cards, icon-in-a-circle grids) and writes a shareable review page with numbered notes. New reference `heat-map.md` covers the tells, scoring, and how to judge them, with or without the script.
- Press Check installs on its own in Claude Code: `/plugin install press-check@gimongo-labs`. It reads the same skill folder, so there is one copy to maintain.
- Marketplace entry for gimongo-me now matches its manifest version (0.1.2).

## 0.1.2 (beta)

- Directory listing details: display name, description, and links to the homepage, docs, support, privacy and license.

## 0.1.1 (beta)

- Ready for the Claude plugin directory: the plugin now holds only Markdown, JSON and its icon. Press Check's optional scripts moved to `tools/press-check/` in the Gimongo Labs repo, and the agent guide moved to the repo's root `AGENTS.md`.

## 0.1.0 (beta)

- Gimongo Me: interview, two-dial map (Practitioner, Studio, Practice), proofs and proof log, plain-language riffs, go-to-press rules (quick press, own press), vocabulary, non-negotiables including a tastefully modern guard, and adapters for Claude, Claude Code, ChatGPT and Codex.
- Press Check: seven-area rubric (vision, navigation, hierarchy, content, offer, accessibility and speed, currency), run and ledger review with reversal, thrash and creep alerts, report format, and `snapshot.cjs` and `diff.cjs` for navigation, content and dated-pattern evidence.
- Licensing: CC BY 4.0 for the written method, MIT for scripts, (c) Gimongo LLC.
