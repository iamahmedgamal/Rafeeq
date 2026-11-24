import {resolve4} from 'node:dns/promises'
import {isIP} from 'node:net'
import http from 'node:http'
import https from 'node:https'

export const PUBLIC_PAGE_MAX_BYTES=256*1024
const deniedV4=[['0.0.0.0',8],['10.0.0.0',8],['100.64.0.0',10],['127.0.0.0',8],['169.254.0.0',16],['172.16.0.0',12],['192.0.0.0',24],['192.0.2.0',24],['192.88.99.0',24],['192.168.0.0',16],['198.18.0.0',15],['198.51.100.0',24],['203.0.113.0',24],['224.0.0.0',4],['240.0.0.0',4]]
const ipNumber=ip=>ip.split('.').reduce((n,v)=>(n*256+Number(v))>>>0,0)
export function isPublicV4(ip){return isIP(ip)===4&&!deniedV4.some(([base,bits])=>(ipNumber(ip)>>> (32-bits))===(ipNumber(base)>>>(32-bits)))}
export async function resolvePublicPage(value,resolver=resolve4){
 const url=new URL(value)
 if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.port&&!['80','443'].includes(url.port)||url.hash||url.hostname.length>253||url.href.length>2048)throw Error('Unsupported public page address')
 // IPv6 literals and IPv6-only hosts are not supported by this IPv4-pinned reader.
 if(url.hostname.includes(':')||url.hostname==='localhost'||url.hostname.endsWith('.localhost')||url.hostname.endsWith('.local')||!url.hostname.includes('.'))throw Error('Unsupported page host')
 const addresses=isIP(url.hostname)===4?[url.hostname]:await resolver(url.hostname)
 if(!Array.isArray(addresses)||!addresses.length||addresses.some(ip=>!isPublicV4(ip)))throw Error('Page host is not public IPv4')
 return{url,address:addresses[0]}
}
export function readPinnedPage({url,address},signal,requestFactory){return new Promise((resolve,reject)=>{
 const transport=url.protocol==='https:'?https:http
 const req=(requestFactory||transport.request)(url,{method:'GET',signal,agent:false,headers:{'User-Agent':'RafeeqDataExtractor/1.7','Accept':'text/html,text/plain;q=0.9','Accept-Encoding':'identity'},lookup:(_host,options,callback)=>callback(null,options.all?[{address,family:4}]:address,options.all?undefined:4)},res=>{
  if([301,302,303,307,308].includes(res.statusCode)){res.resume();resolve({status:res.statusCode,location:res.headers.location});return}
  if(res.statusCode!==200){res.destroy();reject(Error('Page unavailable'));return}
  if(!/^text\/(html|plain)(?:;|$)/i.test(res.headers['content-type']||'')||res.headers['content-encoding']&&!/^identity$/i.test(res.headers['content-encoding'])||Number(res.headers['content-length'])>PUBLIC_PAGE_MAX_BYTES){res.destroy();reject(Error('Unsupported page response'));return}
  let bytes=0;const chunks=[]
  res.on('data',chunk=>{bytes+=chunk.length;if(bytes>PUBLIC_PAGE_MAX_BYTES){reject(Error('Page too large'));res.destroy();return}chunks.push(chunk)})
  res.on('error',reject);res.on('end',()=>resolve({status:200,text:Buffer.concat(chunks).toString('utf8')}))
 });req.on('error',reject);req.end()
})}
export async function fetchPublicPage(value,{resolver=resolve4,reader=readPinnedPage,timeoutMs=6000}={}){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs)
 const aborted=new Promise((_,reject)=>controller.signal.addEventListener('abort',()=>reject(Error('Page read timed out')),{once:true}))
 try{
  let current=value
  for(let redirects=0;redirects<=2;redirects++){
   const target=await Promise.race([resolvePublicPage(current,resolver),aborted])
   const page=await Promise.race([reader(target,controller.signal),aborted])
   if(page.status===200){if(typeof page.text!=='string'||Buffer.byteLength(page.text)>PUBLIC_PAGE_MAX_BYTES)throw Error('Invalid page body');return{text:page.text,url:target.url.href}}
   if(![301,302,303,307,308].includes(page.status)||!page.location||redirects===2)throw Error('Unsupported page redirect')
   const next=new URL(page.location,target.url)
   if(target.url.protocol==='https:'&&next.protocol!=='https:')throw Error('Insecure page redirect')
   current=next.href
  }
 }finally{clearTimeout(timer)}
}
