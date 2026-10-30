#!/usr/bin/env bash
# Footprint benchmark: ./bench.sh [seconds=30] [port=8799]
# Starts a separate instance (IDLE_MIN huge so it never exits) and reports RSS and CPU in three states:
#   1. no page open   2. one SSE client attached (a tab open)   3. SSE client + /api/data polled (heavy path)
set -u
SECS=${1:-30}; PORT=${2:-8799}
DIR="$(dirname "$(realpath "$0")")"
IDLE_MIN=99999 bun "$DIR/server.ts" "$PORT" >/dev/null 2>&1 &
PID=$!
trap 'kill $PID 2>/dev/null; kill $SSE 2>/dev/null' EXIT
sleep 8
HZ=$(getconf CLK_TCK)
ticks() { awk '{print $14+$15}' /proc/$PID/stat; }
rss()   { awk '/VmRSS/{printf "%.1f", $2/1024}' /proc/$PID/status; }
measure() {
  local t0 t1; t0=$(ticks); sleep "$SECS"; t1=$(ticks)
  awk -v n="$1" -v r="$(rss)" -v a="$t0" -v b="$t1" -v hz="$HZ" -v s="$SECS" 'BEGIN{printf "%-30s RSS %6s MB   CPU %5.2f %%\n", n, r, (b-a)/hz/s*100}'
}
measure "no page open"
curl -sN -H 'x-wd: 1' "http://127.0.0.1:$PORT/api/stream" >/dev/null &
SSE=$!
sleep 2
measure "SSE client attached"
curl -s -H 'x-wd: 1' "http://127.0.0.1:$PORT/api/data" -o /dev/null
curl -s -H 'x-wd: 1' "http://127.0.0.1:$PORT/api/claude" -o /dev/null
measure "after /api/data + /api/claude"
