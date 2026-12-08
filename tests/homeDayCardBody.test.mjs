import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const home = fs.readFileSync(new URL('../src/components/HomeHub.jsx', import.meta.url), 'utf8')
const day = home.slice(home.indexOf("{day&&<div"), home.indexOf("{ex&&<div"))

test('the day card says what it is, like every other card on the home screen', () => {
  assert.ok(day.includes('cardDesc(day)'), 'the day card must render its description')
  assert.ok(/cardDesc\(day\)[\s\S]{0,200}className="rf-tap mt-2/.test(day), 'the description sits between the title and the button')
})

test('the description it renders is the card data, not a written-in sentence', () => {
  const desc = home.slice(home.indexOf('const cardDesc='), home.indexOf('const cardDesc=') + 400)
  assert.ok(desc.includes("c.id==='cards'"), 'the cards entry reads the card data')
  assert.ok(desc.includes('c.d'), 'the Arabic text comes from the card definition')
})
