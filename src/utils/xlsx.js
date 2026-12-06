import { SITE_ORIGIN } from '../site/siteOrigin.js'
import { VITAL_TYPES } from './vitals.js'
// Minimal dependency-free .xlsx writer (OOXML in a stored ZIP). Text only, every cell is an inline string.
const enc = new TextEncoder()
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 } return t })()
const crc32 = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
// XML 1.0 cannot carry most control characters.
const clean = s => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')

// Spreadsheet formula injection: cells that start with = + - @ tab or CR are prefixed with an apostrophe.
export function sanitizeCell(value) {
  const s = clean(value)
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s
}
const colName = i => { let n = i + 1, s = ''; while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26) } return s }

// Cell styles: 0 plain, 1 header (bold, shaded, bordered), 2 title, 3 body (bordered, wrapped, top aligned), 4 note (wrapped)
function sheetXml(rows, widths = [], { styles = {}, heights = {}, merges = [] } = {}) {
  const cols = widths.length ? `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>` : ''
  const body = rows.map((row, r) => {
    const st = styles[r] ?? 3
    const ht = heights[r] ? ` ht="${heights[r]}" customHeight="1"` : ''
    return `<row r="${r + 1}"${ht}>${row.map((v, c) => {
      const t = sanitizeCell(v)
      return t === '' && st === 3 ? `<c r="${colName(c)}${r + 1}" s="3"/>` : t === '' ? '' : `<c r="${colName(c)}${r + 1}" s="${st}" t="inlineStr"><is><t xml:space="preserve">${esc(t)}</t></is></c>`
    }).join('')}</row>`
  }).join('')
  const merge = merges.length ? `<mergeCells count="${merges.length}">${merges.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : ''
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView rightToLeft="1" workbookViewId="0"/></sheetViews>${cols}<sheetData>${body}</sheetData>${merge}<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`
}

function zipStored(files) {
  const parts = [], central = []
  let offset = 0
  const u16 = n => [n & 255, (n >>> 8) & 255], u32 = n => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255]
  for (const [name, text] of files) {
    const nameB = enc.encode(name), data = enc.encode(text), crc = crc32(data)
    const head = Uint8Array.from([0x50, 0x4b, 3, 4, ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(nameB.length), ...u16(0)])
    parts.push(head, nameB, data)
    central.push(Uint8Array.from([0x50, 0x4b, 1, 2, ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(nameB.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset)]), nameB)
    offset += head.length + nameB.length + data.length
  }
  const cSize = central.reduce((n, b) => n + b.length, 0)
  const end = Uint8Array.from([0x50, 0x4b, 5, 6, ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(cSize), ...u32(offset), ...u16(0)])
  const all = [...parts, ...central, end]
  const out = new Uint8Array(all.reduce((n, b) => n + b.length, 0))
  let p = 0; for (const b of all) { out.set(b, p); p += b.length }
  return out
}

