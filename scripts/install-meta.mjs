// The install page names one build, the one the button hands over, and it must never name a build
// that is not on the wire, so nothing about the release is typed into public/install.html. The version and the download URL come from
// public/version.json; the size and the date come from the published release for that exact tag,
// read at build time. A field that cannot be resolved is left out, never guessed.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const RELEASE_REPO = 'iamahmedgamal/Rafeeq-eg'
const RELEASE_API = `https://api.github.com/repos/${RELEASE_REPO}/releases`

// Placeholders that public/install.html carries instead of the numbers.
import { SHOW_DIRECT_APK } from '../src/config.js'

export const APK_URL_TOKEN = '<!--APK_URL-->'
export const APK_LABEL_TOKEN = '<!--APK_LABEL-->'
export const APK_SIZE_NOTE_TOKEN = '<!--APK_SIZE_NOTE-->'
// The whole verification section, so a release without a published hash renders no section at all
// instead of a heading over an empty value.
export const APK_HASH_TOKEN = '<!--APK_HASH-->'
// The download block names the published release, never the site's own number: the site can be ahead
// of the release, and a page that carries one number for both promises a build nobody can download.
export const APK_RELEASE_TOKEN = '<!--APK_RELEASE-->'
export const TOKENS = [APK_URL_TOKEN, APK_RELEASE_TOKEN, APK_LABEL_TOKEN, APK_SIZE_NOTE_TOKEN, APK_HASH_TOKEN]
// 23 Dec 2026 (Ahmed): the store button is the way in, and the direct APK is the alternative under it. The whole APK
// block - the release line, the button and its note - sits between these two markers so one constant in src/config.js
// takes it off both install pages, the day Play carries the release.
export const DIRECT_APK_START = '<!--DIRECT_APK_START-->'
export const DIRECT_APK_END = '<!--DIRECT_APK_END-->'
// Read by the prebuild release gate: an ahead site is only honest while this says the download block
// takes its version from the release manifest rather than from public/version.json.
export const DOWNLOAD_VERSION_SOURCE = 'release-manifest'

// Decimal megabytes, one decimal, Latin digits: 18,726,611 bytes reads 18.7 in every Android file manager.
export function sizeLabel(bytes) {
  const mb = Number(bytes) / 1e6
  return Number.isFinite(mb) && mb > 0 ? `${mb.toFixed(1)} ميجابايت` : ''
}

// The English page carries the same number in MB: an Android file manager prints decimal megabytes in either language.
export function sizeLabelEn(bytes) {
  const mb = Number(bytes) / 1e6
  return Number.isFinite(mb) && mb > 0 ? `${mb.toFixed(1)} MB` : ''
}

// Day month year in Cairo with Latin digits, the digit system the install page uses.
export function dateLabel(iso, lang = 'ar') {
  if (!iso) return ''
  const at = new Date(iso)
  if (Number.isNaN(at.getTime())) return ''
  const locale = lang === 'en' ? 'en-GB' : 'ar-EG-u-nu-latn'
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Cairo' }).format(at)
}

// The newest published release, whatever the site's own version says, or null when it cannot be read.
export async function latestRelease(fetchImpl = fetch) {
  try {
    const res = await fetchImpl(`${RELEASE_API}/latest`, { headers: { accept: 'application/vnd.github+json' } })
    if (!res.ok) return null
    const data = await res.json()
    const tag = String(data.tag_name || '').replace(/^v/, '')
    if (!tag) return null
    const asset = (data.assets || []).find(item => item.name === 'rafeeq.apk')
    if (!asset || !asset.size) return null
    let sha256 = ''
    let signer = ''
    let build = 0
    const infoAsset = (data.assets || []).find(item => item.name === 'android-release.json')
    if (infoAsset && infoAsset.browser_download_url) {
      try {
        const infoRes = await fetchImpl(infoAsset.browser_download_url, { headers: { accept: 'application/json' } })
        if (infoRes.ok) {
          const info = await infoRes.json()
          if (/^[0-9a-f]{64}$/.test(String(info.apkSha256 || ''))) sha256 = String(info.apkSha256)
          if (/^[0-9a-f]{64}$/.test(String(info.signer || ''))) signer = String(info.signer)
          // The build number is what a person needs to tell two releases of the same version apart, and it is
          // already in the manifest the page reads for the hash. Dropping it left the page naming «2.11.1» with no
          // way to say which 2.11.1 (19 Dec 2026).
          if (Number.isInteger(info.build) && info.build > 0) build = info.build
        }
      } catch {}
    }
    return { version: tag, size: asset.size, publishedAt: data.published_at || '', sha256, signer, build }
  } catch {
    return null
  }
}

