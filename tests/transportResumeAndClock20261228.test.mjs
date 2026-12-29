import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

// 28 Dec 2026, main: the clock went red at 08:50Z saying 2026-12-29 was not published while that day's read had
// started at 08:31Z and was checkpointing every sixteen minutes. "حمرا تبقى بس لما مفيش قراءة شغالة واليوم مش منشور."
test('the clock is red only when nothing is reading', () => {
  const clock = read('.github/workflows/transport-clock.yml')
  // The rule moved into scripts/clockBusy.mjs on 29 Dec 2026, when a run listed as in flight two hours after it had
  // finished skipped the owed day: the step now hands the script the run list and the checkpoint age, and the script
  // answers. What the test is about is unchanged - a read alive between checkpoints is still seen, still with a
  // thirty-minute window, and a late day with a read in flight is still said out loud instead of going red.
  assert.match(clock, /node scripts\/clockBusy\.mjs --daily /, 'the busy step does not decide whether a read is under way')
  assert.match(clock, /commits\/transport-data/, 'a read alive between checkpoints cannot be seen')
  const busy = read('scripts/clockBusy.mjs')
  assert.match(busy, /CHECKPOINT_ALIVE_MINUTES = 30/, 'the checkpoint age has no threshold')
  assert.match(clock, /steps\.decide\.outputs\.late == 'true' && steps\.busy\.outputs\.reading != '1'/, 'the red step still fires while a read is running')
  assert.match(clock, /Say a read is still running/, 'a late day with a read in flight is silent instead of saying so')
})

// 28 Dec 2026, main: "السقف بيقتل القراءة في نصها ... خلي الرن اللي بعده يكمّل من آخر checkpoint (مش يعيد من الأول)".
test('a read cut at the ceiling is resumed from its checkpoint, not restarted', () => {
  const daily = read('.github/workflows/transport-daily.yml')
  assert.match(daily, /Resume from the last checkpoint/, 'there is no resume step')
  assert.match(daily, /git fetch -q origin transport-data/, 'the checkpoint branch is not fetched')
  assert.match(daily, /git checkout origin\/transport-data -- public\/data/, 'the checkpoint files are not restored')
  // Only a day that is unfinished and is the day this run is for: a complete set or another day is left alone.
  assert.match(daily, /set\.complete === true/, 'a finished day would be resumed')
  assert.match(daily, /if \(!set\.readStartedAt\)/, 'a day that was never started would be resumed')
  // The fetcher already skips what the index says it finished, which is what makes the restore a resume.
  const fetch = read('scripts/transport-fetch.mjs')
  assert.match(fetch, /sourcesAlreadyRead\(webIndex, args\.date\)/, 'the fetcher no longer skips sources it already read')
})

// 28 Dec 2026, main: "وازي جوه حدود كل مشغّل ... ابدأ بـ٢ في نفس الوقت وراقب ٤٢٩: أول ٤٢٩ ⇒ رجّع لتسلسلي فورًا.
// ٤٢٩ على مشغّل مايوقفش باقي المشغّلين."
test('the bus walk runs two pairs at a time and drops to one on a refusal', () => {
  const fetch = read('scripts/transport-fetch.mjs')
  assert.match(fetch, /GOBUS_CONCURRENCY \|\| 2/, 'the walk is not two-wide by default')
  assert.match(fetch, /Promise\.all\(slice\.map/, 'the pairs are still asked one at a time')
  assert.match(fetch, /r\.status === 429/, 'a rate-limit answer is not recognised')
  assert.match(fetch, /width = 1/, 'a refusal does not drop the walk back to one at a time')
  assert.match(fetch, /PACE_MS/, 'the pace between requests was dropped')
  // A refusal is one operator's answer: the loop records it and carries on with the next operator.
  assert.match(fetch, /stopped = \{ source: key, error: String\(err\.message \|\| err\) \};\s*\n\s*continue;/, 'a refusal still ends the run for every operator')
})
