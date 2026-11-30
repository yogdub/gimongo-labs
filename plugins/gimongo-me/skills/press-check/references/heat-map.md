# The heat map: generated, or yours?

AI made sites fast to ship, and it made them look alike. The heat map shows where a page falls back on generated defaults, so the owner can see it at a glance instead of reading a list. Warm red pools over the problem; clean areas stay clear.

## With the script

`heatmap.cjs` lives with the other scripts in the Gimongo Labs repository (see `navigation.md` for where to get them). It needs Node and Playwright and only reads the page.

```bash
node heatmap.cjs https://example.com out/            # phone and desktop
node heatmap.cjs https://preview.example.com out/ --phone
```

It writes, per width, a PNG of the page with warm heat, numbered marks and cyan signature rings; one `review.html`; and `findings.json`. Share `review.html` as the visual part of the report: publish it as a Claude artifact where you can, or attach it.

The review page: hover, focus or long-press (on touch) any mark or button for a compact note; a long-press never triggers the action. Each heat spot can be kept on purpose ("Keep it") or dismissed as a wrong call ("Not a tell"); each signature move can be dismissed ("Not mine"). The map and the reading rescore as you go, everything can be undone, and "Decisions" exports the calls as JSON. Run again with `--decisions decisions.json` and those spots stay out of the score. Log every "Keep it" in the ledger with its reason.

Two scores, read together:

| | Signature under 3 | Signature 3 or more |
| --- | --- | --- |
| Heat 14 or more | Reads as generated | Distinctive, with generated habits |
| Heat 6 to 13 | Generated tells, no clear signature | Has a voice, some generated tells |
| Heat under 6 | Clean but generic (or "signature faint" at 1 to 2) | Reads as made |

Quote both numbers, the reading, and the spots, not just the label. "Clean but generic" is a real finding, not a pass: say so.

## What turns warm

Weights: 1 is a light tell, 2 a clear one, 3 a strong one. Several tells on one element add up, to a maximum of 3.

**In the words**
- Stock vocabulary: elevate, seamless, unlock, empower, supercharge, harness, unleash, streamline, effortless, cutting-edge, game-changer, robust, powerful, innovative, "in today's world", "take it to the next level" (2)
- Contrast framing: "It's not just X, it's Y", "isn't about X, it's Y" (2)
- Template openers: "Welcome to", "Whether you're", "Imagine a world", "Say goodbye to" (2)
- Vague actions: Learn more, Get started, Discover more, Click here (2)
- Emoji as labels or bullets, sparkles (2)
- Three-beat slogans: "Fast. Simple. Powerful." (1)
- Several em dashes in one block (1)

**In the styling**
- Gradient text (3)
- Violet-to-blue gradients on large surfaces (3); large violet fields (2)
- Three or more identical icon-in-a-circle feature cards (3), or identical icon cards without circles (2)
- Colored glows on buttons and text (2)
- Frosted-glass cards (2)
- "New ✨" and "AI-powered" pill badges (2)
- Small uppercase tracked labels above headings (1)
- The same rounded shadow card on every block (1 each, when six or more)
- Constant pulsing decoration (1); long centered paragraphs (1)
- Headline in Inter or the bare system stack (1)

## What rings cyan: signature

Heat finds borrowed defaults. Signature finds the opposite: deliberate moves only this site makes. The script proposes candidates; a person confirms them.

- A chosen display face, outside the usual defaults (2)
- A second voice in the headline: a deliberate pairing inside one line (2)
- Its own emphasis mark: a drawn underline, dots or rule used the same way each time (2)
- A drawn visual layer: a large canvas or SVG made for this site, not stock or a gradient (2)
- A drawn wordmark (1)
- A colour of its own on the main action, away from framework defaults (1)

A move counts only if it's on purpose and on the main path. A drawn layer that's pure decoration is not a signature; ask what it means.

## Without the script

Read the page and name the same tells in words, with where they are: "Hero headline: gradient text over a violet glow. Feature section: three emoji icon cards in circles." Group by place, most visible first. Describe them as warm spots, and the signature moves as cyan rings, so the report keeps one language. Give the reading from the table above.

## Judging the heat

The heat map is a starting point for taste, not a substitute for it.

- **Respect decisions.** A warm spot the owner chose on purpose stays. Log it once in the ledger ("kept: uppercase section labels echo the navigation") and don't raise it again.
- **Heat on the main path matters most.** A warm hero or primary button outweighs a warm footer.
- **Fix the cause, not the spot.** Three warm feature cards usually mean the section has no real example. Suggest the example, not a new card style.
- **Cool is not the goal.** A page can be clean of tells and still have no character. When the reading is "Clean but generic", the most useful fix is one signature move on the main path, named specifically.
