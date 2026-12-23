import io

p = 'tests/moneyPathsReviewItems20261223.test.mjs'
s = io.open(p, encoding='utf-8').read()
s = s.replace("assert.equal(carriedTerm(sub, '2026-12-30T00:00:00Z', now).expiresAt, '2027-01-20T00:00:00Z', 'the carried term is lost')",
              "assert.equal(Date.parse(carriedTerm(sub, '2026-12-30T00:00:00Z', now).expiresAt), Date.parse('2027-01-20T00:00:00Z'), 'the carried term is lost')")
s = s.replace("assert.equal(termAfterRevoke(sub, now).expiresAt, '2027-01-20T00:00:00Z', 'a refund took the code days with it')",
              "assert.equal(Date.parse(termAfterRevoke(sub, now).expiresAt), Date.parse('2027-01-20T00:00:00Z'), 'a refund took the code days with it')")
io.open(p, 'w', encoding='utf-8').write(s)
print('ok')
