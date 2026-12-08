// بطاقة الآية بتتشارك كصورة برّه التطبيق، فمينفعش يطلع فيها مربع فاضي مكان علامة وقف. التست ده بيقرا
// ملف الخط اللي التطبيق بيشحنه (WOFF2) وبيتأكد إن كل حرف في كل آية في الديك ليه جليف فيه، وإن الآيات
// مكتوبة بالرسم العثماني (ٱ، ٰ، علامات الوقف) مش بالإملاء الحديث.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { brotliDecompressSync } from 'node:zlib'
import { DAILY_CARD_DECK } from '../src/data/dailyCardDeck.js'

const FONT_FILE = new URL('../public/fonts/amiri-quran-arabic.woff2', import.meta.url)
const KNOWN_TAGS = ['cmap','head','hhea','hmtx','maxp','name','OS/2','post','cvt ','fpgm','glyf','loca','prep','CFF ','VORG','EBDT','EBLC','gasp','hdmx','kern','LTSH','PCLT','VDMX','vhea','vmtx','BASE','GDEF','GPOS','GSUB','EBSC','JSTF','MATH','CBDT','CBLC','COLR','CPAL','SVG ','sbix','acnt','avar','bdat','bloc','bsln','cvar','fdsc','feat','fmtx','fvar','gvar','hsty','just','lcar','mort','morx','opbd','prop','trak','Zapf','Silf','Glat','Gloc','Feat','Sill']

function fontRanges(file) {
  const buf = readFileSync(file)
  assert.equal(buf.toString('latin1', 0, 4), 'wOF2', 'the shipped verse font is not a WOFF2 file')
  const numTables = buf.readUInt16BE(12)
  let at = 48
  const varint = () => {
    let value = 0
    for (let i = 0; i < 5; i += 1) {
      const byte = buf[at++]
      value = (value << 7) | (byte & 0x7f)
      if (!(byte & 0x80)) return value >>> 0
    }
    throw new Error('broken font directory')
  }
  const tables = []
  for (let i = 0; i < numTables; i += 1) {
    const flags = buf[at++]
    const tagIndex = flags & 0x3f
    const tag = tagIndex === 63 ? buf.toString('latin1', at, (at += 4)) : KNOWN_TAGS[tagIndex]
    const version = (flags >> 6) & 0x03
    const origLength = varint()
    const transformed = tag === 'glyf' || tag === 'loca' ? version !== 3 : version !== 0
    tables.push({ tag, length: transformed ? varint() : origLength })
  }
  const data = brotliDecompressSync(buf.subarray(at))
  let offset = 0
  let cmap = null
  for (const table of tables) {
    if (table.tag === 'cmap') cmap = data.subarray(offset, offset + table.length)
    offset += table.length
  }
  assert.ok(cmap, 'the shipped verse font has no character map')
  const ranges = []
  const subtables = cmap.readUInt16BE(2)
  for (let i = 0; i < subtables; i += 1) {
    const sub = cmap.readUInt32BE(4 + i * 8 + 4)
    const format = cmap.readUInt16BE(sub)
    if (format === 4) {
      const segX2 = cmap.readUInt16BE(sub + 6)
      const ends = sub + 14
      const starts = ends + segX2 + 2
      for (let s = 0; s < segX2 / 2; s += 1) {
        const end = cmap.readUInt16BE(ends + s * 2)
        const start = cmap.readUInt16BE(starts + s * 2)
        if (start <= end && end !== 0xffff) ranges.push([start, end])
      }
    } else if (format === 12) {
      const groups = cmap.readUInt32BE(sub + 12)
      for (let g = 0; g < groups; g += 1) {
        const group = sub + 16 + g * 12
        ranges.push([cmap.readUInt32BE(group), cmap.readUInt32BE(group + 4)])
      }
    }
  }
  return cp => ranges.some(([start, end]) => cp >= start && cp <= end)
}

const verses = DAILY_CARD_DECK.filter(card => /^https:\/\/quran\.com\//.test(card.source))

test('every letter of every verse card is drawn by the Quran font the app ships', () => {
  assert.ok(verses.length >= 10, 'the deck lost its verse cards')
  const has = fontRanges(FONT_FILE)
  const missing = new Set()
  for (const card of verses) {
    for (const char of card.body) {
      if (/\s/.test(char)) continue
      if (!has(char.codePointAt(0))) missing.add(`U+${char.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`)
    }
  }
  assert.deepEqual([...missing], [], 'the Quran font has no glyph for these, so the card would show an empty box')
})

test('the verse cards keep the mushaf spelling, not modern imla', () => {
  const mushafOnly = /[\u0670\u0671\u06d6-\u06ed]/
  for (const card of verses) {
    assert.match(card.body, mushafOnly, `${card.id} is spelled in modern imla, so it does not match the page it links to`)
  }
})
