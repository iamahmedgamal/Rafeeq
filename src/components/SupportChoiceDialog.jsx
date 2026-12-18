import {X,Heart} from 'lucide-react'
import {useEffect,useState} from 'react'
import {doc,getDocFromServer} from 'firebase/firestore'
import {db} from '../firebase'
import {instapayUrlFor,paypalUrlFor} from '../utils/paymentLinks.js'
import {InstaPayLogo,PayPalLogo} from './PayBrandLogos'
import {useModal} from '../utils/useModal'
export default function SupportChoiceDialog({open,onClose,lang='ar',externalModalRef}){
 const en=lang==='en',ownPanel=useModal(open&&!externalModalRef,onClose),panel=externalModalRef||ownPanel
 // Public projection only: settings/supportLinks carries the two support destinations and nothing else.
 // The full settings/pricing document (amounts, note, retired fields) never reaches a visitor's browser.
 const [links,setLinks]=useState(null)
 useEffect(()=>{if(!open)return;let live=true;getDocFromServer(doc(db,'settings','supportLinks')).then(s=>{if(live)setLinks(s.exists()?s.data():null)}).catch(()=>{if(live)setLinks(null)});return()=>{live=false}},[open])
 if(!open)return null
 return <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4 backdrop-blur-sm" dir={en?'ltr':'rtl'}><section ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="support-choice-title" className="w-full max-w-sm space-y-4 rounded-3xl bg-white p-5 text-nile shadow-2xl dark:bg-night-2 dark:text-white"><div className="flex items-center justify-between gap-3"><h2 id="support-choice-title" className="flex items-center gap-2 text-base font-extrabold"><Heart size={20}/>{en?'Support Rafeeq':'ادعم رفيق'}</h2><button type="button" onClick={onClose} aria-label={en?'Close support choices':'إغلاق اختيارات الدعم'} className="grid h-11 w-11 place-items-center rounded-full hover:bg-paper dark:hover:bg-night"><X size={18}/></button></div><p className="text-xs leading-6">{en?'Optional support for the developer, with no Pro subscription, points, badge or extra features in return. Your chosen payment service opens outside Rafeeq. Check the recipient and amount there before you confirm.':'دعم اختياري للمطور، من غير اشتراك رفيق Pro أو نقاط أو شارة أو مزايا مقابله. وسيلة الدفع اللي تختارها هتفتح خارج رفيق. راجع المستلم والمبلغ هناك قبل التأكيد.'}</p><div className="grid gap-2"><a href={instapayUrlFor(links)} target="_blank" rel="noreferrer" className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-brand p-3 text-sm font-bold text-white"><InstaPayLogo/>{en?'InstaPay':'إنستا باي'}</a><a href={paypalUrlFor(links)} target="_blank" rel="noreferrer" className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-line p-3 text-sm font-bold dark:border-night-line"><PayPalLogo/>PayPal</a></div><p className="text-xs leading-6 text-slate-500 dark:text-slate-300">{en?'Opening a link does not mean a payment was made. InstaPay needs its app. No payment details are entered in Rafeeq.':'فتح الرابط مش معناه إن الدفع تم. إنستا باي محتاج التطبيق بتاعه. رفيق مش بيطلب منك بيانات الدفع.'}</p><button type="button" onClick={onClose} className="min-h-11 w-full rounded-xl border border-line p-2 text-xs font-bold dark:border-night-line">{en?'Not now':'مش دلوقتي'}</button></section></div>
}
