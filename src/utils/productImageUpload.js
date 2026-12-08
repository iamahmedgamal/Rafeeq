export const PRODUCT_IMAGE_MAX_BYTES = 10 * 1024 * 1024
export function validateProductImageFile(file) {
  return !!file && Number.isSafeInteger(file.size) && file.size > 0 && file.size <= PRODUCT_IMAGE_MAX_BYTES && ['image/jpeg','image/png','image/webp','image/gif'].includes(file.type)
}
export function productImageDimensions(width, height) {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1 || width > 8192 || height > 8192 || width * height > 32000000) return null
  const scale = Math.min(1, 256 / Math.max(width, height))
  return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))}
}
export function prepareProductImage(file, {signal, timeoutMs=15000} = {}) {
  if (!validateProductImageFile(file)) return Promise.reject(Error('file'))
  return new Promise((resolve,reject)=>{
    const image=new Image(),url=URL.createObjectURL(file)
    let done=false,timer
    const finish=(error,value)=>{
      if(done)return
      done=true;clearTimeout(timer);signal?.removeEventListener('abort',abort)
      image.onload=null;image.onerror=null;image.src='';URL.revokeObjectURL(url)
      if(error)reject(error);else resolve(value)
    }
    const abort=()=>finish(Error('cancelled'))
    if(signal?.aborted){abort();return}
    signal?.addEventListener('abort',abort,{once:true})
    timer=setTimeout(()=>finish(Error('timeout')),timeoutMs)
    image.onerror=()=>finish(Error('decode'))
    image.onload=()=>{
      try{
        const size=productImageDimensions(image.naturalWidth,image.naturalHeight)
        if(!size)throw Error('dimensions')
        const canvas=document.createElement('canvas');canvas.width=size.width;canvas.height=size.height
        const context=canvas.getContext('2d');if(!context)throw Error('canvas')
        context.drawImage(image,0,0,size.width,size.height)
        let data=canvas.toDataURL('image/webp',0.82)
        if(data.length>160000 || !/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(data))data=canvas.toDataURL('image/jpeg',0.72)
        if(data.length>160000 || !/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(data))throw Error('output')
        finish(null,data)
      }catch(error){finish(error)}
    }
    image.src=url
  })
}
