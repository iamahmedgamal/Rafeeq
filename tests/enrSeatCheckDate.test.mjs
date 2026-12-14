import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { arDate } from '../src/utils/dateFormat.js'
const require=createRequire(import.meta.url)
const root=path.resolve(nativeFilePath(new URL('..',import.meta.url)))

// The seat check sits inside a card that is a recorded trip on its own date. Asking the booking site about
// today while the card says 23/11 puts a seat count for one day next to a fare for another, so this renders
// the real component and holds it to the card's date.

const todayCairo=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'})
const card={train:{no:'903'},from:'CAIRO',to:'ALEXANDRIA'}

async function loadSeat(){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'enr-seat-'))
  try{
    const out=path.join(dir,'seat.cjs')
    const entry=`import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import Seat from './src/components/EnrSeatCheck.jsx';export const renderSeat=props=>renderToStaticMarkup(React.createElement(Seat,props))`
    await build({stdin:{contents:entry,resolveDir:root,loader:'jsx'},bundle:true,platform:'node',format:'cjs',jsx:'automatic',define:{'import.meta.env':'{}'},outfile:out,logLevel:'silent'})
    return require(out).renderSeat
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
}

const renderSeat=await loadSeat()

test('a card whose day has gone hides the check and keeps a link that still works',()=>{
  const markup=renderSeat({...card,cardDate:'2020-01-05'})
  assert.doesNotMatch(markup,/اعرف المقاعد المتاحة/,'no seat check on a card whose day has gone')
  assert.doesNotMatch(markup,/تاريخ السفر للمقاعد/,'no date field either: there is nothing to pick')
  assert.doesNotMatch(markup,/محطة قيام القطار للحجز/,'the station pickers belong to the check')
  assert.match(markup,new RegExp(`departure=${todayCairo()}`),'the booking link asks about today')
  assert.doesNotMatch(markup,/departure=2020-01-05/,'a dead date lands on a page with nothing to sell')
})

test('a card dated today or later asks about the card\'s own date',()=>{
  const future='2099-03-04'
  const markup=renderSeat({...card,cardDate:future})
  assert.match(markup,/اعرف المقاعد المتاحة/,'a card that has not passed keeps the check')
  // The day is a picker button now, so it carries the date as the text a person reads rather than an input value.
  // Decision, 9 Dec: the picker's label is written in words like every other day a reader sees.
  assert.ok(markup.includes(arDate(future)),'the date field starts on the card date, not today')
})

test('a card with no date of its own still asks about today',()=>{
  const markup=renderSeat(card)
  assert.match(markup,/اعرف المقاعد المتاحة/)
  assert.ok(markup.includes(arDate(todayCairo())),'without a card date the field still starts today')
})
