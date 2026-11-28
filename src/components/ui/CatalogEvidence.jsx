import { catalogEvidence } from '../../utils/catalogEvidence'
import { dmy } from '../../utils/dateFormat'

const labels={
  recorded:['مراجعة مسجّلة','Review recorded'],
  stale:['مراجعة قديمة · محتاجة تحديث','Older review · update needed'],
  unknown:['المصدر أو تاريخ المراجعة غير مؤكد','Source or review date unconfirmed']
}

export default function CatalogEvidence({record,lang='ar'}) {
  const {state,date,source}=catalogEvidence(record)
  const en=lang==='en'
  return <p className={'text-xs leading-5 '+(state==='recorded'?'text-brand dark:text-mint':'text-amber-800 dark:text-amber-200')}>
    {labels[state][en?1:0]} {date&&<>· <bdi dir="ltr" className="whitespace-nowrap">{dmy(date)}</bdi></>} {source&&<>· <a href={source} target="_blank" rel="noreferrer" className="font-semibold underline">{en?'Source':'المصدر'}</a></>}
  </p>
}
