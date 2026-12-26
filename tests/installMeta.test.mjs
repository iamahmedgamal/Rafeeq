import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { TOKENS, installMeta, renderInstallPage, sizeLabel, dateLabel } from '../scripts/install-meta.mjs'
import { SHOW_DIRECT_APK } from '../src/config.js'

// The install page is the download page: it may only name the build public/version.json publishes.
const version = JSON.parse(fs.readFileSync('public/version.json', 'utf8'))
const page = fs.readFileSync('public/install.html', 'utf8')
const RELEASE = { version: '2.10.56', size: 18828615, publishedAt: '2026-12-06T18:08:00Z' }
const SHA = 'c41ae5e3c8e0f0dd1005663fe622bd349e88d7c474ff8c607ef11e2c24af4cba'
const SIGNER = '8bb2c35b779b56aa6c1957831ab12ed11aef40865dfeb79294f942cdb3d53c73'

test('install page carries placeholders instead of a typed version, size or date', () => {
  for (const token of TOKENS) assert.ok(page.includes(token), 'install.html is missing ' + token)
  const bare = TOKENS.reduce((text, token) => text.split(token).join(''), page)
  assert.doesNotMatch(bare, /\b\d+\.\d+\.\d+\b/, 'a version number is typed into public/install.html')
  assert.doesNotMatch(bare, /ميجابايت/, 'a file size is typed into public/install.html')
  assert.doesNotMatch(bare, /ديسمبر|يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر/, 'a release date is typed into public/install.html')
})

test('the steps point at the button on this page, not at a page the reader is not on', () => {
  const steps = page.slice(page.indexOf('<h2>الخطوات</h2>'), page.indexOf('</ol>'))
  assert.ok(steps.includes('<li>'), 'the steps section was not found')
  assert.match(steps, /فوق/, 'no step tells the reader the download button is above the steps')
  assert.doesNotMatch(steps, /الصفحة الرئيسية/, 'a step sends the reader to the home page for a button that is on this page')
  assert.match(steps, /حمّل رفيق/, 'the step does not name the button that is actually on the page')
})

// Re-pinned 07/12/2026 on Ahmed's defect list (item 2): the page carries one number, the published
// release's, because it is the download page and a second number beside it (the site's own build)
// reads as a contradiction. The site's version still lives in public/version.json, which /version.json
// serves. Before this the page carried two numbers with two labels, on the 06/12/2026 ruling.
test('the install page names the published release and no other build', () => {
  const html = renderInstallPage(page, installMeta({ version: version.version, apkUrl: version.apkUrl, release: RELEASE }), { directApk: true })
  assert.ok(html.includes(`href="${version.apkUrl}"`), 'download button does not point at version.json apkUrl')
  assert.ok(!html.includes('إصدار الموقع'), 'the page still names the site build beside the release')
  assert.ok(html.includes(`آخر نسخة معروفة وقت بناء الصفحة: ${RELEASE.version}`), 'the download block does not name the published release')
  assert.ok(html.includes('>حمّل رفيق</a>'), 'mutable fallback button must not claim a version')
  assert.ok(html.includes(sizeLabel(RELEASE.size)) && html.includes(dateLabel(RELEASE.publishedAt)))
  assert.doesNotMatch(html, /<!--APK_/, 'a placeholder survived rendering')
})

test('a missing release leaves the size, date and download version out instead of inventing them', () => {
  const meta = installMeta({ version: version.version, apkUrl: version.apkUrl, release: null })
  assert.equal(meta.label, 'حمّل رفيق')
  assert.equal(meta.sizeNote, '')
  assert.equal(meta.url, version.apkUrl)
})

