# ProofDesk working contract

- ProofDesk is an independent project. Keep ShopLedger files and its Git history out of this workspace.
- Preserve the distinction between evidence recorded and evidence reviewed. A stage is covered only when at least one entry is explicitly reviewed and has a proof note, web link, or pinned file.
- Treat model, reasoning effort, token count, and elapsed time as optional recorded data. Omit missing values from exports. Retain a recorded zero.
- Import only the selected Codex turn's allowlisted telemetry. Keep raw logs, prompts, replies, and proof-file contents out of workspace storage and exports.
- A mismatching proof-file check revokes review and preserves the original fingerprint. A later match does not restore review by itself.
- Missing selections and ambiguous filenames leave existing reviews and stored checks intact. The release manifest carries baseline metadata only. The verifier selects matching regular files from the chosen directory.
- Persist the workspace on the user's device. Require explicit confirmation before a restore replaces the current workspace.
- Keep the app dependency-free unless a verified requirement needs a dependency. Run `npm test` and exercise the actual browser workflow before claiming a change works.
- Keep `docs/CODEX-EVIDENCE.md` current with observed results under the official stages Understand, Plan, Build, Test, Review, Document, Ship, and Automate.
- Commit each completed, verified change as a focused commit under Deni Setiawan's GitHub no-reply identity. Keep related edits together and record real changes. Push or publish only when the user authorizes it.
