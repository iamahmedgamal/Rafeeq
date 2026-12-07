// Conservative provenance corrections. No new fee or duration is inferred.
export function repairServiceResearch(input) {
  const rows=structuredClone(input)
  const urls=value=>(Array.isArray(value)?value:[value]).flatMap(v=>typeof v==='string'?v.split(','):[]).filter(v=>/^https:\/\//.test(v))
  const official=u=>{try{return new URL(u).hostname.endsWith('.gov.eg')}catch{return false}}
  const driving=new Set(['driving','driving-renew','lost-driving-license'])
  // The states a fee row may carry. A closed list for the same reason the generator keeps one: the repair may not
  // write a state the rest of the tree has stopped using.
  const FEE_STATES=['official','not_published','estimate']
  for(const [id,types] of Object.entries(rows))for(const row of types){
    row.sources=[...new Set((row.sources||[]).flatMap(s=>urls(s.url)))].map((url,i)=>({label:'مصدر '+(i+1),url}))
    for(const option of row.options||[]){
      // A citation can live in source, sourceUrl or verdictSource - the screen reads all three (feeState.js
      // feeSourceHref) - so the repair reads all three too. Reading only source called a row unsourced that a
      // reader can open, and then demoted it.
      const links=urls([option.source,option.sourceUrl,option.verdictSource])
      // source is only rewritten where it already exists: adding it to a row whose citation lives in another key
      // would change that row on every run, and a repair that is not a fixed point is a repair that fights the data.
      if('source' in option)option.source=links[0]||''
      if(option.feeState==='official'&&!links.some(official))option.feeState=links.length?'estimate':'not_published'
      // A row with no link is not a half-checked number, it is a row with no published tariff. This used to stamp
      // 'unconfirmed' - a state the sweep removed - and so silently undid corrected rows on every run.
      if(!links.length&&!FEE_STATES.includes(option.feeState)){option.feeState='not_published';option.feeEgp=null;option.feeRangeEgp=null}
      if(option.durationState==='official'&&!links.some(official))option.durationState=links.length?'estimate':'unconfirmed'
      if(!['official','estimate'].includes(option.durationState)||!links.length){option.duration='';option.durationState='unconfirmed'}
      else if(option.duration)option.duration=option.duration.replace(/\s*\(تقدير\)\s*$/,'')
    }
    if(driving.has(id)){
      row.channel=id==='lost-driving-license'?'both':'office'
      row.where='';row.docs=[];row.steps=[];row.warning=''
      row.sourceNote='الرسوم الحالية وموعد الاستلام مش متحققين. الأرقام الصحفية القديمة مش تعريفة حالية. راجع شروط القناة الرسمية ووحدة المرور قبل التقديم.'
      for(const option of row.options||[]){
        option.feeEgp=null;option.feeRangeEgp=null;option.feeState='not_published';option.channel=row.channel
        // The fee restore above is unconditional because a stale fee is always wrong. Duration is not a fee: a
        // published time from the authority is what the lane wants, so only an unsourced or press-sourced duration is
        // cleared here, the same test line 25 applies everywhere else.
        if(!urls([option.source,option.sourceUrl,option.verdictSource]).some(official)){option.duration='';option.durationState='unconfirmed'}
      }
    }
    if(id==='criminal-record'){
      row.sourceNote='تقارير الجروبات مش رسوم رسمية. أرقام السرعة وقنواتها ومددها ما اتثبتتش من مصدر قابل للرجوع له. راجع شروط الطلب الأونلاين ومتطلبات وحدة الإصدار بشكل منفصل.'
      for(const option of row.options||[])option.channel='unknown'
    }
  }
  return rows
}
