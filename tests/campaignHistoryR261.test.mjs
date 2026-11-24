import test from 'node:test'
import assert from 'node:assert/strict'
import {CAMPAIGN_HISTORY_PAGE,campaignHistoryPage,mergeCampaignHistory} from '../src/admin/campaignHistory.js'
test('campaign history includes undated provider identities with25row lookahead',()=>{const docs=Array.from({length:26},(_,i)=>({id:String(i),data:()=>({title:'Message',id:'embedded'})})),page=campaignHistoryPage(docs);assert.equal(CAMPAIGN_HISTORY_PAGE,25);assert.equal(page.rows.length,25);assert.equal(page.rows[0].id,'0');assert.equal(page.cursor,docs[24]);assert.equal(page.more,true);assert.equal(campaignHistoryPage(docs.slice(0,25)).more,false);assert.deepEqual(campaignHistoryPage([]),{rows:[],cursor:null,more:false})})
test('campaign history merge keeps true identity and deduplicates retry',()=>assert.deepEqual(mergeCampaignHistory([{id:'a',title:'old'},{id:'b'}],[{id:'a',title:'fresh'},{id:'c'}]),[{id:'a',title:'fresh'},{id:'b'},{id:'c'}]))