// Size and publish date of rafeeq.apk for this exact version, or null. Never throws: a build without
// network renders the version alone instead of a wrong size.
export async function releaseApk(version, fetchImpl = fetch) {
  if (!version) return null
  for (const url of [`${RELEASE_API}/tags/v${version}`, `${RELEASE_API}/latest`]) {
    try {
      const res = await fetchImpl(url, { headers: { accept: 'application/vnd.github+json' } })
      if (!res.ok) continue
      const data = await res.json()
      if (url.endsWith('/latest') && String(data.tag_name || '') !== `v${version}`) continue
      const asset = (data.assets || []).find(item => item.name === 'rafeeq.apk')
      if (!asset || !asset.size) continue
      // The release job publishes the digest of the file it built in android-release.json. Read it
      // from that release only: a hash from any other build would be a lie on the download page.
      const infoAsset = (data.assets || []).find(item => item.name === 'android-release.json')
      let sha256 = ''
      let signer = ''
      let build = 0
      if (infoAsset && infoAsset.browser_download_url) {
        try {
          const infoRes = await fetchImpl(infoAsset.browser_download_url, { headers: { accept: 'application/json' } })
          if (infoRes.ok) {
            const info = await infoRes.json()
            if (/^[0-9a-f]{64}$/.test(String(info.apkSha256 || ''))) sha256 = String(info.apkSha256)
            if (/^[0-9a-f]{64}$/.test(String(info.signer || ''))) signer = String(info.signer)
            if (Number.isInteger(info.build) && info.build > 0) build = info.build
          }
        } catch {
          // A missing digest only costs the verification section; size and date still render.
        }
      }
      return { size: asset.size, publishedAt: data.published_at || '', sha256, signer, build }
    } catch {
      continue
    }
  }
  return null
}

export function installMeta({ version, apkUrl, release } = {}, lang = 'ar') {
  if (!version || !apkUrl) throw new Error('public/version.json must carry version and apkUrl')
  const en = lang === 'en'
  const size = en ? sizeLabelEn(release?.size) : sizeLabel(release?.size)
  const date = dateLabel(release?.publishedAt, en ? 'en' : 'ar')
  const releaseVersion = String(release?.version || '')
  const copy = en
    ? { prefix: 'Last release known when this page was built: ', published: 'published', missing: 'The latest published release cannot be read right now, so this page does not name a number.', download: 'Download Rafeeq', file: 'the file is about', check: 'Check the file', digest: 'The SHA-256 of the file you downloaded from the link above should be:', copyButton: 'Copy', signer: "The app's signing digest shows the file you have was signed with the same Rafeeq key we publish with, and is not a copy changed on the way. Any tool that reads APK files on a phone or a computer can show it:", mismatch: 'If the digest is not the one above, this is not the file we published: delete it and download it again from the link above.' }
    : { prefix: 'آخر نسخة معروفة وقت بناء الصفحة: ', published: 'نُشر في', missing: 'آخر إصدار منشور للتحميل مش متاح دلوقتي، فالصفحة مش بتقول رقم.', download: 'حمّل رفيق', file: 'الملف حوالي', check: 'التأكد من الملف', digest: 'بصمة الملف اللي نزّلته من الرابط اللي فوق (<bdi dir="ltr" style="white-space:nowrap">SHA-256</bdi>) المفروض تكون:', copyButton: 'نسخ', signer: 'وبصمة توقيع التطبيق بتثبت إن الملف اللي معاك متوقّع بنفس مفتاح رفيق اللي بننشر بيه، ومش نسخة اتعدّلت في الطريق. تقدر تشوفها بأي أداة بتقرا ملفات APK على الموبايل أو الكمبيوتر:', mismatch: 'لو البصمة مش زي اللي فوق، الملف مش هو اللي نزّلناه من صفحة الإصدارات — امسحه ونزّله تاني من الرابط اللي فوق.' }
  // The download block says what the button hands over, and only the published release can say that.
  const buildText = Number.isInteger(release?.build) && release.build > 0 ? `${en ? 'build' : 'بناء'} ${release.build}` : ''
  const releaseLine = releaseVersion
    ? [`${copy.prefix}${releaseVersion}`, buildText, size, date && `${copy.published} ${date}`].filter(Boolean).join(' · ')
    : copy.missing
  // Static link is mutable; only a live matching receipt may attach a version/size/hash.
  const label = copy.download
  const hash = /^[0-9a-f]{64}$/.test(String(release?.sha256 || ''))
    ? `<section data-apk-verification hidden><h2>${copy.check}</h2>`
      + `<p>${copy.digest}</p>`
      + `<p class="hash"><button type="button" class="copy" data-copy="${release.sha256}">${copy.copyButton}</button><code dir="ltr">${release.sha256}</code></p>`
      + (/^[0-9a-f]{64}$/.test(String(release?.signer || ''))
        ? `<p>${copy.signer}</p>`
          + `<p class="hash"><button type="button" class="copy" data-copy="${release.signer}">${copy.copyButton}</button><code dir="ltr">${release.signer}</code></p>`
        : '')
      + `<p>${copy.mismatch}</p></section>`
    : '<section data-apk-verification hidden></section>'
  return {
    lang: en ? 'en' : 'ar',
    url: apkUrl,
    release: releaseLine,
    label,
    sizeNote: size ? ` (${copy.file} ${size})` : '',
    hash
  }
}

