#!/usr/bin/env bash
set -euo pipefail

# Persist relevant environment variables for crond jobs
{
  for var in S3_BUCKET AWS_REGION AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_SESSION_TOKEN EC2_INSTANCE_ID; do
    if [ -n "${!var:-}" ]; then
      printf 'export %s=%q\n' "$var" "${!var}"
    fi
  done
} > /app/.cron_env

# Start cron daemon in the background
crond -b -l 2

# Run the generator in the foreground
exec node /app/index.js
