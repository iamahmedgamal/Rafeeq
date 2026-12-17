// Match a reported barcode to the bundled product directory, ignoring leading zeros (GTIN-13 vs GTIN-14).
const strip = code => String(code || '').replace(/\D/g, '').replace(/^0+/, '')
export function bundledProductFor(gtin, seed = []) {
  const key = strip(gtin)
  if (!key) return null
  return (Array.isArray(seed) ? seed : []).find(row => strip(row?.gtin) === key) || null
}
export function missLabel(gtin, seed, lang='ar') {
  const hit = bundledProductFor(gtin, seed)
  if (!hit) return { inBundle: false, text: lang==='en'?'Not in bundle: new product':'مش في الحزمة: منتج جديد' }
  const name = String(hit.name || hit.nameEn || '').trim().slice(0, 80)
  return { inBundle: true, text: (lang==='en'?'In bundle (change report): ':'في الحزمة (بلاغ تغيير): ') + (name || hit.brand || '') }
}
