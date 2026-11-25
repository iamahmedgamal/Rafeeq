import test from 'node:test'
import assert from 'node:assert/strict'
import {validateProductImageFile,productImageDimensions,prepareProductImage} from '../src/utils/productImageUpload.js'
test('product image bounded file validation',()=>{
  for(const type of ['image/jpeg','image/png','image/webp','image/gif'])assert.equal(validateProductImageFile({size:100,type}),true)
  for(const f of [null,{size:0,type:'image/png'},{size:10485761,type:'image/png'},{size:1,type:'image/svg+xml'},{size:-1,type:'image/jpeg'},{size:NaN,type:'image/png'}])assert.equal(validateProductImageFile(f),false)
})
test('product image dimensions preserve aspect ratio and refuse unsafe canvases',()=>{
  assert.deepEqual(productImageDimensions(800,400),{width:256,height:128})
  assert.deepEqual(productImageDimensions(10,20),{width:10,height:20})
  for(const pair of [[0,2],[9000,1],[8192,8192],[Infinity,3],[1.2,5]])assert.equal(productImageDimensions(...pair),null)
})
test('product image decode, canvas failure, oversize output, abort and timeout clean up',async()=>{
  const old={Image:globalThis.Image,document:globalThis.document,create:URL.createObjectURL,revoke:URL.revokeObjectURL}
  let image,revoked=0,mode='ok'
  URL.createObjectURL=()=> 'blob:fixture';URL.revokeObjectURL=()=>revoked++
  globalThis.Image=class{constructor(){image=this;this.naturalWidth=300;this.naturalHeight=150}set src(v){this.value=v}}
  globalThis.document={createElement:()=>({getContext:()=>mode==='canvas'?null:{drawImage(){}},toDataURL:()=>mode==='output'?'data:broken':'data:image/webp;base64,YQ=='})}
  const file={size:100,type:'image/png'}
  try{
    let p=prepareProductImage(file);image.onload();assert.equal(await p,'data:image/webp;base64,YQ==');assert.equal(revoked,1)
    p=prepareProductImage(file);image.onerror();await assert.rejects(p,/decode/)
    mode='canvas';p=prepareProductImage(file);image.onload();await assert.rejects(p,/canvas/)
    mode='output';p=prepareProductImage(file);image.onload();await assert.rejects(p,/output/)
    mode='ok';p=prepareProductImage(file);image.naturalWidth=9000;image.onload();await assert.rejects(p,/dimensions/)
    const controller=new AbortController();p=prepareProductImage(file,{signal:controller.signal});controller.abort();await assert.rejects(p,/cancelled/);assert.equal(image.onload,null)
    p=prepareProductImage(file,{timeoutMs:1});await assert.rejects(p,/timeout/)
    assert.equal(revoked,7)
    await assert.rejects(prepareProductImage({size:0,type:'image/png'}),/file/)
  }finally{globalThis.Image=old.Image;globalThis.document=old.document;URL.createObjectURL=old.create;URL.revokeObjectURL=old.revoke}
})
