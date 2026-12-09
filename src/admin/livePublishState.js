// Whether these settings were ever published is a fact about the server's version history, and it belongs at the top
// of the screen. Until something is published the app falls back to the defaults compiled into it, so what the form
// shows is a proposal, not the live configuration - and a reader who only sees the form cannot tell the difference.
export function livePublishStateText({ kind, historyState, count, lastPublishedAt }) {
  const name = kind === 'entitlements' ? 'حدود Free و Pro' : 'التحكم المباشر'
  if (historyState === 'loading') return `بنجيب نسخ ${name} المنشورة…`
  if (historyState === 'error') return `مش قادرين نقرا نسخ ${name}، فمش عارفين إذا كان اتنشر قبل كده ولا لأ.`
  if (Number(count) > 0) return `${name} منشور: آخر نشر ${lastPublishedAt || 'بتاريخ مش مقروء'}.`
  return `${name} عمره ما اتنشر: مفيش نسخة منشورة، والتطبيق شغال على الافتراضي المدمج في الكود.`
}
