export default function OfficialSources({onClose,hideNotice=false}){
  return (
      <div className="space-y-3 text-xs leading-7 text-slate-600 dark:text-slate-300">
        {!hideNotice&&<p className="rounded-2xl bg-mint-wash/60 p-3 font-bold text-nile dark:bg-brand/15 dark:text-mint">رفيق تطبيق مستقل غير حكومي، ارجع للموقع الرسمي قبل أي إجراء</p>}
        <ul className="space-y-2">{[['khadamatmisr.gov.eg','بوابة خدمات مصر'],['moi.gov.eg','وزارة الداخلية'],['traffic.moi.gov.eg','المرور'],['cso.moi.gov.eg','الأحوال المدنية'],['mfa.gov.eg','وزارة الخارجية'],['moj.gov.eg','وزارة العدل'],['nosi.gov.eg','التأمينات الاجتماعية'],['moe.gov.eg','وزارة التربية والتعليم'],['cairo.gov.eg','محافظة القاهرة']].map(([d,n])=><li key={d}><a href={'https://'+d} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-2 rounded-xl border border-line p-3 font-bold text-brand dark:border-night-line"><span>{n}</span><bdi dir="ltr" className="break-all underline">{d}</bdi></a></li>)}</ul>
        {onClose&&<button type="button" onClick={onClose} className="mt-2 w-full rounded-xl bg-brand py-2.5 text-center text-xs font-extrabold text-white">رجوع لحسابي</button>}
      </div>
  )
}
