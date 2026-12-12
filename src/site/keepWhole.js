// A parenthesised breakdown - "(50 ك.و.س = 34 جنيهًا قبل الرسوم)" - is one quantity, and the service
// pages set overflow-wrap:anywhere, so left alone it breaks in the middle of the arithmetic. Keeping it
// whole is right while it still fits the column; a long one cannot. The 61-character breakdown on the
// electricity page rendered 440px wide inside a 314px list item and pushed the document to 498px at a
// 390px viewport (measured 2026-12-13, /services/electricity-tariff/). So a part is kept whole only
// while it is short enough for a phone, and a parenthetical that carries two quantities is split on its
// Arabic comma so each half keeps its own arithmetic together and the line may break between them.
export const KEEP_WHOLE_MAX = 32
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const whole = s => (s.length && s.length <= KEEP_WHOLE_MAX)
  ? `<span style="white-space:nowrap;overflow-wrap:normal">${s}</span>`
  : s
export const keepWhole = v => esc(v).replace(/\(([^()]*)\)/g, (m, inner) => {
  if (inner.length <= KEEP_WHOLE_MAX) return `<span style="white-space:nowrap;overflow-wrap:normal">(${inner})</span>`
  return '(' + inner.split('،').map(part => whole(part.trim())).join('، ') + ')'
})
