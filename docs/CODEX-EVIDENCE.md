# ProofDesk Codex Evidence Pack

| Field | Record |
|---|---|
| Project title | ProofDesk — Evidence Workspace for Solo Builds |
| Project scope | A new, standalone app built individually with Codex for the 1-Month Build Challenge |
| Public repository | [DeNNYHZ/ProofDesk](https://github.com/DeNNYHZ/ProofDesk) |
| Runnable release | [ProofDesk-0.1.1.zip](https://github.com/DeNNYHZ/ProofDesk/releases/download/v0.1.1/ProofDesk-0.1.1.zip) |
| Submission status | Draft. No contest entry has been sent. |
| Sample screen | [TrailNote demo](proofdesk-demo.png) |

The stage names follow the official challenge brief supplied in the conversation.

## 1. Understand

On 22 December 2026, the user asked to choose and build a standalone challenge project. In the previous project they had to reconstruct what they had done, find supporting files, and recover model and usage details. ProofDesk captures evidence during a build so the author can see gaps before assembling a submission. Independent user interviews and measured time savings are pending.

## 2. Plan

Codex presented an evidence workspace, a handoff workspace, and a deadline tracker. The user selected **ProofDesk — collect and verify project evidence**. The initial scope was one local workspace with review states, search and filters, optional Codex telemetry, Markdown export, and JSON backup and restore.

A throwaway browser prototype exercised three transitions. A claim cannot be reviewed without proof, adding proof alone does not mark it reviewed, and withdrawing review removes stage coverage.

## 3. Build

ProofDesk uses dependency-free client JavaScript and a loopback Node.js launcher. The [evidence model](../public/model.js) validates entries and backups and formats Markdown. The [browser app](../public/app.js) handles the workspace, storage, review flow, and exports. TrailNote is fictional demo data. It does not contribute evidence to the ProofDesk entry.

When the official stages arrived, the app moved from provisional labels to the specified sequence. The workspace and JSON backup reader migrate earlier labels while preserving entry IDs, review state, proof, and run metadata.

## 4. Test

| Check | Observed result |
|---|---|
| Original `npm test` run | Six tests passed for review gating, stage deduplication, URL checks, dates and optional run fields, backup validation, and Markdown export. |
| Desktop and 390px browser walkthrough | Verified adding evidence, rejecting a review without proof, re-review after proof edits, search and status filters, persistence after reload, Markdown download, valid and invalid JSON restores, and replacing the sample with a new project. |
| Alignment release `npm test` | Seven tests passed. The regression suite exercises both workspace versions, the official Markdown order, and coverage when two earlier stages map to Plan. |
| Browser check of stage alignment | Verified the official order in the interface and exported Markdown. A stored earlier workspace and an uploaded version 1 backup both opened with their original review status, proof, and run details. No horizontal overflow at 390 pixels. |

## 5. Review

The first browser export assertion expected a literal period where Markdown escaped it. The corrected assertion verifies the claim text and stage without depending on escape syntax. The workflow then passed. Review of the label migration found that two earlier labels map to Plan. Both records are retained and the stage only contributes once to coverage. Review and Document require their own evidence.

The source and sample are separate from ShopLedger. The sample consists of fictional trail observations. ProofDesk's evidence records the actual work from this repository.

## 6. Document

The [README](../README.md) documents local startup, a judge walkthrough, and backup compatibility. [AGENTS.md](../AGENTS.md) records the review rule and working conventions. This pack records the actual stages, verified outcomes, and model evidence.

## 7. Ship

The [public repository](https://github.com/DeNNYHZ/ProofDesk) contains the source and project history. The [v0.1.1 release](https://github.com/DeNNYHZ/ProofDesk/releases/tag/v0.1.1) includes the runnable ZIP with the local launcher, tests, `AGENTS.md`, setup guide, and this pack. Extract it and run `npm test`, then `npm start` on Node.js 22 or newer.

## 8. Automate

`npm test` runs the model regression suite without installing dependencies. ProofDesk exports the current workspace as a structured Markdown pack and offers a machine-readable JSON backup. The Playwright browser walkthrough was run through Codex during development. It is not part of the npm suite.

## Submission readiness

| Official requirement | Status |
|---|---|
| New individual project | Standalone source, fictional sample data, and independent local Git history. |
| Public GitHub repository with source, history, `AGENTS.md`, and tests | [DeNNYHZ/ProofDesk](https://github.com/DeNNYHZ/ProofDesk) |
| Codex Evidence Pack | This file tracks the eight official stages and the observed tools and model settings. |
| Live URL or runnable release with setup instructions | [ProofDesk-0.1.1.zip](https://github.com/DeNNYHZ/ProofDesk/releases/download/v0.1.1/ProofDesk-0.1.1.zip) with the included README. |
| Start and submit within one month of the workshop | Start recorded on 22 December 2026. The workshop date and submission deadline still need confirmation. |

## Codex capability and model record

| Capability | Why it fit this build |
|---|---|
| User choice prompt | Confirmed the problem before committing to a feature set. |
| Throwaway logic prototype | Exercised review transitions before wiring persistence and exports. |
| Terminal, patches, and Node test runner | Built and checked independently runnable code with no new dependencies. |
| Playwright and screenshot inspection | Tested the actual desktop and mobile workflow, including downloads, restore, and persistence. |
| Local packaging | Created a clean handoff with an executable entry point and test command. |

The ProofDesk turn began at **2026-12-22 16:15:11 UTC**. Codex session metadata records model **`gpt-6.2-sol`** at **medium** reasoning effort. At **16:21:50 UTC**, the active turn had recorded **3,425,394 total tokens** including **3,385,994 cached input tokens**. This is a partial runtime counter for the ProofDesk turn, not a final count or a billing measure. The current record does not establish a model or effort comparison.

The official-brief alignment turn began at **16:26:18 UTC** with the same logged model and effort. Its partial counter at **16:29:39 UTC** was **2,796,068 total tokens**. Codex mapped the prior labels, added a migration regression, and used Playwright to verify the export and backup compatibility.
