#!/usr/bin/env node

/**
 * MCP Task Bridge — Full Framework Automation
 *
 * Exposes the Opus → Worker ticket lifecycle as MCP tools so Claude Desktop
 * (acting as Opus) can create tickets, send them to OpenCode, review reports,
 * accept/reject, and auto-retry — all without leaving the chat.
 *
 * Flow:
 *   User → Opus (Claude) → create_ticket → send_to_worker → OpenCode implements
 *                                                              ↓
 *                         Opus reviews ← report returned ← OpenCode exits
 *                             ↓
 *                   accept → archive
 *                   reject → rework ticket → back to OpenCode (auto-retry)
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { spawn } from "child_process";
import {
  writeFileSync,
  readFileSync,
  mkdirSync,
  existsSync,
  readdirSync,
  renameSync,
  unlinkSync,
} from "fs";
import { join, resolve } from "path";
import { homedir } from "os";

// ─── Configuration ───────────────────────────────────────────────────────────

const PROJECT_DIR = process.env.PROJECT_DIR
  ? resolve(process.env.PROJECT_DIR)
  : process.cwd();

const TICKETS_DIR = process.env.TICKETS_DIR
  ? resolve(process.env.TICKETS_DIR)
  : join(PROJECT_DIR, "tickets");

const OPENCODE_BIN = process.env.OPENCODE_BIN || "opencode";

// Ticket subfolders
const DIRS = {
  open: join(TICKETS_DIR, "open"),
  claimed: join(TICKETS_DIR, "claimed"),
  reports: join(TICKETS_DIR, "reports"),
  rejected: join(TICKETS_DIR, "rejected"),
  archived: join(TICKETS_DIR, "archived"),
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function ensureDirs() {
  for (const dir of Object.values(DIRS)) {
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  }
}

/**
 * Scan all ticket subfolders for the highest T-XXXX number.
 * Returns the next number to use.
 */
function getNextTicketNumber() {
  ensureDirs();
  let highest = 0;
  for (const dir of Object.values(DIRS)) {
    const files = readdirSync(dir);
    for (const f of files) {
      const match = f.match(/T-(\d{4})/);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > highest) highest = num;
      }
    }
  }
  return highest + 1;
}

/** Zero-pad a ticket number to 4 digits */
function pad(n) {
  return String(n).padStart(4, "0");
}

/**
 * Find a ticket file by number across all folders.
 * Returns { folder, filename, path, prefix } or null.
 */
function findTicket(ticketNum) {
  ensureDirs();
  const id = `T-${pad(ticketNum)}`;
  const prefixMap = {
    open: "OPEN",
    claimed: "CLAIMED",
    reports: "REPORT",
    rejected: "REJECTED",
    archived: "ARCHIVED",
  };
  for (const [folderKey, dir] of Object.entries(DIRS)) {
    const files = readdirSync(dir);
    for (const f of files) {
      if (f.includes(id)) {
        return {
          folder: folderKey,
          filename: f,
          path: join(dir, f),
          prefix: prefixMap[folderKey],
        };
      }
    }
  }
  return null;
}

/**
 * Format a date as YYYY-MM-DD.
 */
function today() {
  return new Date().toISOString().split("T")[0];
}

/**
 * Build ticket markdown from structured fields.
 */
function buildTicketContent({ ticketId, title, priority, depends, size, what, why, inputs, spec, codeStyle, example, doNot, done }) {
  const priorityMap = { high: "🔴 high", medium: "🟡 medium", low: "🟢 low" };
  return `# OPEN-${ticketId}: ${title}

**Created by:** Opus (via MCP Task Bridge)
**Date:** ${today()}
**Priority:** ${priorityMap[priority] || priority || "🟡 medium"}
**Depends on:** ${depends || "—"}
**Estimated size:** ${size || "M"}

---

## WHAT YOU ARE BUILDING

${what}

## WHY THIS EXISTS

${why}

## INPUTS

${inputs}

## SPECIFICATION

${spec}

## CODE STYLE

${codeStyle || "- Match existing patterns in the codebase"}

## EXAMPLE

${example || "_No example provided._"}

## DO NOT

${doNot || "- Do NOT add any functions, classes, utilities, or helpers not listed in this ticket\n- Do NOT rename, move, or refactor any code outside the scope of this ticket\n- Do NOT change the project's file structure\n- Do NOT add dependencies or imports not specified here"}

## DEFINITION OF DONE

${done}
`;
}

