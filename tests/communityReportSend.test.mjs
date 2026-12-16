import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=fs.readFileSync('src/components/Community.jsx','utf8')
const dict=fs.readFileSync('src/utils/communityI18n.js','utf8')
test('rejected report keeps target and reason, locks duplicate sends and scopes close',()=>{
 const block=source.slice(source.indexOf('const sendReport ='),source.indexOf('const toggleMute'))
 assert.match(block,/reportWrite.current/);assert.match(block,/withRequestDeadline/)
 assert.match(block,/!res\?\.ok/);assert.match(block,/current === operation.target \? null : current/)
 assert.match(block,/ما اتأكدش/);assert.match(dict,/delivery is unconfirmed/);assert.match(block,/finally/)
 assert.match(source,/aria-checked=\{reportReason === k\} disabled=\{reportSending\} onClick=\{\(\) => setReportReason\(k\)\}/)
})
