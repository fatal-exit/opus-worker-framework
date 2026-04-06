# Opus → Worker Framework

A file-based task delegation framework for AI-assisted development. An architect model (Opus) plans, writes tickets, and reviews work. A worker model implements from tickets and reports back. An MCP server automates the entire lifecycle.

```
You (executive) → Opus (architect) → Worker (implementer)
                       │                      │
                  writes tickets          implements code
                  reviews reports         writes reports
                       │                      │
                       └──── ticket files ─────┘
```

## What's in the box

| Component | Purpose |
|-----------|---------|
| `framework/` | Standing orders, review protocol, patterns, capability profile |
| `tickets/` | File-based ticket pipeline (open → claimed → report → archived/rejected) |
| `mcp-task-bridge/` | MCP server that automates the ticket lifecycle |
| `.mcp.json.example` | Per-project MCP config template |
| `CLAUDE.md.example` | Example project instructions for the architect model |

## Quick Start

### 1. Copy into your project

```bash
# From your project root:
cp -r /path/to/opus-worker-framework/{framework,tickets,mcp-task-bridge,CLAUDE.md.example} .
mv CLAUDE.md.example CLAUDE.md
```

Or cherry-pick — the framework works without the MCP server (manual file moves), and the MCP server works without the framework docs (just needs the `tickets/` folder structure).

### 2. Install MCP dependencies

```bash
cd mcp-task-bridge
npm install
npm test  # verify everything works
```

### 3. Configure per-project MCP

Copy and edit the example config:

```bash
cp .mcp.json.example .mcp.json
```

Edit `.mcp.json` — set your paths:
- `TICKETS_DIR` → absolute path to your `tickets/` folder
- `PROJECT_DIR` → absolute path to your project root
- `OPENCODE_BIN` → path to your worker CLI (OpenCode, Claude Code, etc.)

### 4. Customise the framework

Edit these files for your project:

- `framework/manifest.md` — Project name, stack, current phase
- `framework/architecture.md` — Your project's file structure and technical decisions
- `framework/phase-designs.md` — Your feature roadmap
- `CLAUDE.md` — Project-specific instructions for the architect

### 5. Start using it

Tell the architect model:
- *"Plan [feature]"* → designs and writes tickets
- *"Write tickets for [X]"* → creates OPEN tickets
- *"Send ticket 1 to the worker"* → MCP handles claim + implementation + report
- *"Review reports"* → reads reports, accepts or rejects

---

## How the ticket pipeline works

```
tickets/
├── open/       ← Architect creates tickets here
├── claimed/    ← Worker picks up tickets here
├── reports/    ← Worker submits completion reports
├── rejected/   ← Architect rejects with notes
├── archived/   ← Architect archives accepted work
└── _templates/ ← Ticket and report templates
```

Tickets move between folders as they progress. The ticket number (T-0001) never changes — only the prefix and folder change.

See `framework/ticket-system.md` for full details.

## The MCP automation loop

When the MCP task bridge is configured, the architect can run a fully automated loop:

1. `create_ticket` → writes OPEN-T-XXXX.md with auto-numbering
2. `send_to_worker` → claims ticket, spawns worker, **blocks until done**, returns report
3. Architect reviews the report inline
4. `accept_ticket` → archives everything
5. Or `reject_and_rework(auto_send: true)` → rejects, creates rework ticket, immediately re-sends to worker

Steps 3-5 repeat until the work passes. The human only needs to describe what they want — the models handle the rest.

## Adapting for your worker

The `OPENCODE_BIN` environment variable controls which CLI tool implements tickets. It receives the ticket file path as its first argument and runs in `PROJECT_DIR`. Compatible with:

- **OpenCode** — `opencode`
- **Claude Code** — `claude`
- **Any CLI** that reads a markdown file as a task prompt

The worker needs to understand the ticket format and write reports to `tickets/reports/`. The standing orders in `framework/worker-instructions.md` handle this — include them in your worker's system prompt or project instructions.

## Project structure

```
opus-worker-framework/
├── README.md                     # This file
├── .mcp.json.example             # Per-project MCP config template
├── CLAUDE.md.example             # Example architect instructions
├── mcp-task-bridge/
│   ├── index.js                  # MCP server
│   ├── package.json
│   ├── test.js                   # Smoke tests
│   └── README.md
├── framework/
│   ├── manifest.md               # Project metadata (customise this)
│   ├── ticket-system.md          # Ticket pipeline docs
│   ├── architecture.md           # Project architecture (customise this)
│   ├── phase-designs.md          # Feature roadmap (customise this)
│   ├── task-board.md             # Current ticket status
│   ├── worker-instructions.md    # Worker standing orders
│   ├── worker-capability.md      # Worker strengths/weaknesses
│   ├── review-protocol.md        # Review checklist and outcomes
│   ├── patterns.md               # Known failure patterns
│   └── project-log.md            # Session history
├── tickets/
│   ├── open/
│   ├── claimed/
│   ├── reports/
│   ├── rejected/
│   ├── archived/
│   └── _templates/
│       ├── TICKET_TEMPLATE.md
│       └── REPORT_TEMPLATE.md
└── scripts/
    └── setup.sh                  # Interactive setup script
```
