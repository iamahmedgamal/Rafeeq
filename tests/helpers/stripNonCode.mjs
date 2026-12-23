// What a reader is shown, not what the code mentions. A comment that names a banned label is documentation, and the
// BANNED_LABELS declaration is the list of labels being kept OUT: stripping only the line that names the set left every
// member on the following lines in the text, so three native files were reported as defects for carrying the guard
// itself (23 Dec 2026).
const stripComments = text => {
  let out = ''
  let quote = ''
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    const next = text[i + 1]
    if (quote) {
      out += c
      if (c === '\\') { out += next || ''; i += 1; continue }
      if (c === quote) quote = ''
      continue
    }
    if (c === '"' || c === "'" || c === '`') { quote = c; out += c; continue }
    if (c === '/' && next === '/') {
      while (i < text.length && text[i] !== '\n') i += 1
      out += '\n'
      continue
    }
    if (c === '/' && next === '*') {
      i += 2
      while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) i += 1
      i += 1
      out += ' '
      continue
    }
    out += c
  }
  return out
}

export function stripNonCode(text) {
  let s = stripComments(String(text))
  s = s.replace(/<!--[\s\S]*?-->/g, ' ')
  // The declaration, from the line that names it to the bracket that closes it, however it is built: setOf(...), a
  // Kotlin setOf with braces, or a JS array.
  const lines = s.split('\n')
  const out = []
  const count = (line, chars) => chars.reduce((n, c) => n + (line.split(c).length - 1), 0)
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].includes('BANNED_LABELS')) { out.push(lines[i]); continue }
    let depth = count(lines[i], ['{', '(']) - count(lines[i], ['}', ')'])
    const opened = depth > 0
    while (opened && depth > 0 && i + 1 < lines.length) {
      i += 1
      depth += count(lines[i], ['{', '(']) - count(lines[i], ['}', ')'])
    }
    out.push('')
  }
  return out.join('\n')
}
