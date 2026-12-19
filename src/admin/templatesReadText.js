// How many custom texts the server holds is a fact only a successful read can state. The screen used to jump from
// "not read yet" to a sentence about what every message sends, with no count in between; the line now names the read
// state and, when the read succeeded, how many texts are stored out of the templates that exist.
export function templatesReadText({ state, stored, total, lang='ar' }) {
  if (state === 'ready') {
    const count = stored && typeof stored === 'object' ? Object.keys(stored).length : null
    if (count === null) return lang==='en'?'Read succeeded, but no count available':'القراءة نجحت، لكن مفيش عدد متاح'
    if(lang==='en')return count===0?`No custom text saved (0 of ${total})`:`${count} custom texts saved of ${total}`
    // «مقروء:» in front of the sentence was a label the reader has to decode before the fact: the count is the
    // answer, and it says itself (Ahmed, 19 Dec: «كفاية، من غير تصنيف قبله»).
    return count === 0
      ? `مفيش نص مخصص محفوظ (0 من ${total})`
      : `${count} نص مخصص محفوظ من ${total}`
  }
  if (state === 'error') return lang==='en'?'Message texts read failed, so no count':'فشلت قراءة نصوص الرسائل، فمفيش عدد'
  if (state === 'loading') return lang==='en'?'Reading message texts…':'جاري قراءة نصوص الرسائل…'
  return lang==='en'?'Message text count not read yet':'لسه ما اتقرأش عدد نصوص الرسائل'
}
