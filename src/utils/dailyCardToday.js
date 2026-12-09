// بطاقة النهارده من مكان واحد: المعرض وسطر الرئيسية بياخدوا نفس البطاقة من هنا، والسجل بيتكتب من هنا وبس.
// قبل كده كل شاشة كانت بتحسب البطاقة لوحدها وتكتب السجل لوحدها، فكان ممكن بطاقتين مختلفتين لنفس اليوم.
import { useEffect, useMemo, useState } from 'react'
import { cairoDay, dailyCardOn } from './dailyCards'
import { readPersonalCards } from './dailyCardPersonal'
import { withReadLabel } from './dailyCardRotation'
import { recordDailyCard } from './dailyCardLog'

export function useDailyCardToday(config, personal = [], day = null, status = 'ready') {
  // اليوم بيتغيّر لوحده عند نص الليل من غير ما الشاشة تتنقل: من غيره المربّع كان بيفضل على بطاقة امبارح.
  const [ownDay, setOwnDay] = useState(() => cairoDay())
  useEffect(() => {
    if (day) return
    const update = () => setOwnDay(cairoDay())
    const timer = setInterval(update, 60000)
    document.addEventListener('visibilitychange', update)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', update) }
  }, [day])
  const today = day || ownDay
  const personalIds = (personal || []).map(card => (card && card.id) || '').join('|')
  // بطاقات المستخدم المحسوبة بره بتيجي الأول، وبطاقات الجهاز بتتقرا هنا، فالترتيب واحد في كل الشاشات.
  const mine = useMemo(() => [...(personal || []), ...readPersonalCards(today)], [today, personalIds])
  const card = useMemo(() => withReadLabel(dailyCardOn(config, today, mine), today), [config, today, mine])
  // يوم واحد بيتكتب: النهاردة. والسجل نفسه بيرفض الكتابة مرتين لنفس اليوم، فالكاتب واحد مهما اتنده من كام شاشة.
  useEffect(() => { if (card && card.id && status !== 'loading') recordDailyCard(today, card) }, [today, card && card.id, status])
  return { card, day: today }
}
