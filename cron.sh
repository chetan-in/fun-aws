#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Load environment variables if .cron_env or .env exists
if [ -f ".cron_env" ]; then
  source ".cron_env"
fi

if [ -f ".env" ]; then
  set -a
  source ".env"
  set +a
fi

node "$SCRIPT_DIR/uploadToS3.js"
