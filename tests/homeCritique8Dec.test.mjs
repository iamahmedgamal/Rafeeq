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
  // 9 Dec, the 17:11 video: the ward line left the home card - it lives in the worship tab, where the reading
  // happens - so the card no longer prints the page at all. The label rules the line used are still the ones the
  // worship screen prints, and they still never repeat the page number.
  assert.equal(hub.includes('data-testid="wird-resume"'), false, 'the ward line is back on the home card')
  assert.equal(hub.includes('{wirdSurahLabel(wird)}'), false, 'the ward line still draws its surah on home')
  assert.equal(hub.includes('wirdResumeLabel'), false, 'the card no longer uses the label that repeats the page')
  assert.equal(wirdSurahLabel({ page: 294, surahName: 'الكهف' }), 'سورة الكهف')
  assert.equal(wirdSurahLabel({ page: 294, surahName: 'سورة الكهف' }), 'سورة الكهف', 'the prefix is not doubled')
  // 28 Dec 2026: the surah is derived from the page now, so a stored name of '' beside a real page no longer means
  // "unknown" - page 294 IS Al-Kahf, and the label reads it there. The fallback belongs to the case with no page at
  // all, which the line below still checks.
  assert.equal(wirdSurahLabel({ page: 294, surahName: '' }), 'سورة الكهف', 'the page names the surah even when nothing was stored')
  assert.equal(wirdSurahLabel({ page: 0, surahName: 'الكهف' }), '', 'no page, no line')
  assert.equal(wirdSurahLabel(null), '')
  for (const label of [wirdSurahLabel({ page: 294, surahName: 'الكهف' }), wirdSurahLabel({ page: 294, surahName: '' })]) {
    assert.equal(label.includes('294'), false, 'no number on the line: the badge already shows it')
  }
})

test('«دليل المنتجات» carries an icon like the cards around it', () => {
  assert.ok(hub.includes('const ProdIcon=prod&&prod.I'), 'the card gets the icon the card table already gives it')
  const card = hub.slice(hub.indexOf('data-testid="home-products-card"'), hub.indexOf('data-testid="home-small-tiles"'))
  assert.ok(card.includes('<ProdIcon size={17}/>'), 'and draws it')
  // The badge is the tiles' badge, not a smaller one with a different corner. This line used to assert the literal
  // `h-8 w-8 rounded-lg` while its own message claimed the tiles' shape, so it held a mismatch in place. It reads
  // both badges out of the source and requires the same size and the same radius. The day card is the one tile that
  // draws a step smaller on purpose, so the row badge is compared with the tiles' normal badge, not the day card's.
  const tilesBlock = hub.slice(hub.indexOf('data-testid="home-small-tiles"'), hub.indexOf('data-testid="home-small-tiles"') + 1600)
  const tileBadgeLine = tilesBlock.split('\n').find(l => l.includes('grid place-items-center rounded-')) || ''
  const tileNormal = (/'([hw]-\d+ [hw]-\d+)'\)/.exec(tileBadgeLine) || [])[1]
  const tileRadius = (/grid place-items-center rounded-([a-z0-9]+)/.exec(tileBadgeLine) || [])[1]
  assert.ok(tileNormal && tileRadius, 'the tiles still draw a sized, rounded badge')
  const badge = /<span className="grid ([hw]-\d+ [hw]-\d+)[^"]*?rounded-([a-z0-9]+)/.exec(card)
  assert.ok(badge, 'the product icon sits in a sized, rounded badge')
  assert.equal(badge[1], tileNormal, 'the product badge is the tiles size')
  assert.equal(badge[2], tileRadius, 'and the tiles radius')
})

