import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {communityDeletePrompt} from '../src/utils/communityDelete.js'

test('community deletion prompt names the exact kind and bounded content, not app deletion',()=>{
  for (const type of ['post','comment']) {
    const p=communityDeletePrompt(type,'  نص\nالمشاركة '.repeat(20))
    assert.equal(p.title,type==='post'?'حذف المنشور':'حذف التعليق')
    assert.ok(p.message.includes('«نص المشاركة'))
    assert.ok(p.message.includes('مش هتقدر ترجعه من التطبيق'))
    assert.ok(p.message.includes('سجل الإدارة'))
    assert.ok(!p.message.includes('حذف التطبيق'))
    assert.ok(p.message.length<220)
  }
})
test('community deletion prompt does not falsely promise permanent record erasure',()=>{
  assert.ok(!communityDeletePrompt('post').message.includes('نهائي'))
  assert.throws(()=>communityDeletePrompt('app'))
  assert.throws(()=>communityDeletePrompt('account'))
})
test('community uses explicit confirmation, actor binding, duplicate guard, bounded request and cancel',()=>{
  const s=fs.readFileSync(new URL('../src/components/Community.jsx',import.meta.url),'utf8')
  assert.ok(s.includes('const requestDelete ='))
  assert.ok(s.includes('const confirmDelete = async'))
  assert.ok(s.includes('auth.currentUser.uid !== deleteTarget.actorUid'))
  assert.ok(s.includes('deleteFlight.current = true'))
  assert.ok(s.includes('withRequestDeadline(async signal') && s.includes('if (signal.aborted)'))
  assert.ok(s.includes('onCancel={cancelDelete} onConfirm={confirmDelete}'))
  assert.ok(!s.includes('onClick={() => deleteItem('))
})
