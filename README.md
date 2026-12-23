# ProofDesk

ProofDesk is a standalone evidence workspace for solo builders. Record what changed, what proves it, and what is still awaiting review. The Markdown export follows the challenge stages Understand, Plan, Build, Test, Review, Document, Ship, and Automate.

## Run locally

With Node.js 22 or newer, run these commands from a source checkout or the extracted ZIP. No package installation is needed. [View the v0.4.0 release](https://github.com/DeNNYHZ/ProofDesk/releases/tag/v0.4.0) · [Download the v0.4.0 runnable ZIP](https://github.com/DeNNYHZ/ProofDesk/releases/download/v0.4.0/ProofDesk-0.4.0.zip).

```sh
npm test
npm start
```

Open [ProofDesk on this computer](http://127.0.0.1:3000/). If the port is in use, set `PORT` in your terminal and use the displayed address.

## Try a walkthrough

1. The fictional TrailNote sample begins with four reviewed stages and two pending entries. Filter by **Pending** to see the work still awaiting review.
2. Open **Prepare the first demo archive**. Review the existing note, add proof of a check you actually ran, then set **Review status** to **Reviewed** and save. The Ship stage now contributes to coverage.
3. Select **Export pack** to get Markdown with all eight stages, review statuses, and any recorded model, effort, tokens, or elapsed time.
4. Use **Project settings → Replace sample** to create your own workspace. Use **Backup → Download JSON** to keep a portable copy or restore it on a different browser profile.

The app stores a single workspace in browser storage for the local address and port you use. Restore replaces it after confirmation. A reviewed entry records your assessment of the proof. Model run fields are entered manually and can be left unrecorded.

Version 0.1.1 accepts earlier backups and workspaces. Explore moves to Understand, Define and Design move to Plan, Verify moves to Test, and Deliver moves to Ship. Review and Document are available for new entries. Existing evidence and recorded run details carry over.

## Demo the provenance workflow in v0.2.0

1. Add a claim under a stage without reviewed evidence, such as **Automate**. Open **Codex run details**, select **Import Codex JSONL**, and choose [the fictional Codex log](examples/codex-session.jsonl). Select the completed turn. It shows 200 observed tokens and medium effort.
2. Open **Proof file fingerprint**, pin [the original result file](examples/trailnote-result.txt), mark the claim **Reviewed**, and save it. The stage now counts toward coverage.
3. Select **Check file** on the entry and choose [the edited result file](examples/trailnote-result-edited.txt). The fingerprint mismatch moves the claim back to pending review and removes its contribution to stage coverage.
4. Select **Export pack**. The report includes the run telemetry, pinned file's SHA-256 digest, and latest check. Rechecking the original file clears the mismatch. You explicitly review the claim again.

The importer reads Codex rollout JSONL with turn context and token-counter events. It keeps the selected turn's model, effort, timestamp, elapsed time, status, and available usage figures. Prompt and reply content are excluded. Usage figures reflect observed samples, and missing counters stay blank. The app saves proof-file metadata and fingerprints while leaving the file contents on disk. Files and logs are processed in the browser with a 25 MiB limit per input. A fingerprint match checks whether the selected bytes match the pinned copy. A human still needs to assess what the file proves.

Version 0.2.0 also reads version 1 and 2 JSON backups. Older entries keep their existing proof and manual run details. Restored or edited workspaces save in version 3 format.

## Demo Release audit in v0.3.0

The original challenge build is available as a [v0.3.0 runnable ZIP](https://github.com/DeNNYHZ/ProofDesk/releases/download/v0.3.0/ProofDesk-0.3.0.zip).

1. Pin [the original result file](examples/trailnote-result.txt) to a claim. Open **Release audit** to see uncovered stages, pending claims, and pinned files that still need a check.
2. Choose **Check files** and select your proof files. ProofDesk matches filenames exactly and updates checks for unambiguous selections. Changed files return to pending review. Unselected files and conflicting duplicate filenames keep their existing state.
3. Choose **Download manifest**. Share that JSON and the proof files you choose. The manifest lists the claims, expected filenames, file sizes, and SHA-256 fingerprints. It excludes file contents, proof notes, run telemetry, and the workspace backup.
4. Run the verifier from ProofDesk's project directory. For the demo result, put the downloaded manifest in that directory and use the bundled examples folder:

```sh
npm run verify -- trailnote-artifact-manifest.json examples
```

The verifier reads matching regular files directly inside the supplied directory and returns JSON. Exit code **0** means every file matched, **1** means at least one file was missing or changed, and **2** means the check could not run. A file match verifies bytes against the recorded baseline. Claim review remains a human decision.

## Compare review progress in v0.4.0

1. Run `npm start` and save a baseline using **Backup → Download JSON**.
2. Make changes to the workspace. For example, move a reviewed claim back to pending or review a claim in a stage that had no reviewed evidence.
3. Open **Release audit → Compare with an earlier backup** and select the baseline. The report shows claims added, removed, or changed and stages that gained or lost reviewed coverage.
4. Use **Download change report** to save the summary as JSON. It includes project and claim titles, stages, and labels for changed fields. Proof notes, links, fingerprints, and raw run details are omitted.

Comparison matches claims by their saved IDs and accepts backup versions 1 through 3. Use a backup from the same project. ProofDesk reads the selected backup in the browser and keeps the current workspace intact. Reopening Release audit starts a fresh comparison.

Each report row shows the entry date and a reference, such as `B2` for the second claim in the baseline backup or `N1` for the first newly added claim in the report. The baseline reference stays the same when you compare again using the same backup.

See the [v0.4.0 release notes](docs/RELEASE-v0.4.0.md) for setup and compatibility details. The [v0.4.0 Evidence Pack addendum](docs/CODEX-EVIDENCE-v0.4.0.md) records Backup Comparison, PR #1, and release verification. The [submitted ProofDesk Codex Evidence Pack](docs/CODEX-EVIDENCE.md) records the challenge work through v0.3.0.
