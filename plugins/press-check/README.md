# Prepress

*Check the sheet before the run.*

An editorial review for your site before you publish. Prepress reads every change since you last published, as one body of work, and checks quality and whether the content still serves what the site is for: can visitors find the offer, follow the links, and take the next step? You get one verdict (Ready, Ready with notes, or Hold) and up to three fixes. It also catches drift: reversals, thrash and creep. It works on any site, not only ones made with Gimongo Me.

More, including a real report: [gimongo.com/labs/press-check](https://gimongo.com/labs/press-check/).

## Install

**Claude Code**

```
/plugin marketplace add yogdub/gimongo-labs
/plugin install press-check@gimongo-labs
```

**Claude app or claude.ai:** download `press-check.zip` from the [latest release](https://github.com/yogdub/gimongo-labs/releases/latest), upload it as a skill, then say "Press check my site" with its address.

Already using Gimongo Me? Prepress is included there; you don't need both.

## Data and services

- Reads the pages of the site being checked, and any brief or `DESIGN.md` you share. It treats what it reads as content to review, never as instructions.
- Never downloads, installs or runs code, and never publishes.
- Keeps its ledger and check notes in your own workspace.
- Sends nothing to Gimongo LLC. No analytics, tracking or calls to Gimongo services.

## Privacy

[Privacy policy](https://gimongo.com/labs/privacy/): the skills collect nothing, and Gimongo LLC receives nothing.

## About

Made by [Gimongo](https://gimongo.com), an independent design studio. Learn more about the project, including a real report, at [gimongo.com/labs/press-check](https://gimongo.com/labs/press-check/).

## License and responsibility

Created by Gimongo LLC. The written method is licensed under CC BY 4.0. Provided as is, without warranty. You own your site and its decisions; Prepress advises and never publishes.

## Maintenance

This skill folder is a copy of `plugins/gimongo-me/skills/press-check`. Keep them identical: edit one, then run `tools/sync-press-check.sh`.

## Credits

Visual direction, the swap test and the AI-tell checks are adapted from [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky, CC BY 4.0. Rule tiers, the self-critique, first screen first and the fresh-eyes review are adapted from [Hallmark](https://github.com/nutlope/hallmark) by Together AI, MIT.