/**
 * Spawn OpenCode with a ticket and wait for it to finish.
 * Returns { exitCode, stdout, stderr }.
 */
function runWorker(ticketPath) {
  const ticketContent = readFileSync(ticketPath, "utf-8");
  const prompt = `You are a worker implementing a task ticket. Read the ticket below, then implement everything it specifies. When done, write your report to the path shown in the Definition of Done.\n\nWorking directory: ${PROJECT_DIR}\n\n---\n\n${ticketContent}`;
  return new Promise((resolvePromise, reject) => {
    const proc = spawn(OPENCODE_BIN, ["run", prompt], {
      cwd: PROJECT_DIR,
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";

    proc.stdout.on("data", (d) => (stdout += d.toString()));
    proc.stderr.on("data", (d) => (stderr += d.toString()));

    proc.on("close", (code) => {
      resolvePromise({ exitCode: code, stdout: stdout.trim(), stderr: stderr.trim() });
    });

    proc.on("error", (err) => {
      reject(new Error(`Failed to start worker (${OPENCODE_BIN}): ${err.message}`));
    });
  });
}

/**
 * Read a report file for a given ticket number, if it exists.
 */
function readReport(ticketNum) {
  const id = `T-${pad(ticketNum)}`;
  const files = readdirSync(DIRS.reports);
  const reportFile = files.find((f) => f.includes(id));
  if (!reportFile) return null;
  return {
    filename: reportFile,
    path: join(DIRS.reports, reportFile),
    content: readFileSync(join(DIRS.reports, reportFile), "utf-8"),
  };
}

// ─── Tool Definitions ────────────────────────────────────────────────────────

const TOOLS = [
  {
    name: "create_ticket",
    description:
      "Create a new task ticket in tickets/open/. Auto-numbers based on existing tickets. Returns the ticket ID and path.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string", description: "Short descriptive title for the ticket" },
        priority: { type: "string", enum: ["high", "medium", "low"], description: "Priority level" },
        depends: { type: "string", description: "Dependency ticket ID (e.g. T-0042) or omit for none" },
        size: { type: "string", enum: ["S", "M", "L"], description: "Estimated size" },
        what: { type: "string", description: "One clear sentence: what is the deliverable?" },
        why: { type: "string", description: "One sentence explaining purpose and context" },
        inputs: { type: "string", description: "Files to read, systems to connect to, key context (markdown)" },
        spec: { type: "string", description: "Detailed numbered requirements (markdown)" },
        code_style: { type: "string", description: "Code style notes (markdown). Optional." },
        example: { type: "string", description: "Code example showing the expected pattern (markdown)" },
        do_not: { type: "string", description: "DO NOT section — constraints and prohibitions (markdown)" },
        done: { type: "string", description: "Definition of Done checklist (markdown with - [ ] items)" },
      },
      required: ["title", "what", "why", "spec", "done"],
    },
  },
  {
    name: "send_to_worker",
    description:
      "Send an open ticket to the worker (OpenCode). Moves it from open → claimed, spawns the worker, waits for completion, then reads and returns the report. This is a blocking call that may take several minutes.",
    inputSchema: {
      type: "object",
      properties: {
        ticket_number: { type: "number", description: "The ticket number (e.g. 42 for T-0042)" },
      },
      required: ["ticket_number"],
    },
  },
  {
    name: "accept_ticket",
    description:
      "Accept a completed ticket. Moves the claimed ticket and report to archived/.",
    inputSchema: {
      type: "object",
      properties: {
        ticket_number: { type: "number", description: "The ticket number to accept" },
      },
      required: ["ticket_number"],
    },
  },
  {
    name: "reject_and_rework",
    description:
      "Reject a ticket and create a rework ticket. Moves claimed → rejected, creates a new OPEN ticket with corrections. If auto_send is true, immediately sends the rework ticket to the worker and returns the new report.",
    inputSchema: {
      type: "object",
      properties: {
        ticket_number: { type: "number", description: "The ticket number to reject" },
        rejection_notes: { type: "string", description: "What went wrong — appended to the rejected ticket" },
        rework_title: { type: "string", description: "Title for the rework ticket" },
        rework_spec: { type: "string", description: "Full rework specification (what needs to change)" },
        rework_do_not: { type: "string", description: "DO NOT section for rework" },
        rework_done: { type: "string", description: "Definition of Done for rework" },
        auto_send: { type: "boolean", description: "If true, immediately send the rework ticket to the worker" },
      },
      required: ["ticket_number", "rejection_notes", "rework_spec", "rework_done"],
    },
  },
  {
    name: "get_status",
    description: "Get a summary of all tickets across all folders (open, claimed, reports, rejected, archived).",
    inputSchema: { type: "object", properties: {}, required: [] },
  },
  {
    name: "read_ticket",
    description: "Read any ticket by number. Finds it regardless of which folder it's in.",
    inputSchema: {
      type: "object",
      properties: {
        ticket_number: { type: "number", description: "The ticket number to read" },
      },
      required: ["ticket_number"],
    },
  },
  {
    name: "read_report",
    description: "Read the report for a specific ticket number.",
    inputSchema: {
      type: "object",
      properties: {
        ticket_number: { type: "number", description: "The ticket number whose report to read" },
      },
      required: ["ticket_number"],
    },
  },
  {
    name: "list_tickets",
    description: "List tickets in a specific folder or all folders.",
    inputSchema: {
      type: "object",
      properties: {
        folder: {
          type: "string",
          enum: ["open", "claimed", "reports", "rejected", "archived", "all"],
          description: "Which folder to list. Defaults to 'all'.",
        },
      },
      required: [],
    },
  },
];

