import test from 'node:test'
import assert from 'node:assert/strict'
import {rewardRevisionMatches} from '../server/_rewards.js'
test('reward editor revision distinguishes absent record from changed/deleted record',()=>{assert.equal(rewardRevisionMatches({expectedRevision:null},null),true);assert.equal(rewardRevisionMatches({expectedRevision:null},{updateTime:'new'}),false);assert.equal(rewardRevisionMatches({expectedRevision:'old'},{updateTime:'new'}),false);assert.equal(rewardRevisionMatches({expectedRevision:'old'},null),false);assert.equal(rewardRevisionMatches({expectedRevision:'current'},{updateTime:'current'}),true)})
test('old client compatibility remains explicit and does not claim stale-tab protection',()=>{assert.equal(rewardRevisionMatches({},{updateTime:'current'}),true);assert.equal(rewardRevisionMatches({expectedRevision:undefined},{updateTime:'current'}),false)})
