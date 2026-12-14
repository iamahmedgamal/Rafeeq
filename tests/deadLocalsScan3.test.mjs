import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

// 9 ديسمبر 2026: المسح التالت (useMemo والمتغيرات المحلية). تمنية متغيرات/دوال كانت بتتعرّف ومحدش بيقراها.
// التست بيثبّت إنهم ميرجعوش بالشكل اللي كانوا بيه، وإن اللي شغّال حواليهم لسه موجود.
const root = path.resolve(nativeFilePath(new URL('..', import.meta.url)))
const read = p => fs.readFileSync(path.join(root, p), 'utf8')

test('المتغيرات المحلية الميتة اللي اتشالت مش هترجع', () => {
  const gone = [
    ['src/Admin.jsx', 'const groups=['],
    ['src/Admin.jsx', 'const lines=s=>'],
    ['src/App.jsx', 'const sourceLabel=(service,url)=>'],
    ['src/components/EnrDayBoard.jsx', "const field = 'min-h-11 w-full"],
    ['src/components/Worship.jsx', 'const nativeMedia = () =>'],
    ['src/components/OfficesDirectory.jsx', 'const readDay=s=>'],
    ['src/admin/AdminOverview.jsx', 'const autoLoadStarted=useRef'],
    ['src/admin/AdminGrowth.jsx', 'const preview = previewState.result']
  ]
  for (const [file, needle] of gone) {
    assert.ok(!read(file).includes(needle), `${needle} رجع تاني في ${file}`)
  }
})

test('اللي شغّال جنبهم ما اتشالش', () => {
  assert.ok(read('src/Admin.jsx').includes('const NAV_SECTIONS='), 'تجميع الأقسام الشغّال اتشال')
  assert.ok(read('src/Admin.jsx').includes('SECTIONS={NAV_SECTIONS}'), 'الأقسام مش بتتبعت للناڤ')
  assert.ok(read('src/components/EnrDayBoard.jsx').includes('const clearBoard = () =>'), 'clearBoard اتشال (لسه محتاجينه لزرار المسح)')
})