test('the page shows the digest the release job published, so the file can be checked', () => {
  const html = renderInstallPage(page, installMeta({ version: version.version, apkUrl: version.apkUrl, release: { ...RELEASE, sha256: SHA, signer: SIGNER } }), { directApk: true })
  assert.ok(html.includes(SHA), 'the published SHA-256 is not on the page')
  assert.ok(html.includes(SIGNER), 'the signing fingerprint is not on the page')
  assert.match(html, /التأكد من الملف/, 'the verification section has no heading')
  assert.doesNotMatch(html, /<!--APK_/, 'a placeholder survived rendering')
})

test('a release without a published digest drops the section instead of showing an empty one', () => {
  const html = renderInstallPage(page, installMeta({ version: version.version, apkUrl: version.apkUrl, release: RELEASE }), { directApk: true })
  assert.doesNotMatch(html, /التأكد من الملف/, 'the page shows a verification section with nothing to verify')
  assert.doesNotMatch(html, /<!--APK_/, 'a placeholder survived rendering')
})

test('a malformed digest is dropped, not printed', () => {
  const html = renderInstallPage(page, installMeta({ version: version.version, apkUrl: version.apkUrl, release: { ...RELEASE, sha256: 'not-a-hash' } }), { directApk: true })
  assert.doesNotMatch(html, /not-a-hash/, 'a value that is not a SHA-256 reached the page')
})

test('a stranger learns what the app is before the download, and where it comes from', () => {
  const lede = page.indexOf('رفيق تطبيق مصري بيجمع')
  const button = page.indexOf('class="btn play-store"')
  assert.ok(lede > 0, 'the page never says what Rafeeq is')
  assert.ok(lede < button, 'the description sits below the download button, where a stranger has already been asked to install')
  // 22 Dec 2026, Ahmed: no sentence on any page may state where the app is distributed unless that is true at the
  // moment the page is published - so the page carried no "not on Play" and no "soon", and the store button shipped
  // hidden. 23 Dec 2026: the listing is live, so the button is the way in and the APK is the alternative under it.
  // The rule is unchanged - the page states only what is true - and the mechanism is now a real store link.
  assert.doesNotMatch(page, /مش على Google Play|قريبًا على|SOON ON|not on Google Play|soon on/i, 'the page states a store status that goes stale the day the listing changes')
  // 23 Dec 2026, the same evening: the listing is not public yet (play.google.com answers 404 for eg.rafeeq.app, and
  // the dashboard still publishes playStoreEnabled:false), so the store button ships hidden and install-release.js
  // reveals it only when the settings carry Rafeeq's own listing. A page that linked there today would send every
  // reader to a page that does not exist.
  // 26 Dec 2026 (Ahmed): «الصفحة اللي مش بتشتغل من غير JS هي صفحة معطلة». The link is written into the markup now, so
  // the test that used to demand a hidden button demands a working one.
  assert.match(page, /<p class="play-primary"><a class="btn play-store" rel="noopener" href="https:\/\/play\.google\.com\/store\/apps\/details\?id=eg\.rafeeq\.app">/, 'the store link is not written into the page')
  assert.ok(page.includes('<!--DIRECT_APK_START-->'), 'the APK block is marked so one constant can take it off the page')
  // The install page is not a dead end, and it is not a way into the app either: it offers the download
  // button it exists for and the privacy policy a stranger checks before installing. Nothing on it points
  // at the guide pages the site no longer serves (they 301 back to /install, so a click would go nowhere).
  assert.ok(page.includes('class="apk-dl"'), 'the page has no direct-download link')
  assert.ok(page.includes('href="/privacy"'), 'the page never offers the privacy policy')
  for (const guide of ['href="/services/"', 'href="/schools/"', 'href="/transit/"']) {
    assert.ok(!page.includes(guide), `the install page still links to ${guide}`)
  }
})

