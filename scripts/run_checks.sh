#!/usr/bin/env bash
# All Rafeeq invariants in one command. Any failure stops the batch.
# usage: ./run_checks.sh FILE [FILE ...]
set -u
files=("$@")
if [ ${#files[@]} -eq 0 ]; then echo "usage: $0 FILE [FILE ...]"; exit 2; fi
dir="$(cd "$(dirname "$0")" && pwd)"
fail=0
run() {
  name="$1"; shift
  out=$("$@" 2>&1); rc=$?
  printf '%s\n' "$out" | tail -6
  if [ $rc -ne 0 ]; then echo ">>> FAILED: $name"; fail=1; fi
  echo
}
run "row shape"        python3 "$dir/check_row_shape.py" "${files[@]}"
run "tier polarity"    python3 "$dir/check_tier_polarity.py" "${files[@]}"
run "owner consistency" python3 "$dir/check_owner_consistency.py" "${files[@]}"
run "duplicate verdict" python3 "$dir/dup_brand_verdict.py" "${files[@]}"
if [ $fail -eq 0 ]; then echo "ALL CHECKS PASS"; else echo "BATCH FAILS"; fi
exit $fail
