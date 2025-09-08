# PowerShell one-command runner for the Telegram bot
# Usage: Right-click -> Run with PowerShell, or execute: ./telegram_bot/run.ps1

$ErrorActionPreference = "Stop"

# Ensure Python is available
if (-not (Get-Command python -ErrorAction SilentlyContinue)) {
  Write-Error "Python not found. Please install Python 3.10+ and re-run."
}

# Create venv if not exists
if (-not (Test-Path ".venv")) {
  python -m venv .venv
}

# Upgrade pip and install deps
& .\.venv\Scripts\python -m pip install --upgrade pip
& .\.venv\Scripts\pip install -r telegram_bot/requirements.txt

# Run the bot
& .\.venv\Scripts\python -m telegram_bot

