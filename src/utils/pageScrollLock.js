// One owner for every dialog's page lock. Independent of React so release order
// and StrictMode-style setup/cleanup can be checked without a browser.
const documents = new WeakMap()
const properties = [
  ['documentElement', 'overflow'],
  ['body', 'overflow'],
  ['body', 'overscroll-behavior'],
]

export function acquirePageScrollLock(doc = document) {
  let state = documents.get(doc)
  if (!state) {
    state = { owners: new Set(), snapshot: properties.map(([element, property]) => {
      const style = doc[element].style
      return { style, property, value: style.getPropertyValue(property), priority: style.getPropertyPriority(property) }
    }) }
    documents.set(doc, state)
    doc.documentElement.style.setProperty('overflow', 'hidden')
    doc.body.style.setProperty('overflow', 'hidden')
    doc.body.style.setProperty('overscroll-behavior', 'none')
  }
  const owner = Symbol('page-scroll-lock')
  state.owners.add(owner)
  let released = false
  return () => {
    if (released) return
    released = true
    state.owners.delete(owner)
    if (state.owners.size) return
    for (const { style, property, value, priority } of state.snapshot) {
      if (value) style.setProperty(property, value, priority)
      else style.removeProperty(property)
    }
    documents.delete(doc)
  }
}
