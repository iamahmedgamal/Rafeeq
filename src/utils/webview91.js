// WebView 91 = Chrome 91 (نص 2021). ده أرضية التطبيق: minSdk 24، وتليفون WebView بتاعه ما اتحدّثش بيشغّل Chrome 91.
// أي API نزل بعد كده بيرمي استثناء وقت النداء، والاستثناء في أول رسم = شاشة بيضا، مش تحذير.
// الملف ده بيتحمّل قبل أي حاجة في main.jsx، وكل shim بيسدّ فراغ بس: WebView حديث بيحتفظ بنسخته الأصلية.
// Intl مش هنا: مفيش طريقة نضيف بيها خيار زي longOffset، فده بيتصلّح في مكان النداء نفسه (utils/dailyCards.js).

const define = (target, name, value) => {
  if (!target || typeof target[name] === 'function') return
  try {
    Object.defineProperty(target, name, { value, writable: true, configurable: true, enumerable: false })
  } catch {}
}

// Chrome 92
function at(index) {
  const length = this == null ? 0 : this.length >>> 0
  let i = Math.trunc(Number(index)) || 0
  if (i < 0) i += length
  return i < 0 || i >= length ? undefined : this[i]
}
define(Array.prototype, 'at', at)
define(String.prototype, 'at', at)

// Chrome 93
define(Object, 'hasOwn', function hasOwn(object, key) {
  return object != null && Object.prototype.hasOwnProperty.call(Object(object), key)
})

// Chrome 98. النسخة دي بتشتغل على بيانات JSON (الحالة اللي بنستخدمها: نسخ مسودات ورسوم للمراجعة).
// مش بتعرف Date ولا Map ولا Set ولا الدوال — لو احتجنا واحدة منهم لازم يتكتب كود مخصوص لها.
define(globalThis, 'structuredClone', function structuredClone(value) {
  if (value === undefined) return undefined
  return JSON.parse(JSON.stringify(value))
})

// Chrome 92
if (globalThis.crypto && typeof globalThis.crypto.randomUUID !== 'function') {
  const randomUUID = function randomUUID() {
    const bytes = new Uint8Array(16)
    globalThis.crypto.getRandomValues(bytes)
    bytes[6] = (bytes[6] & 0x0f) | 0x40
    bytes[8] = (bytes[8] & 0x3f) | 0x80
    const hex = [...bytes].map(b => b.toString(16).padStart(2, '0')).join('')
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
  }
  try {
    Object.defineProperty(globalThis.crypto, 'randomUUID', { value: randomUUID, writable: true, configurable: true })
  } catch {}
}

// Chrome 103
if (typeof globalThis.AbortSignal === 'function' && typeof globalThis.AbortSignal.timeout !== 'function') {
  const timeout = ms => {
    const controller = new AbortController()
    setTimeout(() => {
      try { controller.abort(new DOMException('The operation timed out.', 'TimeoutError')) }
      catch { controller.abort() }
    }, ms)
    return controller.signal
  }
  try {
    Object.defineProperty(globalThis.AbortSignal, 'timeout', { value: timeout, writable: true, configurable: true })
  } catch {}
}
