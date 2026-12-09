// A preview build points at the real Firestore, and this console has buttons that write to real people's records.
// Nobody reviewing a preview should be one click away from approving a real request or granting real points, so a
// preview build refuses every write before it leaves the page and says so in one sentence the screens already show.
// Reads are untouched: the whole point of the preview is to look at real data.
// The build replaces the literal below with "1" or "". Anything that imports this file outside a Vite build
// (the payment-screen harness, a node test) has no import.meta.env at all, and that must read as a normal build,
// not throw on the way in.
export const PREVIEW_READONLY = (() => { try { return import.meta.env.VITE_PREVIEW_READONLY === '1' } catch { return false } })()

export const PREVIEW_READONLY_MESSAGE = 'نسخة معاينة — القراءة فقط، مفيش حفظ.'

export class PreviewReadonlyError extends Error {
  constructor() {
    super(PREVIEW_READONLY_MESSAGE)
    this.name = 'PreviewReadonlyError'
    this.code = 'preview_readonly'
  }
}

// Every write path calls this first. In a normal build it returns immediately and costs one boolean check.
export function assertWritable() {
  if (PREVIEW_READONLY) throw new PreviewReadonlyError()
}
