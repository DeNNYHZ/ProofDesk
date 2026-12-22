# ProofDesk

ProofDesk is a standalone evidence workspace for solo builders. Record what changed, what proves it, and what is still awaiting review. The Markdown export follows the challenge stages Understand, Plan, Build, Test, Review, Document, Ship, and Automate.

## Run locally

Download and extract the [runnable ZIP](https://github.com/DeNNYHZ/ProofDesk/releases/download/v0.1.1/ProofDesk-0.1.1.zip), then run these commands from the extracted project folder. Use Node.js 22 or newer. No package installation is needed.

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

The [ProofDesk Codex Evidence Pack](docs/CODEX-EVIDENCE.md) records the actual work on this project. The app's sample is separate from that evidence.
