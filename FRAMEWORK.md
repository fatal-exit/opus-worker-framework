# OPUS → WORKER DELEGATION FRAMEWORK

> **Architect:** Claude Opus (or equivalent) — plans, designs, reviews, writes tickets.
> **Worker:** Your implementation model — implements, builds, reports back.
> **Executive:** You — overrides everything. Final say on all decisions.

---

## How to use this framework

This file is an **index**. Each section lives in its own file under `framework/`. Only read the files you need for your current task.


| File                                                       | What's in it                                                                | When to read it                                         |
| ---------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------- |
| [manifest.md](framework/manifest.md)                       | Project name, stack, current phase                                          | Always (tiny)                                           |
| [ticket-system.md](framework/ticket-system.md)             | Folder structure, lifecycle, naming, commands                               | Worker: before claiming tickets. Opus: when onboarding. |
| [architecture.md](framework/architecture.md)               | Project overview, features, file tree, technical decisions, data structures | When writing or reviewing code                          |
| [phase-designs.md](framework/phase-designs.md)             | Detailed design specs for planned phases                                    | Opus: when writing tickets for a phase                  |
| [task-board.md](framework/task-board.md)                   | Ticket status snapshot (all IDs + status)                                   | Opus: during status checks and reviews                  |
| [worker-instructions.md](framework/worker-instructions.md) | Worker standing orders + performance tips                                   | Worker: before every task                               |
| [review-protocol.md](framework/review-protocol.md)         | Review checklist, outcomes, post-review duties                              | Opus: when reviewing reports                            |
| [project-log.md](framework/project-log.md)                 | Append-only session log                                                     | Opus: start/end of each session                         |
| [patterns.md](framework/patterns.md)                       | Known worker failure patterns + standing corrections                        | Opus: when writing tickets                              |
| [worker-capability.md](framework/worker-capability.md)     | Worker strengths, weaknesses, ticket authoring rules                        | Opus: when writing tickets                              |
| [mcp-task-bridge](mcp-task-bridge/README.md)               | MCP server for automated ticket lifecycle (create, send, review, retry)     | Setup: once per project. Opus: always available.        |
