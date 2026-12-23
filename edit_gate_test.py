import io

p = 'tests/transportRefreshWorkflow20261220.test.mjs'
s = io.open(p, encoding='utf-8').read()
old = """  assert.match(workflow, /git merge-base --is-ancestor origin\\/main HEAD/, 'publishing does not check that main has not moved')"""
new = """  // 23 Dec 2026: this used to assert the ancestor gate, and the gate was the bug - main takes a commit every few
  // minutes, so "main moved" was true every night and the day's data never reached the site. The publish now rebases
  // onto main, re-runs the snapshot check on the rebased tree, and only then pushes; a conflict is the one stop.
  assert.doesNotMatch(workflow, /merge-base --is-ancestor/, 'the gate gives up whenever main has moved, which is every night')
  assert.match(workflow, /git rebase origin\\/main/, 'the publish does not rebase onto main')
  assert.match(workflow, /git rebase --abort/, 'a conflicted rebase is left in place instead of being aborted')"""
assert s.count(old) == 1, s.count(old)
io.open(p, 'w', encoding='utf-8').write(s.replace(old, new, 1))
print('ok')
