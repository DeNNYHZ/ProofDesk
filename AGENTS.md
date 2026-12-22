# ProofDesk working contract

- ProofDesk is an independent project. Keep ShopLedger files and its Git history out of this workspace.
- Preserve the distinction between evidence recorded and evidence reviewed. A stage is covered only when at least one entry is explicitly reviewed and has a proof note or valid web link.
- Treat model, reasoning effort, token count, and elapsed time as optional recorded data. Omit missing values from exports. Retain a recorded zero.
- Persist the workspace on the user's device. Require explicit confirmation before a restore replaces the current workspace.
- Keep the app dependency-free unless a verified requirement needs a dependency. Run `npm test` and exercise the actual browser workflow before claiming a change works.
- Keep `docs/CODEX-EVIDENCE.md` current with observed results under the official stages Understand, Plan, Build, Test, Review, Document, Ship, and Automate.
