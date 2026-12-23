# ProofDesk Codex Evidence Pack

| Field | Record |
|---|---|
| Project title | ProofDesk — Evidence Workspace for Solo Builds |
| Project scope | A new, standalone app built individually with Codex for the 1-Month Build Challenge |
| Public repository | [DeNNYHZ/ProofDesk](https://github.com/DeNNYHZ/ProofDesk) |
| Runnable release | [ProofDesk-0.3.0.zip](https://github.com/DeNNYHZ/ProofDesk/releases/download/v0.3.0/ProofDesk-0.3.0.zip) |
| Submission status | Draft. No contest entry has been sent. |
| Sample screen | [TrailNote demo](proofdesk-demo.png) |

The stage names follow the official challenge brief supplied in the conversation.

## Verified submission evidence

- **Automated checks:** All 17 tests passed from a clean extraction of the v0.3.0 release.
- **Browser walkthrough:** Desktop and 390-pixel checks covered telemetry import, proof-file checks, review withdrawal after a mismatch, and a release audit with mixed outcomes. [Release audit screenshot](proofdesk-release-audit.png)
- **Runnable release:** The public ZIP matches the tested archive. Setup and the verification command are included in the README.

The checks establish working behavior for the exercised cases. This pack makes no claims about measured time savings or participant outcomes.

## 1. Understand

On 22 December 2026, the user asked to choose and build a standalone challenge project. In the previous project they had to reconstruct what they had done, find supporting files, and recover model and usage details. ProofDesk captures evidence during a build so the author can see gaps before assembling a submission.

The advanced iteration addresses two gaps in the initial workflow. Manually typed run details have no recorded source, and a file can change after someone reviews the claim it supports.

Reviewers also needed to check multiple pinned files together and reproduce the result independently of the author's browser workspace.

## 2. Plan

Codex presented an evidence workspace, a handoff workspace, and a deadline tracker. The user selected **ProofDesk — collect and verify project evidence**. The initial scope was one local workspace with review states, search and filters, optional Codex telemetry, Markdown export, and JSON backup and restore.

A throwaway browser prototype exercised three transitions. A claim cannot be reviewed without proof, adding proof alone does not mark it reviewed, and withdrawing review removes stage coverage.

For v0.2.0 the plan was to import a selected Codex telemetry turn, pin the supporting file, and return a claim to pending when rechecking detects a different file. The workspace stores only the allowlisted run fields and the proof file's metadata and fingerprint.

For v0.3.0 the plan was to share one comparison model between a batch browser audit and an offline verifier. A portable manifest carries expected file baselines while omitting workspace notes and run details.

## 3. Build

ProofDesk uses dependency-free client JavaScript and a loopback Node.js launcher. The [evidence model](../public/model.js) validates entries and backups and formats Markdown. The [browser app](../public/app.js) handles the workspace, storage, review flow, and exports. TrailNote is fictional demo data. It does not contribute evidence to the ProofDesk entry.

When the official stages arrived, the app moved from provisional labels to the specified sequence. The workspace and JSON backup reader migrate earlier labels while preserving entry IDs, review state, proof, and run metadata.

[The provenance module](../public/provenance.js) extracts selected turn metadata, accounts for cumulative usage counters, and computes local SHA-256 file fingerprints using [the browser's digest API](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/digest). The file check updates review state while preserving the original fingerprint. Markdown and portable backups include the resulting metadata.

[The audit module](../public/audit.js) creates the manifest and checks batches against it. The browser shows release gaps and applies definitive file checks. [The verifier](../scripts/verify.js) reads regular files in a chosen directory, emits JSON, and returns an exit code suitable for automation.

## 4. Test

| Check | Observed result |
|---|---|
| Original `npm test` run | Six tests passed for review gating, stage deduplication, URL checks, dates and optional run fields, backup validation, and Markdown export. |
| Desktop and 390px browser walkthrough | Verified adding evidence, rejecting a review without proof, re-review after proof edits, search and status filters, persistence after reload, Markdown download, valid and invalid JSON restores, and replacing the sample with a new project. |
| Alignment release `npm test` | Seven tests passed. The regression suite exercises both workspace versions, the official Markdown order, and coverage when two earlier stages map to Plan. |
| Browser check of stage alignment | Verified the official order in the interface and exported Markdown. A stored earlier workspace and an uploaded version 1 backup both opened with their original review status, proof, and run details. No horizontal overflow at 390 pixels. |
| Provenance release `npm test` | Twelve tests passed. Coverage includes existing backups, repeated and reset token counters, missing usage, removal of prompt and reply text, SHA-256 fingerprinting, and review withdrawal when selected bytes differ. |
| Provenance browser check | Chose one turn from the fictional log, pinned and rechecked proof, verified review withdrawal after a changed file, and confirmed that it persisted after reload. The downloaded pack contained the fingerprint and telemetry without the original content. The workflow fit a 390-pixel viewport. [Screenshot](proofdesk-provenance.png) |
| Real Codex rollout format | A local format check recovered a completed turn with observed usage. The source log was kept out of the repository and release. |
| Release audit `npm test` | Seventeen tests passed. New checks cover manifest fields, batch outcomes, review retention, verifier exit codes, and skipping symbolic links. |
| Release audit browser walkthrough | The desktop and 390-pixel runs verified mixed outcomes in one batch. A mismatch removed Ship coverage and persisted after reload. Ambiguous and unselected files preserved their existing state. The downloaded JSON contained baselines without proof contents. [Screenshot](proofdesk-release-audit.png) |

## 5. Review

The first browser export assertion expected a literal period where Markdown escaped it. The corrected assertion verifies the claim text and stage without depending on escape syntax. The workflow then passed. Review of the label migration found that two earlier labels map to Plan. Both records are retained and the stage only contributes once to coverage. Review and Document require their own evidence.

The source and sample are separate from ShopLedger. The sample consists of fictional trail observations. ProofDesk's evidence records the actual work from this repository.

The provenance review separated a file match from a human claim review. Selecting a mismatching file revokes review. Showing the original file again clears the mismatch but leaves the entry pending until a person reviews it. Imported usage describes what the selected log records. It does not establish billing or prove a project claim.

Exact-filename matching leaves two conflicting candidates unresolved. A first browser check used the dialog as the locator scope for an input mounted at page level. The corrected browser check exercised the full batch and recheck behavior.

## 6. Document

The [README](../README.md) documents local startup, a judge walkthrough, and backup compatibility. [AGENTS.md](../AGENTS.md) records the review rule and working conventions. This pack records the actual stages, verified outcomes, and model evidence.

The README now includes a reproducible provenance walkthrough and fictional examples for the log, original proof file, and edited proof file.

The release-audit walkthrough documents the manifest fields, verifier command, and exit codes.

## 7. Ship

The [public repository](https://github.com/DeNNYHZ/ProofDesk) contains the source and project history. The [v0.3.0 release](https://github.com/DeNNYHZ/ProofDesk/releases/tag/v0.3.0) includes the runnable ZIP with the local launcher, tests, `AGENTS.md`, standalone verifier, setup guide, and fictional provenance demo files. Extract it and run `npm test`, then `npm start` on Node.js 22 or newer. Upload this finalized Evidence Pack separately from the runnable release.

The public release ZIP matches SHA-256 `4534bc53415b09ed3dd6dc40d093e77375bc222747b95fb64baf5b4bc0c4689c`.

## 8. Automate

`npm test` runs the model regression suite without installing dependencies. ProofDesk exports the current workspace as a structured Markdown pack and offers a machine-readable JSON backup. The Playwright browser walkthrough was run through Codex during development. It is not part of the npm suite.

`npm run verify -- <manifest.json> <proof-directory>` runs independently and can serve as a release gate. The verifier reports outcomes through JSON and its process exit code.

## Submission readiness

| Official requirement | Status |
|---|---|
| New individual project | Standalone source, fictional sample data, and independent local Git history. |
| Public GitHub repository with source, history, `AGENTS.md`, and tests | [DeNNYHZ/ProofDesk](https://github.com/DeNNYHZ/ProofDesk) |
| Codex Evidence Pack | This file tracks the eight official stages and the observed tools and model settings. |
| Live URL or runnable release with setup instructions | [ProofDesk-0.3.0.zip](https://github.com/DeNNYHZ/ProofDesk/releases/download/v0.3.0/ProofDesk-0.3.0.zip) with the included README. |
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

The provenance iteration began at **16:38:41 UTC** with the same logged model and effort. Its partial counter at **16:45:15 UTC** was **4,199,911 total tokens**. Codex checked the actual rollout event format, implemented an allowlisted importer and file-state transitions, then exercised the binary file picker, review revocation, reload, and report download in Playwright.

The release-audit iteration began at **16:51:06 UTC** with the same logged model and effort. Its partial counter at **16:57:42 UTC** was **4,699,226 total tokens**. Codex checked Node.js file and hashing APIs, built the shared comparison model, and exercised the browser and command-line paths with mixed file outcomes.
