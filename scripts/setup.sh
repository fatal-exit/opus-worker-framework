#!/bin/bash
# Opus → Worker Framework — Interactive Setup
# Run from your project root after copying the framework files in.

set -e

echo "=== Opus → Worker Framework Setup ==="
echo ""

# Detect project root
PROJECT_DIR="$(pwd)"
echo "Project directory: $PROJECT_DIR"

# Check for ticket folders
if [ ! -d "tickets" ]; then
    echo "Creating ticket folders..."
    mkdir -p tickets/{open,claimed,reports,rejected,archived,_templates}
    echo "  Done."
else
    echo "Ticket folders already exist."
fi

# Check for MCP server dependencies
if [ -d "mcp-task-bridge" ]; then
    echo ""
    echo "Installing MCP Task Bridge dependencies..."
    cd mcp-task-bridge
    npm install
    echo ""
    echo "Running smoke tests..."
    node test.js
    cd ..
else
    echo ""
    echo "Warning: mcp-task-bridge/ not found. MCP automation won't be available."
fi

# Generate .mcp.json if it doesn't exist
if [ ! -f ".mcp.json" ]; then
    echo ""
    read -p "Path to worker CLI binary (e.g. opencode, claude, /path/to/bin): " WORKER_BIN
    WORKER_BIN="${WORKER_BIN:-opencode}"

    NODE_BIN=$(which node 2>/dev/null || echo "node")

    cat > .mcp.json << EOF
{
  "mcpServers": {
    "task-bridge": {
      "command": "$NODE_BIN",
      "args": ["mcp-task-bridge/index.js"],
      "env": {
        "TICKETS_DIR": "$PROJECT_DIR/tickets",
        "PROJECT_DIR": "$PROJECT_DIR",
        "OPENCODE_BIN": "$WORKER_BIN"
      }
    }
  }
}
EOF
    echo "Created .mcp.json"
else
    echo ""
    echo ".mcp.json already exists — skipping."
fi

# Check for CLAUDE.md
if [ ! -f "CLAUDE.md" ]; then
    if [ -f "CLAUDE.md.example" ]; then
        cp CLAUDE.md.example CLAUDE.md
        echo "Created CLAUDE.md from example template — customise it for your project."
    fi
else
    echo "CLAUDE.md already exists — skipping."
fi

echo ""
echo "=== Setup complete ==="
echo ""
echo "Next steps:"
echo "  1. Edit framework/manifest.md with your project details"
echo "  2. Edit framework/architecture.md with your file structure"
echo "  3. Customise CLAUDE.md for your project"
echo "  4. Start a conversation with: 'Plan [your first feature]'"
