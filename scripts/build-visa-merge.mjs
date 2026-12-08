// Builds src/data/visaGuidesNov30.js from the two research files (30/11/2026).
// New countries become records in the app schema; overlap countries keep their records and get an official-figures supplement.
// RETIRED 6/12/2026. The 30/11/2026 research inputs this script reads are gone, and
// src/data/visaGuidesNov30.js is hand-maintained now. Running this script would
// overwrite that file with a partial reconstruction, so it refuses to run.
// The reasons the round trip cannot be made byte-identical are in the commit that
// retired it (three hand-written Arabic intros, an empty rejection caveat, an
// unreferenced Iraq source, and a news cost note against a promoted official URL).
console.error('build-visa-merge.mjs is retired: its 30/11/2026 inputs are gone and src/data/visaGuidesNov30.js is hand-maintained. Refusing to run.')
process.exit(1)
import fs from 'node:fs'
const A = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))
const B = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))
const CHECKED = '2026-11-30'
const SKIP_TYPE = /hajj/i
const AR_TYPE = { visit_and_work_entry: 'زيارة ودخول للعمل', residence: 'إقامة', study: 'دراسة', transit: 'عبور', visit: 'زيارة', work: 'عمل', tourist_social_visit: 'سياحة وزيارة اجتماعية', work_employment_pass: 'عمل (Employment Pass)', study_student_pass: 'دراسة (Student Pass)', long_term_social_visit_pass: 'زيارة اجتماعية طويلة', visitor_visa_trv: 'زيارة (TRV)', study_permit: 'دراسة (Study Permit)', work_permit: 'عمل (Work Permit)', visitor_600: 'زيارة (فئة 600)', student_500: 'دراسة (فئة 500)', work_residence: 'عمل وإقامة', working_holiday: 'عطلة وعمل', work_sponsored: 'عمل بكفالة', partner_family: 'شريك أو عائلة' }
const A_NEW = { libya: ['libya', 'ليبيا', 'Libya'], sudan: ['sudan', 'السودان', 'Sudan'], malaysia: ['malaysia', 'ماليزيا', 'Malaysia'], canada: ['canada', 'كندا', 'Canada'], australia: ['australia', 'أستراليا', 'Australia'] }
const A_OVER = { saudi_arabia: 'sa', turkey: 'tr', schengen: 'schengen', united_kingdom: 'uk', united_states: 'us' }
const B_NEW = { Kuwait: ['kuwait', 'الكويت'], Lebanon: ['lebanon', 'لبنان'], Iraq: ['iraq', 'العراق'] }
const B_OVER = { 'Saudi Arabia': 'sa', 'United Arab Emirates': 'ae', Qatar: 'qa', Oman: 'om', Bahrain: 'bh', Jordan: 'jo' }
const dmy = d => String(d || CHECKED).split('-').reverse().join('/')
const host = u => { try { return new URL(u).hostname.replace(/^www\./, '') } catch { return '' } }
const kindA = t => { t = String(t || '').toLowerCase(); return t === 'official' ? 'official' : t.startsWith('official') ? 'official' : t.includes('news') ? 'news' : 'secondary' }
const kindB = k => (/^official/.test(k) ? 'official' : k === 'news' ? 'news' : 'secondary')
const str = v => (v == null ? '' : typeof v === 'string' ? v : Array.isArray(v) ? v.join('، ') : JSON.stringify(v))
function srcBook() {
  const list = []; const byUrl = new Map()
  return { list, add(url, kind) { if (!url || !/^https?:/.test(url)) return null; if (byUrl.has(url)) { const s = byUrl.get(url); if (kind === 'official') s.kind = 'official'; return s.id } const id = 's' + (list.length + 1); const s = { id, name: host(url), url, kind }; list.push(s); byUrl.set(url, s); return id } }
}
const norm = v => v == null ? [] : Array.isArray(v) ? v.map(x => typeof x === 'string' ? { line: x } : x) : v.value ? [{ line: str(v.value), source_url: v.source_url, source_type: v.source_type, checked: v.checked }] : []
const unk = 'غير متاح من المصادر اللي قريناها'
function convA(key, c, book) {
  const types = []
  for (const [k, t] of Object.entries(c.visa_types)) {
    if (SKIP_TYPE.test(k) || k === 'umrah_hajj') continue
    const src = (u, ty) => book.add(u, kindA(ty))
    const rs = t.requirement_source || {}
    const rid = src(rs.url, rs.source_type)
    const costs = norm(t.fees).map(f => {
      const i = f.line.indexOf(': '); const label = i > 0 ? f.line.slice(0, i) : 'رسم'; const amount = i > 0 ? f.line.slice(i + 2) : f.line
      const kd = kindA(f.source_type)
      return { label, amount, src: [src(f.source_url, f.source_type)].filter(Boolean), ...(kd !== 'official' ? { note: kd === 'news' ? 'من خبر، مش من مصدر رسمي' : 'تقدير من مصدر ثانوي، مش رسمي' } : {}) }
    })
    if (!costs.length) costs.push({ label: 'الرسوم', amount: '', unknown: true, src: [] })
    const cav2 = []
    for (const [lab, f] of [['مدة المعالجة', t.processing_time], ['مدة الصلاحية', t.validity], ['أسباب الرفض', t.rejection_causes]]) {
      if (f && f.value) cav2.push(lab + ': ' + str(f.value) + ' (' + (kindA(f.source_type) === 'official' ? 'مصدر رسمي' : kindA(f.source_type) === 'news' ? 'خبر' : 'مصدر ثانوي، تقدير') + '، اطّلعنا ' + dmy(f.checked) + ')')
    }
    for (const w of c.warnings || []) cav2.push(w.line + ' (' + (kindA(w.source_type) === 'official' ? 'رسمي' : 'خبر أو ثانوي') + ')')
    const med = t.medical_tests && t.medical_tests.value ? { text: str(t.medical_tests.value), src: [src(t.medical_tests.source_url, t.medical_tests.source_type)].filter(Boolean) } : { text: unk, src: [] }
    types.push({
      id: k.replace(/_/g, '-'), name: AR_TYPE[k] || k.replace(/_/g, ' '),
      eligibility: { text: str(t.summary) || unk, src: [rid].filter(Boolean) },
      documents: norm(t.requirements).map(r => ({ text: r.line, src: [src(r.source_url, r.source_type)].filter(Boolean) })),
      steps: norm(t.steps).map(s => ({ text: s.line, src: [src(s.source_url || t.steps_source, s.source_type || 'official')].filter(Boolean) })),
      where: t.where_to_apply && t.where_to_apply.value ? [{ text: str(t.where_to_apply.value), src: [src(t.where_to_apply.source_url, t.where_to_apply.source_type)].filter(Boolean) }] : [],
      costs, medical: med, caveats: cav2,
    })
  }
  return types
}
function convB(c, book) {
  const types = []
  for (const t of c.visa_types) {
    if (SKIP_TYPE.test(t.type)) continue
    const kinds = new Map(); t.sources.forEach(s => kinds.set(s.url, kindB(s.kind)))
    const sid = u => book.add(u, kinds.get(u) || 'secondary')
    t.sources.forEach(s => sid(s.url))
    const allSrc = t.sources.map(s => book.add(s.url, kindB(s.kind)))
    const costs = (t.fees || []).map(f => ({ label: f.item, amount: f.cost + (f.egp_approx ? ' (حوالي ' + f.egp_approx + ' جنيه، تقريبي)' : ''), src: [sid(f.source)].filter(Boolean) }))
    if (!costs.length) costs.push({ label: 'الرسوم', amount: '', unknown: true, src: [] })
    const cav = []
    if (t.open_to_egyptians === false) cav.push('المصدر بيقول إن المصريين مش مشمولين بالنوع ده بالطريقة العادية')
    if (t.processing) cav.push('مدة المعالجة: ' + t.processing)
    if (t.validity) cav.push('الصلاحية: ' + t.validity)
    if (t.rejection_causes && t.rejection_causes.length) cav.push('أسباب رفض مذكورة: ' + t.rejection_causes.join('، '))
    for (const u of t.unknowns || []) cav.push('غير مؤكد: ' + u)
    types.push({
      id: String(t.type).replace(/_/g, '-'), name: t.name_ar,
      eligibility: { text: (t.routes || []).join(' · ') || unk, src: allSrc.slice(0, 2).filter(Boolean) },
      documents: (t.requirements || []).map(x => ({ text: x, src: allSrc.slice(0, 1).filter(Boolean) })),
      steps: (t.steps || []).map(x => ({ text: x, src: [] })),
      where: t.apply_where ? [{ text: t.apply_where, src: [] }] : [],
      costs, medical: t.medical ? { text: t.medical, src: [] } : { text: unk, src: [] }, caveats: cav,
    })
  }
  return types
}
const records = []; const supp = {}
for (const [k, [id, ar, en]] of Object.entries(A_NEW)) {
  const book = srcBook(); const types = convA(k, A.countries[k], book)
  records.push({ id, country: ar, countryEn: en, readAt: CHECKED, intro: 'بيانات ' + ar + ' للمصريين اتجمعت يوم 30/11/2026. كل بند مربوط بمصدره ونوعه (رسمي أو خبر أو ثانوي)، وأي رقم ملقيناش له مصدر سايبينه فاضي. الشروط بتتغير، راجع الجهة الرسمية قبل ما تدفع أو تحجز.', sources: book.list, types })
}
for (const c of B.countries) {
  if (B_NEW[c.country]) {
    const [id, ar] = B_NEW[c.country]; const book = srcBook(); const types = convB(c, book)
    const news = id === 'iraq' ? ' الاتفاق المعلن بين مصر والعراق لإلغاء التأشيرة (23/11/2026) خبر بس ولسه مش مطبّق، ومفيش تاريخ للتنفيذ.' : ''
    records.push({ id, country: ar, countryEn: c.country, readAt: CHECKED, intro: c.overview.replace(/^IMPORTANT: /, '') && ('ملخص المصدر (بالإنجليزي): ' + c.overview.replace(/^IMPORTANT: /, '') + news), sources: book.list, types })
  }
}
const addSupp = (id, label, items, notes) => { if (!items.length && !notes.length) return; (supp[id] ||= []).push({ type: label, items, notes }) }
for (const [k, id] of Object.entries(A_OVER)) {
  for (const [tk, t] of Object.entries(A.countries[k].visa_types)) {
    if (SKIP_TYPE.test(tk) || tk === 'umrah_hajj') continue
    const items = []
    for (const f of norm(t.fees)) if (kindA(f.source_type) === 'official') items.push({ label: f.line, url: f.source_url, checked: dmy(CHECKED) })
    for (const [lab, f] of [['مدة المعالجة', t.processing_time], ['مدة الصلاحية', t.validity]]) if (f && f.value && kindA(f.source_type) === 'official') items.push({ label: lab + ': ' + str(f.value), url: f.source_url, checked: dmy(f.checked) })
    addSupp(id, AR_TYPE[tk] || tk.replace(/_/g, ' '), items, [])
  }
}
for (const c of B.countries) {
  const id = B_OVER[c.country]; if (!id) continue
  for (const t of c.visa_types) {
    if (SKIP_TYPE.test(t.type)) continue
    const off = new Set(t.sources.filter(s => kindB(s.kind) === 'official').map(s => host(s.url)))
    const items = (t.fees || []).filter(f => off.has(host(f.source))).map(f => ({ label: f.item + ': ' + f.cost + (f.egp_approx ? ' (حوالي ' + f.egp_approx + ' جنيه، تقريبي)' : ''), url: f.source, checked: dmy(CHECKED) }))
    const notes = (t.unknowns || []).filter(u => /discrepan|conflict/i.test(u)).map(u => 'تعارض بين مصدرين رسميين، ومش هنختار رقم واحد: ' + u)
    addSupp(id, t.name_ar, items, notes)
  }
}
const TR = JSON.parse(fs.readFileSync(new URL('./visa-ar-translations.json', import.meta.url), 'utf8'))
const miss = new Set()
const tr = v => typeof v === 'string' ? (TR[v] ?? (/[A-Za-z]{4,}/.test(v) && !/^https?:/.test(v) ? (miss.add(v), v) : v)) : Array.isArray(v) ? v.map(tr) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, ['url', 'id', 'countryEn', 'kind', 'checked', 'readAt', 'name'].includes(k) && k !== 'name' ? x : k === 'name' && !v.url && !v.type ? tr(x) : x])) : v
const deep = v => typeof v === 'string' ? tr(v) : Array.isArray(v) ? v.map(deep) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, ['url', 'id', 'countryEn', 'kind', 'checked', 'readAt'].includes(k) ? x : deep(x)])) : v
const outRecords = deep(records), outSupp = deep(supp)
console.log('untranslated:', [...miss].length, [...miss].slice(0, 5))
const out = '// Generated by scripts/build-visa-merge.mjs from the 30/11/2026 research files. Do not edit by hand.\nexport const NEW_VISA_RECORDS = ' + JSON.stringify(outRecords, null, 1) + '\nexport const VISA_SUPPLEMENTS = ' + JSON.stringify(outSupp, null, 1) + '\n'
fs.writeFileSync('src/data/visaGuidesNov30.js', out)
console.log(records.map(r => r.id + ':' + r.types.length).join(' '), Object.entries(supp).map(([k, v]) => k + ':' + v.length).join(' '))
