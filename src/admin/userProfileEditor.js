// UI helpers for the API's structured custom tag. Keep a plain label in inputs.
export function customTagText(value) {
  return typeof value === 'string' ? value : typeof value?.label === 'string' ? value.label : ''
}
export function customTagPatch(label, previous) {
  const text = typeof label === 'string' ? label.trim() : ''
  if (!text) return null
  const color = (value, fallback) => /^#[0-9a-fA-F]{6}$/.test(value || '') ? value : fallback
  return { label: text.slice(0, 30), bg: color(previous?.bg, '#123F46'), text: color(previous?.text, '#FFFFFF') }
}
