import test from 'node:test'
import assert from 'node:assert/strict'
import { documentTransform, FULL_DOCUMENT } from '../src/utils/documentScan.js'
import { budgetPeriod, monthBudget } from '../src/utils/budgetTotals.js'

test('document scan maps a slanted paper to the four edges of a rectangular page', () => {
  const points=[[10,12],[84,7],[94,89],[4,95]]
  const transform=documentTransform(points,501,701)
  assert.equal(transform.map(0,0)[0],50)
  for (const [index,[u,v]] of [[0,0],[1,0],[1,1],[0,1]].entries()) {
    const [x,y]=transform.map(u,v)
    assert.ok(Math.abs(x-points[index][0]*5)<1e-6)
    assert.ok(Math.abs(y-points[index][1]*7)<1e-6)
  }
  assert.equal(documentTransform(FULL_DOCUMENT,800,600).width,800)
  assert.equal(documentTransform([[0,0],[50,100],[90,10],[0,100]],500,600),null)
})

test('recorded monthly budgets exclude other months and keep income separate in Cairo time', () => {
  assert.equal(budgetPeriod('2026-10-31T23:00:00Z'),'2026-11')
  const rows=[
    {date:'2026-11-01',amount:50},
    {date:'2026-11-01',amount:1800,kind:'income'},
    {date:'2026-10-01',amount:500}
  ]
  const totals=monthBudget(rows,[{at:'2026-10-31T23:00:00Z',fare:20},{at:'2026-10-20T23:00:00Z',cost:70}],'2026-11')
  assert.deepEqual(totals,{rows:rows.slice(0,2),spending:70,income:1800,transit:20})
})

test('studio cards limit public copy to sourced, approved palette templates', async () => {
  const { cardsStudio } = await import('../src/utils/cardsStudio.js')
  const card={id:'fixture',title:'Card',body:'General information',source:'https://example.test/source',palette:'nile',published:true}
  assert.deepEqual(cardsStudio({schemaVersion:1,templates:[card]}).templates,[card])
  assert.equal(cardsStudio({schemaVersion:1,templates:[card,card]}),null)
  assert.equal(cardsStudio({schemaVersion:1,templates:[{...card,palette:'url(unsafe)'}]}),null)
  assert.equal(cardsStudio({schemaVersion:1,templates:[{...card,source:'javascript:test'}]}),null)
  const stamped={...card,updatedAt:'2026-12-05T09:30:00.000Z'}
  assert.deepEqual(cardsStudio({schemaVersion:1,templates:[stamped]}).templates,[stamped])
  assert.deepEqual(cardsStudio({schemaVersion:1,templates:[{...card,updatedAt:'not-a-date'}]}).templates,[card])
})

test('cosmetic availability uses Cairo dates and preserves VIP grants for the owner route', async () => {
  const { cosmeticTargets, rewardInSeason, validAvatarImage } = await import('../src/utils/cosmetics.js')
  assert.ok(!cosmeticTargets('avatar').some(item=>item.vipOnly))
  assert.ok(cosmeticTargets('avatar',true).some(item=>item.vipOnly))
  assert.equal(rewardInSeason({seasonStart:'2026-11-01'},Date.parse('2026-10-31T23:00:00Z')),true)
  assert.equal(rewardInSeason({seasonEnd:'2026-11-01'},Date.parse('2026-11-01T23:00:00Z')),false)
  assert.equal(validAvatarImage('https://example.test/avatar'),false)
  assert.equal(validAvatarImage('data:image/svg+xml;base64,YQ=='),false)
})
