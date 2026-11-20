import { isValidHttpsUrl } from './dataValidation.js'
import { productBarcode, productSearchText } from './products.js'

export const PRODUCT_REVIEW_LEADS=[
  {name:'منتجات جهينة',source:'https://www.juhayna.com/',note:'مرجع مقترح. حدد المنتج وراجع الصفحة الرسمية والملصق.'},
  {name:'منتجات دينا فارمز',source:'https://www.dinafarms.com/',note:'مرجع مقترح. راجع وحدة المنتج والمنشأ من الملصق.'},
  {name:'منتجات إيديتا',source:'https://www.editafmcg.com/',note:'مرجع مقترح. راجع العلامة والمنتج في موقع الشركة وتقريرها.'},
  {name:'مراجعة المنتجات المذكورة في دليل الحملة',source:'https://bdsmovement.net/Guide-to-BDS-Boycott',note:'مرجع مرشح لنطاق الحملة. راجع أحدث نسخة واستخرج سجلًا منفصلًا لكل منتج بدليله.'}
]

export function productReviewBatch(value) {
  if(!Array.isArray(value)||!value.length||value.length>60)return null
  const seen=new Set()
  const rows=[]
  for(const row of value){
    const name=typeof row?.name==='string'?row.name.trim():''
    const note=typeof row?.note==='string'?row.note.trim():''
    const source=typeof row?.source==='string'?row.source.trim():''
    const gtin=productBarcode(row?.gtin)
    if(!name||name.length>100||note.length>500||source.length>500||!isValidHttpsUrl(source)||(row.gtin&&!gtin))return null
    const key=JSON.stringify([productSearchText(name),source,gtin])
    if(seen.has(key))return null
    seen.add(key)
    rows.push({name,source,note,gtin,key})
  }
  return rows
}
