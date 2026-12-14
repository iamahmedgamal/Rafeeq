import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { METRO_LINES, solveMetroRoute } from '../src/data/transit.js'
const require=createRequire(import.meta.url)
const root=path.resolve(nativeFilePath(new URL('..',import.meta.url)))

// At a transfer the card used to say only «بدّل في X إلى Y», which leaves out what the person actually does
// there: walk to the other platform and wait for the next train. It also left the fare ambiguous, so someone
// could read one ticket per line. No minute figures: we have no published source for the walk or the wait.

async function loadCard(){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'metro-card-'))
  try{
    const out=path.join(dir,'card.cjs')
    const entry=`import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import Card from './src/components/MetroRouteSummary.jsx';export const renderCard=props=>renderToStaticMarkup(React.createElement(Card,props))`
    await build({stdin:{contents:entry,resolveDir:root,loader:'jsx'},bundle:true,platform:'node',format:'cjs',jsx:'automatic',define:{'import.meta.env':'{}'},outfile:out,logLevel:'silent'})
    return require(out).renderCard
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
}

const renderCard=await loadCard()
const from=METRO_LINES.line1.stations[0]
const to=METRO_LINES.line3.stations[0]
const route=solveMetroRoute(from,to)
const transferNote=()=>{
  const markup=renderCard({route,stations:[]})
  const match=markup.match(/بدّل في[\s\S]{0,400}?<\/p>/)
  assert.ok(match,'the route has an interchange but the card printed no transfer note')
  return match[0]
}

test('a route with an interchange renders a transfer note',()=>{
  assert.ok(route&&route.interchanges.length>0,`${from} to ${to} should need a change of line`)
  assert.match(transferNote(),/امشِ/,'the walk to the other platform is named')
})

test('the note names the wait as well as the walk',()=>{
  assert.match(transferNote(),/استنى/,'waiting for the next train is named')
})

test('the note carries no minute figure, because we have no published source for one',()=>{
  const note=transferNote()
  assert.equal(/[0-9٠-٩]/.test(note),false,`no number belongs in this line: ${note}`)
})

test('the note does not tell anyone a transfer costs a second ticket',()=>{
  const note=transferNote()
  assert.equal(/تذكرة تانية|تذكرتين|تذكرة جديدة/.test(note),false,'the fare is one ticket for the journey')
  assert.match(note,/مشوار كله/,'the fare on the card is said to cover the whole trip')
})
