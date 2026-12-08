import SOURCE_MAP from '../data/serviceSourceMap.js'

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

// An empty paper list is two different facts and the screen must not blur them. A reference service
// (a tariff, a price list, a ceiling) has nothing to file and says so; a service whose page lists
// papers we have not extracted yet is a data gap and must stay visible as one.
export const NO_DOCS_REFERENCE_SENTENCE = 'الخدمة دي مرجع: مفيش ورق بيتقدم فيها، والأرقام المنشورة هي المعلومة.'
export const NO_DOCS_GAP_SENTENCE = 'الصفحة الرسمية بتذكر مستندات للخدمة دي، ولسه ما استخرجناهاش؛ راجع الصفحة الرسمية قبل ما تروح.'

export function docsNotice(service, variant) {
  if (papersOf(service, variant).docs.length) return null
  const kind = String((service && service.noDocs) || '')
  if (kind === 'gap') return NO_DOCS_GAP_SENTENCE
  if (kind === 'reference') return String((service && service.noDocsLine) || NO_DOCS_REFERENCE_SENTENCE)
  return DOCS_SENTENCE
}

// Where the list came from and when it was read. A document list is what a person acts on, so the page and
// the read date sit under the list once, not on every line and not written into any sentence.
export function docsReadNote(id) {
  const entry = (SOURCE_MAP.services || {})[id]
  const page = entry && entry.page
  if (!entry || !page || !Array.isArray(entry.kept) || !entry.kept.length) return null
  const readDate = String(page.readDate || '')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(readDate)) return null
  return { title: String(page.title || '').trim(), url: String(page.url || '').trim(), readDate }
}

// The portal's description-and-conditions block, shown as the authority wrote it. Short notes
// written by the team keep their place in the source panel; only a conditions block moves up.
export function visibleNote(service) {
  const text = String((service && service.note) || '').trim()
  return text.includes('الشروط') ? text : null
}
