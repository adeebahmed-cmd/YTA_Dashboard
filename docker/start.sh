#!/bin/sh
set -eu

uvicorn main:app --host 127.0.0.1 --port 8010 --app-dir backend &
backend_pid="$!"

cleanup() {
  kill "$backend_pid" 2>/dev/null || true
}
trap cleanup INT TERM EXIT

npm run start -- --hostname 0.0.0.0 --port 3000
