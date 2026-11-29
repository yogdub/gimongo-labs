# The Press Room

A Claude artifact that holds a site's north star, the current run, an editable copy desk, press check history and the decision ledger. Each site gets its own Press Room in its owner's Claude account; a blank template ships in a later release. Read and write it with the `ArtifactData` tool; the page updates live.

## Data

| Path | What it holds |
| --- | --- |
| `site/northstar` | `line`, `for`, `action`, `feels`, `never`, `voice`. The brief every check measures against. |
| `site/run` | The current run: `status` (open, sent, in-preview, pressing, pressed), `branch`, `previewUrl`, `verdict`, `note`, `updatedAt`, `pressedAt`. |
| `copy/<id>` | One editable line: `page`, `label`, `file`, `current` (exact source text in `file`), optional `text` (plain words when `current` carries markup), `proposed`, `why`, `status` (live, draft, queued, in-preview, blocked), `note`, `order`. |
| `checks/<id>` | A press check: `date`, `verdict`, `ratings` (area to `{rating, evidence}`), `issues` (at most three strings), `intents`. |
| `ledger/<id>` | A decision: `date`, `area`, `change`, `why`, `status` (decided, trial, reverted). |

Access: everyone who can open the page reads; only editors and the owner write.

## Flows

- **Send to Claude** starts a cloud session that applies `queued` copy on a branch, runs a press check, and writes back `site/run` (status in-preview, previewUrl, verdict), item statuses and a `checks` document. It never merges.
- **Go to press** (two-step, enabled only with a preview and a verdict other than Hold) starts a session that re-runs the press check, fast-forwards main, confirms production, and writes back `pressed`, live copy and ledger entries.
- When the page can't start a session, it shows the phrase to say to Claude instead; handle that request the same way.

When you press check a site that has a Press Room, record the check in `checks` and any accepted changes in `ledger`, so the next check knows what was decided.
