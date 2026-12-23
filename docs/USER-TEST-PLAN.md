# ProofDesk two-person user test

This is a small usability check for ProofDesk 0.3.0. The goal is to observe whether two people can identify files that changed after review and what makes the task easier or harder.

## Setup

Use two fictional four-file release cases of comparable difficulty. Each case has one changed file with the same byte length as its baseline. Each participant uses manual SHA-256 comparison for one case and ProofDesk Release audit for the other. Keep the answer key with the facilitator.

| Participant | First round | Second round |
|---|---|---|
| P1 | Manual, Case A | ProofDesk, Case B |
| P2 | ProofDesk, Case A | Manual, Case B |

Use the same machine and browser if possible. Open PowerShell and start ProofDesk in a fresh browser profile before timing. Give each participant only the case assigned to their current round. Put them in the relevant case folder and explain where to report findings. Keep all case file contents and baseline data unopened until the timer starts.

## Timing and scoring

Start when the facilitator says **Go**. Include opening the expected hashes and using the manual command, or importing the prepared workspace and selecting files in ProofDesk. Stop when the participant reports a final answer. Stop a round at five minutes if they have not finished. Capture their partial answer and mark it **Timed out**. Record setup time separately when it affects the session.

Collect elapsed seconds, filenames flagged, whether the target was caught, false alarms, and where the participant got stuck. Score against the key after both rounds. Calculate paired time saved only when both methods caught the target with zero false alarms and both rounds finished. Use participant IDs P1 and P2 in the record.

Do not reveal answers or offer coaching between rounds. If someone needs help, keep the timer running and note the help given. Ask both people what made the result convincing and which step they found least clear.

## What to report

Keep the four trial outcomes separate. Compare paired times and describe the steps that caused friction. Treat the results as observations from two people. The sample cannot establish typical time savings or general accuracy. Report unfinished and assisted trials with their context.
