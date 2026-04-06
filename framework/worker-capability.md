# WORKER CAPABILITY PROFILE

> For Opus's reference when writing tickets. Not for the worker to read.

## Strengths — Leverage These

- **Structured execution** — High skill adherence on well-specified tasks (2000+ tokens)
- **Fast code output** — Strong implementation at low cost
- **Pattern matching** — Excellent at replicating examples and templates
- **Single-goal focus** — Strong state tracking when working on one thing
- **Intent-aware** — Measurably better output when told *why*, not just *what*
- **End-to-end modules** — Can build complete files/features when spec is airtight

## Weaknesses — Compensate for These

- **Drifts without constraints** — Will invent features if DO NOT section is weak or absent
- **Verbose** — Burns extra tokens; scope tickets small
- **Weak at tricky debugging** — Can loop unproductively; escalate after one attempt
- **Vague in → vague out** — Garbage specs produce garbage code
- **Context fatigue** — Degrades near context limit; prefer fresh sessions per ticket batch
- **May stop early** — Can terminate mid-task near context ceiling; keep ticket specs concise

## Ticket Authoring Rules for Opus

1. **Every ticket MUST have a DO NOT section.** Non-negotiable.
2. **Every ticket MUST have at least one code example.** Even a skeleton.
3. **One sentence of "why."** Worker generalises better when it knows the purpose.
4. **One deliverable per ticket.** One file, one module, one feature.
5. **Numbered steps in specs.** Not prose paragraphs.
6. **Name everything.** File names, function names, variable names, class names.
7. **Define done.** Use the Definition of Done checklist.
8. **Reference existing code.** Tell the worker exactly which files to examine for patterns.
