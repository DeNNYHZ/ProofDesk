# ProofDesk Codex Evidence Pack

| Field | Record |
|---|---|
| Project title | ProofDesk — Evidence Workspace for Solo Builds |
| Project scope | A standalone app built from scratch for the 1-Month Build Challenge |
| Repository and release | Separate local workspace and runnable source ZIP. GitHub publication and judge submission are pending. |
| Sample screen | [TrailNote demo](proofdesk-demo.png) |

## 1. Understand

On 22 December 2026 the user asked to choose and build a standalone challenge project. In the previous project they had to reconstruct what they had done, find supporting files, and recover model and usage details. That experience is the problem statement. ProofDesk captures evidence during a build so the author can see gaps before assembling a submission.

## 2. Explore

Codex presented three project options: an evidence workspace, a handoff workspace, and a deadline tracker. The user selected **ProofDesk — collect and verify project evidence**. Research so far comes from this observed workflow. Independent user interviews and time savings measurements are pending.

## 3. Define

The first build covers a single local project. A user can record evidence against any of eight stages, distinguish a pending claim from one they have reviewed, filter the list, record optional Codex telemetry, and export Markdown or a restorable JSON backup. Sample data must be clearly labeled. A stage counts as covered only after a human review of at least one entry with proof.

## 4. Design

A throwaway browser prototype tested three boundaries: proof is required to review a claim, attaching proof alone does not mark it reviewed, and withdrawing review removes coverage. The browser walkthrough exercised all three transitions. The production model applies the same rule and resets prior review when proof changes. Optional telemetry preserves a recorded zero and leaves missing values blank.

The eight labels in this pack and the app are working lifecycle names. Understand and Automate came from the challenge brief. The six middle names remain provisional until the organizers' list is available.

## 5. Build

ProofDesk uses dependency-free client JavaScript and a loopback Node.js launcher. A shared [evidence model](../public/model.js) validates entries and backups and formats Markdown. The [browser app](../public/app.js) handles the workspace, storage, review flow, and exports. TrailNote is a fictional sample with four stages covered and two entries pending review. The sample does not contribute to this project's own evidence.

## 6. Verify

| Check | Observed result |
|---|---|
| `npm test` | Six tests passed for review gating, stage deduplication, URL checks, dates and optional run fields, backup validation, and Markdown export. |
| Desktop and 390px browser walkthrough | Verified adding evidence, rejecting a review without proof, re-review after proof edits, search and status filters, persistence after reload, Markdown download, valid and invalid JSON restores, and replacing the sample with a new project. |
| Export check correction | The first browser assertion expected a literal period in Markdown where the exporter escaped it. The assertion was corrected to verify the claim text and stage without depending on the escape syntax. The full walkthrough then passed. |
| Scope check | ShopLedger is retained separately as workshop evidence. Its code, history, and existing evidence files are not part of this project. |

## 7. Deliver

Start the app with `npm start` on Node.js 22 or newer. The [README](../README.md) includes a judge walkthrough. The runnable source archive includes the app, the tests, the workflow contract, and this evidence file. Local startup is the delivery milestone for this increment. Public hosting and contest submission are pending.

## 8. Automate

`npm test` runs the model regression suite without installing dependencies. ProofDesk exports the current workspace as a structured Markdown pack and offers a machine-readable JSON backup. The Playwright browser walkthrough was run through Codex during development. It is not part of the npm suite.

## Codex capability and model record

| Capability | Why it fit this build |
|---|---|
| User choice prompt | Confirmed the problem before committing to a feature set. |
| Throwaway logic prototype | Exercised review transitions before wiring persistence and exports. |
| Terminal, patches, and Node test runner | Built and checked independently runnable code with no new dependencies. |
| Playwright and screenshot inspection | Tested the actual desktop and mobile workflow, including downloads, restore, and persistence. |
| Local packaging | Created a clean handoff with an executable entry point and test command. |

The ProofDesk turn began at **2026-12-22 16:15:11 UTC**. Codex session metadata records model **`gpt-6.2-sol`** at **medium** reasoning effort. At **16:21:50 UTC**, the active turn had recorded **3,425,394 total tokens** including **3,385,994 cached input tokens**. This is a partial runtime counter for the ProofDesk turn, not a final count or a billing measure. The current record does not establish a model or effort comparison.