// 26 Dec 2026 (Ahmed): «خلي بقى الويبسايت لجوجل بلاي بس» و«شيل لينك الـAPK من الصفحة». With the APK off the page, the
// head must stop promising a file the page no longer hands over, and it has to follow the same switch instead of a
// hand-edited page, so the day the APK comes back the old head comes back with it.
const PLAY_ONLY_HEAD = {
  ar: {
    title: 'تثبيت رفيق على أندرويد | رفيق',
    description: 'نزّل رفيق من جوجل بلاي — تطبيق مصري للمصالح الحكومية والمواصلات ومواقيت الصلاة والمصحف.'
  },
  en: {
    title: 'Install Rafeeq on Android | Rafeeq',
    description: 'Get Rafeeq from Google Play: an Egyptian app for government papers, transit, prayer times and the Mushaf.'
  }
}

// Throws when a page no longer carries the head it is meant to swap, so a page that changed shape fails the build
// instead of shipping a title about a file that is not there.
export function playOnlyHead(html, lang = 'ar') {
  const copy = PLAY_ONLY_HEAD[lang] || PLAY_ONLY_HEAD.ar
  let out = String(html)
  const swaps = [
    [/<title>[^<]*<\/title>/, `<title>${copy.title}</title>`, 'title'],
    [/(<meta property="og:title" content=")[^"]*(")/, `$1${copy.title}$2`, 'og:title'],
    [/(<meta name="description" content=")[^"]*(")/, `$1${copy.description}$2`, 'description'],
    [/(<meta property="og:description" content=")[^"]*(")/, `$1${copy.description}$2`, 'og:description']
  ]
  for (const [re, to, name] of swaps) {
    if (!re.test(out)) throw new Error(`install page head carries no ${name}, so the Play-only title cannot be set`)
    out = out.replace(re, to)
  }
  return out
}

// Every marked block goes, not only the first one: the download line sits under the store button and the APK steps
// sit further down, and a switch that removed one of them would leave the page telling a reader to press a button
// that is not there. Exported so a test can prove the switch on the page itself.
export function stripDirectApk(html) {
  return String(html)
    .replace(new RegExp(`${DIRECT_APK_START}[\\s\\S]*?${DIRECT_APK_END}`, 'g'), '')
    .split(DIRECT_APK_START).join('')
    .split(DIRECT_APK_END).join('')
}

// Throws when a placeholder survives, so a broken substitution fails the build instead of shipping a token.
export function renderInstallPage(html, meta, { directApk = SHOW_DIRECT_APK } = {}) {
  const out = String(html)
    .split(APK_URL_TOKEN).join(meta.url)
    .split(APK_RELEASE_TOKEN).join(meta.release || '')
    .split(APK_LABEL_TOKEN).join(meta.label)
    .split(APK_SIZE_NOTE_TOKEN).join(meta.sizeNote)
    .split(APK_HASH_TOKEN).join(meta.hash || '')
  // The markers never ship: they either bracket the block that stays or the block they held is gone.
  const kept = directApk ? out : playOnlyHead(stripDirectApk(out), meta.lang)
  const leftover = TOKENS.filter(token => kept.includes(token))
  if (leftover.length) throw new Error(`install page still carries unresolved placeholders: ${leftover.join(', ')}`)
  return kept
}

// Both install pages carry the tokens: the Arabic one at the root and the English twin the site serves at /en/install.
// A page this does not reach ships the comment tokens themselves, which is a download button that goes to /<!--APK_URL-->
// and a release line with nothing in it. The English page gets English strings, not the Arabic ones.
export const INSTALL_PAGES = [['install.html', 'ar'], ['en/install.html', 'en']]

// Called from the build once dist exists. Returns what it wrote, or null when this build has no install page.
export async function applyInstallMeta(distDir, version, fetchImpl = fetch, { directApk = SHOW_DIRECT_APK } = {}) {
  const pages = INSTALL_PAGES.map(([rel, lang]) => [join(distDir, rel), lang]).filter(([file]) => existsSync(file))
  if (!pages.length) return null
  const release = await latestRelease(fetchImpl)
  if (!release) console.warn('[install-meta] no published release could be read; the download block will not name a version, size or date')
  for (const [file, lang] of pages) {
    const html = renderInstallPage(readFileSync(file, 'utf8'), installMeta({ version: version?.version, apkUrl: version?.apkUrl, release }, lang), { directApk })
    writeFileSync(file, html)
  }
  return { version: version.version, releaseVersion: release?.version ?? null, size: release?.size ?? null, publishedAt: release?.publishedAt ?? null, sha256: release?.sha256 ?? null, pages: pages.map(([file]) => file) }
}
