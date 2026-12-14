import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

// public/ is served as committed, so a malformed page there is a malformed live page, whether a generator wrote it
// or a person did. The dates scan (generatedPagesPrintDaysAsWords.test.mjs) reads what a person sees; this file reads
// the markup itself. It exists because the freshness check cannot see this class at all: check-generated.mjs compares
// generated output with public/, so it is green whenever both sides are equally broken.
//
// Two properties, two tests, because they fail for different reasons and one test would hide which broke:
//   1. every page is well-formed: tags balance, every attribute value is quoted, no "<" inside an attribute value;
//   2. no <bdi> sits inside a raw-text element (<style>, <title>, <script>), where the parser reads it as literal
//      characters and the browser prints the tag instead of applying it.
//
// The parser below is written out rather than taken from jsdom, which is what this repo has. jsdom is tolerant by
// design: it repairs an unclosed tag silently, and the HTML spec does not even call a "<" inside a quoted attribute
// value an error, so a page carrying href="<bdi dir="ltr">x</bdi>" parses "successfully" there. A check that cannot
// fail is not a check.
//
// Scope is every .html file under public/, generated or hand-written. Two hand-written pages were outside the first
// version of this file and both turned out to matter: public/terms.html was missing its closing tag, and
// public/install.html carries release-time placeholders. The placeholders are allowed by name below, the truncation
// was fixed in the page.
//
// Written 9 Dec 2026 after the bare-host pass wrapped a CSS selector inside <style> on official-sources-play.html.
// Ahmed, 9 Dec.
const ROOT = nativeFilePath(new URL('..', import.meta.url))

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'])
const RAW_TEXT = new Set(['script', 'style', 'title', 'textarea'])

// public/install.html is the download page, and its version, size, hash and download link are filled in when a
// release is built, not when the page is committed: scripts/install-meta.mjs replaces these five comment tokens.
// So the tokens are legitimate content in that page and are allowed by name, one by one, rather than by a rule such
// as "any comment in an attribute". Any other markup inside an attribute still fails. This stops being legitimate
// the moment install-meta.mjs stops replacing a token, or a token is added to a page that is never built: the page
// would then ship a literal comment where a reader expects a link, so the list has to move with install-meta.mjs.
const PLACEHOLDERS = new Set(['APK_URL', 'APK_RELEASE', 'APK_LABEL', 'APK_HASH', 'APK_SIZE_NOTE'])

function walkHtml(dir, out = []) {
  for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = path.posix.join(dir, entry.name)
    if (entry.isDirectory()) walkHtml(rel, out)
    else if (entry.name.endsWith('.html')) out.push(rel)
  }
  return out
}

function pages() {
  return walkHtml('public').sort().map(rel => ({ rel, html: fs.readFileSync(path.join(ROOT, rel), 'utf8') }))
}

// Line numbers are for the failure message: the next person to trip this should not have to grep the whole site.
function lineIndex(html) {
  const starts = [0]
  for (let i = 0; i < html.length; i++) if (html[i] === '\n') starts.push(i + 1)
  return pos => {
    let lo = 0
    let hi = starts.length - 1
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1
      if (starts[mid] <= pos) lo = mid
      else hi = mid - 1
    }
    return lo + 1
  }
}

const TAG_START = /^<([a-zA-Z][a-zA-Z0-9-]*)/
const ATTR_NAME = /^[^\s=/>]+/
const PLACEHOLDER = /^<!--([A-Z_]+)-->$/

