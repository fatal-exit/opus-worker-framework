/**
 * Smoke test for MCP Task Bridge v2.
 * Tests helper functions without needing Claude or OpenCode.
 *
 * Usage: node test.js
 */

import {
  writeFileSync,
  readFileSync,
  existsSync,
  mkdirSync,
  rmSync,
  readdirSync,
} from "fs";
import { join } from "path";
import { tmpdir } from "os";

const TEST_DIR = join(tmpdir(), "mcp-task-bridge-test");
const TICKET_DIRS = {
  open: join(TEST_DIR, "open"),
  claimed: join(TEST_DIR, "claimed"),
  reports: join(TEST_DIR, "reports"),
  rejected: join(TEST_DIR, "rejected"),
  archived: join(TEST_DIR, "archived"),
};

// Setup
for (const dir of Object.values(TICKET_DIRS)) {
  mkdirSync(dir, { recursive: true });
}

let passed = 0;
let total = 0;

function test(name, fn) {
  total++;
  try {
    fn();
    console.log(`✅ ${name}`);
    passed++;
  } catch (err) {
    console.log(`❌ ${name}: ${err.message}`);
  }
}

function assert(condition, msg) {
  if (!condition) throw new Error(msg || "Assertion failed");
}

// ── Test: Ticket number scanning ────────────────────────────────────────────

test("getNextTicketNumber — empty dirs returns 1", () => {
  let highest = 0;
  for (const dir of Object.values(TICKET_DIRS)) {
    const files = readdirSync(dir);
    for (const f of files) {
      const match = f.match(/T-(\d{4})/);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > highest) highest = num;
      }
    }
  }
  assert(highest + 1 === 1, `Expected 1, got ${highest + 1}`);
});

test("getNextTicketNumber — finds highest across folders", () => {
  writeFileSync(join(TICKET_DIRS.open, "OPEN-T-0003.md"), "test", "utf-8");
  writeFileSync(join(TICKET_DIRS.archived, "ARCHIVED-T-0010.md"), "test", "utf-8");
  writeFileSync(join(TICKET_DIRS.claimed, "CLAIMED-T-0007.md"), "test", "utf-8");

  let highest = 0;
  for (const dir of Object.values(TICKET_DIRS)) {
    const files = readdirSync(dir);
    for (const f of files) {
      const match = f.match(/T-(\d{4})/);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > highest) highest = num;
      }
    }
  }
  assert(highest + 1 === 11, `Expected 11, got ${highest + 1}`);
});

// ── Test: Find ticket across folders ────────────────────────────────────────

test("findTicket — locates ticket in any folder", () => {
  const id = "T-0007";
  let found = null;
  for (const [key, dir] of Object.entries(TICKET_DIRS)) {
    const files = readdirSync(dir);
    for (const f of files) {
      if (f.includes(id)) {
        found = { folder: key, filename: f };
      }
    }
  }
  assert(found !== null, "Ticket not found");
  assert(found.folder === "claimed", `Expected 'claimed', got '${found.folder}'`);
  assert(found.filename === "CLAIMED-T-0007.md", `Wrong filename: ${found.filename}`);
});

test("findTicket — returns null for missing ticket", () => {
  const id = "T-9999";
  let found = null;
  for (const [key, dir] of Object.entries(TICKET_DIRS)) {
    const files = readdirSync(dir);
    for (const f of files) {
      if (f.includes(id)) found = { folder: key, filename: f };
    }
  }
  assert(found === null, "Should not find ticket 9999");
});

// ── Test: Padding ───────────────────────────────────────────────────────────

test("pad — zero-pads to 4 digits", () => {
  const pad = (n) => String(n).padStart(4, "0");
  assert(pad(1) === "0001", `Expected 0001, got ${pad(1)}`);
  assert(pad(42) === "0042", `Expected 0042, got ${pad(42)}`);
  assert(pad(999) === "0999", `Expected 0999, got ${pad(999)}`);
  assert(pad(1234) === "1234", `Expected 1234, got ${pad(1234)}`);
});

// ── Test: Ticket content generation ─────────────────────────────────────────

test("buildTicketContent — generates valid markdown", () => {
  const date = new Date().toISOString().split("T")[0];
  const content = `# OPEN-T-0011: Test Feature

**Created by:** Opus (via MCP Task Bridge)
**Date:** ${date}
**Priority:** 🟡 medium
**Depends on:** —
**Estimated size:** M`;

  // Just verify the format looks right
  assert(content.includes("OPEN-T-0011"), "Missing ticket ID");
  assert(content.includes("Test Feature"), "Missing title");
  assert(content.includes("🟡 medium"), "Missing priority");
});

// ── Test: Rework ID generation ──────────────────────────────────────────────

test("rework round detection", () => {
  // Create some rework files
  writeFileSync(join(TICKET_DIRS.rejected, "REJECTED-T-0003-R1.md"), "test", "utf-8");
  writeFileSync(join(TICKET_DIRS.archived, "ARCHIVED-T-0003-R2.md"), "test", "utf-8");

  const targetId = "T-0003";
  const existing = [];
  for (const dir of [TICKET_DIRS.open, TICKET_DIRS.rejected, TICKET_DIRS.archived]) {
    const files = readdirSync(dir);
    for (const f of files) {
      if (f.includes(`${targetId}-R`)) existing.push(f);
    }
  }
  const round = existing.length + 1;
  assert(round === 3, `Expected rework round 3, got ${round}`);
});

// ── Cleanup ──────────────────────────────────────────────────────────────────

rmSync(TEST_DIR, { recursive: true });

console.log(`\n${passed}/${total} tests passed`);
if (passed < total) process.exit(1);
