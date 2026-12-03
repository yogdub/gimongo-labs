# Gimongo Me

*Your site, proofed on your phone and launched as your own.*

Two Claude skills by Gimongo LLC for creatives and consultants who want a site they own instead of a platform profile.

- **Gimongo Me** is a studio session. Say "Gimongo me a site", answer eight plain questions, and get two or three working versions of your site to choose from. Riff on them in plain words. Nothing goes live until you say "go to press".
- **Prepress** inspects a site before it goes live: vision, navigation, hierarchy, content and voice, offer clarity, accessibility and speed, and whether it looks tastefully modern. It catches drift from piecemeal edits and returns Ready, Ready with notes, or Hold. Gimongo Me runs it before every press, and it works on any site.

## Install

**Claude app (phone or desktop) or claude.ai**
1. Download `gimongo-me.zip` and `press-check.zip` from the [releases page](https://github.com/yogdub/gimongo-labs/releases).
2. In Claude, open Settings, then Capabilities, then Skills, and upload both.
3. Start a chat with "Gimongo me".

**Claude Code**
```
/plugin marketplace add yogdub/gimongo-labs
/plugin install gimongo-me@gimongo-labs
```
Or copy `plugins/gimongo-me/skills/gimongo-me` and `plugins/gimongo-me/skills/press-check` into your project's `.claude/skills/` folder.

**Other agents (Codex and others)**
Open this repository in the agent; its root `AGENTS.md` points to the skill. Live proof links work best in Claude; elsewhere proofs arrive as files or branch previews.

## How it works

1. **Interview:** eight questions, by voice or text, plus your photos.
2. **Your shape:** Practitioner, Studio or Practice, placed by what proves you and how loud your voice is.
3. **Proofs:** two or three complete, working sites, each on its own link.
4. **Proof sheet:** every proof side by side, ready to share with friends.
5. **Feedback rounds (optional):** react to every proof at once (keep, change, what's missing) and add new photos or words. You get a new round of proofs, as many rounds as you like.
6. **Riff and mark up:** "make it louder", "bigger photos", "B with A's type". Each change is a new proof.
7. **Sounds like you:** you rate the key lines 1 to 5 on sounds like me, right idea and feels finished. Anything that's off gets a few sharp questions, ideally answered by voice, until it's in your own words. Every line is checked for the stiff, generic phrasing that makes a site sound machine-written.
8. **Press check, then go to press:** a published link in seconds, or your own domain in about 20 minutes.

## Data and services

What these skills read, write and send:

- **Personal data.** The Gimongo Me interview asks for the person's own details for their site: name, what they do, a contact email or link, a short bio and photos. These go into the site's files in the person's own workspace (a Claude artifact, their repository, or files they download). Nothing is stored anywhere else.
- **Publishing.** Only when the person says "go to press", the site is published to the host they choose and sign in to themselves, for example Claude artifacts, Cloudflare Pages, Netlify or GitHub Pages. Their domain provider is involved only if they connect their own domain.
- **Prepress.** Reads the pages of the site being checked. It never downloads, installs or runs code.
- **Gimongo LLC.** Receives nothing. The skills include no analytics, tracking or calls to Gimongo services. See the [privacy note](https://gimongo.com/labs/privacy/).

## Privacy

[Privacy policy](https://gimongo.com/labs/privacy/): the skills collect nothing, and Gimongo LLC receives nothing.

## About

Made by [Gimongo](https://gimongo.com), an independent design studio. Learn more about the project at [gimongo.com/labs/gimongo-me](https://gimongo.com/labs/gimongo-me/).

## License and responsibility

Created by Gimongo LLC. The written method (each skill's `SKILL.md`, `README.md` and `references/`) is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): share and adapt it, with credit. See the license files and the repository's `LICENSE.md`.

Provided as is, without warranty. Sites made with these skills belong to the people who make them, who own and are responsible for their sites, accounts, content and any visitor data. Gimongo LLC doesn't operate, host or maintain them. An optional credit line, "Made with the Gimongo method", is offered and never required.

This is a beta. Feedback and issues are welcome in [Issues](https://github.com/yogdub/gimongo-labs/issues), or at labs@gimongo.com.

Built on the method behind [Gimongo](https://gimongo.com).

## Credits

Visual direction, the swap test and the AI-tell checks are adapted from [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky, CC BY 4.0. Rule tiers, the self-critique, first screen first and the fresh-eyes review are adapted from [Hallmark](https://github.com/nutlope/hallmark) by Together AI, MIT.