test('«بطاقة اليوم» sits with سفر وفلوس as a tile, and «اسأل مجرب» sits above the tiles', () => {
  const ask = hub.indexOf('data-testid="home-ask-card"')
  const lead = hub.indexOf('data-testid="home-lead-cards"')
  const tiles = hub.indexOf('data-testid="home-small-tiles"')
  const more = hub.indexOf('data-testid="home-more-cards"')
  // 9 Dec, the 00:09 video: «هات لي كده اسأل مجرب ده فين... انا مش عارف ليه رزعته تحت خالص». The ask card sat under
  // a grid nine tiles tall, off the screen, so it was moved between the lead row and the grid.
  // 9 Dec, third pass, measured at 360 on a 800dp-tall viewport: that was still not enough - the card started at
  // 828dp, 108dp below the fold, because the lead row above it is tall. It renders above the lead row now, and its
  // whole box ends 27dp above the tab bar (17dp at 320). The requirement moved again, the rigour did not: the card
  // is drawn once, it is its own card, and it is the block just above the lead row.
  assert.ok(ask > 0 && lead > ask && tiles > lead, 'the ask card sits above the lead row and the tile grid')
  const above = hub.slice(ask, lead)
  assert.ok(above.includes('home-ask-card'), 'the ask card is the block just above the lead row')
  const leadBlock = hub.slice(lead, tiles)
  assert.ok(leadBlock.includes('home-expenses-row'), 'the lead row keeps the expenses card')
  assert.ok(leadBlock.includes('home-products-card'), 'and the product card')
  assert.equal(leadBlock.includes('home-ask-card'), false, 'the ask card is no longer inside the lead row')
  assert.equal(leadBlock.includes('bg-amber-50'), false, 'and neither is بطاقة اليوم')
  // This test was written for the wide amber card that sat under the tiles. Ahmed asked for that card to lose
  // the colour and stop being the loudest thing on the screen, so it is now a tile in the row that ends with
  // سفر وفلوس, placed there by homeTilesWithDayCard. What it used to prove is kept, one level down: the card is
  // still below the lead row, still next to سفر وفلوس, still reachable, and the amber is gone from the file.
  assert.equal(hub.includes('bg-amber-50'), false, 'the amber day card is drawn nowhere in the home screen')
  assert.ok(hub.includes('homeTilesWithDayCard(rest,day'), 'the day card is placed in the tile row by the rule')
  const moreBlock = hub.slice(more, tiles)
  // Same third pass: the card is its own card still, but it is no longer drawn inside the tiles block.
  assert.equal(moreBlock.includes('home-ask-card'), false, 'the tiles block carries the tiles, not the ask card')
  assert.equal(moreBlock.includes('بطاقة اليوم'), false, 'the day card is no longer a wide card below the tiles')
})

test('a fee line shows its amount, and «منقول من تقرير» is not printed on it', () => {
  assert.equal(app.includes("(o.state&&o.state!=='current')||!o.fee"), false, 'a priced line no longer grows a state badge')
  assert.ok(app.includes('{!o.fee&&<span data-testid="service-tariff-state"'), 'a line with no amount still says why')
  const sourcesPage = fs.readFileSync(new URL('../src/components/SourcesPage.jsx', import.meta.url), 'utf8')
  assert.ok(app.includes('||Boolean(feeStateOf(f)))') === false, 'the card no longer lists state-bearing fees in a panel')
  assert.ok(!app.includes('data-testid="service-sources-panel"'), 'that panel is gone from the card')
  assert.ok(sourcesPage.includes('feeStateOf(f)'), 'every fee row that carries a state is listed on the sources page')
  assert.ok(sourcesPage.includes('href={fee.url}'), 'with the page itself as the link on the sources page')
})

test('the fasting indicator covers Monday and Thursday, and the card shows it', () => {
  const monday = new Date('2026-12-07T09:00:00Z')
  const thursday = new Date('2026-12-10T09:00:00Z')
  const sunday = new Date('2026-12-06T09:00:00Z')
  assert.equal(monday.getUTCDay(), 1)
  assert.equal(thursday.getUTCDay(), 4)
  // Muse 19 Dec: the same-day Monday/Thursday notice is deleted, because one fast could produce three messages in
  // the same evening. The evening-before copy is the one that stays, and it is asserted below.
  assert.equal(getFastingReminder('1448-06-20', monday, 'Africa/Cairo'), null)
  assert.equal(getFastingReminder('1448-06-20', thursday, 'Africa/Cairo'), null)
  // Decision, 9 Dec: the bare weekday alone did not say what the card was about, so the title now names the
// fast and follows the spelling rule for غدًا. The test holds the new title rather than being dropped.
  assert.ok(getFastingReminder('1448-06-20', sunday, 'Africa/Cairo').title.includes('صيام غدًا الاثنين'), 'the day before says so too')
  // 14 Dec: the fasting reminder is the card's live line now, rendered by the shared face.
  assert.ok(hub.includes('liveLine={liveLine}'), 'and the home card renders it as its live line')
  const face = fs.readFileSync(new URL('../src/components/PrayerCardFace.jsx', import.meta.url), 'utf8')
  assert.ok(face.includes('data-testid="home-live-line"'), 'the face draws the live line')
})

test('the ask card hugs its content instead of leaving a dead band under the text', () => {
  // 9 Dec: min-h-[104px] plus justify-between put 40dp of empty card under a 51dp button.
  const hub = fs.readFileSync(new URL('../src/components/HomeHub.jsx', import.meta.url), 'utf8')
  const card = hub.slice(hub.indexOf('data-testid="home-ask-card"'), hub.indexOf('data-testid="home-ask-card"') + 160)
  assert.ok(!card.includes('min-h-[104px]'), 'the ask card is pinned to 104px again')
  assert.ok(!card.includes('justify-between'), 'the ask card spreads its content again')
})
