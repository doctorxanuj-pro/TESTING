#!/usr/bin/env bash
set -euo pipefail

# One-command runner for Linux/Mac
if [ ! -d .venv ]; then
  python3 -m venv .venv
fi

. .venv/bin/activate
python -m pip install --upgrade pip
pip install -r telegram_bot/requirements.txt

exec python -m telegram_bot