// ─── Tool Handlers ───────────────────────────────────────────────────────────

async function handleCreateTicket(args) {
  ensureDirs();
  const num = getNextTicketNumber();
  const ticketId = `T-${pad(num)}`;
  const filename = `OPEN-${ticketId}.md`;
  const filepath = join(DIRS.open, filename);

  const content = buildTicketContent({
    ticketId,
    title: args.title,
    priority: args.priority,
    depends: args.depends,
    size: args.size,
    what: args.what,
    why: args.why,
    inputs: args.inputs || "- See specification below",
    spec: args.spec,
    codeStyle: args.code_style,
    example: args.example,
    doNot: args.do_not,
    done: args.done,
  });

  writeFileSync(filepath, content, "utf-8");

  return text(`✅ Ticket created: ${ticketId}\n📁 ${filepath}\n\nReady to send to worker with send_to_worker(${num}).`);
}

async function handleSendToWorker(args) {
  const num = args.ticket_number;
  const ticket = findTicket(num);

  if (!ticket) return text(`❌ Ticket T-${pad(num)} not found in any folder.`);
  if (ticket.folder !== "open") {
    return text(`❌ Ticket T-${pad(num)} is in '${ticket.folder}/' (status: ${ticket.prefix}). Only OPEN tickets can be sent to the worker.`);
  }

  // Move open → claimed
  const claimedFilename = `CLAIMED-T-${pad(num)}.md`;
  const claimedPath = join(DIRS.claimed, claimedFilename);
  renameSync(ticket.path, claimedPath);

  // Spawn worker
  let result;
  try {
    result = await runWorker(claimedPath);
  } catch (err) {
    return text(`📁 Ticket moved to claimed: ${claimedPath}\n\n⚠️ Worker failed to start:\n${err.message}`);
  }

  // Check for report
  const report = readReport(num);

  let response = `📋 Worker finished (exit code: ${result.exitCode})\n`;

  if (report) {
    response += `\n📄 Report found: ${report.filename}\n\n---\n\n${report.content}`;
  } else {
    response += `\n⚠️ No report file found for T-${pad(num)} in tickets/reports/.\n`;
    if (result.stdout) response += `\n📤 Worker stdout:\n${result.stdout}`;
    if (result.stderr) response += `\n📤 Worker stderr:\n${result.stderr}`;
  }

  return text(response);
}

