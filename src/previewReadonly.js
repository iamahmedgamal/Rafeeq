// A preview of this console points at the real Firestore, and its buttons write to real people's records. The old
// guard was "refuse if VITE_PREVIEW_READONLY is set", which means every mistake in the chain - a build that forgets
// the variable, a project whose environment drifted, a branch deploy nobody configured - produced an unguarded
// console that could approve a real payment request.
//
// So the default is inverted: writes are refused unless the build can say it is the production console, or a local
// build talking to the emulator. A branch preview, a Pages alias, a staging URL, an unknown host and a build with no
// host at all are all read-only. Every mistake now produces a read-only console instead of a loaded one.
//
// Reads are untouched: the whole point of a preview is to look at real data.

export const PRODUCTION_HOSTS = ['ijimmy.pages.dev', 'rafeeq-panel.pages.dev']
export const LOCAL_HOSTS = ['localhost', '127.0.0.1', '::1', '[::1]']

const lower = host => String(host == null ? '' : host).trim().toLowerCase()

export function isProductionHost(host) {
  return PRODUCTION_HOSTS.includes(lower(host))
}

export function isLocalHost(host) {
  const value = lower(host)
  return LOCAL_HOSTS.includes(value) || value.endsWith('.local')
}

// The one decision. Anything that cannot prove where it is running is read-only, and a local build is only
// writable when it is pointed at the emulator rather than at the live project.
export function writesAllowed({ host = '', emulators = '', forcedReadonly = '' } = {}) {
  if (String(forcedReadonly) === '1') return false
  if (isProductionHost(host)) return true
  return isLocalHost(host) && String(emulators) === '1'
}

function env(name) {
  try { return import.meta.env[name] } catch { return undefined }
}

function currentHost() {
  try { return window.location.hostname } catch { return '' }
}

export const PREVIEW_READONLY = !writesAllowed({
  host: currentHost(),
  emulators: env('VITE_FIREBASE_EMULATORS'),
  forcedReadonly: env('VITE_PREVIEW_READONLY')
})

export const PREVIEW_READONLY_MESSAGE = 'نسخة معاينة — القراءة فقط، مفيش حفظ.'

export class PreviewReadonlyError extends Error {
  constructor() {
    super(PREVIEW_READONLY_MESSAGE)
    this.name = 'PreviewReadonlyError'
    this.code = 'preview_readonly'
  }
}

// Every write path calls this first. In the production console it returns immediately and costs one boolean check.
export function assertWritable() {
  if (PREVIEW_READONLY) throw new PreviewReadonlyError()
}
