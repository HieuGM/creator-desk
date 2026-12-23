# Creator Desk

Creator Desk turns a scout list into an outreach queue. It reads clip observations to surface promising profiles, checks notes against tags, prepares invitations around the observed content and suggests what to do with creator replies.

[Open the live workspace](https://hieugm.github.io/creator-desk/)

![Creator Desk with a reply paused for review and a suggested next action](docs/creator-desk.png)

## Walk through it

1. Choose **Check pending**, then open **Nina Torres**. MiniLM recognizes a relevant workflow in the untagged clip. Open **Leo Park** and **Ivy Morgan** to see the duplicate and opt-out blocks.
2. On Nina’s profile choose **Prepare outreach**. Check the excerpt and the proposed invitation angle, edit the message if needed and choose **Save decision**. Then choose **Simulate outreach**.
3. Paste `Would you mind sharing what I would need to make and whether there is a fee for the trial?` in **Paste creator reply** and choose **Analyze reply**. The record moves to **Reply to review**, follow-up pauses and the tool suggests sharing details. Try `Happy to talk! I can make Wednesday afternoon or Friday morning if one of those works.` to see the quick-call suggestion. Confirm an interested reply to download a 15-minute calendar event.
4. Use **Import CSV** to download a template or preview a scout spreadsheet. Name, platform and handle are required. Add dated observations for screening. **Copy invitation**, **Log manual send** and **Export CSV** let you continue the workflow with existing tools. An unanswered invitation permits one follow-up after 24 hours. Sample accounts simulate sends and elapsed time.

## What the agent does

- **Clip triage.** [MiniLM](https://huggingface.co/Xenova/all-MiniLM-L6-v2) compares notes to aligned and conflicting examples, including reposts, product promotions and desk ambience. It can surface an untagged clip or flag a mismatch with the scout tags. Freshness, contact identity, explicit originality concerns and consent are checked separately.
- **Outreach preparation.** MiniLM selects a concrete observation and matches it to a brief angle. The app assembles an editable invitation from a template and shows the exact observation. The reviewer approves the final wording. The template remains available if the model abstains or fails to load.
- **Reply triage.** Pasting a reply and choosing **Analyze reply** saves it and pauses follow-up. The app uses MiniLM to suggest an action and checks explicit opt-out wording first. The reviewer owns the next step. Reply text, suggested intent and review status export with the queue.
- **Workspace.** Data stays in the current browser. The English-language pilot supports up to 120 profiles and a 30-day evidence window. Outreach is sent manually through the relevant platform.

## Model and deployment decision

`all-MiniLM-L6-v2` is a sentence encoder that maps short text to 384-dimensional embeddings. A Web Worker runs the quantized ONNX model, mean-pools the token representations, normalizes each vector and ranks the brief and reply examples by cosine similarity. Screening requires a minimum similarity and a margin over the highest-scoring conflicting example. The app uses templates for invitations and keeps consent and duplicate checks in explicit rules. [MiniLM model card](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2) · [ONNX Runtime Web](https://onnxruntime.ai/docs/tutorials/web/)

The pilot runs inference in the browser so reviewers can use the GitHub Pages link without a key or backend. Notes and replies stay on the device. This shifts the initial model and runtime download to the browser, so the first scan takes longer. A hosted model would need server-side credentials and request controls. [GitHub Pages overview](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)

## Run locally

Use Node.js 22.12 or newer.

```sh
npm ci
npm run setup:model
npm run dev
```

Open [Creator Desk locally](http://127.0.0.1:4173/). Setup fetches the pinned MiniLM assets and copies the WebAssembly runtime. The app runs inside the browser without an API key. Run `npm test` for rubric, import, consent, drafting and outreach-state checks. Run `npm run build` to produce the static site in `dist`. GitHub Actions builds and publishes it to Pages.

## Review results

In a 12-profile synthetic review, the previous version proposed six contacts, three of which were unsuitable. The revision proposed the three eligible profiles and routed the others to review or a consent block. The three revised invitations paired their observed clip with a specific collaboration idea. The previous writer had returned an excerpt for all three. These results cover the reviewed fixtures. Growth’s live target fit and reply rate would require a pilot.

| Browser check | Result |
| --- | --- |
| [Initial screening set](docs/reviewer-cases.json) | 9/12 with the previous model, 9/12 with the revised model blocked, 12/12 with the complete revision |
| [Second screening set](docs/reviewer-holdout.json) | 9/10 first pass. A tagged gaming clip exposed the need to require corroboration when the model abstains. The rerun reached 10/10. |
| Creator replies | 8/8 expected actions across terms, timing, scheduling, decline, opt-out and an ambiguous reply. Checked that a logged reply pauses follow-up, survives reload and exports with the queue. |

I would next compare the app with manual screening on a labeled set of English and Vietnamese observations. I would track reviewer time, missed eligible profiles and unsuitable contact suggestions. A hosted model would be worth evaluating if it measurably improves multilingual routing or the invitation quality.

See [model and runtime notices](MODEL-NOTICE.md).
