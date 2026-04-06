# MCP Task Bridge v2

Full-lifecycle ticket automation for the Opus → Worker delegation framework. The architect model creates tickets, sends them to a worker CLI, reviews reports, and auto-retries — all through MCP tools.

```
User → Opus (architect)
         │
         ├─ create_ticket     → writes OPEN-T-XXXX.md
         ├─ send_to_worker    → moves to claimed, spawns worker, waits, returns report
         ├─ accept_ticket     → archives claimed + report
         └─ reject_and_rework → rejects, creates rework ticket, optionally auto-retries
                                    ↑                                          │
                                    └──────────────────────────────────────────┘
```

## Setup

```bash
cd mcp-task-bridge
npm install
npm test
```

Then create a `.mcp.json` in your project root (see `.mcp.json.example` in the framework root).

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `TICKETS_DIR` | `<PROJECT_DIR>/tickets` | Root of the ticket folder structure |
| `PROJECT_DIR` | Current working directory | Working directory for the worker |
| `OPENCODE_BIN` | `opencode` | Path to the worker CLI binary |

## Tools

| Tool | Description |
|------|-------------|
| `create_ticket` | Creates OPEN ticket with auto-numbering |
| `send_to_worker` | Claims + spawns worker + blocks until done + returns report |
| `accept_ticket` | Archives ticket + report |
| `reject_and_rework` | Rejects + creates rework + optionally auto-sends |
| `get_status` | Summary of all ticket folders |
| `read_ticket` | Read any ticket by number |
| `read_report` | Read report for a ticket |
| `list_tickets` | List tickets by folder |

## Compatible Workers

The `OPENCODE_BIN` receives the ticket file path as its first argument and runs in `PROJECT_DIR`:

- **OpenCode** — `opencode` or `/Applications/OpenCode.app/Contents/MacOS/opencode-cli`
- **Claude Code** — `claude`
- **Any CLI** that reads a markdown file as a task prompt
