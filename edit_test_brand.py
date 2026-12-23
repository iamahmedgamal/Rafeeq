import io

p = 'tests/arabicInEnglishUi20261223.test.mjs'
s = io.open(p, encoding='utf-8').read()

old_loader = """const ARABIC = /[\\u0600-\\u06FF]/
"""
new_loader = """// One helper per file, bundled the same way, so each check calls the function the screen calls.
let brandMark = null
async function loadBrandMark() {
  if (brandMark) return brandMark
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'brand-mark-'))
  const out = path.join(dir, 'brand-mark.cjs')
  const entry = `export { brandAlt } from './src/components/BrandMark.jsx';`
  await build({
    stdin: { contents: entry, resolveDir: fileURLToPath(root), loader: 'jsx' },
    bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic',
    define: { 'import.meta.env': '{}' }, outfile: out, logLevel: 'error'
  })
  brandMark = require(out)
  return brandMark
}

const ARABIC = /[\\u0600-\\u06FF]/
"""
assert s.count(old_loader) == 1
s = s.replace(old_loader, new_loader, 1)

old_brand = """  const brand = read('src/components/BrandMark.jsx')
  assert.match(brand, /englishUiText\\('شعار \\{brand\\}'\\)/)
"""
assert s.count(old_brand) == 1, s.count(old_brand)
new_brand = """
  // The brand's alt text is the only thing a screen reader hears from the logo, so it is read from the function.
  const { brandAlt } = await loadBrandMark()
  const alt = brandAlt('Domty', 'en')
  assert.doesNotMatch(alt, ARABIC, `Arabic alt text on the English screen: ${alt}`)
  assert.match(alt, /Domty/, 'the brand name stays in the alt text')
  assert.match(brandAlt('Domty', 'ar'), ARABIC, 'Arabic keeps the app’s own wording')
"""
s = s.replace(old_brand, new_brand, 1)
s = s.replace("test('station names and the brand mark carry the reader’s language', () => {",
              "test('station names and the brand mark carry the reader’s language', async () => {", 1)
io.open(p, 'w', encoding='utf-8').write(s)
print('ok')
