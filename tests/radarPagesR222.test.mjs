import test from 'node:test'
import assert from 'node:assert/strict'
import {RADAR_LISTS,mergeRadarPage,radarPageResult} from '../src/admin/radarPages.js'
const docs=n=>Array.from({length:n},(_,i)=>({id:'record-'+i,data:()=>({title:'Fictional '+i})}))
test('radar list page sizes retain lookahead without losing the cursor or source identity',()=>{
 for(const config of Object.values(RADAR_LISTS)){const result=radarPageResult(docs(config.size+1),config.size);assert.equal(result.rows.length,config.size);assert.equal(result.more,true);assert.equal(result.cursor.id,'record-'+(config.size-1));assert.equal(radarPageResult(docs(1),config.size).more,false)}
})
test('radar continuation merges by storage ID without duplicating already loaded rows',()=>{const before=[{id:'a',title:'Old'},{id:'b'}],next=[{id:'a',title:'New'},{id:'c'}];assert.deepEqual(mergeRadarPage(before,next,true),[{id:'a',title:'New'},{id:'b'},{id:'c'}]);assert.deepEqual(mergeRadarPage(before,next,false),next);assert.equal(before[0].title,'Old')})