// 23 Dec 2026 (Ahmed): the APK is the alternative today and comes off the page the day the Play update clears
// review, by one constant. This is the proof that the constant takes all of it: the download link, the release line
// and the install steps that tell a reader to press a button that would no longer be there.
test('one constant takes the direct APK off the page and leaves the store button', async () => {
  const { stripDirectApk } = await import('../scripts/install-meta.mjs')
  for (const rel of ['install.html', 'en/install.html']) {
    const src = fs.readFileSync('public/' + rel, 'utf8')
    const off = stripDirectApk(src)
    assert.ok(!off.includes('apk-dl'), rel + ' still carries the direct download link')
    assert.ok(!off.includes('<!--APK_'), rel + ' still carries an APK placeholder')
    assert.ok(!off.includes('DIRECT_APK_START') && !off.includes('DIRECT_APK_END'), rel + ' ships a marker')
    assert.ok(!/الخطوات|The steps/.test(off), rel + ' still carries the APK install steps')
    assert.ok(off.includes('play-store'), rel + ' lost the store button with the APK')
    // 26 Dec 2026 (Ahmed): «حد مش عارف يثبّت من بلاي لازم يلاقي حد يكلمه». The address has to sit outside the block
    // the switch removes, or the page that needs it most is the one that loses it.
    assert.ok(off.includes('rafeeqapp.eg@gmail.com'), rel + ' leaves a reader with a problem nobody to write to')
  }
})

