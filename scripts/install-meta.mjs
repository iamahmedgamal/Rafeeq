// The install page names one build, the one the button hands over, and it must never name a build
// that is not on the wire, so nothing about the release is typed into public/install.html. The version and the download URL come from
// public/version.json; the size and the date come from the published release for that exact tag,
// read at build time. A field that cannot be resolved is left out, never guessed.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const RELEASE_REPO = 'iamahmedgamal/Rafeeq-eg'
const RELEASE_API = `https://api.github.com/repos/${RELEASE_REPO}/releases`

// Placeholders that public/install.html carries instead of the numbers.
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
// Read by the prebuild release gate: an ahead site is only honest while this says the download block
// takes its version from the release manifest rather than from public/version.json.
export const DOWNLOAD_VERSION_SOURCE = 'release-manifest'

// Decimal megabytes, one decimal, Latin digits: 18,726,611 bytes reads 18.7 in every Android file manager.
export function sizeLabel(bytes) {
  const mb = Number(bytes) / 1e6
  return Number.isFinite(mb) && mb > 0 ? `${mb.toFixed(1)} ميجابايت` : ''
}

// Day month year in Cairo with Latin digits, the digit system the install page uses.
export function dateLabel(iso) {
  if (!iso) return ''
  const at = new Date(iso)
  if (Number.isNaN(at.getTime())) return ''
  return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Cairo' }).format(at)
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
    const infoAsset = (data.assets || []).find(item => item.name === 'android-release.json')
    if (infoAsset && infoAsset.browser_download_url) {
      try {
        const infoRes = await fetchImpl(infoAsset.browser_download_url, { headers: { accept: 'application/json' } })
        if (infoRes.ok) {
          const info = await infoRes.json()
          if (/^[0-9a-f]{64}$/.test(String(info.apkSha256 || ''))) sha256 = String(info.apkSha256)
          if (/^[0-9a-f]{64}$/.test(String(info.signer || ''))) signer = String(info.signer)
        }
      } catch {}
    }
    return { version: tag, size: asset.size, publishedAt: data.published_at || '', sha256, signer }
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
      if (infoAsset && infoAsset.browser_download_url) {
        try {
          const infoRes = await fetchImpl(infoAsset.browser_download_url, { headers: { accept: 'application/json' } })
          if (infoRes.ok) {
            const info = await infoRes.json()
            if (/^[0-9a-f]{64}$/.test(String(info.apkSha256 || ''))) sha256 = String(info.apkSha256)
            if (/^[0-9a-f]{64}$/.test(String(info.signer || ''))) signer = String(info.signer)
          }
        } catch {
          // A missing digest only costs the verification section; size and date still render.
        }
      }
      return { size: asset.size, publishedAt: data.published_at || '', sha256, signer }
    } catch {
      continue
    }
  }
  return null
}

export function installMeta({ version, apkUrl, release } = {}) {
  if (!version || !apkUrl) throw new Error('public/version.json must carry version and apkUrl')
  const size = sizeLabel(release?.size)
  const date = dateLabel(release?.publishedAt)
  const releaseVersion = String(release?.version || '')
  // The download block says what the button hands over, and only the published release can say that.
  const releaseLine = releaseVersion
    ? [`آخر إصدار منشور للتحميل: ${releaseVersion}`, size, date && `نُشر في ${date}`].filter(Boolean).join(' · ')
    : 'آخر إصدار منشور للتحميل مش متاح دلوقتي، فالصفحة مش بتقول رقم.'
  const label = releaseVersion ? (size ? `حمّل رفيق ${releaseVersion} · ${size}` : `حمّل رفيق ${releaseVersion}`) : 'حمّل رفيق'
  const hash = /^[0-9a-f]{64}$/.test(String(release?.sha256 || ''))
    ? `<section><h2>التأكد من الملف</h2>`
      + `<p>بصمة الملف اللي نزّلته من الرابط اللي فوق (<bdi dir="ltr" style="white-space:nowrap">SHA-256</bdi>) المفروض تكون:</p>`
      + `<p class="hash"><button type="button" class="copy" data-copy="${release.sha256}">نسخ</button><code dir="ltr">${release.sha256}</code></p>`
      + (/^[0-9a-f]{64}$/.test(String(release?.signer || ''))
        ? `<p>وبصمة توقيع التطبيق بتثبت إن الملف اللي معاك متوقّع بنفس مفتاح رفيق اللي بننشر بيه، ومش نسخة اتعدّلت في الطريق. تقدر تشوفها بأي أداة بتقرا ملفات APK على الموبايل أو الكمبيوتر:</p>`
          + `<p class="hash"><button type="button" class="copy" data-copy="${release.signer}">نسخ</button><code dir="ltr">${release.signer}</code></p>`
        : '')
      + `<p>لو البصمة مش زي اللي فوق، الملف مش هو اللي نزّلناه من صفحة الإصدارات — امسحه ونزّله تاني من الرابط اللي فوق.</p></section>`
    : ''
  return {
    url: apkUrl,
    release: releaseLine,
    label,
    sizeNote: size ? ` (الملف حوالي ${size})` : '',
    hash
  }
}

// Throws when a placeholder survives, so a broken substitution fails the build instead of shipping a token.
export function renderInstallPage(html, meta) {
  const out = String(html)
    .split(APK_URL_TOKEN).join(meta.url)
    .split(APK_RELEASE_TOKEN).join(meta.release || '')
    .split(APK_LABEL_TOKEN).join(meta.label)
    .split(APK_SIZE_NOTE_TOKEN).join(meta.sizeNote)
    .split(APK_HASH_TOKEN).join(meta.hash || '')
  const leftover = TOKENS.filter(token => out.includes(token))
  if (leftover.length) throw new Error(`install page still carries unresolved placeholders: ${leftover.join(', ')}`)
  return out
}

// Called from the build once dist exists. Returns what it wrote, or null when this build has no install page.
export async function applyInstallMeta(distDir, version, fetchImpl = fetch) {
  const file = join(distDir, 'install.html')
  if (!existsSync(file)) return null
  const release = await latestRelease(fetchImpl)
  if (!release) console.warn('[install-meta] no published release could be read; the download block will not name a version, size or date')
  const html = renderInstallPage(readFileSync(file, 'utf8'), installMeta({ version: version?.version, apkUrl: version?.apkUrl, release }))
  writeFileSync(file, html)
  return { version: version.version, releaseVersion: release?.version ?? null, size: release?.size ?? null, publishedAt: release?.publishedAt ?? null, sha256: release?.sha256 ?? null }
}