async function handleAcceptTicket(args) {
  const num = args.ticket_number;
  const ticket = findTicket(num);

  if (!ticket) return text(`❌ Ticket T-${pad(num)} not found.`);

  // Move claimed → archived
  if (ticket.folder === "claimed") {
    const archivedName = `ARCHIVED-T-${pad(num)}.md`;
    renameSync(ticket.path, join(DIRS.archived, archivedName));
  }

  // Also archive the report if it exists
  const report = readReport(num);
  if (report) {
    renameSync(report.path, join(DIRS.archived, report.filename.replace("REPORT", "REPORT")));
  }

  return text(`✅ Ticket T-${pad(num)} accepted and archived.`);
}

async function handleRejectAndRework(args) {
  const num = args.ticket_number;
  const ticket = findTicket(num);

  if (!ticket) return text(`❌ Ticket T-${pad(num)} not found.`);

  // Read the original ticket content for context
  const originalContent = readFileSync(ticket.path, "utf-8");

  // Move claimed → rejected (append rejection notes)
  if (ticket.folder === "claimed") {
    const rejectedName = `REJECTED-T-${pad(num)}.md`;
    const rejectedPath = join(DIRS.rejected, rejectedName);
    const rejectedContent = originalContent + `\n\n---\n\n## REJECTION NOTES\n\n${args.rejection_notes}\n`;
    writeFileSync(rejectedPath, rejectedContent, "utf-8");
    unlinkSync(ticket.path); // remove from claimed
  }

  // Determine rework round
  const existingReworks = readdirSync(DIRS.open)
    .concat(readdirSync(DIRS.rejected))
    .concat(readdirSync(DIRS.archived))
    .filter((f) => f.includes(`T-${pad(num)}-R`));

  const reworkRound = existingReworks.length + 1;
  const reworkId = `T-${pad(num)}-R${reworkRound}`;

  // Create rework ticket
  const reworkFilename = `OPEN-${reworkId}.md`;
  const reworkPath = join(DIRS.open, reworkFilename);

  const reworkContent = `# OPEN-${reworkId}: ${args.rework_title || `Rework for T-${pad(num)}`}

**Created by:** Opus (via MCP Task Bridge — auto-rework)
**Date:** ${today()}
**Priority:** 🔴 high
**Depends on:** T-${pad(num)} (rejected)
**Estimated size:** S

---

## WHAT YOU ARE BUILDING

Rework of T-${pad(num)}. Fix the issues identified in the rejection.

## WHY THIS EXISTS

The previous implementation was rejected. See rejection notes on REJECTED-T-${pad(num)}.md.

## REJECTION CONTEXT

${args.rejection_notes}

## SPECIFICATION

${args.rework_spec}

## DO NOT

${args.rework_do_not || "- Do NOT add any functions, classes, utilities, or helpers not listed in this ticket\n- Do NOT rename, move, or refactor any code outside the scope of this ticket\n- Do NOT repeat the same mistakes from the rejected submission"}

## DEFINITION OF DONE

${args.rework_done}
`;

  writeFileSync(reworkPath, reworkContent, "utf-8");

  let response = `🔄 Ticket T-${pad(num)} rejected.\n📁 Rejection saved: ${join(DIRS.rejected, `REJECTED-T-${pad(num)}.md`)}\n📝 Rework ticket created: ${reworkId}\n📁 ${reworkPath}`;

  // Auto-send if requested
  if (args.auto_send) {
    response += `\n\n🤖 Auto-sending rework to worker...\n`;

    // We need to find the rework ticket number — rework tickets use the original number
    // but with -R suffix, so they won't be found by findTicket(num).
    // Move to claimed manually
    const reworkClaimedName = `CLAIMED-${reworkId}.md`;
    const reworkClaimedPath = join(DIRS.claimed, reworkClaimedName);
    renameSync(reworkPath, reworkClaimedPath);

    let result;
    try {
      result = await runWorker(reworkClaimedPath);
    } catch (err) {
      response += `⚠️ Worker failed to start: ${err.message}`;
      return text(response);
    }

    // Check for report (look for the rework ID)
    const reworkReportFiles = readdirSync(DIRS.reports).filter((f) => f.includes(reworkId));
    if (reworkReportFiles.length > 0) {
      const reportContent = readFileSync(join(DIRS.reports, reworkReportFiles[0]), "utf-8");
      response += `\n📄 Report found: ${reworkReportFiles[0]}\n\n---\n\n${reportContent}`;
    } else {
      // Also check for report under original ticket number
      const origReport = readReport(num);
      if (origReport) {
        response += `\n📄 Report found: ${origReport.filename}\n\n---\n\n${origReport.content}`;
      } else {
        response += `\n⚠️ No report file found.\n`;
        if (result.stdout) response += `\n📤 Worker stdout:\n${result.stdout}`;
        if (result.stderr) response += `\n📤 Worker stderr:\n${result.stderr}`;
      }
    }
  }

  return text(response);
}

