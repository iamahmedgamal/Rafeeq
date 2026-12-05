# Build memory

Measured on the development box: 1982 MB of RAM, no swap.

The full-flavour build (no `VITE_PLAY_BUILD`) is the memory-heavy one. It transforms 2347 modules and emits about 253 assets. What it needs, and what happens when it does not get it:

| V8 old-space cap | Where it ran | Result |
| --- | --- | --- |
| default (951 MB) | inside `node --test` | "Reached heap limit Allocation failed" while transforming modules |
| 3072 MB | inside `node --test` | kernel kill, exit 137, while rendering chunks (46 s) |
| 1600 MB | inside `node --test` | kernel kill, exit 137 (whole test 164 s) |
| 1200 MB | inside `node --test` | kernel kill, exit 137 (whole test 376 s, 26 MB of RAM free at the worst moment) |
| 1600 MB | standalone, nothing else running | **built**: 253 assets, 2m 42s, peak about **1.36 GB RSS** |

So the build itself is fine and needs roughly 1.3-1.4 GB resident. Below about 1 GB V8 gives up; above it, on a box this small, the kernel kills the process when anything else is resident.

That is why the gate is two steps:

1. `node --test tests/playHealthStrip.test.mjs` - strip/privacy invariants, no build child, seconds.
2. `node scripts/gate-flavour-builds.mjs` - each flavour build in its own child process, one at a time, full flavour first with `--max-old-space-size=1600`, its exit code is the verdict.

`scripts/run_checks.sh` runs both and prints one verdict.

**Watch the peak.** 1.36 GB is heavy for a build runner. Any CI instance, Vercel build image or Play pipeline stage that builds the full flavour with less than about 1.5 GB available will die exactly the way this box did, with a kill that looks like a code failure. If that happens, give the runner more memory; do not shrink the heap, and do not put the build back inside the test process.
