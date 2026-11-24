import test from 'node:test'
import assert from 'node:assert/strict'
import {createExportSession} from '../src/admin/exportSession.js'
test('export generation rejects late results after account switch, including switch back',()=>{const s=createExportSession();s.account('a');const a=s.capture();assert.equal(s.valid(a,'a'),true);assert.equal(s.valid(a,'b'),false);s.account('b');assert.equal(s.valid(a,'b'),false);s.account('a');assert.equal(s.valid(a,'a'),false);const fresh=s.capture();assert.equal(s.valid(fresh,'a'),true);s.dispose();assert.equal(s.valid(fresh,'a'),false)})
test('signed out export cannot start and same-account event preserves generation',()=>{const s=createExportSession();assert.equal(s.valid(s.capture(),null),false);s.account('a');const token=s.capture();s.account('a');assert.equal(s.valid(token,'a'),true);s.account(null);assert.equal(s.valid(token,'a'),false)})
