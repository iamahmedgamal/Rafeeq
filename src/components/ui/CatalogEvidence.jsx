import { catalogEvidence } from '../../utils/catalogEvidence'
import { arDate } from '../../utils/dateFormat'

const labels={
  recorded:['مراجعة مسجّلة','Review recorded'],
  stale:['مراجعة قديمة · محتاجة تحديث','Older review · update needed'],
  unknown:['راجع المصدر قبل ما تعتمد على الرقم','Source or review date unconfirmed']
}

export default function CatalogEvidence({record,lang='ar',suppressUnknown=false}) {
  const {state,date,source}=catalogEvidence(record)
  const en=lang==='en'
  // One hedge per screen. When the caller already says in its own words that this record was edited by hand and is
  // unconfirmed, repeating "source or review date unconfirmed" next to it reads as boilerplate, not as information.
  if (suppressUnknown && state === 'unknown') return null
  return <p className={'text-xs leading-5 '+'text-slate-500 dark:text-slate-400'}>
    {labels[state][en?1:0]} {date&&<>· <bdi dir="auto" className="whitespace-nowrap">{arDate(date)}</bdi></>} {source&&<>· <a href={source} target="_blank" rel="noreferrer" className="font-semibold underline">{en?'Source':'المصدر'}</a></>}
  </p>
}
