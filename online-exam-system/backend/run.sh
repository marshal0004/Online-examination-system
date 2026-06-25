#!/usr/bin/env bash
# Start the Online Examination System backend on 0.0.0.0:8002 with auto-reload.
set -euo pipefail

# Resolve the directory of this script so it works from any CWD.
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

# Make sure the data dir exists (SQLite file lands here).
mkdir -p data

exec uvicorn app.main:app --host 0.0.0.0 --port 8002 --reload
