#!/usr/bin/env bash
set -e
cd -- "$(dirname -- "$0")"

if [[ "$(node -v)" != v22.* ]]; then
    echo 'Setup requires Node.js 22.x.' >&2
    exit 1
fi

# Each package owns a lockfile. A failed install must stop setup before env creation.
for package in @types api web; do
    (cd -- "$package" && npm ci)
done

# Preserve configured endpoints and leave database credentials to the operator.
if [[ ! -f web/.env ]]; then
    printf '%s\n' 'VITE_API_URL=http://localhost:8080' > web/.env
fi
if [[ ! -f api/.env ]]; then
    echo 'Create api/.env before initializing the database.' >&2
fi
echo 'Setup complete!'
