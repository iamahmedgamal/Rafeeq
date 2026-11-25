import test from 'node:test'
import assert from 'node:assert/strict'
import {newDirectorySearch,scanDirectoryBlock,DIRECTORY_SCAN_BLOCK} from '../src/admin/directorySearch.js'
const rows=(n,start=0,match=false)=>Array.from({length:n},(_,i)=>({id:'uid-'+String(i+start).padStart(5,'0'),data:{uid:'wrong',name:match?'أحمدُ بحث':'Other'}}))
test('explicit block stops at10pages, resumes both sources and deduplicates provider UIDs including undated tail',async()=>{
 const sources={users:rows(1047),communityProfiles:rows(3,1045,true)};sources.users[1046].data.name='أحمد بحث'
 const requests=[],readPage=async q=>{requests.push(q);return sources[q.source].filter(x=>!q.after||x.id>q.after).slice(0,q.limit)}
 let result=await scanDirectoryBlock(newDirectorySearch('احمد'),{readPage});assert.equal(requests.length,DIRECTORY_SCAN_BLOCK);assert.equal(result.state.scanned,1000);assert.equal(result.state.complete,false);assert.equal(result.state.matches.length,0)
 result=await scanDirectoryBlock(result.state,{readPage});assert.equal(result.state.scanned,1050);assert.equal(result.state.complete,true);assert.equal(result.state.matches.length,3);assert.equal(result.state.matches.find(x=>x.uid==='uid-01046').records.users.name,'أحمد بحث');assert.ok(result.state.matches.find(x=>x.uid==='uid-01046').records.communityProfiles);assert.ok(result.state.matches.every(x=>x.uid!=='wrong'))
})
test('failed page retains exact source cursor counts and prior results, retry is explicit',async()=>{
 const requests=[];let fail=true
 const readPage=async q=>{requests.push(q);if(q.after&&fail)throw Error('denied');return q.after?[]:rows(100,0,true)}
 let result=await scanDirectoryBlock(newDirectorySearch('احمد'),{readPage});assert.equal(result.error,true);assert.equal(result.state.scanned,100);assert.equal(result.state.matches.length,100);assert.equal(result.state.cursor,'uid-00099');const failed=requests.at(-1)
 fail=false;await scanDirectoryBlock(result.state,{readPage});assert.deepEqual(requests[2],failed)
})
test('cancel or unmount discards in-flight page; malformed order, oversized and duplicate pages fail closed',async()=>{
 let stopped=false;const initial=newDirectorySearch('member');const result=await scanDirectoryBlock(initial,{readPage:async()=>{stopped=true;return rows(10)},stopped:()=>stopped});assert.equal(result.state.scanned,0);assert.equal(result.paused,true)
 for(const response of [rows(101),[...rows(2).reverse()],[rows(1)[0],rows(1)[0]],null,[{id:'bad/id',data:{}}]]){const next=await scanDirectoryBlock(initial,{readPage:async()=>response});assert.equal(next.error,true);assert.equal(next.state.scanned,0)}
})
test('read failures never become confirmed empty; exact full last page needs explicit empty end',async()=>{
 let calls=0;const result=await scanDirectoryBlock(newDirectorySearch('nobody'),{readPage:async q=>{calls++;return q.after?[]:rows(100)}});assert.equal(result.state.complete,true);assert.equal(result.state.scanned,200);assert.equal(calls,4);assert.equal(result.state.matches.length,0)
 await assert.rejects(scanDirectoryBlock(newDirectorySearch('x'),{readPage:async()=>[]}),/two characters/)
})
