import test from 'node:test'
import assert from 'node:assert/strict'
import {isDownloadClick} from '../src/admin/eventKinds.js'
test('old and prefixed download events count; visits, installs and lookalikes do not',()=>{
 assert.equal(isDownloadClick('landing_download'),true); assert.equal(isDownloadClick('landing_download:2.10.54'),true)
 for (const p of ['landing_visit','install','landing_downloaded','xlanding_download:1',null,undefined,5]) assert.equal(isDownloadClick(p),false)
})
import fs from 'node:fs'
test('overview and timeline use the shared helper; visit metric removed',()=>{
 const o=fs.readFileSync(new URL('../src/admin/AdminOverview.jsx',import.meta.url),'utf8'),t=fs.readFileSync(new URL('../src/admin/ActivityTimeline.jsx',import.meta.url),'utf8')
 assert.ok(o.includes('isDownloadClick(e.p)')&&o.includes('DOWNLOAD_CLICK_NOTE')&&!o.includes("e.p==='landing_visit'")); assert.ok(t.includes('isDownloadClick(e.p)'))
})
