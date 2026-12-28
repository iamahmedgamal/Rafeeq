// The daily transport refresh: it exists, it is scheduled, it carries data only, and it never publishes.
//
// Ahmed, 20 Dec 2026: the transport prices were a day old on the live site and nothing was scheduled to refresh them.
// The job must read, rebuild the chunks and the index in one pass, check coverage and row counts, commit - and stop.
// A commit to main builds the site, which is publishing; so the job writes to a branch and a person moves it.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'

const read = rel => readFileSync(new URL('../' + rel, import.meta.url), 'utf8')

test('the manual refresh stays manual, and points at the clock that runs the night', () => {
  // This assertion has moved twice, and the second move is the one that counts. On 20 Dec 2026 it forbade a trigger
  // here on the strength of Ahmed's 6 December words about builds on GitHub. On 22 Dec 2026 he ruled the other way by
  // voice (Telegram, message 217638824, 13:47): «كل القطارات والباصات وكل حاجه تبقى اوتوماتيك … وجيت هب اعمل عليه اللي
  // انت عايزه». The clock lives in transport-daily.yml, one file with one job, and this file stays the run a person
  // starts and watches. What this test still holds is that the two are not mixed: no schedule in the manual file.
  const workflow = read('.github/workflows/transport-refresh.yml')
  assert.doesNotMatch(workflow, /^\s{2}schedule:/m, 'the manual job grew its own schedule; the clock belongs in transport-daily.yml')
  assert.doesNotMatch(workflow, /cron:/, 'a cron expression belongs in transport-daily.yml, not here')
  assert.match(workflow, /workflow_dispatch:/, 'it cannot be run by hand')
  assert.match(workflow, /transport-daily\.yml/, 'it does not say where the clock lives')
  assert.match(workflow, /contents: write/, 'it cannot commit without contents: write')
})

test('the refresh job carries data only, and publishes to main only behind the check', () => {
  // This assertion changed on 22 December 2026, deliberately, and it is the one place the rule moved: on 20 December
  // the job was forbidden from touching main at all, and the day it read reached the site only when a person moved it.
  // By the morning of 22 December the live index still carried 21 December, so the publish step is now part of the
  // job - but only as the last step, only when every earlier step exited 0 (the check is one of them), and only
  // forward: main moved by a person during the run stops the publish and leaves the snapshot on transport-data.
  const workflow = read('.github/workflows/transport-refresh.yml')
  // The rules are about what the job runs, not about what its comments say, so the comments are stripped first.
  const steps = workflow.split('\n').filter(line => !line.trim().startsWith('#')).join('\n')
  assert.doesNotMatch(steps, /android|apk|gradle/i, 'the job pulls in an app build')
  assert.match(workflow, /refs\/heads\/transport-data/, 'the commit does not name the transport-data branch')
  // A deploy COMMAND, not the English word: the publish step's own notice says «the site deploys from there», which is a
  // sentence about what happens next, not a second deploy path. The job pushes to main and stops; the site's build on
  // push is the only thing that deploys.
  assert.doesNotMatch(steps, /wrangler|pages deploy|cloudflare|vercel deploy|netlify deploy|gh (pages|workflow run)/i, 'the job deploys by itself')
  // Publishing exists, and it is gated: the publish step runs only on the commit step's own output, refuses when main
  // has moved under it, and never forces.
  assert.match(workflow, /if: steps\.snapshot\.outputs\.changed == 'true'/, 'the publish step is not tied to a real change')
  // 23 Dec 2026: this used to assert the ancestor gate, and the gate was the bug - main takes a commit every few
  // minutes, so "main moved" was true every night and the day's data never reached the site. The publish now rebases
  // onto main, re-runs the snapshot check on the rebased tree, and only then pushes; a conflict is the one stop.
  assert.doesNotMatch(workflow, /merge-base --is-ancestor/, 'the gate gives up whenever main has moved, which is every night')
  // 27 Dec 2026: this asserted a rebase of the snapshot's commits onto main, and that rebase is what killed the 28 Dec
  // publish - it conflicted on public/data/transport-prices.index.json, a generated file main had regenerated under the
  // run (ab7b317c), and the day was lost after a 94-minute read. A generated file conflicts on bytes, not on facts, so
  // the publish now puts the tree this run read on top of current main as one commit, regenerates the derived files on
  // that tree, and refuses to drop a day main already serves. The substance this test has always held is unchanged:
  // the publish is gated, it re-checks the tree it is about to push, and it never forces.
  assert.match(workflow, /git reset --soft origin\/main/, 'the publish does not put the snapshot on top of current main')
  assert.match(workflow, /gen-transport-set-dates\.mjs/, 'the publish does not regenerate the derived day list it pushes')
  assert.match(workflow, /which main publishes today/, 'the publish does not refuse to drop a day main already serves')
  const publishStep = workflow.slice(workflow.indexOf('- name: Publish to main'))
  assert.ok(publishStep.length > 0, 'there is no publish step')
  assert.match(publishStep, /git push origin HEAD:main/, 'the publish step does not push to main')
  assert.doesNotMatch(publishStep, /--force/, 'the publish step can force main')
  // The check is still before the commit, and the commit before the publish.
  assert.ok(workflow.indexOf('check-transport-snapshot') < workflow.indexOf('transport-data'), 'the check runs after the commit')
  assert.ok(workflow.indexOf('refs/heads/transport-data') < workflow.indexOf('Publish to main'), 'the publish runs before the snapshot branch')
})

