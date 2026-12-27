import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'

// Ahmed, 22 Dec 2026 (Telegram voice 217638824, 13:47): every train and bus read has to happen by itself - «ما فيش حاجه
// اسمها تحصل مانوال» - and GitHub may be used for it. This is the first scheduled trigger in the repository, so the
// rules around it are written down here rather than in a comment: it reads and commits data, it never builds the app
// and never deploys the site, and it is one job with one shared concurrency group.
const read = rel => readFileSync(new URL('../' + rel, import.meta.url), 'utf8')
const daily = read('.github/workflows/transport-daily.yml')
const steps = daily.split('\n').filter(line => !line.trim().startsWith('#')).join('\n')

test('the night job runs by dispatch, and keeps a belt behind it', () => {
  // 23 Dec 2026: the schedule this test used to require delivered its 00:30 UTC run at 06:24 UTC - five hours and
  // fifty-four minutes late - so the day's data landed around 10:00 Cairo, after people had opened the app. The
  // dispatch is made on time from outside (wakes at 22:35Z and 03:30Z that call this workflow), and for a year that
  // was the only trigger: a schedule would have added a second run for the same night.
  //
  // 27 Dec 2026 (Ahmed, through main): the app has to work without us. A schedule is back, deliberately, as a belt
  // behind the dispatches rather than as the clock: it fires at 04:45Z, after the 03:30Z dispatch would have finished,
  // and a night that was already dispatched cannot be read twice because the read skips a day the index already holds
  // unless it is forced. What this test still forbids is a trigger nobody asked for.
  // 27 Dec 2026 (Ahmed, through main): the belt is PAUSED, not gone. Every Go Bus pair answered HTTP 500 from 13:13Z
  // at 400ms and at 3000ms alike, and the belt fires at 04:45Z - before the 06:00Z probe that measures whether the
  // block lifted - so it would have spent the whole network against a closed door. The pause is therefore allowed only
  // in the shape it was taken: the schedule commented out, dated, with the reason and the condition to restore it. An
  // unexplained missing schedule still fails this test.
  const paused = /^\s*#\s*schedule:/m.test(daily)
  if (paused) {
    assert.match(daily, /# PAUSED 27 Dec 2026/, 'the belt is paused with no date on it')
    assert.match(daily, /#\s*-\s*cron: '45 4 \* \* \*'/, 'the paused belt no longer names the cron it will restore')
    assert.match(daily, /probe/i, 'the paused belt does not say what it is waiting for')
  } else {
    assert.match(daily, /^\s{2}schedule:/m, 'the belt behind the dispatch is gone')
    assert.match(daily, /cron: '45 4 \* \* \*'/, 'the belt does not fire after the dispatch window')
  }
  assert.match(daily, /workflow_dispatch:/, 'nothing can start it by hand')
  assert.doesNotMatch(daily, /^\s{2}(push|pull_request|release):/m, 'it also fires on an event nobody asked for')
})

test('it carries data and stops: no app build, no deploy', () => {
  assert.doesNotMatch(steps, /android|apk|gradle|build:apk/i, 'it pulls in an app build')
  assert.doesNotMatch(steps, /wrangler|pages deploy|cloudflare|vercel deploy|netlify deploy|gh (pages|workflow run)/i, 'it deploys by itself')
  assert.match(daily, /permissions:\n  contents: write/, 'it cannot commit without contents: write')
})

test('one run at a time, sharing the group with the manual run', () => {
  assert.match(daily, /concurrency:\n  group: transport-refresh/)
  assert.match(read('.github/workflows/transport-refresh.yml'), /group: transport-refresh/, 'the manual run can collide with the night run')
})

test('the merge script the job calls exists and refuses a thin day', () => {
  assert.ok(existsSync(new URL('../scripts/merge-train-set.mjs', import.meta.url)))
  const merge = read('scripts/merge-train-set.mjs')
  assert.match(merge, /check-transport-snapshot|complete/, 'it merges a day without checking it is whole')
})
