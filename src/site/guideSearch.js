import { catalogSearchKey } from '../utils/catalogBrowse.js'

const synonyms = {
  '/services/id-card/': 'بطاقة شخصية البطاقه تجديد بطاقة الرقم القومي',
  '/services/id-lost/': 'بطاقة ضاعت بدل فاقد',
  '/services/birth-cert/': 'مولود شهادة ميلاد كمبيوتر',
  '/services/criminal-record/': 'فيش وتشبيه صحيفة جنائية',
  '/services/passport/': 'باسبور استخراج جواز سفر',
  '/services/passport-renew/': 'تجديد الباسبور جواز سفر',
  '/transit/': 'اتوبيسات باص مواصلات موقف'
}
const clean = s => catalogSearchKey(s).replace(/ة/g,'ه').replace(/(^| )ال/g,'$1')
export function searchGuides(rows, query) {
  const key = clean(query)
  if (!key) return []
  const words = key.split(' ')
  return rows.map(([label, href]) => {
    const title = clean(label)
    const full = title + ' ' + clean(synonyms[href])
    const score = !words.every(w => full.includes(w)) ? 0 : title === key ? 4
      : title.startsWith(key) ? 3 : title.includes(key) ? 2 : 1
    return { label, href, score }
  }).filter(row => row.score).sort((a,b) => b.score-a.score)
}
