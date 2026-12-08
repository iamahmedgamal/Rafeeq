import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {exchangeRateLabel, exchangeRateValue} from '../src/utils/exchangeDisplay.js'
import {convertExchangeAmount} from '../src/utils/exchangeRates.js'

// Ahmed, 8 Dec: the row prints 1 USD = 54.09 while the quick calculator multiplied the stored 54.0863,
// so 100 دولار answered 5,408.63 beside a row that says 5,409.00. Same gap on all six currencies, both
// directions, and 37 pounds out on 10,000 dollars. What is shown has to multiply to what is shown.
const stored={USD:54.0863,EUR:58.7012,SAR:14.4219,AED:14.7155,GBP:68.4432,KWD:176.3311}

test('the calculator multiplies the rate the row prints, on every currency',()=>{
  for(const [code,rate] of Object.entries(stored)){
    const printed=exchangeRateValue(rate)
    assert.equal(exchangeRateLabel(rate),printed.toFixed(2),code+' row')
    assert.equal(Number(convertExchangeAmount(100,printed).toFixed(2)),Number((100*printed).toFixed(2)),code+' calculator')
  }
})

test('the gap Ahmed measured is closed in both directions',()=>{
  const printed=exchangeRateValue(54.0863)
  assert.equal(Number((100*printed).toFixed(2)),5409)
  assert.equal(Number((10000*printed).toFixed(2)),540900)
  assert.equal(Number(convertExchangeAmount(540900,printed,true).toFixed(2)),10000)
})

test('the quick calculator is handed the printed rate, not the stored one',()=>{
  const src=readFileSync(new URL('../src/components/Abroad.jsx',import.meta.url),'utf8')
  assert.match(src,/convertExchangeAmount\(egpInput, exchangeRateValue\(rates\.rates\[convCur\]\)/)
  assert.ok(!/convertExchangeAmount\(egpInput, rates\.rates\[convCur\]/.test(src),'the raw stored rate no longer reaches the calculator')
})
