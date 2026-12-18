// 18 Dec, dashboard review: the schools directory's «المنطقة» header was a sort button that did nothing.
// DataTable sorts with `col.sort || (r => r[sort.key])`, and a catalog row keeps its fields under `data`,
// so a column whose cell renders `r.data.area` and declares no `sort` compares undefined with undefined and
// the click is a no-op. Measured live before the fix: clicking the header left the first five rows unchanged.
// The guard asks the same question of every admin table: a column that reads `r.data.` must either sort on
// that value or say it is not sortable.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const dir = new URL('../src/admin/', import.meta.url)
const files = fs.readdirSync(dir).filter(f => /\.jsx?$/.test(f))

test('every admin table column that renders a catalog field can sort on it', () => {
  const broken = []
  for (const file of files) {
    const src = fs.readFileSync(new URL(file, dir), 'utf8')
    for (const m of src.matchAll(/\{key:'([A-Za-z0-9_]+)',[^{}]*render:[^{}]*r\.data\.[^{}]*\}/g)) {
      const chunk = m[0]
      if (chunk.includes('sort:')) continue
      if (chunk.includes('sortable:false')) continue
      broken.push(`${file}: ${m[1]}`)
    }
  }
  assert.deepEqual(broken, [], 'columns whose sort button does nothing:\n' + broken.join('\n'))
})
