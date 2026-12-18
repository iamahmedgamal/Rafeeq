import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

// Ahmed, 18 Dec: every button in the dashboard needs an accessible name, either an Arabic/English
// aria-label taken from the dictionary or, when the control is purely decorative, aria-hidden="true".
// This guard reads the admin sources and fails on any <button> whose only children are icons.
const files = [
  new URL('../src/Admin.jsx', import.meta.url),
  ...readdirSync(new URL('../src/admin/', import.meta.url))
    .filter((name) => name.endsWith('.jsx'))
    .map((name) => new URL(`../src/admin/${name}`, import.meta.url)),
]

// Read the opening tag of the <button> that starts at `from`, tracking {} nesting so an arrow
// function inside an attribute does not end the tag early.
function openingTag(src, from) {
  let depth = 0
  for (let i = from; i < src.length; i += 1) {
    const ch = src[i]
    if (ch === '{') depth += 1
    else if (ch === '}') depth -= 1
    else if (ch === '>' && depth === 0) return { tag: src.slice(from, i + 1), end: i + 1 }
  }
  return null
}

// The body between the opening tag and its matching </button>, counting nested buttons.
function body(src, from) {
  let depth = 1
  for (let i = from; i < src.length; i += 1) {
    if (src.startsWith('<button', i)) depth += 1
    else if (src.startsWith('</button>', i)) {
      depth -= 1
      if (depth === 0) return src.slice(from, i)
    }
  }
  return null
}

// An icon, a comment and whitespace are not a name.
function visibleContent(markup) {
  return markup
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<svg[\s\S]*?<\/svg>/g, '')
    .replace(/<svg[^>]*\/>/g, '')
    .replace(/<[A-Z][A-Za-z0-9]*[^>]*\/>/g, '')
    .replace(/<[A-Z][A-Za-z0-9]*[^>]*>[\s\S]*?<\/[A-Z][A-Za-z0-9]*>/g, '')
    .replace(/\s+/g, '')
}

function unnamedButtons(src) {
  const found = []
  let index = 0
  while ((index = src.indexOf('<button', index)) !== -1) {
    const open = openingTag(src, index)
    if (!open) break
    const inner = body(src, open.end)
    if (inner === null) {
      index = open.end
      continue
    }
    const named =
      /aria-label=/.test(open.tag) ||
      /aria-labelledby=/.test(open.tag) ||
      /title=/.test(open.tag) ||
      /aria-hidden="true"/.test(open.tag) ||
      visibleContent(inner) !== ''
    if (!named) {
      const line = src.slice(0, index).split('\n').length
      found.push(`${line}: ${open.tag.slice(0, 90)}`)
    }
    index = open.end
  }
  return found
}

test('every dashboard button carries an accessible name or is marked decorative', () => {
  const offenders = []
  for (const file of files) {
    const src = readFileSync(file, 'utf8')
    for (const hit of unnamedButtons(src)) offenders.push(`${file.pathname.split('/').pop()} ${hit}`)
  }
  assert.deepEqual(offenders, [], `buttons without a name:\n${offenders.join('\n')}`)
})
