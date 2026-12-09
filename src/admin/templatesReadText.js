// How many custom texts the server holds is a fact only a successful read can state. The screen used to jump from
// "not read yet" to a sentence about what every message sends, with no count in between; the line now names the read
// state and, when the read succeeded, how many texts are stored out of the templates that exist.
export function templatesReadText({ state, stored, total }) {
  if (state === 'ready') {
    const count = stored && typeof stored === 'object' ? Object.keys(stored).length : null
    if (count === null) return 'القراءة نجحت، لكن مفيش عدد متاح'
    return count === 0
      ? `مقروء: مفيش نص مخصص محفوظ (0 من ${total})`
      : `مقروء: ${count} نص مخصص محفوظ من ${total}`
  }
  if (state === 'error') return 'فشلت قراءة نصوص الرسائل، فمفيش عدد'
  if (state === 'loading') return 'جاري قراءة نصوص الرسائل…'
  return 'لسه ما اتقرأش عدد نصوص الرسائل'
}