// 26 Dec 2026 (Ahmed): «صفحة بتقول حاجة والتطبيق بيعمل حاجة تانية أسوأ من صفحة قصيرة». A title promising an APK file
// on a page that hands out none is that page, and it is the line a search result and a share card show.
test('the head follows the switch, so the title stops promising a file the page no longer hands over', async () => {
  const { playOnlyHead } = await import('../scripts/install-meta.mjs')
  for (const [rel, lang, title] of [['install.html', 'ar', 'تثبيت رفيق على أندرويد | رفيق'], ['en/install.html', 'en', 'Install Rafeeq on Android | Rafeeq']]) {
    const off = playOnlyHead(fs.readFileSync('public/' + rel, 'utf8'), lang)
    assert.ok(off.includes(`<title>${title}</title>`), rel + ' title does not follow the switch')
    assert.doesNotMatch(off.match(/<title>[^<]*<\/title>/)[0], /APK/i, rel + ' title still promises an APK file')
    assert.doesNotMatch(off.match(/<meta name="description" content="[^"]*"/)[0], /APK/i, rel + ' description still promises an APK file')
    assert.doesNotMatch(off, /من الموقع مباشرة|directly from the site/, rel + ' description still sends the reader to a download on the page')
    assert.ok(off.includes('<meta property="og:title" content="' + title + '">'), rel + ' share card still promises an APK file')
  }
  // A page whose head changed shape fails the build instead of shipping the old title.
  assert.throws(() => playOnlyHead('<main>no head</main>', 'ar'), /carries no title/)
})

// The store button is only a link when the dashboard publishes Rafeeq's own listing, and it is the published value
// that decides - not a sentence in the page. Checked 23 Dec 2026: the listing answers 404 today, so this is what keeps
// a dead link off both install pages until it is public.
test('the store link is written into the page, and the reader only ever updates its address', () => {
  const reader = fs.readFileSync('public/install-release.js', 'utf8')
  assert.match(reader, /action=site_settings/, 'the reader never asks the dashboard')
  assert.match(reader, /url\.searchParams\.get\('id'\) === 'eg\.rafeeq\.app'/, 'any Play address is accepted, not only Rafeeq\'s')
  // A reader that has not answered yet, or that fails, must not take the way in away: the written link stays.
  assert.doesNotMatch(reader, /removeAttribute\('hidden'\)|style\.display|setAttribute\('hidden'/, 'the reader can still hide the only way into the app')
})

// 26 Dec 2026 (Ahmed): «أي حد بيفتح الصفحة بشبكة بطيئة أو متصفح بيحجب سكربتات هيلاقي صفحة فاضية مفيهاش طريق تثبيت».
// This is that reader: the page as it is served, with no script ever run.
test('the page offers a way in with no JavaScript at all', () => {
  const PLAY = 'https://play.google.com/store/apps/details?id=eg.rafeeq.app'
  for (const rel of ['install.html', 'en/install.html']) {
    const html = fs.readFileSync('public/' + rel, 'utf8')
    const written = html.match(/<p class="play-primary"([^>]*)><a class="btn play-store"[^>]*href="([^"]+)"/)
    assert.ok(written, rel + ' carries no store link in its own markup')
    assert.ok(!/hidden/.test(written[1]), rel + ' hides the only way into the app until a script runs')
    assert.equal(written[2], PLAY, rel + ' does not point at Rafeeq\'s own listing')
    assert.doesNotMatch(written[2], /[?&](hl|gl)=/, rel + ' pins a language or a market instead of letting Google choose')
  }
  const dist = fs.existsSync('dist-site/install.html') ? 'dist-site/install.html' : 'dist/install.html'
  if (fs.existsSync(dist)) {
    const html = fs.readFileSync(dist, 'utf8')
    assert.match(html, /<p class="play-primary"><a class="btn play-store" rel="noopener" href="https:\/\/play\.google\.com\/store\/apps\/details\?id=eg\.rafeeq\.app">/, 'the built page does not carry the written store link')
  }
})

// The wiring, not only the function: the build calls applyInstallMeta with no options, and whatever it writes is what
// ships. Removing the head swap from that path has to turn this red.
test('a build with the switch off writes a Play-only page, head included', async () => {
  if (SHOW_DIRECT_APK) return
  const os = await import('node:os')
  const path = await import('node:path')
  const { applyInstallMeta } = await import('../scripts/install-meta.mjs')
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'install-play-'))
  fs.mkdirSync(path.join(dir, 'en'), { recursive: true })
  for (const rel of ['install.html', 'en/install.html']) fs.copyFileSync('public/' + rel, path.join(dir, rel))
  const stub = async () => ({ ok: true, json: async () => ({ tag_name: 'v2.12.0', assets: [{ name: 'rafeeq.apk', size: 17625074 }], published_at: '2026-12-26T08:00:00Z' }) })
  await applyInstallMeta(dir, version, stub)
  for (const rel of ['install.html', 'en/install.html']) {
    const html = fs.readFileSync(path.join(dir, rel), 'utf8')
    assert.doesNotMatch(html.match(/<title>[^<]*<\/title>/)[0], /APK/i, rel + ' shipped the APK title with the switch off')
    assert.ok(!html.includes('apk-dl'), rel + ' shipped the direct-download link with the switch off')
    assert.ok(html.includes('rafeeqapp.eg@gmail.com'), rel + ' shipped with nobody to write to')
  }
  fs.rmSync(dir, { recursive: true, force: true })
})

test('a version.json without a version or a URL fails loudly', () => {
  assert.throws(() => installMeta({ version: '', apkUrl: version.apkUrl }), /version and apkUrl/)
  assert.throws(() => installMeta({ version: version.version }), /version and apkUrl/)
})

