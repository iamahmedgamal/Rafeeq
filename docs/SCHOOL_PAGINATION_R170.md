# School directory pagination, post311 local continuation

24 November2026. Preserves311/r169immutable baseline. No production reads, deployment, CI, new data extraction, role/policy changes or paid use.

Replaces the hard first400 administrative-school cutoff with explicit100-record server pages. Each page orders by name and document ID, carries the last displayed document as cursor, and uses one-record lookahead. Duplicate identities are replaced rather than appended twice if a record moves between pages. Search/filters/GPS still operate on loaded merged data only; the UI says so and distinguishes administrative loaded-record count from deduplicated directory school count. This is a live paginated read, not a catalog-wide consistent snapshot; concurrent renames may change later pages, and refresh restarts the read.

Failed appends retain prior data and cursor, show a specific retry action, and never auto-retry. Manual refresh replaces loaded administrative pages on success, retains prior data on failure. Timeout and unmount epochs ignore old results. Existing bulk cache/provenance/empty-source behavior remains.

Actual component with Auth/Firestore emulators seeded505 fictional records, including duplicate names: six pages reach505, failure after200 retains data/cursor, retry reaches300, tail beyond400 becomes searchable, no last-page load button, refresh resets100.390light/320dark actual pixels inspected, responsive status and search controls readable. Directory identity merge intentionally combines same-name/same-area entries;505 administrative records are not claimed as505 distinct schools.

890 regular tests, lint and emulator-enabled local web build pass. No new native build or public readiness claim. B1/B2/A9 remain partial; this closes one missing customer access operation, not school data completeness. Original311source and binary stay untouched.
