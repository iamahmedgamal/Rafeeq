import {collection,documentId,getDocsFromServer,limit,orderBy,query,startAfter} from 'firebase/firestore'
import {db} from '../firebase'
export const SETTINGS_VERSION_PAGE=15
export async function readSettingsVersionPage(kind,after=null){
 if(!['liveControl','entitlements','cardTemplates','profileAssets','prayerCard'].includes(kind))throw Error('Unsupported version kind')
 const snapshot=await getDocsFromServer(query(collection(db,'settings',kind,'versions'),orderBy('publishedAt','desc'),orderBy(documentId(),'desc'),...(after?[startAfter(after)]:[]),limit(SETTINGS_VERSION_PAGE+1))),page=snapshot.docs.slice(0,SETTINGS_VERSION_PAGE)
 return {rows:page.map(row=>({...row.data(),id:row.id})),cursor:page.at(-1)||null,more:snapshot.docs.length>SETTINGS_VERSION_PAGE}
}