// Returns a list of problems, each naming the line. Empty means the page is well-formed.
function malformations(html) {
  const problems = []
  const lineOf = lineIndex(html)
  const stack = []
  let i = 0
  const fail = (pos, message) => problems.push(`line ${lineOf(pos)}: ${message}`)

  while (i < html.length) {
    const lt = html.indexOf('<', i)
    if (lt === -1) break
    i = lt
    if (html.startsWith('<!--', i)) {
      const end = html.indexOf('-->', i + 4)
      if (end === -1) return problems.concat([`line ${lineOf(i)}: unterminated comment`])
      i = end + 3
      continue
    }
    if (html.startsWith('<!', i)) {
      const end = html.indexOf('>', i)
      if (end === -1) return problems.concat([`line ${lineOf(i)}: unterminated <! declaration`])
      i = end + 1
      continue
    }
    if (html.startsWith('</', i)) {
      const end = html.indexOf('>', i)
      if (end === -1) return problems.concat([`line ${lineOf(i)}: unterminated closing tag`])
      const name = html.slice(i + 2, end).trim().toLowerCase()
      if (!/^[a-z][a-z0-9-]*$/.test(name)) fail(i, `malformed closing tag </${name}>`)
      const open = stack.pop()
      if (!open) fail(i, `closing </${name}> with nothing open`)
      else if (open.name !== name) fail(i, `closing </${name}> does not match <${open.name}> opened at line ${open.line}`)
      i = end + 1
      continue
    }
    const tag = TAG_START.exec(html.slice(i, i + 64))
    if (!tag) {
      fail(i, 'a "<" that does not start a tag (write &lt; for a literal one)')
      i += 1
      continue
    }
    const name = tag[1].toLowerCase()
    const opened = i
    let j = i + tag[0].length
    let selfClosing = false
    for (;;) {
      while (j < html.length && /\s/.test(html[j])) j++
      if (j >= html.length) return problems.concat([`line ${lineOf(opened)}: unterminated <${name}>`])
      if (html[j] === '>') { j += 1; break }
      if (html[j] === '/' && html[j + 1] === '>') { selfClosing = true; j += 2; break }
      const attr = ATTR_NAME.exec(html.slice(j, j + 200))
      if (!attr) return problems.concat([`line ${lineOf(j)}: unreadable attribute in <${name}>`])
      if (!/^[a-zA-Z_:][-a-zA-Z0-9_:.]*$/.test(attr[0])) fail(j, `malformed attribute name "${attr[0]}" in <${name}>`)
      j += attr[0].length
      while (j < html.length && /\s/.test(html[j])) j++
      if (html[j] !== '=') continue
      j += 1
      while (j < html.length && /\s/.test(html[j])) j++
      const quote = html[j]
      if (quote !== '"' && quote !== "'") {
        fail(j, `unquoted value for ${attr[0]} in <${name}>`)
        while (j < html.length && !/[\s>]/.test(html[j])) j++
        continue
      }
      const close = html.indexOf(quote, j + 1)
      if (close === -1) return problems.concat([`line ${lineOf(j)}: unterminated value for ${attr[0]} in <${name}>`])
      const value = html.slice(j + 1, close)
      const placeholder = PLACEHOLDER.exec(value)
      if (value.includes('<') && !(placeholder && PLACEHOLDERS.has(placeholder[1]))) {
        fail(j, `a "<" inside the ${attr[0]} attribute of <${name}>: markup written inside an attribute value is text, not a tag`)
      }
      j = close + 1
    }
    i = j
    if (RAW_TEXT.has(name) && !selfClosing) {
      const close = new RegExp('</' + name + '\\s*>', 'i').exec(html.slice(i))
      if (!close) return problems.concat([`line ${lineOf(opened)}: <${name}> is never closed`])
      i += close.index + close[0].length
      continue
    }
    if (!VOID.has(name) && !selfClosing) stack.push({ name, line: lineOf(opened) })
  }
  for (const open of stack) problems.push(`line ${open.line}: <${open.name}> is never closed`)
  return problems
}

test('every page in public/ is well-formed', () => {
  const all = pages()
  assert.ok(all.length > 0, 'no pages found in public/')
  const broken = []
  for (const page of all) {
    const problems = malformations(page.html)
    if (problems.length) broken.push(`${page.rel}\n    ${problems.slice(0, 5).join('\n    ')}${problems.length > 5 ? `\n    … ${problems.length - 5} more` : ''}`)
  }
  assert.deepEqual(broken, [], `${broken.length} of ${all.length} pages in public/ are not well-formed`)
})

// A <bdi> inside <style>, <title> or <script> is not markup to the parser: the element's content is raw text, so the
// tag is printed as characters. On a style block it also breaks the rule it landed in. Found on
// public/official-sources-play.html on 9 Dec 2026, where the bare-host pass wrapped the selector h2.sec.
test('no bdi inside a raw-text element', () => {
  const all = pages()
  assert.ok(all.length > 0, 'no pages found in public/')
  const offenders = []
  for (const page of all) {
    const lineOf = lineIndex(page.html)
    for (const name of ['style', 'title', 'script']) {
      const block = new RegExp('<' + name + '[^>]*>([\\s\\S]*?)</' + name + '>', 'gi')
      let match
      while ((match = block.exec(page.html))) {
        const at = match[1].indexOf('<bdi')
        if (at === -1) continue
        const pos = match.index + match[0].indexOf('>') + 1 + at
        offenders.push(`${page.rel} line ${lineOf(pos)}: <bdi> inside <${name}>`)
      }
    }
  }
  assert.deepEqual(offenders, [], `${offenders.length} <bdi> tags sit inside a raw-text element`)
})