async function handleGetStatus() {
  ensureDirs();
  const lines = [];

  for (const [folderKey, dir] of Object.entries(DIRS)) {
    const files = readdirSync(dir).filter((f) => f.endsWith(".md"));
    lines.push(`**${folderKey}/** (${files.length})`);
    for (const f of files) {
      lines.push(`  • ${f}`);
    }
  }

  return text(lines.join("\n") || "No tickets found.");
}

async function handleReadTicket(args) {
  const num = args.ticket_number;
  const ticket = findTicket(num);
  if (!ticket) return text(`❌ Ticket T-${pad(num)} not found in any folder.`);

  const content = readFileSync(ticket.path, "utf-8");
  return text(`📁 ${ticket.folder}/${ticket.filename}\n\n---\n\n${content}`);
}

async function handleReadReport(args) {
  const num = args.ticket_number;
  const report = readReport(num);
  if (!report) return text(`❌ No report found for T-${pad(num)}.`);
  return text(`📁 reports/${report.filename}\n\n---\n\n${report.content}`);
}

async function handleListTickets(args) {
  ensureDirs();
  const folder = args.folder || "all";
  const lines = [];

  const foldersToScan = folder === "all" ? Object.entries(DIRS) : [[folder, DIRS[folder]]];

  for (const [key, dir] of foldersToScan) {
    if (!dir) continue;
    const files = readdirSync(dir).filter((f) => f.endsWith(".md"));
    if (files.length > 0) {
      lines.push(`**${key}/** (${files.length})`);
      for (const f of files) {
        lines.push(`  • ${f}`);
      }
      lines.push("");
    }
  }

  return text(lines.length > 0 ? lines.join("\n") : "No tickets found.");
}

/** Shorthand for MCP text response */
function text(msg) {
  return { content: [{ type: "text", text: msg }] };
}

// ─── Server Setup ────────────────────────────────────────────────────────────

const server = new Server(
  { name: "mcp-task-bridge", version: "2.0.0" },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args } = req.params;

  switch (name) {
    case "create_ticket":
      return handleCreateTicket(args);
    case "send_to_worker":
      return handleSendToWorker(args);
    case "accept_ticket":
      return handleAcceptTicket(args);
    case "reject_and_rework":
      return handleRejectAndRework(args);
    case "get_status":
      return handleGetStatus();
    case "read_ticket":
      return handleReadTicket(args);
    case "read_report":
      return handleReadReport(args);
    case "list_tickets":
      return handleListTickets(args);
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
});

// ─── Start ───────────────────────────────────────────────────────────────────

const transport = new StdioServerTransport();
await server.connect(transport);
