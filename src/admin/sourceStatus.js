const messages = {
  loading: 'جاري التحميل',
  not_requested: 'لسه ما اتحمّلش · التحميل عند الطلب، اضغط تحميل البيانات لما تحتاجه',
  forbidden: 'الحساب معندوش صلاحية للمصدر ده',
  offline: 'الاتصال بالمصدر مش متاح',
  timeout: 'مهلة تحميل المصدر انتهت',
  configuration: 'المصدر محتاج إعداد أو فهرس',
  provisioning: 'جاري التجهيز',
  unavailable: 'الخدمة مش متاحة على الخادم ده',
  invalid: 'المصدر رجّع بيانات غير متوقعة',
  empty: 'مفيش بيانات مسجلة',
  quota: 'المصدر وصل لحد الاستخدام، مش بيانات فاضية. بلاش تكرار التحديث؛ ميعاد الرجوع غير مؤكد.',
  error: 'حصل خطأ أثناء التحميل'
}

export function sourceMessage(state) {
  return messages[state] || ''
}

export function sourceFailure(error) {
  const code = String(error?.code || '').split('/').at(-1)
  const status = error?.status
  if (['resource-exhausted', 'RESOURCE_EXHAUSTED'].includes(code) || status === 429) return 'quota'
  if (['permission-denied', 'unauthenticated'].includes(code) || [401, 403].includes(status)) return 'forbidden'
  // A missing Firestore composite index answers failed-precondition with a create-index link.
  // That is setup in progress, not a failure: show it calmly until the index exists.
  if (code === 'failed-precondition' && /index/i.test(String(error?.message || ''))) return 'provisioning'
  if (code === 'failed-precondition' || status === 503 && error?.configured === false) return 'configuration'
  if (code === 'deadline-exceeded' || error?.name === 'AbortError') return 'timeout'
  if (code === 'unavailable' || status === 502 || status === 503 || error instanceof TypeError) return 'offline'
  if (status === 404) return 'unavailable'
  if (code === 'invalid-response') return 'invalid'
  return 'error'
}

export async function readAdminSource(read, timeout = 12000) {
  if (!read) return { state: 'forbidden', value: null }
  let timer
  try {
    const value = await Promise.race([
      Promise.resolve().then(read),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject({ code: 'deadline-exceeded' }), timeout)
      })
    ])
    return { state: value === null || Array.isArray(value) && !value.length ? 'empty' : 'ready', value }
  } catch (error) {
    return { state: sourceFailure(error), value: null }
  } finally {
    clearTimeout(timer)
  }
}

export function pendingAdminSources(previous, readers) {
  const next={...previous,st:{...previous.st},sources:{...previous.sources}}
  const flags={users:'usersLoaded',payments:'paymentsLoaded',profiles:'profilesLoaded'}
  const counters={eventsTotal:'events',installs:'installs',usersTotal:'usersTotal',subsCount:'subsCount'}
  for(const [key,read] of Object.entries(readers)){
    next.sources[key]=read?'loading':'forbidden'
    if(flags[key])next[flags[key]]=false
    if(counters[key])next.st[counters[key]]=null
    if(key==='tokens')next.tokensCount=null
  }
  return next
}

export function sourceHasData(state) {
  return state === 'ready' || state === 'empty'
}
