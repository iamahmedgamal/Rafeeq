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

const head = (html) => {
  const description = `<meta name="description" content="${DESCRIPTION}">`
  const canonical = `<link rel="canonical" href="${CANONICAL}">`
  let out = html.replace(/<meta name="description" content="[^"]*">/g, '').replace(/<link rel="canonical" href="[^"]*">/g, '')
  const title = out.match(/<title>[^<]*<\/title>/)
  if (!title) throw new Error('privacy page has no <title> to anchor the head on')
  return out.replace(title[0], title[0] + description + canonical)
}

const before = readFileSync(source, 'utf8')
const after = head(before)
if (after === before) {
  console.log('privacy head already current')
} else {
  // The body must come through byte for byte: strip the two tags from both sides and compare.
  const bodyOf = html => html.replace(/<meta name="description" content="[^"]*">/g, '').replace(/<link rel="canonical" href="[^"]*">/g, '')
  if (bodyOf(after) !== bodyOf(before)) throw new Error('the policy body changed; refusing to write')
  mkdirSync(path.dirname(target), { recursive: true })
  writeFileSync(target, after)
  console.log('privacy head written: description + canonical, body untouched')
}
