import test from 'node:test'
import assert from 'node:assert/strict'
import {filterReviewSnapshot} from '../src/admin/filterReviewSnapshot.js'
test('filter decision snapshot includes target, full candidate, original revision and decision state',()=>{const a={source:'automatic_filter',status:'pending',targetType:'post',postId:'p',uid:'u',fullText:'Original',operation:'edit_post',baseUpdateTime:'v1',originalBody:'Published',tag:'experience'};for(const key of ['source','status','targetType','postId','uid','fullText','operation','baseUpdateTime','originalBody','tag'])assert.notDeepEqual(filterReviewSnapshot(a),filterReviewSnapshot({...a,[key]:'changed'}));assert.deepEqual(filterReviewSnapshot(a),filterReviewSnapshot({...a,id:'display',ts:{seconds:123},email:'display@example.test'}))})
