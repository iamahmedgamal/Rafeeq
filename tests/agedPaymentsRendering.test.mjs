import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
const result=await build({entryPoints:['src/admin/AgedPaymentsStatus.jsx'],bundle:true,platform:'node',format:'esm',write:false,external:['react','react-dom'],jsx:'automatic'})
const source=result.outputFiles[0].text.replace(/from "(react(?:\/jsx-runtime)?)"/g,(_,name)=>'from '+JSON.stringify(import.meta.resolve(name)))
const {default:Status}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
const render=(state,value)=>renderToStaticMarkup(React.createElement(Status,{state,value}))
test('server-confirmed numeric zero renders once, not as a stray React conditional child',()=>{
 const markup=render('ready',0)
 assert.match(markup,/<strong>0<\/strong>/)
 assert.doesNotMatch(markup,/<\/strong>0/)
})
test('other source and bounded fallback states retain their meaning',()=>{
 assert.match(render('ready',2),/<strong>2<\/strong>/)
 assert.doesNotMatch(render('error',null),/<strong>0<\/strong>/)
 assert.match(render('ready',{count:0,scanned:500,partial:true}),/على الأقل 0/)
 assert.match(render('ready',{count:0,scanned:2,partial:false}),/<strong>0<\/strong>/)
})
