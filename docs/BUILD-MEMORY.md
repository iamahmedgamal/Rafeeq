# Build memory

Measured on the development box: 1982 MB of RAM, no swap.

## Status: step two FAILS ON THIS BOX

The full-flavour build cannot be relied on here. It peaks around 1.36 GB, this box has 1982 MB and no swap, and the result depends on how much of that the page cache is holding at the moment. The same command has completed in 2m 42s and has also been killed by the kernel, with no change to the code. **On a machine with no swap, a build that peaks at 1.36 GB against 1982 MB will pass or fail depending on the page cache, so its result is not reproducible and cannot be a gate.** Run step two on a runner with at least about 2 GB of free RAM; a kill there is the runner, not the code.

A killed build prints `FAILS ON THIS BOX` in the gate output and still exits non-zero. Do not read it as a defect and do not shrink the heap below a value that completes the build: below about 1 GB V8 dies on its own heap limit, above it the kernel kills the process.

## What was measured

| V8 old-space cap | Where it ran | Result |
| --- | --- | --- |
| default (951 MB) | inside `node --test` | "Reached heap limit Allocation failed" while transforming modules |
| 3072 MB | inside `node --test` | kernel kill, exit 137, while rendering chunks (46 s) |
| 1600 MB | inside `node --test` | kernel kill, exit 137 (whole test 164 s) |
| 1200 MB | inside `node --test` | kernel kill, exit 137 (whole test 376 s, 26 MB of RAM free at the worst moment) |
| 1600 MB | standalone, idle box | built: 253 assets, 2m 42s, peak about **1.36 GB RSS** |
| 1600 MB | standalone, after other builds | built in 16 s, then the following play build was killed |

## Why it needs that much

It is the data, not the dependency graph. `src/` holds 31 MB, and `src/data/` alone is 27 MB of source that the build parses and transforms:

- `src/data/transportPrices/` - 17 MB across 116 JSON files, the single largest block (63% of the data weight).
- `src/data/officesDirectory.js` - 3.3 MB.
- `src/data/schoolsEgyptSchoolsInfo.js` - 1.8 MB.
- `src/data/productsOpenFoodFacts.json` - 1.4 MB.

46 files over 100 KB account for 24.6 MB of that 27 MB. The four biggest are dynamically imported, so they do not bloat the entry bundle, but rollup still parses every one of them and holds their source and ASTs while it renders chunks. That is the peak. Splitting the transport price corpus out of the build graph (loaded at runtime instead of bundled) would cut both the peak and the bundle, and is the fix worth doing; it is not done yet.

## The gate is two steps

1. `node --test tests/playHealthStrip.test.mjs` - strip/privacy invariants, no build child, seconds.
2. `node scripts/gate-flavour-builds.mjs` - each flavour build in its own child process, one at a time, full flavour first with `--max-old-space-size=1600`; its exit code is the verdict.

`scripts/run_checks.sh` runs both, then the corpus checks, and prints one verdict.

**Watch the peak in CI.** 1.36 GB is heavy for a build runner. Any CI instance, Vercel build image or Play pipeline stage with less than about 2 GB free will die the way this box does, and it will look like a code failure. If that happens, give the runner more memory; do not shrink the heap, and do not put the build back inside the test process.
