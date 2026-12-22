# ProofDesk

ProofDesk is a standalone evidence workspace for solo builders. Record what changed, what proves it, and what is still awaiting review. The Markdown export follows the challenge stages Understand, Plan, Build, Test, Review, Document, Ship, and Automate.

## Run locally

Run these commands from the project folder or from an extracted runnable ZIP. Use Node.js 22 or newer. No package installation is needed. The [public v0.1.1 release](https://github.com/DeNNYHZ/ProofDesk/releases/download/v0.1.1/ProofDesk-0.1.1.zip) covers the original evidence workflow. The v0.2.0 release candidate adds the provenance workflow below.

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

The [ProofDesk Codex Evidence Pack](docs/CODEX-EVIDENCE.md) records the actual work on this project. The app's sample is separate from that evidence.
