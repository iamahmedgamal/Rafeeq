// Two small things the 7 December site review left behind, both in hand-written pages (no generator writes them:
// scripts/gen-privacy-head.mjs only touches the head and says the body is edited by hand).
//
// 1. The privacy policy printed its update date in Arabic-Indic digits («تاريخ التحديث: ٢٠ ديسمبر ٢٠٢٦») while the
//    terms and the deletion page printed 18/14 in Latin. The app's rule is Latin digits everywhere except the Quran,
//    and a date is not the Quran.
// 2. The install page's footer must carry the same five links as every other page, «حذف الحساب» included: an account
//    page you cannot reach from the page you install from is the defect the review found in another shape.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

const root = new URL('..', import.meta.url)
const read = p => fs.readFileSync(new URL(p, root), 'utf8')
// What a reader sees: comments are notes to the next editor, not text on the page.
const visible = html => html.replace(/<!--[\s\S]*?-->/g, '')

test('every update date a reader sees is in Latin digits', () => {
  for (const page of ['public/privacy.html', 'public/privacy-play.html', 'public/terms.html', 'public/delete-account.html', 'public/delete-account-play.html']) {
    const html = visible(read(page))
    const dates = [...html.matchAll(/(?:تاريخ التحديث|تحديث)\s*:\s*([^<]{0,30})/g)].map(m => m[1])
    assert.ok(dates.length > 0, page + ' must print its update date')
    for (const d of dates) {
      assert.doesNotMatch(d, /[٠-٩]/, page + ' prints an Arabic-Indic date: ' + d.trim())
    }
  }
})

test('the install page footer reaches every page the other footers do', () => {
  const footer = html => (html.match(/<footer[\s\S]*?<\/footer>/) || [''])[0]
  const links = html => [...footer(html).matchAll(/href="([^"]+)"/g)].map(m => m[1])
  const reference = links(read('public/privacy.html'))
  assert.ok(reference.includes('/delete-account'), 'the reference footer carries the account-deletion page')
  assert.deepEqual(links(read('public/install.html')), reference, 'the install footer lists the same pages, in the same order')
})
