#!/usr/bin/env bash
set -e
cd -- "$(dirname -- "$0")"

# Keep both logs in this terminal and stop the sibling when either server exits.
exec npx concurrently --kill-others --names "API,WEB" -c "bgBlue.bold,bgMagenta.bold" \
    "npm --prefix api run dev" \
    "npm --prefix web run dev"
