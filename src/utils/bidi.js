// A number range inside an Arabic sentence gets reordered by the bidi algorithm: «(201–350 ك.و.س)» paints as
// «(350–201 …)» because the dash between two weak numbers is neutral and takes the paragraph direction. The numbers
// and the range stay exactly as the data wrote them; this marks the range as left-to-right so the browser keeps the
// order it was written in. Rendering-side only, by Ahmed's decision on 9 Dec.
const RANGE = /\d+\s*[–—-]\s*\d+/
export function ltrRange(text) {
  if (typeof text !== 'string') return text
  return text.replace(RANGE, m => '\u200e' + m + '\u200e')
}
