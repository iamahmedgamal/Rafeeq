import fs from 'node:fs'
import {BOYCOTT_BRAND_REFERENCE as existing} from '../src/data/boycottBrandReference.js'
import {canonicalBrandKey} from '../src/data/brandAliases.js'
const additions=[
 {brand:'Twinkies',company:'Edita Food Industries S.A.E. (Egypt, regional trademark owner)',tier:'egypt-local-verified',source:'https://edita.com.eg/edita-expands-ownership-of-hohos-twinkies-tiger-tail-brands-across-africa/',checkedAt:'2026-11-30'},
 {brand:'Tiger Tail',company:'Edita Food Industries S.A.E. (Egypt, regional trademark owner)',tier:'egypt-local-verified',source:'https://edita.com.eg/edita-expands-ownership-of-hohos-twinkies-tiger-tail-brands-across-africa/',checkedAt:'2026-11-30'},
 {brand:'HoHos',company:'Edita Food Industries S.A.E. (Egypt)',tier:'egypt-local-verified',source:'https://edita.com.eg/our-brands/',checkedAt:'2026-11-30'},
 {brand:'Molto',company:'Edita Food Industries S.A.E. (Egypt, listed on EGX)',tier:'egypt-local-verified',source:'https://edita.com.eg/our-brands/molto/',checkedAt:'2026-11-30'},
 {brand:'Cocoa Lovers',company:'BiscoMisr, HSA Group (ARMA Group Egypt)',tier:'not-boycotted-verified',source:'https://www.armagroupeg.com/bisco-misr-products/cocoa-lovers/',checkedAt:'2026-11-30'},
 {brand:'Datto',company:'BiscoMisr, HSA Group (ARMA Group Egypt)',tier:'not-boycotted-verified',source:'https://www.armagroupeg.com/bisco-masr/',checkedAt:'2026-11-30'}
]
for(const row of additions){const found=existing.find(e=>canonicalBrandKey(e.brand)===canonicalBrandKey(row.brand));if(found&&row.brand==='Twinkies'){const p=new URL('../src/data/boycottBrandReference.js',import.meta.url);let text=fs.readFileSync(p,'utf8');const start=text.indexOf('  {\n    "brand": "Twinkies"');const end=text.indexOf('\n  }',start)+4;if(start<0)throw Error('Twinkies block not found');text=text.slice(0,start)+JSON.stringify(row,null,2).replace(/^/gm,'  ')+text.slice(end);fs.writeFileSync(p,text)}}
if(additions.length){const p=new URL('../src/data/boycottBrandReference.js',import.meta.url),s=fs.readFileSync(p,'utf8'),i=s.indexOf('  ...IDENTITY_BRAND_REFERENCE');fs.writeFileSync(p,s.slice(0,i).replace(/[\s,]*$/,'')+',\n'+additions.filter(r=>!existing.some(e=>canonicalBrandKey(e.brand)===canonicalBrandKey(r.brand))).map(r=>JSON.stringify(r,null,2).replace(/^/gm,'  ')).join(',\n')+',\n'+s.slice(i))}
console.log(additions.map(r=>r.brand))