test('the snapshot check refuses a read that came back smaller', () => {
  const script = read('scripts/check-transport-snapshot.mjs')
  assert.match(script, /--against/, 'no floor to compare against')
  assert.match(script, /partial, not a cheaper day/, 'the shrinkage failure has no reason attached')
  // The coverage rule from src/data/transportPrices/README.md: an origin in a chunk and not in the index is unreachable.
  assert.match(script, /can never be picked/)
  // The header and the day the section opens on are the same day. It used to have to name the WIDEST set; on
  // 25 Dec 2026 that made the bus header say 26 December while the trains section and the app opened on the 25th, so
  // main ruled one function decides the day for both and the check now compares the two instead of measuring width
  // (main, 25 Dec 2026: "دالة واحدة تقرر اليوم للاتنين"). The assertion follows the rule.
  assert.match(script, /while the bus section opens on/, 'the header and the open day are not compared')
  assert.doesNotMatch(script, /headerTotal\} rows/, 'the widest-set rule is still in the check')
})

test('the refresh script refuses to invent a read when there is no fetcher', () => {
  const script = read('scripts/refresh-transport-prices.mjs')
  assert.match(script, /transport-fetch\.mjs/, 'the fetcher it needs is not named')
  assert.match(script, /process\.exit\(2\)/, 'a missing fetcher does not fail the run')
  assert.ok(existsSync(new URL('../scripts/check-transport-snapshot.mjs', import.meta.url)))
})

test('a blocked source stops that source, and the run still reads the rest', () => {
  // Ahmed, 20 Dec 2026: the first 429/403 stops the run on the spot, what was read is kept as a partial set, and the
  // job fails rather than reporting a day it read half of. Losing a source is bad; getting the reader blocked is worse.
  //
  // Changed by main on 28 Dec 2026: "٤٢٩ على مشغّل مايوقفش باقي المشغّلين" - a refusal is one operator's answer, not
  // the run's. What it read stays, the remaining operators are still asked, the trains are still read, and the run
  // still ends red so the refusal is visible. The assertions below follow the newer rule; the substance of the old one
  // (a refusal is never retried, and the job never reports success for a half-read day) is kept.
  const workflow = read('.github/workflows/transport-refresh.yml')
  const script = read('scripts/transport-fetch.mjs')
  // The pace is a knob with a floor, not a hardcoded 250: the pairs are another company's server.
  assert.match(workflow, /pace:/, 'the workflow cannot set the pace')
  assert.match(workflow, /--pace "\$\{RUN_PACE:-400\}"/, 'the run does not pass the pace it was given')
  assert.match(script, /let stopped = null/, 'a refusal has nowhere to be recorded')
  // The refusal is recorded and the loop moves on: no `break`, and the trains are no longer skipped because a bus
  // source was refused (main, 28 Dec 2026).
  assert.match(script, /stopped = \{ source: key, error: String\(err\.message \|\| err\) \};\s*\n\s*continue;/, 'a refusal still ends the whole run')
  assert.doesNotMatch(script, /the trains were not read/, 'the trains are still skipped when a bus source is refused')
  assert.match(script, /if \(stopped\) process\.exitCode = 1/, 'a stopped run reports success')
  // A real zero from the source is a fact about the seat, not a missing number.
  assert.match(script, /A real 0 from the source stays 0/, 'the zero rule is not written down beside the code')
})

test('the daily job reads the buses only, and says so in the log', () => {
  // Ahmed, 20 Dec 2026: run 50558026410 spent 70+ minutes reading ENR while meta.sets.trainsByDate existed, so
  // writeWebShape refused every train row it produced - a run that sits reading something it throws away is worse
  // than one that does not read it. The trains have their own path; the daily job is the buses.
  const script = read('scripts/refresh-transport-prices.mjs')
  assert.match(script, /if \(flag\('trains'\)\) args\.push\('--trains'\)/, 'the daily job still reads the trains by default')
  assert.doesNotMatch(script, /'--pace', arg\('pace', '250'\), '--trains'\]/, 'the trains are still in the default read')
  assert.match(script, /القطارات بتتقرأ من مسار منفصل/, 'the log does not say where the trains come from')
})
