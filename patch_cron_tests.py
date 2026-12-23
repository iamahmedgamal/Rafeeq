import io

# The daily workflow no longer runs on a clock: the scheduler delivered its 00:30 UTC run at 06:24 UTC on 23 December.
p = 'tests/transportDailyCron20261222.test.mjs'
s = io.open(p, encoding='utf-8').read()
old = """test('the night job runs on a clock, and only on that clock or by hand', () => {
  assert.match(daily, /^on:\\n  schedule:/m)
  assert.match(daily, /cron: '30 0 \\* \\* \\*'/, 'the clock is 00:30 UTC, before the Cairo morning')
  assert.match(daily, /workflow_dispatch:/, 'a person cannot start it when the clock is late')
  assert.doesNotMatch(daily, /^\\s{2}(push|pull_request|release):/m, 'it also fires on an event nobody asked for')
})"""
new = """test('the night job runs by hand, on time, and not on a clock this repo cannot keep', () => {
  // 23 Dec 2026: the schedule that this test used to require delivered its 00:30 UTC run at 06:24 UTC - five hours and
  // fifty-four minutes late - so the day's data landed around 10:00 Cairo, after people had opened the app. The
  // dispatch is now made on time from outside (a wake at 00:35Z that calls this workflow), and a delayed schedule would
  // only add a second run for the same night. So: dispatch only, and no other trigger.
  assert.doesNotMatch(daily, /^\\s{2}schedule:/m, 'a schedule is back on a workflow this repo dispatches on time')
  assert.match(daily, /workflow_dispatch:/, 'nothing can start it')
  assert.doesNotMatch(daily, /^\\s{2}(push|pull_request|release):/m, 'it also fires on an event nobody asked for')
})"""
assert s.count(old) == 1, s.count(old)
io.open(p, 'w', encoding='utf-8').write(s.replace(old, new, 1))

# The open-day workflow: same reason, same shape.
p = 'tests/transportOpenDay20261223.test.mjs'
s = io.open(p, encoding='utf-8').read()
old2 = """  // 00:01 in Cairo is 22:01 UTC, so the cron fires the evening before in UTC terms.
  assert.match(wf, /cron: '1 22 \\* \\* \\*'/)"""
new2 = """  // 23 Dec 2026: this used to require the 22:01 UTC cron. The repo's scheduler delivers hours late, and the dispatch is
  // now made from outside at 22:35Z, so the cron is gone on purpose: a late run would race the on-time one.
  assert.doesNotMatch(wf, /^\\s{2}schedule:/m, 'a schedule is back on a workflow that is dispatched on time')
  assert.match(wf, /workflow_dispatch:/, 'nothing can start it')"""
assert s.count(old2) == 1, s.count(old2)
io.open(p, 'w', encoding='utf-8').write(s.replace(old2, new2, 1))
print('patched')
