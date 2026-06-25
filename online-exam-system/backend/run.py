#!/usr/bin/env python3
"""Entry point for running the Online Examination System backend with uvicorn.

Usage:
    python run.py
"""
from __future__ import annotations

import os
import sys
from pathlib import Path

# Ensure the backend root is on sys.path so `import app.main` works
# regardless of where the script is invoked from.
BACKEND_ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(BACKEND_ROOT))

# Make sure the data dir exists.
(BACKEND_ROOT / "data").mkdir(parents=True, exist_ok=True)

import uvicorn  # noqa: E402

HOST = os.environ.get("EXAM_HOST", os.environ.get("HOST", "0.0.0.0"))
PORT = int(os.environ.get("EXAM_PORT", os.environ.get("PORT", "8002")))

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host=HOST,
        port=PORT,
        reload=False,
        log_level="info",
    )
