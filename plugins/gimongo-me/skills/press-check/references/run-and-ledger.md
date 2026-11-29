# Runs, the ledger, and drift

## A run

A run is every change since the last publish. Review it as one body of work.

Where to find it:
- **Press Room:** the open run and its changes.
- **Git:** commits on the working branch since the live branch, for example `git log --oneline origin/main..HEAD` and `git diff --stat origin/main...HEAD`.
- **Gimongo Me:** the proof log since the last press.

Group the changes by intent ("tightened the hero", "repriced advisory", "new page transition"), not by file. Most runs have two to five intents.

## The ledger

Every accepted change gets one entry. The ledger is how a press check knows what was decided and why.

```
2026-11-24 · hero · intro leading 1.35 → 1.45 · "design-savvy, less dense" · decided
2026-11-26 · pricing · floor "Engagements start at $3,500" · "round floor below $4,000 list" · decided
```

Format: date · area · what changed · why, in the owner's words if possible · status (decided, trial, reverted).

Keep it in the Press Room when there is one; otherwise in `press/ledger.md` in the project. A `DESIGN.md` decision history counts as a ledger.

## Drift checks

**Reversal.** A change in the run undoes a decided ledger entry. Flag it: "This sets the intro leading back to 1.35, undoing the Nov 24 decision. Intended?" Reversals are fine when deliberate; they're a problem when accidental.

**Thrash.** The same element (a headline, a section's spacing, a price) changed three or more times in one run, or flipped back and forth. Don't make a fourth change. Name the open question underneath and ask it. Examples: "Is this headline meant to name the product or sell the outcome?" "Is the price meant to filter or to welcome?"

**Creep.** The run added sections, pages, effects or copy that no north star line asks for. Each addition may be fine; together they dilute the one action. Flag when a run adds more than it removes and nothing in the north star motivates the additions.

**Slow drift.** Each change moved a little in the same direction (louder, denser, more salesy, more generic) until the site no longer matches its "feels like" words. Compare the first screen before the run with the first screen after it, side by side.

**Navigation drift.** Pages, nav items or anchors renamed or removed without redirects or matching label changes. Use the snapshot diff.

## When drift is intentional

Sometimes the person has changed their mind and the north star is out of date. If several changes consistently point somewhere new, propose an update to the north star instead of flagging each change: "Your last four changes all make the site quieter and more gallery-like. Should the north star say that?"
