import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
const require=createRequire(import.meta.url)
const root=path.resolve(new URL('..',import.meta.url).pathname)
const fixture={schemaVersion:1,items:[
 {kind:'nileBusRoute',itemId:'nb_qanater',sourceUrl:'https://example.test/route-proof',sourceDate:'2026-12-01',patch:{departs:'TEST DEPARTURE'}},
 {kind:'nileBusNotice',itemId:'main',sourceUrl:'https://example.test/notice-proof',sourceDate:'2026-12-02',patch:{note:'TEST NOTICE'}},
 {kind:'vaccineEvidenceNote',itemId:'rotavirus',sourceUrl:'https://www.edaegypt.gov.eg/test-proof.pdf',sourceDate:'2026-12-03',patch:{summary:'TEST MEDICAL COPY'}},
 {kind:'holidayRow',itemId:'2027-01-07',sourceUrl:'https://cabinet.gov.eg/test-proof',sourceDate:'2026-12-01',patch:{name:'TEST HOLIDAY',closes:'confirmed'}},
 {kind:'independenceText',itemId:'main',patch:{textAr:'TEST INDEPENDENCE'}},
 {kind:'socialLink',itemId:'facebook',patch:{name:'Facebook',url:'https://example.test/profile-proof'}},
 {kind:'officialSource',itemId:'digital',sourceUrl:'https://digital.gov.eg/',sourceDate:'2026-12-01',patch:{name:'TEST PORTAL',domain:'digital.gov.eg'}}
]}

test('actual consuming screens render resolved copy and the matching source/date together',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'published-render-'))
 try{
  const entry=`import React from 'react';import {renderToStaticMarkup as render} from 'react-dom/server';
import N from './src/components/NileBusCard.jsx';import V from './src/components/VaccineEvidence.jsx';import H from './src/components/HolidaysCard.jsx';import I from './src/components/IndependenceBanner.jsx';import S from './src/components/SocialLinks.jsx';import O from './src/components/OfficialSources.jsx';
export const frames={n:render(<N/>),v:render(<V itemId="v_r1"/>),h:render(<H/>),i:render(<I compact/>),s:render(<S/>),o:render(<O/>)};`
  const out=path.join(dir,'render.cjs')
  await build({stdin:{contents:entry,resolveDir:root,loader:'jsx'},bundle:true,platform:'node',format:'cjs',jsx:'automatic',define:{'import.meta.env':'{}'},outfile:out,plugins:[{name:'published-fixture',setup(b){b.onLoad({filter:/\/HolidaysCard\.jsx$/},args=>({contents:fs.readFileSync(args.path,'utf8').replace('useState(false)','useState(true)'),loader:'jsx'}));b.onLoad({filter:/\/publishedConfig\.js$/},()=>({contents:`export const usePublishedConfig=(_kind,normalize)=>normalize(${JSON.stringify(fixture)})`,loader:'js'}))}}]})
  const {frames}=require(out)
  assert.match(frames.n,/TEST DEPARTURE/)
  assert.match(frames.n,/https:\/\/example.test\/route-proof/)
  assert.match(frames.n,/1 ديسمبر 2026/)
  assert.match(frames.n,/https:\/\/example.test\/notice-proof/)
  assert.match(frames.n,/2 ديسمبر 2026/)
  assert.match(frames.v,/TEST MEDICAL COPY/)
  assert.match(frames.v,/https:\/\/www.edaegypt.gov.eg\/test-proof.pdf/)
  assert.match(frames.v,/2026-12-03/)
  assert.match(frames.v,/تاريخ قراءة المصادر الأصلية/)
  assert.match(frames.v,/2026-11-26/)
  assert.match(frames.v,/مصدر التعديل المنشور/)
  assert.match(frames.h,/TEST HOLIDAY/)
  assert.match(frames.h,/الإجازة مؤكدة بقرار/)
  assert.match(frames.h,/https:\/\/cabinet.gov.eg\/test-proof/)
  // The holiday card source-edit day reads in words like every other day on a screen, not 01/12/2026. Ahmed, 9 Dec.
  assert.match(frames.h,/1 ديسمبر 2026/)
  assert.match(frames.i,/TEST INDEPENDENCE/)
  assert.match(frames.s,/https:\/\/example.test\/profile-proof/)
  assert.match(frames.o,/TEST PORTAL/)
  assert.match(frames.o,/مصدر التعديل/)
  assert.match(frames.o,/1 ديسمبر 2026/)
  if(process.env.RFQ_RENDER_EVIDENCE){fs.writeFileSync(process.env.RFQ_RENDER_EVIDENCE,`<!doctype html><html dir="rtl" class="dark"><head><meta charset="utf-8"><style>${fs.readFileSync('/tmp/render/app.css','utf8')}</style></head><body style="background:#0c1722;color:white;padding:24px"><h1>TEST FIXTURES, NOT LIVE DATA</h1><div style="display:grid;gap:24px">${Object.values(frames).join('').replace(/<details/g,'<details open')}</div></body></html>`)}
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})
