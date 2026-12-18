import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')

// The dashboard polish lives in its own sheet, imported by the lazy admin chunk only.
// The public site must never pick it up: no site import, and every selector is scoped
// to the admin shell so even a stray load cannot restyle a marketing page.
test('dashboard polish is admin-scoped and never reaches the public site', () => {
  const admin = read('src/Admin.jsx')
  assert.match(admin, /import '\.\/admin\/dashboard\.css'/, 'Admin imports the dashboard sheet')
  const css = read('src/admin/dashboard.css')
  const selectors = css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('}')
    .map(block => block.split('{')[0].trim())
    .filter(s => s && !s.startsWith('@'))
    .flatMap(s => s.split(',').map(x => x.trim()).filter(Boolean))
  assert.ok(selectors.length > 40, 'the sheet actually styles the dashboard')
  for (const s of selectors) {
    assert.ok(
      s.includes('.rf-admin-shell') || s.startsWith('html.dark .rf-admin-shell'),
      `selector stays inside the admin shell: ${s}`,
    )
  }
  assert.ok(!/rf-landing|site\.css|SiteLanding/.test(css), 'no landing selectors in the dashboard sheet')
})

// Brand identity, stated once: Nile sidebar, Teal active state, Mint text, Sun marker.
test('dashboard polish carries the Rafeeq identity', () => {
  const css = read('src/admin/dashboard.css')
  for (const hex of ['#123F46', '#0F766E', '#BDE5D9', '#F4B942']) {
    assert.ok(css.includes(hex), `identity colour present: ${hex}`)
  }
  assert.match(css, /inset-inline-start: 0/, 'active marker uses a logical edge (RTL and LTR both)')
  assert.match(css, /prefers-reduced-motion/, 'reduced motion is honoured')
})

// Nav rows were 34px. Every dashboard target is 44 now: sidebar rows and group heads
// always, everything else on a coarse pointer, and the header/drawer icon buttons at
// every width (the sm:min-h-0 shrink is gone from Admin.jsx).
test('dashboard touch targets are 44px', () => {
  const css = read('src/admin/dashboard.css')
  assert.match(css, /ul\.rf-nav-list > li > button \{[^}]*min-height: 44px/, 'nav rows are 44')
  assert.match(css, /\.rf-nav-group-head \{[^}]*min-height: 44px/, 'group heads are 44')
  assert.match(css, /@media \(pointer: coarse\) \{[^}]*min-height: 44px/, 'coarse pointers get 44 everywhere')
  const admin = read('src/Admin.jsx')
  assert.ok(!admin.includes('sm:min-h-0'), 'no icon button shrinks under 44')
})

// The mobile drawer is the same sidebar: without the shell class its rows had none of
// the sidebar rules (padding, active state, contrast) that the desktop rail gets.
test('mobile drawer shares the sidebar styling', () => {
  const admin = read('src/Admin.jsx')
  assert.match(admin, /rf-admin-sidebar absolute inset-y-0 w-\[min\(320px,88vw\)\]/, 'drawer aside carries the sidebar class')
})

