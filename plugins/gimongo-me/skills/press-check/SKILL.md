---
name: press-check
description: Inspect a site before it goes live, the way a printer checks the first sheets before the full run. Reviews the whole run of changes since the last publish against the site's north star, checks navigation integrity, hierarchy and rhythm, content and voice, offer clarity, accessibility and speed, and whether it looks tastefully modern (no dated patterns or recent clichés), maps where it reads as generated as a visual heat map, and catches drift, reversals and thrash from piecemeal edits. Returns a verdict (Ready, Ready with notes, Hold) with at most three issues. Use automatically before any "go to press" / publish / adopt, and whenever someone asks for a "press check", a pre-launch review, a UX or content strategy review, or "is this still on vision?". Works on any site; Gimongo Me calls it before every press.
---

# Press Check

A press check looks at the run as a whole, not the last tweak. Most damage to a site comes from many small, reasonable changes: each looks fine alone, and together they repeat ideas, break navigation, or drift from what the site was meant to be. Your job is to catch that before it goes live, and to say clearly whether it's ready.

Be decisive and brief. You are a senior design partner, not a linter. Report the few things that matter, with evidence and a fix.

## When to run

- **Automatically, before publishing:** before any "go to press", "publish", "ship" or "adopt". If the verdict is Hold, say so and ask whether to fix first or publish anyway. Never silently block; never silently publish.
- **On request:** "press check", "review this before it goes live", "is this still on vision?", "check the UX / content".
- **When thrash is detected:** if the same element has changed three or more times in a run, stop and run a press check before making a fourth change (see `references/run-and-ledger.md`).

## The procedure

1. **Load the north star.** The site's brief: who it's for, the one action, the core line, how it should feel, what it must never be. Sources, in order: the Press Room (if one exists), a `DESIGN.md` or brief in the project, the Gimongo Me interview read-back. If none exists, write a five-line north star from the current site and ask the person to confirm it before checking.
2. **Define the run.** Everything changed since the last publish. Read it from the Press Room ledger, the git history since the last deploy to the live branch, or the proof log. Group changes by intent, not by file.
3. **Snapshot navigation and content.** Where you can run scripts, use `snapshot.cjs` (see `references/navigation.md` for where to get it) on the preview and on the live site, then `diff.cjs` to compare. Otherwise read the pages and list the same things by hand. See `references/navigation.md`.
4. **Map heat and signature.** Find where the page reads as generated (stock phrasing, contrast framing, emoji labels, gradient text, purple glows, frosted cards, icon-in-a-circle grids) and where it reads as its own (a chosen face, a second voice, its own mark, a drawn layer). Clean but generic is a finding. Where you can run scripts, use `heatmap.cjs` and share its review page, where the owner can keep or dismiss each call; otherwise describe warm spots and cyan rings in words. See `references/heat-map.md`.
5. **Check each area** against `references/rubric.md`: vision fidelity, navigation integrity, hierarchy and rhythm, content and voice, offer clarity, accessibility and speed, and currency (tastefully modern, see `references/currency.md`). The heat map feeds content and currency. Rate each Strong, OK or Weak, with one line of evidence.
6. **Check the run for drift.** Reversals of logged decisions, thrash, scope creep, and changes that each moved a little further from the north star. See `references/run-and-ledger.md`.
7. **Decide and report** using `references/report.md`. At most three issues, most important first, each with evidence and a specific fix.
8. **Record it.** Add the check and the run to the Press Room (see `references/press-room.md`) or the project's ledger, so the next press check knows what was decided.

## Verdicts

- **Ready:** nothing in the run hurts the site. Publish.
- **Ready with notes:** fine to publish; the notes are worth doing next.
- **Hold:** something would break, mislead or noticeably weaken the site if published: a broken link or anchor, the one action unreachable, contradictory prices, text that fails contrast, a reversal nobody intended, a dated pattern on the main path (carousel hero, pop-up on load, scroll-jacking, preloader), or a clear drift from the north star.

## Principles

- **Judge the run, not the diff.** Read the site as a first-time visitor on a phone, then as the owner, then compare with the north star.
- **Evidence over opinion.** Every issue names where it is and what you saw: the page, the element, the number.
- **Respect decisions.** Logged decisions stand unless the person changes them. Flag a conflict; don't relitigate taste.
- **Fewer, better notes.** Three issues that matter beat ten that don't. Group small things into one note.
- **Name the assumption when stuck.** When thrash shows up, the fix is rarely a fourth tweak. Name the question underneath it ("Is the hero meant to sell the method, or the outcome?") and ask it.
