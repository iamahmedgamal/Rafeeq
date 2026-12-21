# English surface coverage

Run from the web checkout, with Node 22 and dependencies installed:

```sh
node scripts/english-surface-coverage.mjs ../native-widgets
node scripts/english-surface-coverage.mjs ../native-widgets --check
```

Output is grouped by surface and includes file and line references. Lookup coverage uses the English dictionary reached by each recognized display call. On the web that includes `trEn`'s fallback lookup. Android lookups use the corresponding `*Chrome` map; extra keys on either platform are not errors. The results count callsites, distinct lookup keys and missing keys separately. They do not claim coverage of every indirect lookup or of data shown from an external source.

The web JSX pass separates direct untranslated UI copy (`confirmed`), explicit Arabic-only branches and reviewed non-chrome or inactive material (`intentional`), and unreviewed sites (`review`). `english-raw-review.json` records the source and the reason for each decision. These are JSX locations, not whole sentences: a sentence split around a dynamic date can count as two locations. Android raw UI and indirect values are not covered by this pass.

Check exits 1 for a confirmed lookup or JSX defect, 2 when only review remains, and 0 when neither was found in the measured scope. A zero is not proof that all UI is translated. With no `--check`, the command prints a report without making translation status its exit code.

The original cross-surface tests are unchanged. Exact dictionary parity is not an English coverage criterion: native and web ship different screens. Also, a literal-key wiring test can flag Android enum labels even when their getters translate on every read. Keep those legacy results separate from the release coverage metric; they do not justify removing native translations or caching a translation in the startup language.
