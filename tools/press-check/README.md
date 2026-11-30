# Press Check tools

Optional scripts for the Press Check skill. Node and Playwright; all of them only read pages.

| Script | What it does |
| --- | --- |
| `heatmap.cjs` | Paints warm red where a page reads as generated, at phone and desktop widths. Writes PNGs, a shareable `review.html` with numbered notes, and `findings.json`. |
| `snapshot.cjs` | Crawls a site and records pages, navigation, links, calls to action and text, and flags broken links, repeats and dated patterns. |
| `diff.cjs` | Compares two snapshots: what a run changed. |

```bash
node heatmap.cjs https://example.com out/
node snapshot.cjs https://example.com live.json
node diff.cjs live.json preview.json
```

`fixtures/generated-landing.html` is a deliberately typical generated landing page, written to test the heat map. It is not a real product. It scores heat 55; a carefully made page usually scores under 6.

MIT licensed. See `LICENSE`.
