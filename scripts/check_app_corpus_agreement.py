#!/usr/bin/env python3
"""Retired: this comparison was replaced by the brand table check.

Run `npm run brand:agreement` (scripts/check-brand-tables.mjs), which compares the app's brand
tables against docs/data/boycott-corpus-2026-12-06.json and is the check the build runs.

This file used to compare the app's bundled brand data against a merge list of corpus files. The
merge list named a 12-05 corpus while the app reads 12-06, so the script could pass while the app
was behind, and its only reader is itself. It is kept as a stub so anyone typing the old command
learns the new one instead of running a check that no longer means anything.
"""
import sys

print('check_app_corpus_agreement.py is retired: run `npm run brand:agreement` '
      '(scripts/check-brand-tables.mjs) against docs/data/boycott-corpus-2026-12-06.json')
sys.exit(1)
