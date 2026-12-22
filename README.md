# Creator Desk

Creator Desk is a browser-based screening queue for **Study Sprint**, a fictional UGC campaign for a study app. A Growth teammate checks creator fit against a campaign brief and decides whether to shortlist, hold or pass.

[Open the live demo](https://hieugm.github.io/creator-desk/) · Runs in the browser with sample data and no sign-in.

Start with **Screen pending**, then compare Jules Rivera’s strong fit with Nina Torres’s missing audience evidence and Leo Park’s duplicate handle. Record a decision and open **Activity** to see the audit trail.

![Creator Desk with the screening queue and evidence for a sample creator](docs/creator-desk.png)

## Run it

Use Node.js 22.12 or newer. In the project directory:

```sh
npm ci
npm run setup:model
npm run dev
```

Open [Creator Desk on localhost](http://127.0.0.1:4173/). The setup command prepares the pinned MiniLM weights and WebAssembly assets. It reuses the included weights. For production, run `npm run build` after setup and serve the `dist` directory over HTTP or HTTPS. The page, model and runtime can all be served by a static host.

## Walk through the workflow

1. Expand **Campaign brief**. Open Maya to see a prepared sample review and **Screen pending** to screen the rest.
2. Compare Jules, Nina, Leo and Ivy. They exercise a positive fit, absent audience evidence, an identity collision and a claim that needs context. Owen’s higher average views cannot outweigh campaign mismatch.
3. Record a decision and open **Activity** to see it. Choose **On hold** and capture the specific evidence you want. To reassess, reopen the record, edit the evidence and run the checks again. Reload the page to see the latest saved decisions.
4. To exercise failure recovery, open a creator that has not been decided, choose **Edit**, and set the evidence date later than December 22, 2026. Run the checks, read the error, restore a date within 30 days before the sample date, and retry.
5. Search for an absent creator or open an empty decision filter to see the empty state.
6. Choose **Reset sample** in the footer to return this browser to the starting queue.

## Implementation and scope

- **Real.** Screening evaluates current evidence against a versioned rubric, checks for same-platform handle collisions and returns reasons and a proposed next action. MiniLM embeds the title and sample notes, finds the closest campaign example, and reports an ambiguous match when the similarity or lead over the second example is too small. Inference runs in a browser worker. If model files or WebAssembly are unavailable, the app explains the fallback and still runs the rule-based checks. The reviewer chooses the final decision and can edit, reopen and review its history.
- **Sample data.** One campaign and eight fictional creator records. Source notes stand in for clips and media kits. The first review is seeded with a rubric run. The app does not fetch videos, contact creators, send messages, verify real audience metrics or access live platforms.
- **Assumptions.** English-language notes, a 30-day evidence window as of a fixed scenario date, and one browser per reviewer. Average views are supporting context. Same-platform handle matches are possible duplicates. A regex flags a few risky phrases for verification. Semantic similarity maps notes to examples and does not determine creator suitability or verify the content of a clip. No calibration claim is made from the sample records.
- **Next.** Validate the rubric and ownership with Growth. Run a shadow pilot with paired reviews. For multi-user use, move state to authenticated server storage and snapshot evidence/rubric/model provenance per run. Then test cross-platform identity resolution and campaign-level reach and activation reporting before considering external actions.

`npm test` checks the rubric, duplicate normalization, stale and missing evidence, and failure cases. GitHub Actions runs those checks and builds the app before deploying from `main`. See [model and runtime notices](MODEL-NOTICE.md).
