# ProofDesk v0.4.0

## Backup Comparison

Release audit can now compare the current workspace with an earlier ProofDesk JSON backup. See which claims were added, changed, or removed and which of the eight lifecycle stages gained or lost reviewed evidence.

- Review the changed fields for each claim, including changes to review status, proof, and file checks. Entry dates and report references distinguish claims that share a title.
- Download the comparison as JSON. The summary includes claim titles, stage changes, and field labels. It omits proof notes, links, fingerprints, raw run details, and saved claim IDs.
- Use backups from versions 1 through 3. Comparison runs locally in the browser and keeps the active workspace intact.
- If a proof-file check or a confirmed backup restore finishes while Release audit is open, the comparison refreshes to match the downloadable report.

## Run locally

Extract `ProofDesk-0.4.0.zip` and open a terminal in the extracted `ProofDesk-0.4.0` directory. Use Node.js 22 or newer.

```sh
npm test
npm start
```

Open [ProofDesk](http://127.0.0.1:3000/). Save a snapshot via **Backup → Download JSON**, change a claim, and load the snapshot under **Release audit → Compare with an earlier backup**.

## Evidence Pack

The [v0.4.0 Evidence Pack addendum](https://github.com/DeNNYHZ/ProofDesk/blob/main/docs/CODEX-EVIDENCE-v0.4.0.md) covers Backup Comparison, PR #1, test and browser verification, and the release artifacts.
