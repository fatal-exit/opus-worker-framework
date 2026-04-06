# KNOWN WORKER PATTERNS

> Opus: reference this when writing tickets. Apply all standing corrections.

## Failure Patterns

<!-- Add patterns as you discover them. Format: -->
<!-- | **P1:** Description | Correction to add to tickets | -->

| Pattern | Correction |
|---------|-----------|
| **P1:** Adds unrequested utilities | Add to DO NOT: "Do NOT add helpers, utilities, or abstractions not specified in this ticket" |
| **P2:** Verbose inline comments | Add to CODE STYLE: "Comments: one line max, explain *why* not *what*" |
| **P3:** Renames/restructures existing code | Add to DO NOT: "Do NOT rename, move, or refactor any code outside the scope of this ticket" |
| **P4:** Enormous thinking traces | Keep specs under 2000 words. Break large features into multiple tickets. |
| **P5:** Self-checks DoD without testing | Add to DoD: "Tested by actually running, not just reading code" |

## Standing Process Rules

<!-- Add process rules that should always be followed. -->

- Archive reports after review (only unreviewed reports should remain in `tickets/reports/`)
