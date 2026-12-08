import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { wirdSurahLabel } from '../src/utils/wirdResume.js'
import { getFastingReminder } from '../src/utils/worshipHelpers.js'

// The seven changes Ahmed asked for after recording a critique of the home screen on 8 Dec 2026, minus the ones
// that are assertions about numbers and layout (the prayer card has its own file, the reorder pill its own).
const hub = fs.readFileSync(new URL('../src/components/HomeHub.jsx', import.meta.url), 'utf8')
const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')

test('«كمّل وردك» prints its number once: the badge, not the line under it', () => {
  assert.ok(hub.includes('{wird.page}</span>'), 'the page is the badge')
  assert.equal(hub.includes('wirdResumeLabel'), false, 'the card no longer uses the label that repeats the page')
  assert.ok(hub.includes('{wirdSurahLabel(wird)}'), 'the line under the title carries the surah')
  assert.equal(wirdSurahLabel({ page: 294, surahName: 'الكهف' }), 'سورة الكهف')
  assert.equal(wirdSurahLabel({ page: 294, surahName: 'سورة الكهف' }), 'سورة الكهف', 'the prefix is not doubled')
  assert.equal(wirdSurahLabel({ page: 294, surahName: '' }), 'تابع من حيث وقفت', 'with no surah the line says what the card is, not the number again')
  assert.equal(wirdSurahLabel(null), '')
  for (const label of [wirdSurahLabel({ page: 294, surahName: 'الكهف' }), wirdSurahLabel({ page: 294, surahName: '' })]) {
    assert.equal(label.includes('294'), false, 'no number on the line: the badge already shows it')
  }
})

test('«بدّل منتجك» carries an icon like the cards around it', () => {
  assert.ok(hub.includes('const ProdIcon=prod&&prod.I'), 'the card gets the icon the card table already gives it')
  const card = hub.slice(hub.indexOf('data-testid="home-products-card"'), hub.indexOf('data-testid="home-small-tiles"'))
  assert.ok(card.includes('<ProdIcon size={17}/>'), 'and draws it')
  assert.ok(card.includes('grid h-8 w-8 shrink-0 place-items-center rounded-lg'), 'in the same badge shape the tiles use')
})

test('«بطاقة اليوم» and «اسأل مجرب» sit with سفر وفلوس, under the tiles', () => {
  const lead = hub.indexOf('data-testid="home-lead-cards"')
  const tiles = hub.indexOf('data-testid="home-small-tiles"')
  const more = hub.indexOf('data-testid="home-more-cards"')
  assert.ok(lead > 0 && tiles > lead && more > tiles, 'the two cards render after the tile grid, not above it')
  const leadBlock = hub.slice(lead, tiles)
  assert.ok(leadBlock.includes('home-expenses-row'), 'the lead row keeps the expenses card')
  assert.ok(leadBlock.includes('home-products-card'), 'and the product card')
  assert.equal(leadBlock.includes('home-ask-card'), false, 'اسأل مجرب is not above the fold any more')
  assert.equal(leadBlock.includes('bg-amber-50'), false, 'and neither is بطاقة اليوم')
  const moreBlock = hub.slice(more, hub.indexOf('aria-label="بيتك"'))
  assert.ok(moreBlock.includes('home-ask-card'))
  assert.ok(moreBlock.includes('bg-amber-50'), 'بطاقة اليوم moved down with it')
  assert.ok(moreBlock.includes('شوف البطاقة'), 'and keeps its own button')
  assert.ok(more > hub.indexOf('abroad'), 'the tile grid that ends with سفر وفلوس comes before them')
})

test('a fee line shows its amount, and «منقول من تقرير» is not printed on it', () => {
  assert.equal(app.includes("(o.state&&o.state!=='current')||!o.fee"), false, 'a priced line no longer grows a state badge')
  assert.ok(app.includes('{!o.fee&&<span data-testid="service-tariff-state"'), 'a line with no amount still says why')
  assert.ok(app.includes('||Boolean(feeStateOf(f)))'), 'and every fee row that carries a state is listed in «المصادر»')
  assert.ok(app.includes('data-testid="service-sources-panel"'), 'which is the panel the source stays reachable from')
  assert.ok(/service-sources-panel[\s\S]{0,900}feeSourceHref\(f\)/.test(app), 'with the page itself as the link')
})

test('the fasting indicator covers Monday and Thursday, and the card shows it', () => {
  const monday = new Date('2026-12-07T09:00:00Z')
  const thursday = new Date('2026-12-10T09:00:00Z')
  const sunday = new Date('2026-12-06T09:00:00Z')
  assert.equal(monday.getUTCDay(), 1)
  assert.equal(thursday.getUTCDay(), 4)
  const m = getFastingReminder('1448-06-20', monday, 'Africa/Cairo')
  const t = getFastingReminder('1448-06-20', thursday, 'Africa/Cairo')
  assert.equal(m.kind, 'sunnah')
  assert.ok(m.title.includes('الاثنين'))
  assert.equal(t.kind, 'sunnah')
  assert.ok(t.title.includes('الخميس'))
  assert.ok(getFastingReminder('1448-06-20', sunday, 'Africa/Cairo').title.includes('غداً الاثنين'), 'the day before says so too')
  assert.ok(hub.includes('data-testid="home-fasting-reminder"'), 'and the home card renders it')
  assert.ok(/fr&&<p data-testid="home-fasting-reminder"/.test(hub))
})
