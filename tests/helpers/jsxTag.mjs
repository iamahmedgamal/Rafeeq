// Reading a JSX source in a test should find an element by what it is, not by the order of the attributes inside
// its tag. Pinning that order broke a test the first time someone added an id, and the cheapest way out looked
// like rearranging real code. These helpers answer "is this element here, and does it still carry X".
export function tagOf(src, name) {
  const i = String(src).indexOf('<' + name)
  if (i < 0) return ''
  let depth = 0
  for (let k = i; k < src.length; k++) {
    const c = src[k]
    if (c === '{') depth++
    else if (c === '}') depth--
    else if (c === '>' && depth === 0) return src.slice(i, k + 1)
  }
  return src.slice(i)
}

export function tagAround(src, at) {
  const open = String(src).lastIndexOf('<', at)
  if (open < 0) return {open: -1, name: '', tag: ''}
  const head = String(src).slice(open, at + 1)
  const m = /^<([A-Za-z][\w.]*)/.exec(head)
  const close = String(src).indexOf('>', at)
  return {open, name: m ? m[1] : '', tag: close > 0 ? String(src).slice(open, close + 1) : head}
}

export const childrenOf = (src, at) => {
  const open = String(src).indexOf('>', at)
  const close = String(src).indexOf('</', open)
  return open > 0 && close > open ? String(src).slice(open + 1, close) : ''
}
