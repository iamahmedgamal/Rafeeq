// EAN-13 renderer: writes /tmp/bc/barcode.ppm and decodes it back through zxing, the decoder the scanner uses.
import fs from 'node:fs'
const L=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011']
const G=['0100111','0110011','0011011','0100001','0011101','0111001','0000101','0010001','0001001','0010111']
const R=['1110010','1100110','1101100','1000010','1011100','1001110','1010000','1000100','1001000','1110100']
const P=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL']
export function ean13(code){
  const d=[...code].map(Number)
  let bits='101'
  const pat=P[d[0]]
  for(let i=1;i<=6;i++) bits+=(pat[i-1]==='L'?L:G)[d[i]]
  bits+='01010'
  for(let i=7;i<=12;i++) bits+=R[d[i]]
  bits+='101'
  return bits
}
export function render(code,{W=1280,H=720,scale=5,barH=320}={}){
  const bits=ean13(code)
  const quiet=11, mods=bits.length+quiet+7
  const width=mods*scale
  const x0=Math.floor((W-width)/2), y0=Math.floor((H-barH)/2)
  const px=Buffer.alloc(W*H*3,255)
  for(let m=0;m<bits.length;m++){
    if(bits[m]!=='1')continue
    const x=x0+(quiet+m)*scale
    for(let y=y0;y<y0+barH;y++)for(let dx=0;dx<scale;dx++){const i=(y*W+x+dx)*3;px[i]=0;px[i+1]=0;px[i+2]=0}
  }
  return {W,H,px}
}
const code=process.argv[2]||'6223000350065'
const {W,H,px}=render(code)
fs.writeFileSync('/tmp/bc/barcode.ppm',Buffer.concat([Buffer.from(`P6\n${W} ${H}\n255\n`),px]))
// decode with the same zxing path the scanner uses
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {dirname,resolve} from 'node:path'
const __dirname=dirname(fileURLToPath(import.meta.url))
const require=createRequire(import.meta.url)
const z=require('@zxing/library')
const lum=new Uint8ClampedArray(W*H)
for(let i=0;i<W*H;i++)lum[i]=(px[i*3]*299+px[i*3+1]*587+px[i*3+2]*114)/1000
const src=new z.RGBLuminanceSource(lum,W,H)
const mf=new z.MultiFormatReader()
mf.setHints(new Map([[z.DecodeHintType.POSSIBLE_FORMATS,[z.BarcodeFormat.EAN_13]], [z.DecodeHintType.TRY_HARDER,true]]))
let out=''
try{out=mf.decode(new z.BinaryBitmap(new z.HybridBinarizer(src))).getText()}catch(e){out='DECODE FAILED: '+e.message}
console.log('decoded:',JSON.stringify(out),'expected:',code)