// Seven fixes over da15494a, pinned so the polish sheet cannot regress them again.
test('dashboard polish seven fixes hold', () => {
  const css = read('src/admin/dashboard.css')
  // 1. The always-dark sign-in gate keeps its own background in light mode too.
  assert.match(css, /\.rf-admin-shell\.rf-admin-shell:not\(\.rf-admin-gate\)/, 'gate excluded from shell background')
  // 2. Placeholder contrast restored (the sheet had regressed the c449ce97 fix).
  assert.match(css, /::placeholder \{ color: #4E666A/, 'light placeholder 6.12:1')
  assert.match(css, /rgb\(232 241 239 \/ \.68\)/, 'dark placeholder restored')
  assert.ok(!css.includes('#6B8287'), 'failing placeholder colour gone')
  // 3. Fields never lose their outline; keyboard focus gets a visible ring.
  assert.ok(!/input[^{]*:focus[^{]*\{[^}]*outline: none/.test(css), 'no outline:none on field focus')
  assert.match(css, /input:focus-visible[^{]*\{[^}]*outline: 3px/, 'field focus-visible ring')
  // 4. No blanket button radius squaring pill/avatar buttons.
  assert.ok(!css.includes('.rf-admin-main button { border-radius'), 'button radius not hijacked')
  // 5. Bar tracks keep their semantic colours; only the height is set here.
  assert.ok(!/\[class~="h-2"\] > div/.test(css), 'bar fill colour not forced')
  assert.match(css, /\[class~="h-2"\] \{ height: 9px; \}/, 'bar height only')
  // 6. Arabic type: no letter-spacing disconnecting letters, scale steps kept.
  assert.ok(!/rf-nav-group-head \{[^}]*letter-spacing: \.01em/.test(css), 'group head letter-spacing 0')
  assert.match(css, /rf-admin-page-header h1 \{\s*font-size: 20px/, 'page title on the 20 step')
  assert.match(css, /h2\.rf-card-title \{ font-size: 16px/, 'card title on the 16 step')
  // 7. Table sort buttons are 44px targets at every pointer type.
  assert.match(css, /thead th button \{[^}]*min-height: 44px/, 'sort target 44')
})

// Review over 460112a2: several polish rules were dead against !important
// rules in index.css (dark shell/sidebar/active, page-header banner, gate
// gradient), the focus outline composited under 3:1, and the sidebar role
// line kept index.css letter-spacing. Each fix is pinned at the specificity
// that actually wins the cascade.
test('dashboard polish survives index.css cascade', () => {
  const css = read('src/admin/dashboard.css')
  // Dark shell radial beats html.dark #070B14 !important.
  assert.match(css, /rgb\(var\(--c-night\)\) !important/, 'dark shell background is !important')
  // Gate gradient restated above the dark-shell !important, both themes.
  assert.match(css, /html \.rf-admin-shell\.rf-admin-gate\.rf-admin-gate \{[^}]*!important/, 'gate gradient wins in dark too')
  assert.match(css, /\.rf-admin-gate \.text-slate-400 \{ color: #8FA8AC/, 'gate grey readable with light preference')
  assert.match(css, /\.rf-admin-gate h1 \{ letter-spacing: 0/, 'gate title letters connected')
  // Dark sidebar gradient and active fill beat the flat v2 !important rules.
  assert.match(css, /\.rf-admin-shell\.dark\.rf-admin-shell \.rf-admin-sidebar \{[^}]*#164A53[^}]*!important/, 'dark sidebar keeps Nile gradient')
  assert.match(css, /\.rf-admin-shell\.dark \.rf-admin-sidebar ul\.rf-nav-list > li > button\[aria-current="page"\]/, 'dark active fill restored')
  // Role line: Arabic letters stay connected against index.css tracking.
  assert.match(css, /text-white\/45"\] \{[^}]*letter-spacing: 0 !important/, 'role line letter-spacing 0')
  // Page-header banner renders instead of only its ::before bar over text.
  assert.match(css, /\.rf-admin-page-header \{[^}]*padding: 22px 24px !important/, 'banner padding survives v2 strip')
  assert.match(css, /\.rf-admin-page-header \{[^}]*background: linear-gradient\(120deg[^}]*!important/, 'banner background survives v2 strip')
  assert.match(css, /html\.dark \.rf-admin-shell\.rf-admin-shell \.rf-admin-page-header/, 'dark banner beats index.css specificity')
  // Focus outline is solid: .65 alpha composited to 2.80:1 on white.
  assert.ok(!css.includes('outline: 3px solid rgb(15 118 110 / .65)'), 'translucent focus outline gone')
  assert.match(css, /:focus-visible \{\s*outline: 3px solid #0F766E/, 'solid teal focus outline 5.47:1')
  assert.match(css, /\.rf-admin-shell\.dark :focus-visible \{ outline-color: #BDE5D9/, 'dark focus outline is Mint')
  // The gate is always dark, so its focus outline is Mint in both preferences
  // (solid teal measured 2.79:1 on the gate card with a light preference).
  assert.match(css, /\.rf-admin-gate :focus-visible \{ outline-color: #BDE5D9/, 'gate focus outline is Mint')
  // Coarse pointers get the 44px floor in width too, not only height.
  assert.match(css, /@media \(pointer: coarse\)[\s\S]*?min-width: 44px/, 'coarse width floor')
})
