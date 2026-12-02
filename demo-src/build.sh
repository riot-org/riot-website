#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
export NODE_OPTIONS="${NODE_OPTIONS:---max-old-space-size=4096}"

/Users/caiwu/code/Riot/node_modules/.bin/vite build \
  --config "$DIR/vite.demo.config.mjs"
