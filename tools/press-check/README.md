# Press Check tools

Optional scripts for the Press Check skill. Node and Playwright; all of them only read pages.

| Script | What it does |
| --- | --- |
| `heatmap.cjs` | Paints warm red where a page reads as generated and rings its signature moves in cyan, at phone and desktop widths. Writes PNGs, a shareable `review.html` (hover notes, keep or dismiss each call, export decisions), and `findings.json`. Pass `--decisions decisions.json` to carry earlier calls forward. |
| `snapshot.cjs` | Crawls a site and records pages, navigation, links, calls to action and text, and flags broken links, repeats and dated patterns. |
| `diff.cjs` | Compares two snapshots: what a run changed. |

```bash
node heatmap.cjs https://example.com out/
node snapshot.cjs https://example.com live.json
node diff.cjs live.json preview.json
```

Two fixtures, both written for testing and neither a real business: `fixtures/generated-landing.html` reads as generated (heat 55, signature 0); `fixtures/clean-generic.html` reads as clean but generic (heat 1, signature 0). A carefully made page scores low heat and signature 3 or more.

MIT licensed. See `LICENSE`.

Icons in the review page are from the [Solar Icon Set](https://github.com/480-Design/Solar-Icon-Set) by 480 Design, under CC BY 4.0.
