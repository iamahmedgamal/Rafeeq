import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// 19 December 2026: on WebView 91 (Chrome 91) :has() (Chrome 105+) and color-mix() (Chrome 111+) are not
// understood, and the declaration is dropped. Nothing crashes and no screen goes blank - the colour just
// degrades, which is what makes someone say the site looks broken. Egypt still has a lot of older phones.
//
// The fix is a fallback before the modern line, never a replacement: the plain declaration is what an old
// browser keeps, and the modern one refines it where it is understood, so a modern browser is untouched.
// This test closes the door on a :has() rule or a color-mix() declaration arriving without one.
const FILES = ['../src/index.css', '../src/site/site.css', '../src/admin/dashboard.css', '../src/components/rank-insignia.css', '../src/motion/motion.css']
const FALLBACK_CLASSES = ['rf-admin-root', 'rs-site-root']

// strip /* ... */ comments, keeping offsets irrelevant
const strip = css => css.replace(/\/\*[\s\S]*?\*\//g, '')
const squash = s => s.replace(/\s+/g, ' ').trim()

// Walk the stylesheet and return every rule in document order, descending into @media/@supports blocks.
// Each rule keeps its selector, its body and the rule that came immediately before it in the same block.
function rules(css) {
  const out = []
  const walk = (text, siblings) => {
    let i = 0
    let previous = null
    while (i < text.length) {
      const open = text.indexOf('{', i)
      if (open === -1) break
      let depth = 0
      let end = open
      for (; end < text.length; end++) {
        if (text[end] === '{') depth++
        else if (text[end] === '}' && --depth === 0) break
      }
      const head = text.slice(i, open).trim()
      const body = text.slice(open + 1, end)
      if (/^@(media|supports)/.test(head)) {
        walk(body, out)
      } else if (head) {
        const rule = { selector: squash(head), body: squash(body), previous }
        out.push(rule)
        previous = rule
      }
      i = end + 1
    }
  }
  walk(css, out)
  return out
}

for (const file of FILES) {
  const css = strip(readFileSync(new URL(file, import.meta.url), 'utf8'))
  const list = rules(css)

  test(`${file}: every :has() rule has a class-based fallback right before it`, () => {
    const missing = []
    for (const rule of list) {
      if (!rule.selector.includes(':has(')) continue
      const prev = rule.previous
      const named = prev && FALLBACK_CLASSES.some(c => prev.selector.includes(c))
      if (!named || prev.body !== rule.body)
        missing.push(`${rule.selector} -> ${prev ? prev.selector : 'nothing'}`)
    }
    assert.deepEqual(missing, [], 'a :has() rule has no fallback with the same declarations in front of it')
  })

  test(`${file}: every color-mix() declaration has a plain declaration before it`, () => {
    const missing = []
    for (const rule of list) {
      if (!rule.body.includes('color-mix(')) continue
      const decls = rule.body.split(';').map(d => d.trim()).filter(Boolean)
      decls.forEach((decl, index) => {
        if (!decl.includes('color-mix(')) return
        const property = decl.slice(0, decl.indexOf(':')).trim()
        const plain = decls.slice(0, index).some(d => d.slice(0, d.indexOf(':')).trim() === property && !d.includes('color-mix('))
        if (!plain) missing.push(`${rule.selector} -> ${decl}`)
      })
    }
    assert.deepEqual(missing, [], 'a color-mix() value has no plain declaration of the same property before it')
  })
}

test('the root classes the fallbacks name are set by the screens that need them', () => {
  const admin = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
  const site = readFileSync(new URL('../src/site/SiteLanding.jsx', import.meta.url), 'utf8')
  assert.match(admin, /classList\.add\('rf-admin-root'\)/, 'the admin shell puts its class on <html>')
  assert.match(site, /classList\.add\('rs-site-root'\)/, 'the site puts its class on <html>')
})
