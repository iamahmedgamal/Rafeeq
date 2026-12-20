import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { dayCardTileTitle } from '../src/utils/homeTiles.js'
import { DAILY_CARD_DECK } from '../src/data/dailyCardDeck.js'

// أحمد 9 ديسمبر: «البطاقة الجديدة كل يوم لازم تبان في الرئيسية نفسها، مش بس في المعرض» — والمربّع فضل صغير
// في مكانه زي ما طلب 8 ديسمبر. الاختبارات دي بتحمي التلات حاجات: النص، والكاتب الواحد للسجل، والحساب الواحد.

function filesUnder(dir, ext = /\.jsx?$/) {
  const out = []
  const walk = d => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, entry.name)
      if (entry.isDirectory()) walk(p)
      else if (ext.test(entry.name)) out.push(p.split(path.sep).join('/'))
    }
  }
  walk(dir)
  return out.sort()
}

test('نص المربّع هو العنوان القصير، والفاضي بيرجع للاسم العام', () => {
  assert.equal(dayCardTileTitle({ tile: 'بطاقة ضريبية لأول مرة', title: 'الأوراق المطلوبة: استخراج البطاقة الضريبية (لأول مرة)' }, 'بطاقة اليوم'),
    'بطاقة ضريبية لأول مرة', 'المربّع بياخد العنوان القصير مش الطويل')
  assert.equal(dayCardTileTitle({ title: 'الأوراق المطلوبة: استخراج البطاقة الضريبية' }, 'بطاقة اليوم'),
    'الأوراق المطلوبة: استخراج البطاقة الضريبية', 'بطاقة من غير عنوان قصير بترجع لعنوانها')
  assert.equal(dayCardTileTitle({ title: '   ' }, 'بطاقة اليوم'), 'بطاقة اليوم', 'عنوان فاضي ما يسيبش مربّع من غير نص')
  assert.equal(dayCardTileTitle(null, 'بطاقة اليوم'), 'بطاقة اليوم')
  assert.equal(dayCardTileTitle({}, 'بطاقة اليوم'), 'بطاقة اليوم')
})

test('سجل بطاقة اليوم ليه كاتب واحد بس', () => {
  const writers = filesUnder('src').filter(file => /\brecordDailyCard\s*\(/.test(fs.readFileSync(file, 'utf8')))
  assert.deepEqual(writers, ['src/utils/dailyCardLog.js', 'src/utils/dailyCardToday.js'],
    'الكتابة في سجل البطاقة من مكان واحد: الشاشات ما تكتبش السجل بنفسها عشان ما يتكتبش صفين لنفس اليوم')
})

test('البطاقة بتتحسب من مكان واحد، والشاشات ما بتحسبهاش لوحدها', () => {
  const computing = filesUnder('src/components').filter(file => /\bdailyCardOn\s*\(/.test(fs.readFileSync(file, 'utf8')))
  assert.deepEqual(computing, [], 'شاشة بتحسب بطاقة اليوم لوحدها: استخدم useDailyCardToday عشان الرئيسية والمعرض يتفقوا')
  const sources = filesUnder('src').filter(file => /\bdailyCardOn\s*\(/.test(fs.readFileSync(file, 'utf8')))
  assert.deepEqual(sources, ['src/utils/dailyCardToday.js', 'src/utils/dailyCards.js'],
    'حساب بطاقة اليوم من الهوك الواحد بس (ومكان تعريف الدالة نفسه)')
})

test('الرئيسية بتاخد بطاقة النهارده من App وبتعرض عنوانها', () => {
  const home = fs.readFileSync('src/components/HomeHub.jsx', 'utf8')
  assert.ok(/dayCardTileTitle\s*\(/.test(home), 'مربّع بطاقة اليوم لازم يعرض عنوان البطاقة')
  assert.ok(/dayCard=null/.test(home), 'HomeHub لازم يستقبل dayCard')
  const app = fs.readFileSync('src/App.jsx', 'utf8')
  assert.ok(/<HomeHub[^>]*dayCard=\{dayCard\}/.test(app), 'App لازم يبعت بطاقة النهارده للرئيسية')
  assert.ok(/useDailyCardToday\(dailyConfig/.test(app), 'App بيحسب البطاقة من الهوك الواحد')
})

test('كل بطاقة في الديك ليها عنوان قصير للمربّع، مش مقصوص ومش مبهم', () => {
  // 20 Dec 2026: the deck holds 126 cards, not 127. Counted from DAILY_CARD_DECK at this commit; the tiles below are
  // still checked one by one, so a card that arrives without a short title still fails here.
  assert.equal(DAILY_CARD_DECK.length, 126, 'الديك اتغيّر من غير ما حد يراجع العناوين القصيرة')
  const problems = []
  for (const card of DAILY_CARD_DECK) {
    const tile = String(card.tile || '').trim()
    if (!tile) problems.push(card.id + ': مفيش عنوان قصير')
    else if (tile.length > 24) problems.push(card.id + ': ' + tile.length + ' حرف')
    else if (/[…\.]{2,}$/.test(tile)) problems.push(card.id + ': مقصوص بنقط')
    else if (/^الأوراق المطلوبة/.test(tile)) problems.push(card.id + ': لسه بالعنوان الطويل')
    else if (tile.split(' ').length < 2 && card.kind !== 'devotional') problems.push(card.id + ': كلمة واحدة ومبهم')
  }
  assert.deepEqual(problems, [])
})

test('العناوين القصيرة مختلفة عن بعضها، فمفيش بطاقتين بنفس الاسم في المربّع', () => {
  const seen = new Map()
  const clashes = []
  for (const card of DAILY_CARD_DECK) {
    const tile = String(card.tile || '').trim()
    if (seen.has(tile)) clashes.push(tile + ' (' + seen.get(tile) + ' و' + card.id + ')')
    else seen.set(tile, card.id)
  }
  assert.deepEqual(clashes, [])
})
