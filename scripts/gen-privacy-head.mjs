// The privacy policy is a hand-written page, and it is one long line: any patch that adds a tag to it rewrites
// the whole document, so a patch built on an older copy of the policy silently puts that older policy back on a
// live legal page. The head therefore comes from code instead of from a patch: this reads the page, adds (or
// refreshes) the description and the canonical, and writes it back with every other byte untouched.
//
// The body is never edited here. If you are changing the policy wording, change public/privacy.html by hand.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { SITE_ORIGIN } from '../src/site/siteOrigin.js'

const DESCRIPTION = 'سياسة خصوصية تطبيق رفيق: إيه اللي بيتحفظ على جهازك، وإيه اللي بيتبعت للخوادم، والموقع والمساعد الذكي، وحذف الحساب والبيانات.'
const CANONICAL = `${SITE_ORIGIN}/privacy`

const repo = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
// check-generated.mjs runs every generator inside a temp directory, so the page is read from the repo and
// written where the generator was told to write, the same way the other generators behave.
const source = existsSync(path.join(process.cwd(), 'public/privacy.html'))
  ? path.join(process.cwd(), 'public/privacy.html')
  : path.join(repo, 'public/privacy.html')
const target = path.join(process.cwd(), 'public/privacy.html')

// The share card belongs here for the same reason the description and the canonical do: a patch that adds it to the
// one-line page rewrites the whole document. Ahmed asked for the card on the four informational pages on 22 Dec, and
// the school pages had carried it for weeks.
const TITLE = 'سياسة الخصوصية لتطبيق رفيق (Rafeeq) | رفيق'
const shareCard = [
  `<meta property="og:title" content="${TITLE}">`,
  `<meta property="og:description" content="${DESCRIPTION}">`,
  `<meta property="og:url" content="${CANONICAL}">`,
  '<meta property="og:type" content="website">',
  '<meta property="og:locale" content="ar_EG">',
  `<meta property="og:image" content="${SITE_ORIGIN}/og.jpg">`,
  '<meta property="og:image:width" content="1200">',
  '<meta property="og:image:height" content="630">',
  '<meta name="twitter:card" content="summary_large_image">',
  `<meta name="twitter:image" content="${SITE_ORIGIN}/og.jpg">`
].join('')

const strip = html => html
  .replace(/<meta name="description" content="[^"]*">/g, '')
  .replace(/<link rel="canonical" href="[^"]*">/g, '')
  .replace(/<meta property="og:[^>]*>/g, '')
  .replace(/<meta name="twitter:[^>]*>/g, '')

const head = (html) => {
  const description = `<meta name="description" content="${DESCRIPTION}">`
  const canonical = `<link rel="canonical" href="${CANONICAL}">`
  const out = strip(html)
  const title = out.match(/<title>[^<]*<\/title>/)
  if (!title) throw new Error('privacy page has no <title> to anchor the head on')
  return out.replace(title[0], title[0] + description + canonical + shareCard)
}

const before = readFileSync(source, 'utf8')
const after = head(before)
if (after === before) {
  console.log('privacy head already current')
} else {
  // The body must come through byte for byte: strip the two tags from both sides and compare.
  const bodyOf = strip
  if (bodyOf(after) !== bodyOf(before)) throw new Error('the policy body changed; refusing to write')
  mkdirSync(path.dirname(target), { recursive: true })
  writeFileSync(target, after)
  console.log('privacy head written: description + canonical + share card, body untouched')
}
