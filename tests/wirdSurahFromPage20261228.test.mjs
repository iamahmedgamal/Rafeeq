// 28 Dec 2026: the resume card could name the wrong surah, because it trusted a number stored beside the page.
//
// The seed carried `{ page: 50, surahNum: 2 }`, and page 50 of the mushaf is Al Imran (3), not Al-Baqarah. A stored
// surah number can be old, written by an older build, or simply wrong; the page is the thing the reader can count.
// So the name is derived from the page every time it is shown, and the stored number is never consulted. The native
// port already derives it, and the two now agree.
import test from 'node:test'
import assert from 'node:assert/strict'

const store = new Map()
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
}

const { readWirdResume, surahNameForPage, wirdResumeLabel, wirdSurahLabel } = await import('../src/utils/wirdResume.js')

test('the surah comes from the page, and page 50 is Al Imran', () => {
  assert.equal(surahNameForPage(50), 'آل عمران')
  assert.equal(surahNameForPage(1), 'الفاتحة')
  assert.equal(surahNameForPage(2), 'البقرة')
  assert.equal(surahNameForPage(604), 'الناس')
})

test('a stored surah number cannot override the page it is stored beside', () => {
  // Exactly the seed that produced the wrong label.
  store.set('rfq_wird_last_read', JSON.stringify({ page: 50, surahNum: 2, surahName: 'البقرة', at: Date.now() }))
  const resume = readWirdResume()
  assert.equal(resume.page, 50)
  assert.equal(resume.surahNum, 3, 'Al Imran, derived from the page')
  assert.equal(resume.surahName, 'آل عمران')
  assert.equal(wirdSurahLabel(resume), 'سورة آل عمران')
  assert.equal(wirdResumeLabel(resume), 'صفحة 50 · سورة آل عمران')
  store.clear()
})

test('a resume with no page says nothing rather than guessing', () => {
  assert.equal(surahNameForPage(0), '')
  assert.equal(surahNameForPage('x'), '')
  assert.equal(wirdSurahLabel({ page: 0 }), '')
  assert.equal(wirdResumeLabel({}), '')
})
