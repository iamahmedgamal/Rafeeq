import { BrowserMultiFormatReader } from '@zxing/browser'
import { BarcodeFormat, DecodeHintType, MultiFormatReader, BinaryBitmap, HybridBinarizer, RGBLuminanceSource } from '@zxing/library'
import { codeFromBarcodeDetection } from './products.js'
import { nextScanHold, scanDelay, distinctScanCodes, SCAN_CONFIRM_MIN_GAP_MS, SCAN_STEADY_READS } from './scanHold.js'

const formats = {
  [BarcodeFormat.EAN_8]:'ean_8', [BarcodeFormat.EAN_13]:'ean_13',
  [BarcodeFormat.UPC_A]:'upc_a', [BarcodeFormat.UPC_E]:'upc_e', [BarcodeFormat.QR_CODE]:'qr_code'
}
const nativeFormats = ['ean_13','ean_8','upc_a','upc_e','qr_code']

function hints() {
  return new Map([
    [DecodeHintType.POSSIBLE_FORMATS,Object.keys(formats).map(Number)],
    [DecodeHintType.TRY_HARDER,true]
  ])
}

function reader() {
  return new BrowserMultiFormatReader(hints(), { delayBetweenScanAttempts:300 })
}

function lookupCode(result) {
  const format=formats[result?.getBarcodeFormat()]
  return format ? codeFromBarcodeDetection({format,rawValue:result.getText()}) : ''
}

// Decode a greyscale frame (one byte per pixel). Returns a valid product code or ''.
// A wrong or unreadable frame returns '' so the live scan keeps going instead of stopping.
export function decodeGrayFrame(width,height,gray) {
  const rgba=new Uint8ClampedArray(width*height*4)
  for(let i=0;i<gray.length;i++){const v=gray[i];rgba[i*4]=v;rgba[i*4+1]=v;rgba[i*4+2]=v;rgba[i*4+3]=255}
  return decodeRgbaFrame(width,height,rgba)
}

export function decodeRgbaFrame(width,height,rgba) {
  const lum=new Uint8ClampedArray(width*height)
  for(let i=0;i<lum.length;i++)lum[i]=(rgba[i*4]*299+rgba[i*4+1]*587+rgba[i*4+2]*114)/1000
  const source=new RGBLuminanceSource(lum,width,height)
  const mf=new MultiFormatReader()
  mf.setHints(hints())
  try {return lookupCode(mf.decode(new BinaryBitmap(new HybridBinarizer(source))))}
  catch {return ''}
}

async function nativeDetector() {
  try {
    if(typeof window==='undefined'||!('BarcodeDetector' in window))return null
    const supported=await window.BarcodeDetector.getSupportedFormats?.()
    const list=nativeFormats.filter(f=>!supported||supported.includes(f))
    return list.length?new window.BarcodeDetector({formats:list}):null
  } catch {return null}
}

// The confirming read has to come from a frame the loop has not looked at yet. Where the browser can
// report a presented frame, the loop waits for one; the minimum gap is the guarantee everywhere else
// (an older WebView has no requestVideoFrameCallback, and the timer still outlasts a frame).
export function waitForFreshFrame(video, gapMs = SCAN_CONFIRM_MIN_GAP_MS) {
  const gap = Math.max(0, gapMs)
  return new Promise(resolve => {
    let frameSeen = typeof video?.requestVideoFrameCallback !== 'function'
    let gapDone = false
    let gapTimer = 0, releaseTimer = 0
    const settle = () => {
      if (!(frameSeen && gapDone)) return
      clearTimeout(gapTimer); clearTimeout(releaseTimer)
      resolve()
    }
    gapTimer = setTimeout(() => { gapDone = true; settle() }, gap)
    // A hook that never delivers a frame must not hold the scan: the gap alone releases the loop.
    releaseTimer = setTimeout(() => { frameSeen = true; gapDone = true; settle() }, gap * 2)
    if (!frameSeen) {
      try { video.requestVideoFrameCallback(() => { frameSeen = true; settle() }) } catch { frameSeen = true; settle() }
    }
  })
}

