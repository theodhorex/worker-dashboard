#!/usr/bin/env bash
# Jalankan dasbor worker: ./run.sh [port]  -> http://127.0.0.1:8765
exec bun "$(dirname "$(realpath "$0")")/server.ts" "${1:-8765}"
