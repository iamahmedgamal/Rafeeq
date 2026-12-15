// Seeds the local emulator with the rows the suggestion queue is meant to show, so the screenshots are of the real
// screen reading real documents, not of a mock. Emulator only: it refuses to run against anything but 127.0.0.1.
const PROJECT = 'rafeeq-22196'
const BASE = `http://127.0.0.1:8085/v1/projects/${PROJECT}/databases/(default)/documents`

const value = v => {
  if (v === null || v === undefined) return { nullValue: null }
  if (typeof v === 'boolean') return { booleanValue: v }
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }
  if (Array.isArray(v)) return { arrayValue: { values: v.map(value) } }
  if (typeof v === 'object') return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, value(x)])) } }
  return { stringValue: String(v) }
}
const fields = obj => Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, value(v)]))

async function put(path, obj) {
  const response = await fetch(`${BASE}/${path}`, {
    method: 'PATCH',
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: fields(obj) })
  })
  if (!response.ok) throw new Error(`${path}: ${response.status} ${await response.text()}`)
}

const hoursAgo = h => new Date(Date.now() - h * 3600 * 1000).toISOString()

const rows = [
  ['suggestions/s_demo_edit', {
    type: 'edit', text: 'خط 954 مكتوب إنه من الجيزة لوسط البلد، لكنه بقى بيقف عند محطة مترو الدقي ومش بيكمل. الأجرة 6 جنيه مش 5.',
    target: { kind: 'route', id: '954', label: 'خط 954' }, uid: 'u_demo_mahmoud', name: 'محمود', status: 'pending', createdAt: hoursAgo(3)
  }],
  ['suggestions/s_demo_error', {
    type: 'error', text: 'رسوم استخراج بطاقة الرقم القومي مكتوبة 25 جنيه، والموقع الرسمي بيقول 30 جنيه من الشهر اللي فات.',
    target: { kind: 'service', id: 'national-id', label: 'بطاقة الرقم القومي' }, uid: 'u_demo_nour', status: 'pending', createdAt: hoursAgo(2)
  }],
  ['suggestions/s_demo_general', {
    type: 'general', text: 'ياريت قسم المصاريف يبقى فيه تنبيه لما أصرف أكتر من ميزانية الشهر.',
    target: { kind: 'app', id: '', label: '' }, uid: 'u_demo_sara', name: 'سارة', status: 'pending', createdAt: hoursAgo(1)
  }]
]

const { createHash } = await import('node:crypto')
const miss = (code, name, count, hours) => [`barcodeMisses/${createHash('sha256').update(code).digest('hex')}`, {
  gtin: code, ...(name ? { name } : {}), count, ts: hoursAgo(hours), lastAt: hoursAgo(hours / 2)
}]

async function clear(collection) {
  const listed = await (await fetch(`${BASE}/${collection}`, { headers: { Authorization: 'Bearer owner' } })).json().catch(() => ({}))
  for (const doc of listed.documents || []) {
    const id = doc.name.split('/').pop()
    await fetch(`${BASE}/${collection}/${id}`, { method: 'DELETE', headers: { Authorization: 'Bearer owner' } })
  }
}
for (const collection of ['suggestions', 'barcodeMisses', 'pointsLedger', 'messages', 'communityProfiles', 'pointsBalances']) await clear(collection)
for (const [path, obj] of rows) await put(path, obj)
for (const [path, obj] of [miss('6221007007050', 'شاي العروسة 250 جم', 7, 6), miss('6221037090019', '', 2, 4)]) await put(path, obj)
console.log('seeded', rows.length, 'suggestions and 2 barcode misses')
