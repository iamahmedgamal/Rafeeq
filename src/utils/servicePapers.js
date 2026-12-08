// What a service page shows before the reader picks a request case: the documents and steps we
// already hold, the authority's own conditions text, and - where the authority publishes no step
// list - the honest sentence instead of an empty section. The website prints the same sentence.
export const NO_STEPS_SENTENCE = 'لم تُدرج الجهة الخطوات في صفحتها العامة، راجع الخدمة على مصر الرقمية.'

// The same rule for papers: a service whose page publishes no document list says so instead of showing an empty section.
export const DOCS_SENTENCE = 'الجهة مش ناشرة قائمة مستندات للخدمة دي؛ راجع تفاصيل الخدمة على صفحة الجهة.'

const list = value => Array.isArray(value) ? value : []

// Two openers are boilerplate that repeats on every service and tells a reader nothing.
const BOILERPLATE = /^حدد نوع الطلب|^راجع مستندات القناة/

export function papersOf(service, variant) {
  const serviceSteps = list(service && service.steps)
  const variantSteps = list(variant && variant.steps)
  return {
    docs: list((variant && variant.docs) || (service && service.docs)),
    // A variant wins only when it carries more than the record. A thin variant used to replace the record's
    // list outright, so the most-used service showed two invented steps for a five-step record.
    steps: variantSteps.length > serviceSteps.length ? variantSteps : serviceSteps,
  }
}

// Every step the authority published, in order. No cap: a service with eighteen steps shows
// eighteen, because two of eighteen presented as the whole list is a claim we cannot support.
export function stepsFor(service, variant) {
  return papersOf(service, variant).steps.filter(step => !BOILERPLATE.test(String(step)))
}

// The PNG card prints the same two lists the screen shows. It used to read service.docs and service.steps raw, so a
// printed card carried the two boilerplate openers the screen filters out and ran longer than the screen it came from.
export function cardLists(service, variant) {
  const { docs } = papersOf(service, variant)
  return { docs, steps: stepsFor(service, variant) }
}

export function stepsNotice(service, variant) {
  return stepsFor(service, variant).length ? null : NO_STEPS_SENTENCE
}

export function docsNotice(service, variant) {
  return papersOf(service, variant).docs.length ? null : DOCS_SENTENCE
}

// The portal's description-and-conditions block, shown as the authority wrote it. Short notes
// written by the team keep their place in the source panel; only a conditions block moves up.
export function visibleNote(service) {
  const text = String((service && service.note) || '').trim()
  return text.includes('الشروط') ? text : null
}
