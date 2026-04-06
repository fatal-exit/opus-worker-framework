# THE TICKET SYSTEM

This project uses a **file-based ticket pipeline**. No copy-pasting between chat windows. Tickets live as individual markdown files that move between folders as they progress.

## Folder Structure

```
tickets/
├── open/              ← Opus drops new tickets here
│   └── OPEN-T-0001.md
├── claimed/           ← Worker moves tickets here when starting work
│   └── CLAIMED-T-0001.md
├── reports/           ← Worker drops completion reports here
│   └── REPORT-T-0001.md
├── rejected/          <- Opus moves tickets here when review fails
│   └── REJECTED-T-0001.md
├── archived/          <- Opus moves tickets here when review passes
│   └── ARCHIVED-T-0001.md
└── _templates/        <- Template files (do not modify)
    ├── TICKET_TEMPLATE.md
    └── REPORT_TEMPLATE.md
```

## Ticket Lifecycle

```
  Opus creates ticket          Worker picks it up
        │                            │
   ┌────▼────┐    "claim"     ┌──────▼──────┐    Worker writes   ┌──────────┐
   │  OPEN   │ ─────────────► │   CLAIMED   │ ──── report ────► │  REPORT  │
   └─────────┘                └─────────────┘                   └────┬─────┘
                                                                     │
                                                              Opus reviews
                                                                     │
                                                        ┌────────────┼────────────┐
                                                        ▼                         ▼
                                                  ┌───────────┐           ┌──────────────┐
                                                  │ ARCHIVED  │           │  REJECTED    │
                                                  │ (accepted)│           │ (with notes) │
                                                  └───────────┘           └──────┬───────┘
                                                                                 │
                                                                          Opus writes
                                                                         a new OPEN
                                                                        ticket with fix
                                                                           details
                                                                                 │
                                                                          ┌──────▼──────┐
                                                                          │    OPEN     │
                                                                          │ (rework)    │
                                                                          └─────────────┘
```

## Naming Convention

All tickets use zero-padded four-digit IDs. The prefix changes as the file moves:

| Stage | Filename | Folder |
|-------|----------|--------|
| Created by Opus | `OPEN-T-0001.md` | `tickets/open/` |
| Claimed by Worker | `CLAIMED-T-0001.md` | `tickets/claimed/` |
| Completion report | `REPORT-T-0001.md` | `tickets/reports/` |
| Failed review | `REJECTED-T-0001.md` | `tickets/rejected/` |
| Passed review | `ARCHIVED-T-0001.md` | `tickets/archived/` |

The **ticket number (T-0001) never changes** — only the prefix and folder change. This makes it easy to trace a ticket's full history.

## Quick Commands

These are natural-language instructions you can give to either model:

**To Opus:**
- *"Write tickets for [feature/task]"* — Opus creates OPEN tickets in `tickets/open/`
- *"Review the latest reports"* — Opus reads `tickets/reports/`, reviews each, and either archives or rejects
- *"What's the current status?"* — Opus scans all ticket folders and gives a summary
- *"What should the worker do next?"* — Opus checks `tickets/open/` and recommends priority order

**To Worker:**
- *"Claim the next ticket"* — Worker reads the lowest-numbered file in `tickets/open/`, renames it to CLAIMED, moves it to `tickets/claimed/`, and starts work
- *"Claim tickets T-0003 and T-0004"* — Worker claims specific tickets
- *"Read your current tickets"* — Worker lists everything in `tickets/claimed/`
- *"Submit your report for T-0001"* — Worker writes a REPORT file to `tickets/reports/`

## File Operations Reference

For the worker or any tool that manipulates files:

```bash
# Claim a ticket (move from open to claimed)
mv tickets/open/OPEN-T-0001.md tickets/claimed/CLAIMED-T-0001.md

# Submit a report (create in reports — do NOT delete the claimed file)
# Worker writes REPORT-T-0001.md into tickets/reports/

# Accept a ticket (Opus moves claimed -> archived, after reviewing report)
mv tickets/claimed/CLAIMED-T-0001.md tickets/archived/ARCHIVED-T-0001.md

# Reject a ticket (Opus moves claimed -> rejected, with notes appended)
mv tickets/claimed/CLAIMED-T-0001.md tickets/rejected/REJECTED-T-0001.md
```

## MCP Automation

The ticket lifecycle can be fully automated via the **MCP Task Bridge** (see `mcp-task-bridge/README.md`). When configured in `.mcp.json`, Opus can manage the entire pipeline through MCP tool calls:

| MCP Tool | Replaces Manual Step |
|----------|---------------------|
| `create_ticket` | Opus writes OPEN file + auto-numbers |
| `send_to_worker` | Claims ticket + spawns worker + returns report |
| `accept_ticket` | Archives ticket + report |
| `reject_and_rework` | Rejects + creates rework ticket + optionally auto-retries |
| `get_status` / `list_tickets` | Scanning ticket folders |
| `read_ticket` / `read_report` | Reading ticket/report files |

The `send_to_worker` tool is **blocking** — it waits for the worker to finish and returns the report inline. Combined with `reject_and_rework(auto_send: true)`, this enables a fully automated create → implement → review → retry loop.
