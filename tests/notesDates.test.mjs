import test from 'node:test';import assert from 'node:assert/strict';import{BUILTIN}from'../src/data/services.js';
// A note may say what a source publishes, but it may not carry a hand-typed date newer than every
// date field the record itself holds. The page prints the field, so a later date in the prose can
// only disagree with what the visitor is shown. Added 2026-12-07: twelve records claimed a 7 December
// re-read while their own checkedAt still said 26 November, and nothing caught it.
const MONTH={'يناير':'01','فبراير':'02','مارس':'03','أبريل':'04','مايو':'05','يونيو':'06','يوليو':'07','أغسطس':'08','سبتمبر':'09','أكتوبر':'10','نوفمبر':'11','ديسمبر':'12'};
const AR='٠١٢٣٤٥٦٧٨٩';
const en=s=>[...s].map(c=>AR.includes(c)?String(AR.indexOf(c)):c).join('');
const isoOf=(d,m,y)=>({d:en(d),m:MONTH[m],y:en(y)});
const FIELDS=['checkedAt','verifiedAt','legacyVerifiedAt','feesReadAt'];
test('no note carries a hand-typed date later than the newest date field on its own record',()=>{
  const bad=[];
  for(const r of BUILTIN){
    const fields=FIELDS.map(k=>String(r[k]||'').slice(0,10)).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
    const newest=fields[fields.length-1];
    if(!newest)continue;
    for(const m of String(r.note||'').matchAll(/([٠-٩0-9]{1,4})\s+(يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر)\s+([٠-٩0-9]{4})/g)){
      const {d,m:mo,y}=isoOf(m[1],m[2],m[3]);
      if(!mo)continue;
      const iso=`${y}-${mo}-${String(d).padStart(2,'0')}`;
      if(iso>newest)bad.push(`${r.id}: the note says ${iso}, the newest date field on the record is ${newest}`);
    }
  }
  assert.deepEqual(bad,[],'a hand-typed date in a note is newer than the record\'s own date fields, so the page and the prose disagree:\n'+bad.join('\n'));
});
