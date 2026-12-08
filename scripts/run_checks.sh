#!/usr/bin/env bash
# All Rafeeq invariants in one command. Any failure stops the batch.
# usage: ./run_checks.sh FILE [FILE ...]
set -u
files=("$@")
if [ ${#files[@]} -eq 0 ]; then echo "usage: $0 FILE [FILE ...]"; exit 2; fi
dir="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$dir/.." && pwd)"
fail=0
run() {
  name="$1"; shift
  out=$("$@" 2>&1); rc=$?
  printf '%s\n' "$out" | tail -6
  if [ $rc -ne 0 ]; then echo ">>> FAILED: $name"; fail=1; fi
  echo
}
# Gate step 1 and step 2, in that order. Neither can be skipped: step 2 is the flavour builds, run as their
# own processes so the full-flavour build gets the box's memory to itself (see docs/BUILD-MEMORY.md).
run "gate step 1: strip and privacy invariants" bash -c "cd '$root' && node --test tests/playHealthStrip.test.mjs"
run "gate step 2: flavour builds"                bash -c "cd '$root' && node scripts/gate-flavour-builds.mjs"
run "row shape"        python3 "$dir/check_row_shape.py" "${files[@]}"
run "tier polarity"    python3 "$dir/check_tier_polarity.py" "${files[@]}"
run "owner consistency" python3 "$dir/check_owner_consistency.py" "${files[@]}"
run "duplicate verdict" python3 "$dir/dup_brand_verdict.py" "${files[@]}"
if [ $fail -eq 0 ]; then echo "ALL CHECKS PASS"; else echo "BATCH FAILS"; fi
exit $fail
