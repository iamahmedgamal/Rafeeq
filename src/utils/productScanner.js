import { BrowserMultiFormatReader } from '@zxing/browser'
import { BarcodeFormat, DecodeHintType } from '@zxing/library'
import { codeFromBarcodeDetection } from './products.js'

const formats = {
  [BarcodeFormat.EAN_8]:'ean_8', [BarcodeFormat.EAN_13]:'ean_13',
  [BarcodeFormat.UPC_A]:'upc_a', [BarcodeFormat.UPC_E]:'upc_e', [BarcodeFormat.QR_CODE]:'qr_code'
}

function reader() {
  return new BrowserMultiFormatReader(new Map([
    [DecodeHintType.POSSIBLE_FORMATS,Object.keys(formats).map(Number)]
  ]), { delayBetweenScanAttempts:300 })
}

function lookupCode(result) {
  const format=formats[result?.getBarcodeFormat()]
  return format ? codeFromBarcodeDetection({format,rawValue:result.getText()}) : ''
}

export function scanProductVideo(video, onResult) {
  return reader().decodeFromConstraints({audio:false,video:{facingMode:{ideal:'environment'}}},video,(result,_error,controls)=>{
    if(!result)return
    const code=lookupCode(result)
    controls.stop()
    onResult(code)
  })
}

export async function scanProductImage(file) {
  const url=URL.createObjectURL(file)
  try {return lookupCode(await reader().decodeFromImageUrl(url))}
  finally {URL.revokeObjectURL(url)}
}