// Live scan. Opens the camera at a readable resolution with continuous focus, then reads frames
// until the same valid product barcode comes back on a later frame (steadyReads). onStatus gets a
// short state so the screen is never silent; onCandidate reports every read so the screen can show
// the digits while it waits. The scan resolves only on a steady code, and the screen still asks
// before it looks the product up: one frame is a guess, and the second read comes from a frame that
// arrived after it. Two different barcodes in the strip are never resolved here - onAmbiguous gets
// both numbers and the screen lets the person pick.
export async function scanProductVideo(video, onResult, onStatus=()=>{}, { steadyReads = SCAN_STEADY_READS, onCandidate = ()=>{}, onAmbiguous = ()=>{} } = {}) {
  const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{
    facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080},
    advanced:[{focusMode:'continuous'}]
  }})
  const [track]=stream.getVideoTracks()
  try {await track?.applyConstraints?.({advanced:[{focusMode:'continuous'}]})} catch {/* focus control is optional */}
  // Wide strip centred on the barcode area: hardware zoom when the camera offers it, otherwise a centred CSS zoom.
  let hardwareZoom=false
  try {
    const zoom=track?.getCapabilities?.().zoom
    if(zoom&&Number.isFinite(zoom.max)&&zoom.max>1){
      const target=Math.min(zoom.max,Math.max(zoom.min||1,2))
      await track.applyConstraints({advanced:[{zoom:target}]})
      hardwareZoom=true
    }
  } catch {/* zoom is optional */}
  video.style.transformOrigin='center center'
  video.style.transform=hardwareZoom?'none':'scale(1.8)'
  video.srcObject=stream
  await video.play().catch(()=>{})
  const detector=await nativeDetector()
  const canvas=document.createElement('canvas')
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  // One region of the frame, decoded on its own. The strip and each of its halves go through here, so a
  // second barcode in the strip is found by decoding it, not by guessing where it would be.
  const readRegion=(sx,sy,sw,sh)=>{
    if(!(sw>0&&sh>0))return ''
    canvas.width=sw;canvas.height=sh
    ctx.drawImage(video,sx,sy,sw,sh,0,0,sw,sh)
    return decodeRgbaFrame(sw,sh,ctx.getImageData(0,0,sw,sh).data)
  }
  let stopped=false,frames=0,timer=0,misread=0,hold=null
  const stop=()=>{stopped=true;clearTimeout(timer);stream.getTracks().forEach(t=>t.stop());video.srcObject=null;video.style.transform='none'}
  const tick=async()=>{
    if(stopped)return
    try {
      const w=video.videoWidth,h=video.videoHeight
      if(w&&h){
        frames++
        let code=''
        let strip=null
        if(detector){
          const found=await detector.detect(video).catch(()=>[])
          const read=[]
          for(const f of found){const c=codeFromBarcodeDetection({format:f.format,rawValue:f.rawValue});if(c)read.push(c);else misread++}
          // A camera that reports two barcodes in one frame is not offering a scan to guess at.
          const several=distinctScanCodes(read)
          if(several.length>1){stop();onAmbiguous(several);return}
          code=several[0]||''
        }
        if(!code){
          // centre band, full resolution: barcodes are small, shrinking the frame loses the bars
          const cw=Math.min(Math.round(w*(hardwareZoom?0.85:0.6)),1280),ch=Math.round(h*(hardwareZoom?0.45:0.35)),sx=Math.round((w-cw)/2),sy=Math.round((h-ch)/2)
          strip={cw,ch,sx,sy}
          code=readRegion(sx,sy,cw,ch)
        }
        if(code){
          // A second product in the same strip: three overlapping windows decoded on their own, so a
          // barcode that straddles the middle is still caught whole by one of them. Whichever code the
          // decoder happened to return first is exactly the scan that slips past the person.
          if(strip){
            const windows=[[0,0.5],[0.25,0.75],[0.5,1]]
            const several=distinctScanCodes([code,...windows.map(([from,to])=>readRegion(strip.sx+Math.round(strip.cw*from),strip.sy,Math.round(strip.cw*(to-from)),strip.ch))])
            if(several.length>1){stop();onAmbiguous(several);return}
          }
          hold=nextScanHold(hold,code,{required:steadyReads})
          onCandidate(hold.code,hold.reads)
          if(hold.steady){stop();onResult(hold.code);return}
          // One read is a guess. The second one comes from a frame that arrived after this one, never
          // from this frame read again a millisecond later.
          await waitForFreshFrame(video)
          if(stopped)return
          timer=setTimeout(tick,0)
          return
        }
        if(frames%10===0)onStatus(misread?'قريبنا: قرّب الباركود وثبّت الموبايل.':'بدوّر على الباركود… قرّب وخلّي الخطوط مفرودة.')
      }
    } catch {/* skip a bad frame */}
    timer=setTimeout(tick,scanDelay({native:!!detector}))
  }
  tick()
  // attempts() is the number of frames this scan has decoded, so a scan's real rate can be measured
  // rather than assumed.
  return {stop,attempts:()=>frames}
}

export async function scanProductImage(file) {
  const url=URL.createObjectURL(file)
  try {return lookupCode(await reader().decodeFromImageUrl(url))}
  finally {URL.revokeObjectURL(url)}
}
