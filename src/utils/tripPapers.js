import { isRetiredNationalIdCase } from './nationalIdEligibility.js'
// مفاتيح أوراق المشوار: نفس المفتاح اللي الشاشة بتخزّن بيه الورقة اللي معاه، ونفس اللي بيتقرا منه
// «ناقص إيه» في «مشاويري». الاتنين لازم يفضلوا على نفس الصيغة، عشان ورقة متعلّمة في الخدمة تفضل
// متعلّمة في المشوار — عشان كده الصيغة هنا في مكان واحد بدل ما تتكرر.
import { docText } from './serviceTemplate.js'

// <service>.<variant أو x>.<مفتاح الورقة>: الحالة الإضافية بتاخد مفاتيحها لو كانت بتعرّفها، والخدمة
// العادية بتاخد مفاتيحها، ولو مفيش أي مفاتيح بيتخزن رقم الورقة.
export const docKey = (service, variant, index) => `${service.id}.${variant ? variant.id : 'x'}.${variant?.customVariant && Array.isArray(variant.documentKeys) ? variant.documentKeys[index] : !variant && Array.isArray(service.documentKeys) ? service.documentKeys[index] ?? index : index}`

// أوراق الخدمة أو الحالة الإضافية كنص جاهز للعرض، بنفس ترتيبها.
export const tripDocs = (service, variant) => (((variant && variant.docs) || service.docs) || []).map(docText)

// صفوف المشاوير المحفوظة: كل صف بيوصل بخدمته وحالته. الحالة اللي بقت مش موجودة بترجع بحالتها المعلّمة
// عشان الشاشة تقول إنها اتشالت بدل ما تفترض إن كل أوراقها ناقصة.
export function tripRows(trips, findService, variantsOf) {
  return (Array.isArray(trips) ? trips : [])
    .map(trip => ({ trip, service: findService(trip?.svc) }))
    .filter(row => row.service)
    .map(row => ({
      ...row,
      variant: (variantsOf(row.service) || []).find(variant => variant.id === row.trip.v) ||
        (row.trip.v?.startsWith('custom-') || isRetiredNationalIdCase(row.service.id, {id: row.trip.v})
          ? { id: row.trip.v, removedVariant: true, name: 'حالة إضافية لم تعد متاحة، راجع الخدمة', docs: [], steps: [], fees: [{ label: 'رسوم الحالة المحذوفة غير معروفة', price: 'غير مؤكد', state: 'unconfirmed' }] }
          : undefined)
    }))
}

// اللي ناقص في المشاوير: الاسم ← الخدمات اللي بتطلبه، ومعاه لكل صف عدد الأوراق اللي خلصت والناقصة.
export function missingTripDocs(rows, docHave) {
  const have = docHave || {}
  const missing = {}
  const perTrip = (rows || []).map(({ service, variant }) => {
    const docs = tripDocs(service, variant)
    const absent = docs.filter((_, index) => !have[docKey(service, variant, index)])
    absent.forEach(name => { (missing[name] = missing[name] || []).push(service) })
    return { service, docs, missing: absent, done: docs.length - absent.length }
  })
  return { missing, rows: perTrip }
}
