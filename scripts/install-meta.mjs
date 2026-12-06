// The install page must never name a build that is not the one on the wire, so nothing about the
// release is typed into public/install.html. The version and the download URL come from
// public/version.json; the size and the date come from the published release for that exact tag,
// read at build time. A field that cannot be resolved is left out, never guessed.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const RELEASE_REPO = 'iamahmedgamal/Rafeeq-eg'
const RELEASE_API = `https://api.github.com/repos/${RELEASE_REPO}/releases`

// Placeholders that public/install.html carries instead of the numbers.
export const APK_URL_TOKEN = '<!--APK_URL-->'
export const APK_META_TOKEN = '<!--APK_META-->'
export const APK_LABEL_TOKEN = '<!--APK_LABEL-->'
export const APK_SIZE_NOTE_TOKEN = '<!--APK_SIZE_NOTE-->'
// The whole verification section, so a release without a published hash renders no section at all
// instead of a heading over an empty value.
export const APK_HASH_TOKEN = '<!--APK_HASH-->'
export const TOKENS = [APK_URL_TOKEN, APK_META_TOKEN, APK_LABEL_TOKEN, APK_SIZE_NOTE_TOKEN, APK_HASH_TOKEN]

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
  const line = [`الإصدار ${version}`, size, date && `نُشر في ${date}`].filter(Boolean).join(' · ')
  // A person who installs an APK from a website has no store to vouch for the file. The digest the
  // release job published is the one thing they can check by themselves, so it goes on the page.
  const hash = /^[0-9a-f]{64}$/.test(String(release?.sha256 || ''))
    ? `<section><h2>التأكد من الملف</h2><p>بصمة الملف اللي نزّلته من الرابط اللي فوق (SHA-256) المفروض تكون:</p><p><code dir="ltr" style="word-break:break-all">${release.sha256}</code></p>${/^[0-9a-f]{64}$/.test(String(release?.signer || '')) ? `<p>وبصمة توقيع التطبيق: <code dir="ltr" style="word-break:break-all">${release.signer}</code>.</p>` : ''}<p>لو البصمة مش زي اللي فوق، الملف مش هو اللي نزّلناه من صفحة الإصدارات — امسحه ونزّله تاني من الرابط اللي فوق.</p></section>`
    : ''
  return {
    url: apkUrl,
    meta: line,
    label: size ? `حمّل رفيق ${version} · ${size}` : `حمّل رفيق ${version}`,
    sizeNote: size ? ` (الملف حوالي ${size})` : '',
    hash
  }
}

// Throws when a placeholder survives, so a broken substitution fails the build instead of shipping a token.
export function renderInstallPage(html, meta) {
  const out = String(html)
    .split(APK_URL_TOKEN).join(meta.url)
    .split(APK_META_TOKEN).join(meta.meta)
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
  const release = await releaseApk(version?.version, fetchImpl)
  if (!release) console.warn('[install-meta] release metadata for v' + (version?.version || '?') + ' not found; the install page will name the version without size or date')
  const html = renderInstallPage(readFileSync(file, 'utf8'), installMeta({ version: version?.version, apkUrl: version?.apkUrl, release }))
  writeFileSync(file, html)
  return { version: version.version, size: release?.size ?? null, publishedAt: release?.publishedAt ?? null, sha256: release?.sha256 ?? null }
}
