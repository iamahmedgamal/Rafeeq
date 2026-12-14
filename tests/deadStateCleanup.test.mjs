import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

// 9 ديسمبر 2026: مسح الحالة الميتة (البنود 1، 2، 3، 7، 8، 9، 10، 11، 14). كل واحد منها كان متعرّف ومحدش
// بيقراه ولا بينده عليه. التست بيثبّت إنهم ميرجعوش، وإن الحاجة الشغّالة اللي كانوا بيشبهوها لسه موجودة.
const root = path.resolve(nativeFilePath(new URL('..', import.meta.url)))
const read = p => fs.readFileSync(path.join(root, p), 'utf8')
const files = ['src/App.jsx', 'src/Admin.jsx', 'src/components/Community.jsx', 'src/components/ProductsDirectory.jsx',
  'src/components/AnimatedGlyphs.jsx', 'src/data/gizaLines.js', 'src/utils/cardState.js'].map(read).join('\n')

test('الرموز الميتة اللي اتشالت مش هترجع', () => {
  for (const dead of ['famJson', 'commGovFilter', 'docCites', 'DEFAULT_ORDER', 'faceId', 'GIZA_ENDPOINT_NOT_GIZA', 'setMiss']) {
    assert.ok(!files.includes(dead), `${dead} رجع تاني وهو مش مقروء في أي مكان`)
  }
})

test('النسخة الشغّالة من ستايلات الحالة لسه في مكانها', () => {
  const live = read('src/admin/CardState.jsx')
  assert.ok(live.includes("const MUTED = 'py-2 text-sm leading-6 text-slate-500 dark:text-slate-400'"), 'MUTED الشغّال اتشال')
  assert.ok(live.includes("const ALARM = 'py-2 text-sm font-bold leading-6 text-amber-800 dark:text-amber-200'"), 'ALARM الشغّال اتشال')
  const comm = read('src/components/Community.jsx')
  assert.ok(comm.includes('const confirmDelete = async () =>'), 'confirmDelete بتاع الكوميونيتي اتشال بالغلط')
})
