import {useEffect,useRef,useState} from 'react'
import {collection,documentId,getDocsFromServer,limit,orderBy,query,startAfter} from 'firebase/firestore'
import {db} from '../firebase'
import {Button,Card} from './ui'
export default function ProductHistory({productId,disabled}){
 const[rows,setRows]=useState([]),[cursor,setCursor]=useState(null),[more,setMore]=useState(false),[state,setState]=useState('idle'),[error,setError]=useState('')
 const lock=useRef(false),epoch=useRef(0)
 useEffect(()=>{epoch.current++;setRows([]);setCursor(null);setMore(false);setState('idle');setError('');return()=>{epoch.current++}},[productId])
 const load=async(append=false)=>{
  if(disabled||lock.current||!productId||productId.includes('/'))return
  lock.current=true;setState('loading');setError('');const request=epoch.current
  try{const snapshot=await getDocsFromServer(query(collection(db,'products',productId,'history'),orderBy(documentId()),...(append&&cursor?[startAfter(cursor)]:[]),limit(26))),page=snapshot.docs.slice(0,25)
   if(request!==epoch.current)return
   const next=page.map(row=>({...row.data(),id:row.id}));setRows(previous=>append?[...new Map([...previous,...next].map(row=>[row.id,row])).values()]:next);setCursor(page.at(-1)||null);setMore(snapshot.docs.length>25);setState('ready')
  }catch{if(request===epoch.current){setError('تاريخ المنتج ما اتحمّلش. النتائج السابقة والمؤشر محفوظين، جرّب تاني.');setState('error')}}finally{lock.current=false}
 }
 return <Card title="تاريخ قرارات المنتج"><p className="break-all text-xs">الهوية: {productId}</p><p className="text-xs leading-6">القرارات المسجلة وقت النشر أو الإخفاء. السجل القديم مش نسخة كاملة من كل حقول المنتج، ومفيش استعادة تلقائية من سجل ناقص. ترتيب ثابت بالهوية، مش الأحدث،25 قرار في الدفعة. القراءة مش لقطة ثابتة لكل التاريخ.</p><div className="my-3 flex flex-wrap gap-2"><Button disabled={disabled||state==='loading'} onClick={()=>load(false)}>تحميل تاريخ قرارات المنتج</Button>{more&&<Button disabled={disabled||state==='loading'} onClick={()=>load(true)}>تحميل 25 قرار أقدم في الترتيب</Button>}</div>{state==='loading'&&<p role="status">جاري قراءة تاريخ المنتج…</p>}{error&&<p role="alert">{error}</p>}{state!=='idle'&&<p role="status">محمّل {rows.length} قرار.{state==='ready'&&!more?' تم الوصول لنهاية القراءة دي.':''}</p>}{rows.map(row=><details key={row.id} className="my-2 min-w-0 rounded-xl border p-3 text-xs"><summary className="cursor-pointer break-words font-bold">{row.listed===true?'نشر':row.listed===false?'إخفاء':'حالة نشر غير مسجلة'} · <bdi>{typeof row.at==='string'?row.at:'تاريخ غير متاح'}</bdi> · {row.classification||'تصنيف غير مسجل'}</summary><pre dir="ltr" className="mt-2 whitespace-pre-wrap break-all text-left">{JSON.stringify(row,null,2)}</pre></details>)}</Card>
}
