// 28 Dec 2026: Google's Data deletion requirement names three things the page itself must carry, in its own words -
// "prominently feature the steps that users should take to request that their account is deleted", "specify the types
// of data that are deleted or kept", and "any additional retention period". The page had the first two and said the
// third only inside a sentence about the kept records («مفيش عندنا تاريخ حذف تلقائي ليها»), which is an answer to a
// reader and not a retention period a reviewer can point at. So each page now names it.
//
// This test reads the three served files, not the app: the page is what Google opens.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const pages = {
  'public/delete-account.html': { retention: /مدة الاحتفاظ/, days: /7 أيام/, steps: /طلب حذف|ابعت الطلب/, kept: /إيه اللي بيفضل/, deleted: /إيه اللي بيتمسح/ },
  'public/delete-account-play.html': { retention: /مدة الاحتفاظ/, days: /7 أيام/, steps: /طلب حذف|ابعت الطلب/, kept: /إيه اللي بيفضل/, deleted: /إيه اللي بيتمسح/ },
  'public/en/delete-account.html': { retention: /Retention period/, days: /7 days/, steps: /Request deletion/, kept: /What stays/, deleted: /What gets deleted/ },
}

for (const [file, want] of Object.entries(pages)) {
  test(`${file}: the three things Google's requirement names are on the page`, () => {
    const html = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
    assert.match(html, want.steps, 'the steps to request deletion')
    assert.match(html, want.deleted, 'the types of data that are deleted')
    assert.match(html, want.kept, 'the types of data that are kept')
    assert.match(html, want.retention, 'the retention period, named as one')
    assert.match(html, want.days, 'the page still says the real delay: 7 days')
  })
}

test('the retention line says there is no expiry, and that the records go on request', () => {
  const ar = readFileSync(new URL('../public/delete-account.html', import.meta.url), 'utf8')
  const line = ar.slice(ar.indexOf('مدة الاحتفاظ'), ar.indexOf('مدة الاحتفاظ') + 400)
  assert.match(line, /مالهاش تاريخ انتهاء/)
  assert.match(line, /لحد ما تطلب شيلها/)
})
