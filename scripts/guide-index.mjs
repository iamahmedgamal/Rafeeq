import { readdirSync, existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

// Read public titles only. No internal records, fees or user searches go into this index.
export function guideIndex(root) {
  const rows = []
  for (const category of ['services', 'schools', 'transit']) {
    const folder = join(root, category)
    if (!existsSync(folder)) continue
    for (const slug of readdirSync(folder).sort()) {
      const path = join(folder, slug, 'index.html')
      if (!/^[a-z0-9-]+$/.test(slug) || !existsSync(path)) continue
      const page = readFileSync(path, 'utf8')
      if (/name=["']robots["'][^>]*noindex|http-equiv=["']refresh/i.test(page)) continue
      const title = page.match(/<h1\b[^>]*>([^<]+)<\/h1>/i)?.[1].trim()
      if (title) rows.push([title.replaceAll('&amp;', '&'), '/' + category + '/' + slug + '/'])
    }
  }
  return rows
}
