# Adapters: where proofs live and how press works

The method is the same everywhere. Only the place proofs live, and how pressing works, depends on the tool. Use the section for the environment you're running in. If you can't tell, ask the person which app they're using.

## Claude app (chat, phone or desktop) · flagship

- **Proofs:** publish each proof as an artifact page, so it has its own link the person can open and share. Self-contained HTML, CSS and a little JavaScript; images compressed and embedded, or uploaded as artifact assets when large. Keep each page well under the artifact size limit.
- **Proof sheet:** one artifact page that holds the whole session, from `proof-sheet.md`. Publish it after the read-back and republish to the same link at every step.
- **Riffs:** each riff publishes a new artifact; earlier proofs keep their links.
- **Quick press:** the chosen proof's artifact link is the live site. Remind them it's private until they share it from the page's Share menu.
- **Own press:** package the chosen proof as one zip with the press notes, then walk them through `own-press.md`: a free Cloudflare account, uploading the zip to Pages, and a new or existing domain. No GitHub needed. Offer GitHub and Claude Code once, afterwards, for easier updates.

## Claude Code (terminal, desktop or cloud)

- **Proofs:** each proof on its own branch in the person's repository, with a preview link from the host (for example Cloudflare Pages or Netlify branch previews). The proof sheet is a small page listing preview links.
- **Riffs:** a new branch per proof, never a rewrite of an old one.
- **Go to press:** merge the chosen proof into the main branch and confirm the live site serves it. Never merge without "go to press".
- **First-time setup:** create the repository and connect free hosting once, guiding the person through any account steps in plain words.

## ChatGPT · partial

- **Interview, map, copy:** run as written, as a custom GPT or project instructions with these files attached.
- **Proofs:** provide each proof as a self-contained file the person can open or preview in the app. Live shareable links may not be available; say so plainly.
- **Press:** provide the chosen proof as one zip and walk them through `own-press.md`, which needs no coding tools.

## Codex and other coding agents · technical path

- Agents that read `AGENTS.md` or skills folders can follow this skill directly. Treat it like Claude Code: a branch and preview link per proof, merge only on "go to press".
- Best for people comfortable with GitHub, or as the own-press step after proofs were made elsewhere.

## Always, in every environment

- Proofs are self-contained, so they move between tools unchanged.
- The proof log and press notes travel with the files.
- Only "go to press" publishes.
