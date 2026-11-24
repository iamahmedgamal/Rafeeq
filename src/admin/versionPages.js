import {collection,documentId,getDocsFromServer,limit,orderBy,query,startAfter,where} from 'firebase/firestore'
import {db} from '../firebase'
export const VERSION_PAGE_SIZE=50
export async function readVersionPage({collectionName,field,target,after=null}){
 const snapshot=await getDocsFromServer(query(collection(db,collectionName),where(field,'==',target),orderBy(documentId()),...(after?[startAfter(after)]:[]),limit(VERSION_PAGE_SIZE+1)))
 const page=snapshot.docs.slice(0,VERSION_PAGE_SIZE)
 return {entries:page.map(row=>({id:row.id,data:row.data()})),cursor:page.at(-1)||null,more:snapshot.docs.length>VERSION_PAGE_SIZE}
}
export function mergeVersionEntries(previous,page){return [...new Map([...previous,...page].map(row=>[row.id,row])).values()]}
