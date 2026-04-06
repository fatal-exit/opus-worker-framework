# Opus -> Worker Framework - Interactive Setup (PowerShell)
# Run from your project root after copying the framework files in.
#   PS> .\scripts\setup.ps1

$ErrorActionPreference = "Stop"

Write-Host "=== Opus -> Worker Framework Setup ===" -ForegroundColor Cyan
Write-Host ""

# Detect project root
$ProjectDir = (Get-Location).Path
Write-Host "Project directory: $ProjectDir"

# Check for ticket folders
if (-not (Test-Path "tickets")) {
    Write-Host "Creating ticket folders..."
    $folders = @("tickets\open", "tickets\claimed", "tickets\reports",
                 "tickets\rejected", "tickets\archived", "tickets\_templates")
    foreach ($f in $folders) {
        New-Item -ItemType Directory -Path $f -Force | Out-Null
    }
    Write-Host "  Done."
} else {
    Write-Host "Ticket folders already exist."
}

# Check for MCP server dependencies
if (Test-Path "mcp-task-bridge") {
    Write-Host ""
    Write-Host "Installing MCP Task Bridge dependencies..."
    Push-Location "mcp-task-bridge"
    npm install
    Write-Host ""
    Write-Host "Running smoke tests..."
    node test.js
    Pop-Location
} else {
    Write-Host ""
    Write-Host "Warning: mcp-task-bridge\ not found. MCP automation won't be available." -ForegroundColor Yellow
}

# Generate .mcp.json if it doesn't exist
if (-not (Test-Path ".mcp.json")) {
    Write-Host ""
    $WorkerBin = Read-Host "Path to worker CLI binary (e.g. opencode, claude, C:\path\to\bin) [opencode]"
    if ([string]::IsNullOrWhiteSpace($WorkerBin)) { $WorkerBin = "opencode" }

    # Try to find node on PATH
    $NodeBin = "node"
    try {
        $found = (Get-Command node -ErrorAction Stop).Source
        if ($found) { $NodeBin = $found }
    } catch {}

    # Escape backslashes for JSON
    $ProjectDirJson = $ProjectDir -replace '\\', '\\'
    $WorkerBinJson  = $WorkerBin  -replace '\\', '\\'
    $NodeBinJson    = $NodeBin    -replace '\\', '\\'
    $TicketsDirJson = "$ProjectDirJson\\tickets"

    $json = @"
{
  "mcpServers": {
    "task-bridge": {
      "command": "$NodeBinJson",
      "args": ["mcp-task-bridge/index.js"],
      "env": {
        "TICKETS_DIR": "$TicketsDirJson",
        "PROJECT_DIR": "$ProjectDirJson",
        "OPENCODE_BIN": "$WorkerBinJson"
      }
    }
  }
}
"@
    Set-Content -Path ".mcp.json" -Value $json -Encoding UTF8
    Write-Host "Created .mcp.json"
} else {
    Write-Host ""
    Write-Host ".mcp.json already exists - skipping."
}

# Check for CLAUDE.md
if (-not (Test-Path "CLAUDE.md")) {
    if (Test-Path "CLAUDE.md.example") {
        Copy-Item "CLAUDE.md.example" "CLAUDE.md"
        Write-Host "Created CLAUDE.md from example template - customise it for your project."
    }
} else {
    Write-Host "CLAUDE.md already exists - skipping."
}

Write-Host ""
Write-Host "=== Setup complete ===" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:"
Write-Host "  1. Edit framework\manifest.md with your project details"
Write-Host "  2. Edit framework\architecture.md with your file structure"
Write-Host "  3. Customise CLAUDE.md for your project"
Write-Host "  4. Start a conversation with: 'Plan [your first feature]'"
