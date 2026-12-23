#!/bin/sh
set -e

if [ ! -f node_modules/.modules.yaml ]; then
    pnpm install --frozen-lockfile
fi

exec "$@"