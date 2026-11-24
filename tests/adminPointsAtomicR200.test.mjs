import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {adminPointsLedgerWrite} from '../server/_pointsLedger.js'
import {fromFsDoc} from '../server/_firebaseAdmin.js'
const input={root:'projects/fixture/databases/(default)/documents',id:'entry',uid:'member',delta:-7,reason:'  correction  ',actor:'staff@example.test',at:'2026-11-24T08:00:00.000Z'}
test('legacy adjustment ledger preserves exact delta/unit/reason with create-only identity',()=>{const write=adminPointsLedgerWrite(input);assert.equal(write.update.name,input.root+'/pointsLedger/entry');assert.deepEqual(write.currentDocument,{exists:false});assert.deepEqual(fromFsDoc(write.update),{uid:'member',delta:-7,category:'admin_adjustment',reason:'correction',refId:'member',actor:input.actor,createdAt:input.at});assert.equal(adminPointsLedgerWrite({...input,delta:0}),null)})
test('admin adjustment includes ledger before same commit, with no post-commit best-effort entry',()=>{const source=fs.readFileSync('api/community.js','utf8').split("if (action === 'admin_update_user')")[1].split("if (action === 'admin_grant_pro')")[0];assert.ok(source.indexOf('writes.push(pointsEntry)')<source.indexOf('`${base}:commit`'));assert.ok(!source.includes('await writePointsLedger'));assert.ok(source.includes('updateTime: currentRaw.updateTime'));assert.ok(!source.includes('pointsBalances'))})
