// The saved tab's label. It is its own component so the count that the tab now shows can be rendered in a test
// without mounting the whole community screen: the same element the tab draws, with the same text.
export function SavedTabLabel({ en, count }) {
  return <>{en ? 'Saved' : 'المحفوظات'}{count > 0 ? ` (${count})` : ''}</>
}
