#!/usr/bin/env bash
# Stop hook: blocks Claude from finishing a turn until `npm run build`
# and `npm run lint` both pass in the repo root.
set -uo pipefail
cd "$(dirname "$0")/../.." || exit 1

build_out=$(npm run build 2>&1)
build_code=$?
if [ "$build_code" -ne 0 ]; then
  reason=$(printf '%s' "$build_out" | tail -c 4000)
  jq -n --arg reason "npm run build failed (exit $build_code):
$reason" '{decision:"block", reason:$reason}'
  exit 0
fi

lint_out=$(npm run lint 2>&1)
lint_code=$?
if [ "$lint_code" -ne 0 ]; then
  reason=$(printf '%s' "$lint_out" | tail -c 4000)
  jq -n --arg reason "npm run lint failed (exit $lint_code):
$reason" '{decision:"block", reason:$reason}'
  exit 0
fi

echo '{}'
