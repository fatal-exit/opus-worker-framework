# REVIEW PROTOCOL

## Review Checklist

For each REPORT file in `tickets/reports/`:

- Does the code do what the ticket asked?
- Did the worker add anything NOT in the spec?
- Does it match the existing code style?
- Logic errors or edge cases missed?
- Integrates cleanly with the rest of the project?
- Code is readable and appropriately commented?

## Review Outcomes

| Outcome      | Action                                                                                                                                                                                  |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **ACCEPT**   | Move `CLAIMED-T-XXXX.md` -> `tickets/archived/ARCHIVED-T-XXXX.md`. Optionally delete report or archive it too. Update task board.                                                       |
| **REJECT**   | Move `CLAIMED-T-XXXX.md` -> `tickets/rejected/REJECTED-T-XXXX.md`. Append rejection notes to that file. Write a new `OPEN-T-XXXX-R1.md` (R1 = rework round 1) with focused corrections. |
| **ESCALATE** | The problem is architectural. Opus handles the fix directly. Note it in the project log.                                                                                                |

## Post-Review Duties

1. Update the Task Board snapshot (`framework/task-board.md`)
2. Advance `current_phase` in the manifest if appropriate
3. Write the next batch of OPEN tickets
4. Log any recurring worker patterns in `framework/patterns.md`
