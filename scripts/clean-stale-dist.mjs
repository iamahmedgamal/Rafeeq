// A dist/ tree in the working copy is whatever the last build happened to leave there, and a test that compares it
// to today's source is comparing against a guess. Two tests went red on 2026-12-17 for exactly that: a gitignored
// dist-site/ and dist-dashboard/ that predated the edit under test. `npm test` clears them first, so a green run
// means the source is green, and a build comparison only happens when someone has just built.
import { existsSync, rmSync } from 'node:fs'

const stale = ['dist', 'dist-site', 'dist-dashboard'].filter(dir => existsSync(dir))
for (const dir of stale) rmSync(dir, { recursive: true, force: true })
if (stale.length) console.log(`cleaned stale build output: ${stale.join(', ')}`)
