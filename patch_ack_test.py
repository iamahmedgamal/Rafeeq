import io

p = 'tests/playAckRetry.test.mjs'
s = io.open(p, encoding='utf-8').read()
old = """  assert.match(ack, /if \\(!cronSecret \\|\\| req\\.headers\\.authorization !== `Bearer \\$\\{cronSecret\\}`\\) return res\\.status\\(401\\)/)"""
new = """  // 23 Dec 2026: this used to pin the `!==` comparison, which is the defect the money path review found - the same
  // secret is compared in constant time by secretMatches everywhere else. The guarantee is the one asserted now.
  assert.match(ack, /if \\(!secretMatches\\(req\\.headers\\.authorization, cronSecret\\)\\) return res\\.status\\(401\\)/)
  assert.doesNotMatch(ack, /authorization !== `Bearer/, 'the secret is compared with !== again')"""
assert s.count(old) == 1, s.count(old)
io.open(p, 'w', encoding='utf-8').write(s.replace(old, new, 1))
print('ok')
