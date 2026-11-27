import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
test('hidden fingerprints stay in the bundled datasets', () => {
  const products = readFileSync('src/data/productsSeed.js', 'utf8')
  const places = readFileSync('src/data/places.js', 'utf8')
  for (const fp of ['rfq-a7k2', 'rfq-m3q9', 'rfq-x5d1']) assert.ok(products.includes(`"fp": "${fp}"`))
  for (const fp of ['rfq-p4z8', 'rfq-j6w3', 'rfq-c2h7']) assert.ok(places.includes(`fp:'${fp}'`))
})
