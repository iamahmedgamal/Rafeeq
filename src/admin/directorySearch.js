import {catalogSearchKey} from '../utils/catalogBrowse.js'
export const DIRECTORY_SCAN_PAGE=100
export const DIRECTORY_SCAN_BLOCK=10
export const DIRECTORY_SCAN_SOURCES=['users','communityProfiles']
export function newDirectorySearch(term){return {term:catalogSearchKey(term),source:0,cursor:null,scanned:0,pages:0,matches:[],complete:false}}
export function directoryRowMatches(id,data,term){return [id,data.name,data.displayName,data.username,data.email,data.device].some(value=>catalogSearchKey(value).includes(term))}
// One explicitly requested block. No listeners, retries, background continuation or writes.
// Progress advances only after a validated successful page; a failed page is retried exactly.
export async function scanDirectoryBlock(state,{readPage,stopped=()=>false,onProgress=()=>{}}){
 let current={...state,matches:[...state.matches]}
 if(!current.term||current.term.length<2)throw Error('Search requires at least two characters')
 for(let n=0;n<DIRECTORY_SCAN_BLOCK&&!current.complete;n++){
  if(stopped())return {state:current,paused:true}
  let rows
  try{
   rows=await readPage({source:DIRECTORY_SCAN_SOURCES[current.source],after:current.cursor,limit:DIRECTORY_SCAN_PAGE})
   if(!Array.isArray(rows)||rows.length>DIRECTORY_SCAN_PAGE)throw Error('Malformed page')
   let previous=current.cursor
   for(const row of rows){
    if(!row||typeof row.id!=='string'||!row.id||row.id.includes('/')||previous!==null&&row.id<=previous||!row.data||typeof row.data!=='object'||Array.isArray(row.data))throw Error('Malformed or unordered row')
    previous=row.id
   }
  }catch{return {state:current,error:true}}
  if(stopped())return {state:current,paused:true}
  const matches=new Map(current.matches.map(row=>[row.uid,row]))
  for(const row of rows)if(directoryRowMatches(row.id,row.data,current.term)){
   const old=matches.get(row.id)||{uid:row.id,records:{}}
   const records={...old.records,[DIRECTORY_SCAN_SOURCES[current.source]]:Object.fromEntries(['name','displayName','username','email','device'].filter(key=>typeof row.data[key]==='string').map(key=>[key,row.data[key]]))}
   matches.set(row.id,{uid:row.id,records})
  }
  const ended=rows.length<DIRECTORY_SCAN_PAGE,source=current.source+(ended?1:0)
  current={...current,source,cursor:ended?null:rows.at(-1).id,scanned:current.scanned+rows.length,pages:current.pages+1,matches:[...matches.values()],complete:source>=DIRECTORY_SCAN_SOURCES.length}
  onProgress(current)
 }
 return {state:current,paused:!current.complete}
}
