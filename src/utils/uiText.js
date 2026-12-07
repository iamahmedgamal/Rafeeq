// The screen strings the dashboard is allowed to rewrite. Each entry is the text the app ships with, and it is also
// the length cap: the layout was built for this sentence, so a dashboard value may only ever be shorter than it.
// A key that is not listed here cannot be overridden, which keeps a typo in the dashboard from creating a string
// nobody reads.
export const UI_TEXT = Object.freeze({
  'report-rate-section': 'قيّم أو بلّغ',
  'report-rate-button': 'قيّم رفيق',
  'report-feedback-button': 'ادّينا رأيك',
  'report-report-button': 'بلّغ عن مشكلة',
  'report-kind-label': 'نوع البلاغ',
  'report-details-label': 'تفاصيل البلاغ',
  'report-details-placeholder': 'إيه اللي حصل؟ ماتكتبش بياناتك الشخصية.',
  'report-send-button': 'إرسال',
  'report-sending-button': 'جاري الإرسال…',
  'report-short-alert': 'اكتب كلمتين على الأقل عشان نفهم المشكلة.',
  'report-failed-alert': 'البلاغ ما اتبعتش. اتأكد من النت وجرّب تاني، وكلامك لسه موجود.',
  'report-sent-status': 'وصلنا بلاغك، شكراً ليك.'
})
export const uiTextKeys = Object.keys(UI_TEXT)
export const uiTextMax = key => Object.hasOwn(UI_TEXT, key) ? UI_TEXT[key].length : 0

// A lookup built once per render: the published overrides, falling back to the shipped text for any key the
// dashboard did not set, and for any key whose stored value is not a string.
export const uiTextMap = content => {
  const overrides = {}
  for (const item of Array.isArray(content?.items) ? content.items : [])
    if (item?.kind === 'uiText' && typeof item.itemId === 'string' && typeof item.patch?.text === 'string' && item.patch.text) overrides[item.itemId] = item.patch.text
  return key => overrides[key] || UI_TEXT[key] || ''
}
export const uiTextValue = (content, key) => uiTextMap(content)(key)

// One rule, used by the writer and the reader: a value must exist, must not be longer than the text it replaces, and
// must not carry a placeholder. Sentences with a figure inside them are templates, not strings, and stay in code.
export function uiTextIssue(key, text) {
  const shipped = UI_TEXT[key]
  if (!shipped) return 'unknown-key'
  const value = typeof text === 'string' ? text.trim() : ''
  if (!value) return 'empty'
  if (value.length > shipped.length) return 'too-long'
  if (/[{}]/.test(value)) return 'placeholder'
  return ''
}
