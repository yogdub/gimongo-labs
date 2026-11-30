# Navigation and content snapshot

A snapshot records what a visitor can reach and read. Compare the preview with the live site to see exactly what a run changed.

## With scripts (Claude Code, or any agent that can run Node and Playwright)

The scripts live in the Gimongo Labs repository, at https://github.com/yogdub/gimongo-labs/tree/main/tools/press-check, under MIT. Download `snapshot.cjs`, `diff.cjs` and `heatmap.cjs` into a working folder (`heatmap.cjs` is covered in `heat-map.md`). If you can't download them, use the steps without scripts below.

```bash
node snapshot.cjs https://preview.example.com preview.json
node snapshot.cjs https://example.com live.json
node diff.cjs live.json preview.json
```

`snapshot.cjs` crawls same-site pages from the start URL (up to 40) at phone and desktop widths and records, per page: status, title, description, share image, headings, navigation items, every internal link and whether it resolves (page and anchor), buttons and calls to action, and text blocks. It also flags, across the site: broken links and anchors, vague button labels, sentences repeated within or across pages (ignoring shared header, footer and form text), phrases repeated in neighboring elements, generic wording, and measurable dated patterns from `currency.md` (carousels, preloaders, pop-ups on load, cookie banners, desktop hamburger menus, scroll-jacking or parallax, icon fonts, justified or long centered text, small body text, glassmorphism, gradient text, content hidden until it animates, dated opening lines). Visual judgments the script can't make, such as stock photography or generic illustration, stay with you. It checks the redirects of any URL listed with `--also`, for example old pages that should now redirect.

`diff.cjs` reports what changed between two snapshots: pages added or removed, titles and headings changed, navigation items added, removed or renamed, calls to action changed, links that newly break, and new repeats.

## Without scripts (Claude app, ChatGPT)

Read each page of the proof or site and list:

1. Every page, its title, and its first heading.
2. The navigation items and where each points.
3. Every in-page anchor link and the section it should land on.
4. The one action's button on each page, with its label and destination.
5. Any sentence that appears twice, and any button label that doesn't say what happens.

Compare against the previous version's list, or the north star if there is none.

## What to flag

- Any link or anchor that doesn't resolve.
- A page or nav item removed without a redirect or replacement.
- A nav label that no longer matches the section it points to.
- A page without a path to the one action.
- A call to action whose label or destination changed without a ledger entry.
- New repeated sentences or phrases.
