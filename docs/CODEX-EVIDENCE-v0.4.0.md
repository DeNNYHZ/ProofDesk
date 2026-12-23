# ProofDesk v0.4.0 Evidence Pack Addendum

This addendum records the Backup Comparison work released on December 23, 2026. The [submitted Evidence Pack](CODEX-EVIDENCE.md) and [v0.3.0 release](https://github.com/DeNNYHZ/ProofDesk/releases/tag/v0.3.0) remain the original challenge record.

## 1. Understand

A ProofDesk backup captures one point in time. To see which claims had changed or where reviewed stage coverage had dropped, a builder had to compare two workspaces manually. The goal was to make that review possible inside Release audit using a saved JSON backup.

## 2. Plan

Use the existing backup parser for versions 1 through 3, match claims by their saved IDs, and calculate stage coverage with the existing reviewed-evidence rule. Keep the baseline in memory during the comparison and leave the active workspace intact. Provide a JSON summary that can be shared without underlying proof or run details.

## 3. Build

**Release audit → Compare with an earlier backup** reports added, changed, removed, and unchanged claims, plus stages that gained or lost reviewed evidence. Change rows show the entry date, a reference, and the fields that changed. References for existing claims stay consistent across comparisons against the same backup. The export omits proof notes, links, fingerprints, raw run details, and saved claim IDs. [Initial implementation](https://github.com/DeNNYHZ/ProofDesk/commit/b72e7ec)

## 4. Test

`npm test` passed **21 of 21 tests** from a clean extraction of the release ZIP with Node.js 24.15.0 and with no dependency installation. The suite covers claim matching, additions and removals, changes in reviewed coverage, legacy backups, duplicate claim titles, and export contents. ProofDesk also started successfully from that extraction with `npm start`. [Comparison unit tests](https://github.com/DeNNYHZ/ProofDesk/blob/v0.4.0/test/comparison.test.js)

Playwright checks ran separately from `npm test`:

| Scenario | Observed result |
| --- | --- |
| Save the TrailNote backup, withdraw a Test review, and add a reviewed Automate claim | The screen reported one changed claim, one added claim, five unchanged claims, Test coverage lost, and Automate coverage gained. The JSON export agreed, omitted proof notes, and left browser storage intact. |
| Load malformed comparison JSON and check the layout at 390 px | The app showed a validation error, hid the previous result, and fit the viewport. |
| Finish an individual file check while the comparison is open | A mismatch moved the claim to pending review. The screen and JSON both showed Test coverage lost. |
| Confirm a backup restore while the comparison is open | The screen and JSON both showed the restored project, one removed claim, and Test coverage lost. |
| Cancel a backup restore while the comparison is open | The stored workspace, on-screen comparison, and JSON report retained the original project and claim. |

The browser regression script in the release covers the individual file-check and confirmed-restore paths. [Playwright regression script](https://github.com/DeNNYHZ/ProofDesk/blob/v0.4.0/scripts/check-comparison-in-browser.js)

## 5. Review

PR #1 started as a draft from `next` to `main`. Review reproduced a stale screen after an individual file check and found that same-title claims could produce identical reports. Commit `999820f` fixed both. Re-review then reproduced the same stale-screen symptom after a confirmed backup restore. Commit `d104138` fixed that path and added the browser regression. The final re-review verified both asynchronous update paths and the cancel path. The PR stayed in draft through judging and merged afterward as `a188440` on December 23, 2026. [PR #1](https://github.com/DeNNYHZ/ProofDesk/pull/1) · [First review fixes](https://github.com/DeNNYHZ/ProofDesk/commit/999820f) · [Restore fix](https://github.com/DeNNYHZ/ProofDesk/commit/d104138)

## 6. Document

The README describes how to save a baseline, compare it with the current workspace, and download a report. The release notes record compatibility, the Node.js requirement, and local setup. [v0.4.0 README](https://github.com/DeNNYHZ/ProofDesk/blob/v0.4.0/README.md#compare-review-progress-in-v040) · [Release notes](https://github.com/DeNNYHZ/ProofDesk/blob/v0.4.0/docs/RELEASE-v0.4.0.md)

## 7. Ship

GitHub published v0.4.0 from commit `d0fec07` on December 23, 2026 at 13:33 UTC. After publishing, the public ZIP was downloaded and verified against the archive tested locally. Both had SHA-256 `ead709e22fea3f4bc2528396af33c96a855ce8fa978e60114b6366dc8498cc9b`. [v0.4.0 release](https://github.com/DeNNYHZ/ProofDesk/releases/tag/v0.4.0) · [Runnable ZIP](https://github.com/DeNNYHZ/ProofDesk/releases/download/v0.4.0/ProofDesk-0.4.0.zip)

## 8. Automate

Run `npm test` for the repeatable Node.js regression suite. The separate Playwright script controls when a file read finishes so it can exercise the timing-sensitive regressions without relying on slow hardware. Release verification used archive checksums, Git tag checks, and a fresh public download.

## Codex evidence

Codex helped scope and implement Backup Comparison, write regression tests, reproduce failures in a browser, review PR #1, and build and verify the release with Git and GitHub CLI. The PR, commits, test files, and release are the evidence for those actions. Per-turn model, reasoning-effort, and token counts were unavailable for this addendum.
