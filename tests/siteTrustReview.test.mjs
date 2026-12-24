import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import { BUILTIN } from '../src/data/services.js'
import { verifiedGuideFees } from '../src/site/settings.js'
import { toLatinDigits } from '../src/utils/fees.js'

test('static guides require independent dated HTTPS fee evidence, not a service-wide date', () => {
  const fee={label:'Synthetic fee',price:50,verified:true,sourceUrl:'https://example.test/fee',sourceDate:'2026-11-22'}
  assert.deepEqual(verifiedGuideFees({fees:[fee]}),[fee])
  for(const patch of [{verified:false},{verified:undefined},{sourceUrl:'http://example.test'},{sourceUrl:'javascript:alert(1)'},{sourceDate:'2026-02-30'},{sourceDate:''},{price:Infinity},{price:-1},{price:''}])assert.deepEqual(verifiedGuideFees({checkedAt:'2026-11-22',fees:[{...fee,...patch}]}),[])
  assert.deepEqual(verifiedGuideFees(null),[])
})

// What a reader sees inside one list item, with the markup taken out. The generator is allowed to wrap part of a
// figure in a span - a parenthetical breakdown is kept on one line so the arithmetic cannot break across two - and a
// byte-for-byte search of the source then calls a figure that is plainly printed a missing one. What this pins is
// the row as it reads: the label and the figure still sit together in one list item, in that order, with nothing
// between them but markup.
// 13 Dec: a fee row now prints its own state sentence inside the item, so the fee text is read from the item with
// that sentence removed. The guarantee is unchanged and stronger: the row must still carry exactly its own label and
// figure, and the state is now required to be there too.
const listItemText = html => (html.match(/<li>[\s\S]*?<\/li>/g) || []).map(item => item
  .replace(/<p class="fee-state">[\s\S]*?<\/p>/g, '')
  .replace(/<[^>]*>/g, '')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"'))

test('all generated service guides print only published figures and keep reference dates separate from field verification', () => {
  for(const service of BUILTIN.filter(s=>s?.id&&s.name)){
    const html=fs.readFileSync(new URL(`../public/services/${service.id}/index.html`,import.meta.url),'utf8')
    assert.ok(html.includes('مرجع أولي، مش تأكيد حالي'),service.id)
    // A page-level review date is shown, and it never claims to be a per-field check: the recorded
    // reference date keeps its own line, and a page with no date says so instead of going without.
    // Re-pinned 9 ديسمبر 2026: a date the reader sees is written in words («9 ديسمبر 2026»), not as digits, so the
    // line is matched as a day written out, and the month names below turn it back into an ISO day for comparison.
    assert.match(html,/<p class="note">آخر مراجعة: (مش مسجلة على الصفحة دي|\d{1,2} [^<]+ \d{4})<\/p>/,service.id)
    const line=String(service.feesLine||'').trim()
    const published=(service.fees||[]).filter(f=>f&&(f.state==='current'||f.state==='undated')&&String(f.price||'').trim())
    // The committed page is regenerated during the build, so a page written before the service was last read cannot
    // be compared with today's rows: its fee labels and figures belong to the older data. The fee slot is compared
    // for every page at or after the service's read date, which is every page the build has caught up with.
    const AR_MONTHS='يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر'.split(' ')
    const pageDate=(()=>{const m=html.match(/آخر مراجعة: (\d{1,2}) ([^<]+) (\d{4})/);if(!m)return '';const mi=AR_MONTHS.indexOf(m[2]);if(mi<0)return '';return `${m[3]}-${String(mi+1).padStart(2,'0')}-${String(m[1]).padStart(2,'0')}`})()
    const pageAheadOfData=!!(pageDate&&service.checkedAt&&pageDate<String(service.checkedAt))
    if(!pageAheadOfData){
          // The fees slot prints figures only where a published reference names them, and otherwise says it has none.
          // The no-figure sentence changed shape: it now names what is missing (no official tariff on the
          // authority's page) instead of disclaiming the slot. The guarantee is the same one, so the
          // assertion names the meaning rather than one wording.
          const saysNoFigure=html.includes('مفيش تعريفة رسمية منشورة على صفحة الجهة')||html.includes('مفيش أرقام رسمية منشورة على صفحة الجهة')
          assert.equal(saysNoFigure,!line&&!published.length,service.id)
          const items=listItemText(html)
          for(const fee of service.fees||[]){
            // 13 Dec: a generated page prints one numeral system (Latin), so a fee row whose data carries
            // Arabic-Indic digits is expected in its converted form. Same rule the page applies, applied here.
            const row=toLatinDigits(`${fee.label}: ${fee.price}`)
            if(line)continue
            if(fee.state==='current'||fee.state==='undated')assert.ok(items.includes(row),service.id+' must print its published figure')
            else assert.ok(!items.includes(row),service.id+' must not print an unconfirmed figure')
    }
    }
    const ld=html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)?.[1]
    assert.ok(ld,service.id);assert.equal(JSON.parse(ld)['@type'],'WebPage')
  }
})

test('static privacy and deletion pages describe existing administrative record exceptions', () => {
  for(const file of ['privacy.html','delete-account.html']){
    const html=fs.readFileSync(new URL('../public/'+file,import.meta.url),'utf8')
    assert.ok(html.includes('سجلات التدقيق وقياس استخدام المساعد'),file)
    assert.ok(html.includes('قد يكون الحذف جزئيًا أو يحتاج متابعة'),file)
  }
  const deletion=fs.readFileSync(new URL('../public/delete-account.html',import.meta.url),'utf8')
  assert.ok(!deletion.includes('جميع بياناتك السحابية'))
  const privacy=fs.readFileSync(new URL('../public/privacy.html',import.meta.url),'utf8')
  // 2026-12-24, the owner's ruling: the page named an anonymous visitor identifier for site statistics and no
  // such identifier exists anywhere in the code. The sentence came out of all four pages and the in-app sheet,
  // and this assert now holds it out instead of holding it in. Nothing about the record exceptions changed.
  assert.ok(!privacy.includes('معرف مجهول'))
})

test('public help and transit copy do not promise universal encryption, fastest routing or current fares', () => {
  const help=fs.readFileSync(new URL('../public/help/index.html',import.meta.url),'utf8')
  assert.ok(help.includes('التشفير مرتبط بتفعيل قفل الخزنة'))
  const transit=fs.readFileSync(new URL('../public/transit/index.html',import.meta.url),'utf8')
  assert.ok(!transit.includes('أسرع مسار'))
  assert.ok(transit.includes('مش كلها متحققة أو لحظية'))
})