test('the built install page, when a build is present, agrees with version.json', () => {
  const dist = fs.existsSync('dist-site/install.html') ? 'dist-site/install.html' : 'dist/install.html'
  if (!fs.existsSync(dist)) return
  // A dist left over from an older (or killed) build is not this source's build: it was rendered
  // from an older version.json/install.html, so it cannot agree with the current one. Only a dist
  // at least as new as both inputs is judged.
  const builtAt = fs.statSync(dist).mtimeMs
  const sourceAt = Math.max(fs.statSync('public/version.json').mtimeMs, fs.statSync('public/install.html').mtimeMs)
  if (builtAt < sourceAt) return
  const html = fs.readFileSync(dist, 'utf8')
  // 26 Dec 2026 (Ahmed): «خلي بقى الويبسايت لجوجل بلاي بس» و«شيل لينك الـAPK من الصفحة». The built page has two
  // legal shapes and this test judges whichever one the switch publishes, at the same strength.
  if (SHOW_DIRECT_APK) {
    assert.ok(html.includes(`href="${version.apkUrl}"`), 'built page points somewhere other than version.json apkUrl')
    // The published APK may lag behind the site's own version. Compare label to published metadata.
    const published = html.match(/آخر نسخة معروفة وقت بناء الصفحة: (\d+\.\d+\.\d+)/)
    if (published) assert.ok(html.includes('>حمّل رفيق</a>'))
    else {
      assert.ok(html.includes('آخر إصدار منشور للتحميل مش متاح'))
      assert.doesNotMatch(html, /حمّل رفيق \d+\./)
    }
    assert.match(html, /أندرويد 7 أو أحدث/)
  } else {
    assert.ok(!html.includes(version.apkUrl), 'built page still links the APK with the switch off')
    assert.ok(!html.includes('apk-dl'), 'built page still carries the direct-download link with the switch off')
    assert.ok(!/آخر إصدار منشور للتحميل|حمّل رفيق \d/.test(html), 'built page still offers an APK release with the switch off')
    assert.ok(html.includes('play-store'), 'the switch took the store button off the page as well')
    assert.doesNotMatch(html.match(/<title>[^<]*<\/title>/)[0], /APK/i, 'built page title still promises an APK file')
    assert.ok(html.includes('rafeeqapp.eg@gmail.com'), 'built page gives a reader with a problem nobody to write to')
  }
  assert.doesNotMatch(html, /<!--APK_/, 'built page still carries a placeholder')
})

test('both install pages are rendered: the English twin too, and in English', async () => {
  const os = await import('node:os')
  const path = await import('node:path')
  const { applyInstallMeta } = await import('../scripts/install-meta.mjs')
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'install-meta-'))
  fs.mkdirSync(path.join(dir, 'en'), { recursive: true })
  for (const rel of ['install.html', 'en/install.html']) fs.copyFileSync('public/' + rel, path.join(dir, rel))
  // The English page carries the same tokens: a build that only fills the root page ships a download
  // button whose href is the comment token itself, and a release line with nothing in it.
  assert.ok(fs.readFileSync('public/en/install.html', 'utf8').includes('<!--APK_URL-->'), 'the English page carries the tokens the build fills')
  const stub = async url => ({
    ok: true,
    json: async () => url.endsWith('/latest')
      ? { tag_name: 'v2.10.56', assets: [{ name: 'rafeeq.apk', size: 18828615 }], published_at: '2026-12-06T18:08:00Z' }
      : {}
  })
  const wrote = await applyInstallMeta(dir, version, stub, { directApk: true })
  assert.equal(wrote.pages.length, 2, 'the build fills both install pages')
  for (const rel of ['install.html', 'en/install.html']) {
    const html = fs.readFileSync(path.join(dir, rel), 'utf8')
    assert.doesNotMatch(html, /<!--APK_/, rel + ' still carries a placeholder')
    assert.ok(html.includes(`href="${version.apkUrl}"`), rel + ' download button does not point at the APK')
  }
  const en = fs.readFileSync(path.join(dir, 'en/install.html'), 'utf8')
  assert.ok(en.includes('Last release known when this page was built: 2.10.56'), 'the English page names the release in English')
  assert.ok(en.includes('>Download Rafeeq</a>'), 'the English fallback button has a generic English label')
  assert.doesNotMatch(en, /ميجابايت|آخر إصدار منشور/, 'Arabic release copy on the English page')
  const ar = fs.readFileSync(path.join(dir, 'install.html'), 'utf8')
  assert.ok(ar.includes('آخر نسخة معروفة وقت بناء الصفحة: 2.10.56'), 'the Arabic page still names the release in Arabic')
  fs.rmSync(dir, { recursive: true, force: true })
})
