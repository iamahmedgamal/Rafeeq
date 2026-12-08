// Identifier masking with no data imports, so the API function does not bundle the whole app dataset
// just to hide a phone number. assistantGuidance re-exports this for existing callers.
export function maskPrivateQuestion(value) {
  return String(value||'')
    .replace(/[0-9٠-٩۰-۹][0-9٠-٩۰-۹ .-]{9,}[0-9٠-٩۰-۹]/g,'[رقم محجوب]')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,'[بريد محجوب]')
}
