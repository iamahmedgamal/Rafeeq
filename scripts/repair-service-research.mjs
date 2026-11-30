// Conservative provenance corrections. No new fee or duration is inferred.
export function repairServiceResearch(input) {
  const rows=structuredClone(input)
  const urls=value=>(Array.isArray(value)?value:[value]).flatMap(v=>typeof v==='string'?v.split(','):[]).filter(v=>/^https:\/\//.test(v))
  const official=u=>{try{return new URL(u).hostname.endsWith('.gov.eg')}catch{return false}}
  const driving=new Set(['driving','driving-renew','lost-driving-license'])
  for(const [id,types] of Object.entries(rows))for(const row of types){
    row.sources=[...new Set((row.sources||[]).flatMap(s=>urls(s.url)))].map((url,i)=>({label:'مصدر '+(i+1),url}))
    for(const option of row.options||[]){
      const links=urls(option.source)
      option.source=links[0]||''
      if(option.feeState==='official'&&!links.some(official))option.feeState=links.length?'estimate':'unconfirmed'
      if(!links.length){option.feeState='unconfirmed';option.feeEgp=null;option.feeRangeEgp=null}
      if(option.feeState==='unconfirmed'){option.feeEgp=null;option.feeRangeEgp=null}
      if(option.durationState==='official'&&!links.some(official))option.durationState=links.length?'estimate':'unconfirmed'
      if(!['official','estimate'].includes(option.durationState)||!links.length){option.duration='';option.durationState='unconfirmed'}
      else if(option.duration&&option.durationState==='estimate'&&!option.duration.includes('تقدير'))option.duration+=' (تقدير)'
    }
    if(driving.has(id)){
      row.channel=id==='lost-driving-license'?'both':'office'
      row.where='';row.docs=[];row.steps=[];row.warning=''
      row.sourceNote='الرسوم الحالية وموعد الاستلام مش متحققين. الأرقام الصحفية القديمة مش تعريفة حالية. راجع شروط القناة الرسمية ووحدة المرور قبل التقديم.'
      for(const option of row.options||[]){option.feeEgp=null;option.feeRangeEgp=null;option.feeState='unconfirmed';option.duration='';option.durationState='unconfirmed';option.channel=row.channel}
    }
    if(id==='criminal-record'){
      row.sourceNote='تقارير الجروبات مش رسوم رسمية. أرقام السرعة وقنواتها ومددها ما اتثبتتش من مصدر قابل للرجوع له. راجع شروط الطلب الأونلاين ومتطلبات وحدة الإصدار بشكل منفصل.'
      for(const option of row.options||[])option.channel='unknown'
    }
  }
  return rows
}
