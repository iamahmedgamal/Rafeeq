import test from 'node:test'
import assert from 'node:assert/strict'
import {isDownloadClick} from '../src/admin/eventKinds.js'
test('old and prefixed download events count; visits, installs and lookalikes do not',()=>{
 assert.equal(isDownloadClick('landing_download'),true); assert.equal(isDownloadClick('landing_download:2.10.54'),true)
 for (const p of ['landing_visit','install','landing_downloaded','xlanding_download:1',null,undefined,5]) assert.equal(isDownloadClick(p),false)
})
import fs from 'node:fs'
test('timeline counts download clicks with the shared helper; the overview row is gone; visit metric removed',()=>{
 const o=fs.readFileSync(new URL('../src/admin/AdminOverview.jsx',import.meta.url),'utf8'),t=fs.readFileSync(new URL('../src/admin/ActivityTimeline.jsx',import.meta.url),'utf8')
 // The overview's download-click row was removed on 12 Dec 2026 with the honest-empty-states pack: it counted clicks
 // inside the last N sampled events, so a week with no clicks read as a zero next to a real one. The timeline still
 // counts them, through the same helper, so that half of the guard stays. What it protected: one shared
 // isDownloadClick, never a second inline copy of the prefix rule, and no resurrection of the removed visit metric.
 assert.ok(!o.includes('isDownloadClick(e.p)')&&!o.includes('DOWNLOAD_CLICK_NOTE')&&!o.includes("e.p==='landing_visit'"))
 assert.ok(t.includes('isDownloadClick(e.p)'))
})
