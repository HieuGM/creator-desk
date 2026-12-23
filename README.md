# Creator Desk

Creator Desk takes pre-scouted sample profiles through invitation review and simulated outreach. One useful signal can justify contact. A teammate keeps ownership of the message and the quick call that follows a reply.

[Open the live demo](https://hieugm.github.io/creator-desk/) · Sample data, no sign-in.

![Outreach queue and evidence for a sample creator](docs/creator-desk.png)

## Try the workflow

1. Open the **Scout brief**, then choose **Check pending**. Compare **Nina** (relevant clip, background unconfirmed), **Leo** (duplicate handle), and **Ivy** (opt-out).
2. Open **Jules**, choose **Approve draft**, edit the invitation, and save. Then choose **Simulate outreach**.
3. Log a sample reply to hand off to a quick call. To try the no-reply path, simulate 24 hours passing and review the one available follow-up. The reply closes the follow-up path.
4. Review **Activity** to see the exact approved draft, simulated touches, and reply. Reload to confirm persistence. **Reset sample** clears this browser’s progress.

For failure recovery, edit a pending creator’s evidence date to a date after December 22, 2026 and run the checks. Correct the date and retry. A blocked model download shows a separate fallback while rubric checks remain available.

## Run locally

Use Node.js 22.12 or newer.

```sh
npm ci
npm run setup:model
npm run dev
```

Open [Creator Desk on localhost](http://127.0.0.1:4173/). Setup pairs the included quantized MiniLM weights with the pinned WebAssembly runtime. Run `npm test` to check evidence thresholds, contact restrictions, duplicate copy and outreach transitions. Run `npm run build` after setup and serve `dist` over HTTP or HTTPS. GitHub Actions checks and builds the app before deploying from `main`.

## Scope and assumptions

- **Working checks.** The rubric compares clip and profile evidence with the sample brief, checks freshness, detects exact same-channel handle collisions and respects opt-outs. MiniLM compares clip notes with examples in a browser worker and abstains on ambiguous matches. Evidence labels stay visible, and reviewers can edit the invitation before approving it. Exact repeated message copy is checked after case and whitespace normalization.
- **Simulation.** Profiles, contact history, sends, time passage and replies are fictional. The 24-hour wait is a demo setting. One follow-up is available while the creator has not replied. Activity lives in this browser. There are no social connectors or message-send APIs.
- **Next.** Pilot with an approved scout dataset, confirm the targeting rubric with operators, and sample the relevance of proposed contacts. Add authenticated shared storage, identity reconciliation across channels and a durable outbox before trying a live channel.

See [model and runtime notices](MODEL-NOTICE.md).
