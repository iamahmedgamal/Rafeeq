// Human-entered source summaries, never a quote, eligibility decision, or computed total.
export const VISA_COST_STATES={ 'source-stated':'مبلغ مذكور بالمصدر، مش عرض سعر لطلبك',unknown:'الرسوم مش مؤكدة عندنا؛ اتأكد من الجهة الرسمية قبل الدفع.',conflict:'تعارض مصادر',undated:'غير مؤرخ' }
export function visaCostBaseRows(type){
 return(type?.costs||[]).map(row=>({label:row.label,amount:row.unknown?'غير متاح':row.amount,kind:['base','appointment','extra','total'].includes(row.kind)?row.kind:'other',state:row.unknown?'unknown':'undated',...(row.note?{note:row.note}:{})}))
}
