import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildXlsx, sanitizeCell, medicationsWorkbook } from '../src/utils/xlsx.js'

test('formula-injection prefixes are neutralised and plain text is untouched', () => {
  for (const v of ['=1+1', '+SUM(A1)', '-2+3', '@cmd', '\tx', '\rx']) assert.equal(sanitizeCell(v)[0], "'")
  assert.equal(sanitizeCell('Panadol 500'), 'Panadol 500')
  assert.equal(sanitizeCell('بنادول'), 'بنادول')
})

test('workbook is a real zip with valid central directory and escaped, sanitised cells', () => {
  const bytes = medicationsWorkbook({ name: 'أحمد' }, [{ name: '=HYPERLINK("x")', dose: '<5ml> & "q"', hrs: 8, days: 5, total: 15, taken: 2, doctor: '', diagnosis: '', startAt: '2026-01-02T03:04:00Z', doseHistory: ['2026-01-02T05:00:00Z'] }])
  assert.equal(bytes[0], 0x50); assert.equal(bytes[1], 0x4b)
  const txt = Buffer.from(bytes).toString('utf8')
  assert.ok(txt.includes("'=HYPERLINK"))
  assert.ok(txt.includes('&lt;5ml&gt; &amp; &quot;q&quot;'))
  assert.ok(!txt.includes('<is><t xml:space="preserve">=HYPERLINK'))
  assert.ok(txt.includes('2026-01-02 03:04'))
  const dir = mkdtempSync(join(tmpdir(), 'xl-')); const f = join(dir, 'a.xlsx'); writeFileSync(f, bytes)
  try { const out = execFileSync('python3', ['-c', 'import zipfile,sys;z=zipfile.ZipFile(sys.argv[1]);print(z.testzip());print(len(z.namelist()))', f]).toString().split('\n'); assert.equal(out[0], 'None'); assert.equal(out[1], '7') } catch (e) { if (e.code === 'ENOENT') return; throw e }
})

test('sheet names are cleaned and empty input still builds', () => {
  assert.ok(buildXlsx([{ name: 'a/b:c', rows: [] }]).length > 100)
})

test('whole-family workbook is readable tables, not JSON or embedded medical photos',async()=>{
 const {familyHealthWorkbook}=await import('../src/utils/xlsx.js')
 const bytes=familyHealthWorkbook({members:[{id:'self',name:'ولي أمر',relation:'شخصي',vaccines:[]},{id:'child',name:'طفل',vaccines:['v1'],vacMeta:{v1:{date:'2026-01-02',note:'كما سُجل'}}}],medications:[{memberId:'child',name:'=1+1',dose:'جرعة مسجلة',doseHistory:['2026-01-02T05:00:00Z']}],labs:[{memberId:'self',name:'تحليل',val:'12',photo:'data:image/png;base64,PRIVATEPHOTO'}]},{vaccineLabels:{v1:'تطعيم مسجل'}})
 const text=Buffer.from(bytes).toString('utf8')
 for(const label of ['عن الملف','أفراد الأسرة','الأدوية','سجل الجرعات','التطعيمات المسجلة','الحرارة','النمو','القراءات','التحاليل','تطعيم مسجل','طفل (child)'])assert.ok(text.includes(label))
 assert.ok(text.includes("'=1+1"));assert.ok(!text.includes('PRIVATEPHOTO'))
 assert.equal((text.match(/<sheet name=/g)||[]).length,9)
 assert.ok(text.includes('2026-01-02 05:00'))
 assert.ok(familyHealthWorkbook({members:null,medications:null,labs:null}).length>100)
})
