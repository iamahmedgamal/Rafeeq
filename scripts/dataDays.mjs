// The one place that decides which day inside src/data is a day a person reads and which is machine data.
// tests/dataDaysInWords.test.mjs holds the two promises; this module does the reading, so the test and any
// measurement script agree by construction. Written 9 Dec 2026 (Ahmed): the same split the site already uses -
// a day a reader sees is written in words, a day the code compares, sorts or formats stays a machine date.
import fs from 'node:fs'
import path from 'node:path'

// A day, as numbers. Each shape carries a plausible year (19xx or 20xx) and a real month and day, so a filing id
// such as 000-002-1344 or a version such as 0.383.0 is not read as a day.
export const ISO = /(?<![\w-])(?:19|20)\d{2}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])(?![\w-])/g
export const DMY = /(?<![\w/])(?:0?[1-9]|[12]\d|3[01])\/(?:0?[1-9]|1[0-2])\/(?:19|20)\d{2}(?![\w/])/g
export const DMYD = /(?<![\w-])(?:0?[1-9]|[12]\d|3[01])-(?:0?[1-9]|1[0-2])-(?:19|20)\d{2}(?![\w-])/g

// A date under one of these keys is data: it is compared, sorted, or formatted at render (arDate), so it is not
// text a person reads. Anything else - a note, a description, a card line - is text, and a day in it is spelled.
export const MACHINE_KEYS = new Set([
  'checkedAt', 'publishedAt', 'updatedAt', 'verifiedAt', 'fareVerifiedAt', 'checked', 'updated', 'verified',
  'source', 'sourceUrl', 'url', 'href', 'id', 'tierSource', 'contentSource',
  'at', 'date', 'from', 'to', 'since', 'until',
])

const KEY = /([A-Za-z_][A-Za-z0-9_]*|"[a-zA-Z]+")\s*:/g
const URL = /https?:\/\/\S+/g

// One line at a time. A field usually sits on its own line, and the key that owns a day is the nearest one before
// it on that line, so a date inside a note is text even when the same line also carries a checkedAt.
export function scanText(text) {
  const visible = []
  // Where each machine day sits, so a test can check its form (yyyy-mm-dd) and not only count it.
  const machineList = []
  let machine = 0
  const lines = text.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    ISO.lastIndex = 0; DMY.lastIndex = 0; DMYD.lastIndex = 0
    const tokens = [...line.matchAll(ISO), ...line.matchAll(DMY), ...line.matchAll(DMYD)]
    if (!tokens.length) continue
    const keys = [...line.matchAll(KEY)].map(m => ({ at: m.index, key: m[1].replace(/"/g, '') }))
    const urls = [...line.matchAll(URL)].map(m => [m.index, m.index + m[0].length])
    for (const token of tokens) {
      const at = token.index
      if (urls.some(([a, b]) => a <= at && at < b)) { machine += 1; machineList.push({ line: i + 1, token: token[0], key: 'url' }); continue }
      const owner = keys.filter(k => k.at < at).pop()
      if (owner && MACHINE_KEYS.has(owner.key)) { machine += 1; machineList.push({ line: i + 1, token: token[0], key: owner.key }) }
      else visible.push({ line: i + 1, token: token[0] })
    }
  }
  return { visible, machine, machineList }
}

export function walkDataFiles(root) {
  const out = []
  const walk = dir => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name)
      if (entry.isDirectory()) walk(p)
      else if (/\.js$/.test(entry.name)) out.push(p)
    }
  }
  walk(root)
  return out.sort()
}
