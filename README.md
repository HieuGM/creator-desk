# Creator Desk

Creator Desk turns a scout list into an evidence-based outreach queue. It accepts real CSV inputs, uses a model to surface promising profiles with untagged evidence, suggests an invitation opening, and hands an interested reply off to a quick call.

[Open the live workspace](https://hieugm.github.io/creator-desk/)

![Creator Desk showing the outreach queue and an AI-assisted invitation](docs/creator-desk.png)

## Walk through it

1. Choose **Check pending**, then open **Nina Torres**. MiniLM recognizes campus-study evidence in the clip note and moves Nina from **Find a stronger signal** to **Contact suggested**. The background field remains open for the call.
2. Open **Leo Park** or **Ivy Morgan** to inspect the duplicate and opt-out blocks. Then open **Jules Rivera** and choose **Draft with AI**. This runs SmolLM2 locally to write a personalized opening. The first use loads about 140 MB of model files. Review the generated copy and its source note before saving.
3. Use **Import CSV** to download a template or preview rows from a scout spreadsheet. Name, platform and handle are required. Give notes and an observation date when available. A current, relevant untagged clip can move directly to invitation review. Matching accounts are skipped and imported opt-outs apply to known records.
4. Imported records support **Copy invitation** and **Log manual send**. The tool tracks one follow-up after 24 hours and mutually exclusive reply, decline or opt-out outcomes. Sample records use simulated touches and an explicit clock advance.
5. Use **Export CSV** to hand the reviewed queue back to a spreadsheet. An interested reply unlocks a 15-minute calendar file for the time the reviewer chooses.

## What the agent does

- **Evidence triage.** MiniLM embeds the clip note and compares it with examples inside and outside the brief. A small margin or low similarity yields no recommendation from the model. Freshness, opted-out accounts, and exact same-channel collisions stay explicit in the rubric. The model can suggest contact, and the reviewer must approve a draft.
- **Grounded drafting.** SmolLM2 makes up to two attempts at an opening. A lexical guard checks unsupported terms and numbers, links and marketing claims. If both are rejected, the model chooses among exact excerpts from the source note. The workspace shows the draft and source, and retains the editable template after cancellation or runtime failure.
- **Operational handoff.** Reviewed messages and contact events persist in this browser. Clipboard, CSV and calendar files support manual work in the reviewer’s existing tools. The workspace has a 120-profile limit and uses a 30-day review window. Social accounts and messages are operated outside the app.

## Run locally

Use Node.js 22.12 or newer.

```sh
npm ci
npm run setup:model
npm run dev
```

Open [Creator Desk locally](http://127.0.0.1:4173/). Setup fetches the pinned model weights that are not already present and copies the WebAssembly runtime. No API key is used. Run `npm test` for rubric, import, consent, drafting-guard and outreach-state checks. Run `npm run build` to produce the static site in `dist`. The GitHub Actions workflow builds and publishes it to Pages.

The current brief is for a student-creator program. The labels and guard are supporting signals, with reviewer judgment required for copy and fit. The next pilot step is to measure precision and time saved on labeled real evidence before adding shared history or an approved channel connector.

Browser acceptance checks covered CSV import and reject counts, two model-surfaced untagged profiles, an unrelated clip, a duplicate block, a model-selected invitation excerpt, manual outreach logging, opt-out-aware follow-up, clipboard, spreadsheet and calendar exports, reload persistence, and the writing-model failure path. These are fixture tests, with no claim about live reply rates.

See [model and runtime notices](MODEL-NOTICE.md).
