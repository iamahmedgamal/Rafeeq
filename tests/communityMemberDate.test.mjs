import test from 'node:test'
import assert from 'node:assert/strict'
import {memberRecordedDate} from '../src/admin/communityMemberDate.js'
test('community member dates accept recorded strings and Firestore timestamps',()=>{assert.equal(memberRecordedDate({firstSeen:'2026-11-17T12:00:00Z'}),'2026-11-17');assert.equal(memberRecordedDate({firstSeen:{toDate:()=>new Date('2026-11-17T12:00:00Z')}}),'2026-11-17');assert.equal(memberRecordedDate({},{createdAt:{seconds:1794916800}}),'2026-11-17')})
test('malformed member date falls back without crashing or inventing a date',()=>{assert.equal(memberRecordedDate({firstSeen:{invalid:true}},{createdAt:'2026-11-17T12:00:00Z'}),'2026-11-17');assert.equal(memberRecordedDate({firstSeen:{toDate(){throw Error('bad')}}},{createdAt:null}),'—');assert.equal(memberRecordedDate({firstSeen:'bad'}),'—');assert.equal(memberRecordedDate(),'—')})
