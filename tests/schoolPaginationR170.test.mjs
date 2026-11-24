import assert from 'node:assert/strict'
import test from 'node:test'
import {mergeManagedSchoolPage,SCHOOL_MANAGED_LIMIT} from '../src/utils/schoolSourceRead.js'
test('managed school pages retain stable identity, replace duplicates and reach beyond 400',()=>{let rows=[];for(let page=0;page<5;page++)rows=mergeManagedSchoolPage(rows,Array.from({length:100},(_,i)=>({id:'school-'+(page*100+i),name:'Fictional '+(page*100+i)})));assert.equal(rows.length,500);rows=mergeManagedSchoolPage(rows,[{id:'school-0',name:'Moved school'},{id:'school-500',name:'Tail'}]);assert.equal(rows.length,501);assert.equal(rows[0].name,'Moved school');assert.equal(rows.at(-1).id,'school-500');assert.equal(SCHOOL_MANAGED_LIMIT,100)})
