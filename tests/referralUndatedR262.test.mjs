import test from 'node:test'
import assert from 'node:assert/strict'
import {referralMetrics} from '../src/admin/referralMetrics.js'
import {dailySeries} from '../src/admin/analytics.js'
test('undated valid referral counts and historical bonuses do not invent dated chart entries',()=>{const dated={id:'dated',ts:new Date('2026-11-24T10:00:00Z'),status:'registered',inviterUid:'a',inviteeUid:'b',inviterBonus:15,inviteeBonus:5},undated={...dated,id:'undated',inviteeUid:'c'};delete undated.ts;const metric=referralMetrics([],[dated,undated]);assert.equal(metric.total,2);assert.equal(metric.points,40);assert.equal(dailySeries(metric.rows,row=>row.ts,30,Date.parse('2026-11-24T12:00:00Z')).reduce((sum,row)=>sum+row.y,0),1)})