// sheets: [{ name, rows: string[][], widths?: number[] }]
export function buildXlsx(sheets) {
  const list = sheets.map((s, i) => ({ ...s, name: clean(s.name).replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || `Sheet${i + 1}` }))
  const files = [
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${list.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><color rgb="FF0F5C54"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE3F1EE"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFBBBBBB"/></left><right style="thin"><color rgb="FFBBBBBB"/></right><top style="thin"><color rgb="FFBBBBBB"/></top><bottom style="thin"><color rgb="FFBBBBBB"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs></styleSheet>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${list.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${list.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${list.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ...list.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s.rows, s.widths, s)])
  ]
  return zipStored(files)
}

const fmtDate = iso => { const t = Date.parse(iso); return Number.isFinite(t) ? new Date(t).toISOString().slice(0, 16).replace('T', ' ') : '' }

// Medications of ONE selected person, exactly as entered. No computed advice or interpretation.
export function medicationsWorkbook(member, meds, { url = SITE_ORIGIN } = {}) {
  const head = ['الدواء', 'الجرعة (زي ما اتكتبت)', 'كل كام ساعة', 'عدد الأيام', 'إجمالي الجرعات', 'الجرعات المسجلة', 'الحالة', 'الطبيب', 'التشخيص', 'بداية الدواء (UTC)']
  const status = m => [m.ongoing ? 'مستمر' : '', m.stopped ? 'اتوقف' : ''].filter(Boolean).join(' / ')
  const rows = [
    ['رفيق | جدول أدوية ' + (member?.name || '')],
    ['بيانات أدخلها المستخدم في تطبيق رفيق زي ما هي، من غير أي نصيحة طبية. ' + url],
    [],
    head,
    ...meds.map(m => [m.name, m.dose, m.hrs, m.days, m.total, m.taken, status(m), m.doctor, m.diagnosis, fmtDate(m.startAt)].map(v => v == null ? '' : String(v)))
  ]
  const doses = [['الدواء', 'وقت تسجيل الجرعة (UTC)'], ...meds.flatMap(m => (m.doseHistory || []).map(d => [m.name, fmtDate(d)]))]
  return buildXlsx([
    { name: 'الأدوية', rows, widths: [26, 24, 11, 10, 12, 12, 14, 18, 24, 20], styles: { 0: 2, 1: 4, 2: 0, 3: 1 }, heights: { 0: 26, 1: 32, 3: 30 }, merges: ['A1:J1', 'A2:J2'] },
    { name: 'سجل الجرعات', rows: doses, widths: [28, 28], styles: { 0: 1 }, heights: { 0: 24 } }
  ])
}

// Readable local copy of the recorded family data. Never adds advice or future doses.
export function familyHealthWorkbook({ members = [], medications = [], temperature = [], growth = [], readings = [], labs = [] } = {}, { vaccineLabels = {} } = {}) {
  const list = value => Array.isArray(value) ? value : []
  const people = list(members)
  const byId = new Map(people.map(member => [member.id, member.name]))
  const person = id => `${byId.get(id) || 'فرد غير موجود في القائمة'} (${id || 'بدون معرّف'})`
  // Vitals readings are printed exactly as recorded: no grading, no range, no advice. The label, unit and
  // context come from VITAL_TYPES so the sheet and the app cannot drift apart.
  const vitalType = row => VITAL_TYPES.find(t => t.id === row?.type)
  const vitalLabel = row => vitalType(row)?.label || String(row?.type || '')
  const vitalUnit = row => vitalType(row)?.unit || ''
  const vitalContext = row => { const c = vitalType(row)?.contexts?.find(([key]) => key === row?.ctx); return c ? c[1] : '' }
  const vitalValue = row => {
    if (!row) return ''
    if (row.type === 'bp') {
      const bp = [row.sys, row.dia].filter(v => v !== undefined && v !== null && v !== '').join('/')
      return row.pulse ? `${bp} (نبض ${row.pulse})` : bp
    }
    return row.v === undefined || row.v === null ? '' : String(row.v)
  }
  const table = (name, head, rows, widths) => ({ name, rows: [head, ...rows], widths, styles: { 0: 1 }, heights: Object.fromEntries([head, ...rows].map((row, i) => [i, i === 0 ? 32 : Math.min(180, Math.max(28, ...row.map((value, c) => (Math.ceil(String(value ?? '').length / Math.max(8, (widths[c] || 20) - 3)) + 1) * 15)))])) })
  const medRows = list(medications)
  return buildXlsx([
    { name: 'عن الملف', rows: [
      ['رفيق | سجل صحة الأسرة'],
      ['نسخة مقروءة من بيانات أدخلها المستخدم كما هي، وليست نصيحة طبية أو نسخة احتياطية قابلة للاسترجاع.'],
      ['الملف يحتوي على بيانات صحية حساسة وغير مشفّرة. احفظه في مكان آمن ولا تشاركه إلا باختيارك.'],
      ['أوقات تسجيل الجرعات والحرارة وبداية الدواء مكتوبة بتوقيت UTC. تواريخ اليوم فقط محفوظة كما سُجلت.'],
      ['صور مرفقات التحاليل غير مضمّنة. احتفظ بأصل المرفقات على جهازك. لا يحتوي الملف على مواعيد جرعات مستقبلية محسوبة.'],
      ['التطعيمات هنا سجل اختيارات المستخدم فقط. لا يُعد الملف تأكيدًا طبيًا بتلقي أي تطعيم أو توصية بجرعة.'],
      [SITE_ORIGIN + '/']
    ], widths: [115], styles: { 0: 2 }, heights: { 0: 30, 1: 42, 2: 42, 3: 42, 4: 48, 5: 42, 6: 26 } },
    table('أفراد الأسرة', ['الاسم', 'الصفة في الأسرة', 'تاريخ الميلاد المسجل', 'المعرّف المحلي'], people.map(member => [member.name, member.relation, member.birthDate, member.id]), [28, 22, 24, 28]),
    table('الأدوية', ['الفرد (المعرّف)', 'الدواء', 'الجرعة كما سُجلت', 'كل كام ساعة', 'عدد الأيام', 'إجمالي الجرعات المسجل', 'الجرعات المسجلة', 'الحالة', 'الطبيب', 'التشخيص', 'بداية الدواء (UTC)'], medRows.map(m => [person(m.memberId), m.name, m.dose, m.hrs, m.days, m.total, m.taken, [m.ongoing ? 'مستمر' : '', m.stopped ? 'اتوقف' : ''].filter(Boolean).join(' / '), m.doctor, m.diagnosis, fmtDate(m.startAt)]), [25, 24, 24, 14, 13, 16, 16, 16, 22, 26, 22]),
    table('سجل الجرعات', ['الفرد (المعرّف)', 'الدواء', 'وقت تسجيل الجرعة (UTC)'], medRows.flatMap(m => list(m.doseHistory).map(date => [person(m.memberId), m.name, fmtDate(date)])), [30, 30, 30]),
    table('التطعيمات المسجلة', ['الفرد (المعرّف)', 'اسم التطعيم أو معرّفه', 'المعرّف', 'التاريخ المسجل', 'الملاحظة المسجلة'], people.flatMap(member => list(member.vaccines).map(id => [person(member.id), vaccineLabels[id] || id, id, member.vacMeta?.[id]?.date || '', member.vacMeta?.[id]?.note || ''])), [28, 48, 24, 22, 40]),
    table('الحرارة', ['الفرد (المعرّف)', 'درجة الحرارة (°C)', 'وقت التسجيل (UTC)', 'ملاحظات', 'وقت التذكير المسجل (UTC)'], list(temperature).map(row => [person(row.memberId), row.temp, fmtDate(row.at), row.note, fmtDate(row.remindAt)]), [28, 22, 26, 42, 28]),
    table('النمو', ['الفرد (المعرّف)', 'التاريخ', 'الوزن (كجم)', 'الطول (سم)', 'محيط الرأس كما سُجل'], list(growth).map(row => [person(row.memberId), row.date, row.w, row.h, row.head]), [28, 22, 20, 20, 26]),
    table('القراءات', ['الفرد (المعرّف)', 'النوع', 'القراءة', 'الوحدة', 'السياق كما سُجل', 'وقت التسجيل (UTC)', 'ملاحظات'], list(readings).slice().sort((a, b) => Number(b?.at) - Number(a?.at)).map(row => [person(row?.memberId), vitalLabel(row), vitalValue(row), vitalUnit(row), vitalContext(row), fmtDate(Number.isFinite(Number(row?.at)) ? new Date(Number(row.at)).toISOString() : ''), row?.note]), [28, 16, 18, 12, 18, 26, 34]),
    table('التحاليل', ['الفرد (المعرّف)', 'التحليل', 'النتيجة كما سُجلت', 'الحد الأدنى كما سُجل', 'الحد الأعلى كما سُجل', 'التاريخ', 'المعمل', 'ملاحظات', 'مرفق على الجهاز'], list(labs).map(row => [person(row.memberId), row.name, row.val, row.min, row.max, row.date, row.labCenter, row.note, row.photo ? 'نعم، غير مضمّن في الملف' : 'لا']), [28, 24, 25, 22, 22, 20, 26, 36, 28])
  ])
}
