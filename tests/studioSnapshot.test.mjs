import test from 'node:test'
import assert from 'node:assert/strict'
import {resolveStudioSnapshot} from '../src/admin/studioSnapshot.js'
const normalize=value=>Array.isArray(value?.items)?value:null
const full={items:['public','private']}
test('studio reads the exact current archive outside paged history rather than dropping private drafts',async()=>{let seen;assert.deepEqual(await resolveStudioSnapshot({version:'older-head',items:['public']},[{id:'newer-history',value:{items:[]}}],async id=>{seen=id;return full},normalize),full);assert.equal(seen,'older-head')})
test('studio uses matching loaded archive, supports unversioned legacy and absent heads',async()=>{const noRead=()=>{throw Error('unexpected read')};assert.deepEqual(await resolveStudioSnapshot({version:'head'},[{id:'head',value:full}],noRead,normalize),full);assert.deepEqual(await resolveStudioSnapshot(full,[],noRead,normalize),full);assert.equal(await resolveStudioSnapshot(null,[],noRead,normalize),null)})
test('missing, denied and malformed exact archives fail closed instead of exposing a saveable public-only studio',async()=>{for(const read of [async()=>undefined,async()=>({items:'invalid'}),async()=>{throw Error('denied')}])await assert.rejects(resolveStudioSnapshot({version:'head',items:['public']},[],read,normalize))})
