import { useEffect, useRef, useState } from 'react'
import { collection, doc, getDocFromServer, getDocsFromServer, limit, query } from 'firebase/firestore'
import { db } from '../firebase'
import { validateManifest } from '../utils/packManifest'
import { readPublishedRelease } from '../utils/releases'
import { apiUrl } from '../utils/apiBase'
import { adminApi } from './api'
import { Button, Card, PageHeader } from './ui'
import ConfirmModal from '../components/ui/ConfirmModal'
import { packRows, packDiffers, packVersionText, publishedAtText, publisherText, publishResultText, countText, sizeBlockText, packLabel, packReaderLine, droppedText, PACK_ROW_CAP } from './packPublishText'
import { summarizeChanges, changeHeadline } from './packChanges'

// The server has had a staff-only `publish_packs` action and no screen calling it, so the pack channel was empty and
// every device kept using whatever it had. This is the door: it shows how many rows each class would publish, blocks
// when a class is over the cap, reads the manifest the server actually serves, and publishes every class in one go.
const MANIFEST_READ = '/api/account?action=pack_manifest'
// The same classes a publish reads, so the answer to "what would go out" is read from the same places a publish
// reads from. Collections are capped at the publish cap: past that the publish refuses, so a longer read is wasted.
const CHANGE_COLLECTIONS = [['services', 'الخدمات الحكومية'], ['transitData', 'بيانات المواصلات'], ['intercityData', 'بيانات السفر بين المحافظات'], ['familyGuides', 'أدلة الأسرة']]
const CHANGE_DOCUMENTS = [['appContent', 'محتوى التطبيق'], ['brandReference', 'مرجع الهوية والألوان'], ['cairoBusTariff', 'أسعار أتوبيس النقل العام']]

export default function AdminPacks({ publishedBuild = null }) {
  const [index, setIndex] = useState(null)
  const [indexState, setIndexState] = useState('loading')
  const [served, setServed] = useState(null)
  const [servedState, setServedState] = useState('loading')
  const [release, setRelease] = useState(null)
  const [releaseState, setReleaseState] = useState('loading')
  const [preview, setPreview] = useState(null)
  const [previewState, setPreviewState] = useState('loading')
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  // What changed since the last publish. Read on demand: it is four collections and three documents, which is the
  // most expensive read on this screen and the one nobody needs until they are about to publish.
  const [changes, setChanges] = useState(null)
  const [changesState, setChangesState] = useState('idle')
  const epoch = useRef(0)
  const lock = useRef(false)

  const readChanges = async () => {
    setChangesState('loading')
    setChanges(null)
    try {
      const classes = []
      for (const [name, label] of CHANGE_COLLECTIONS) {
        const snapshot = await getDocsFromServer(query(collection(db, name), limit(PACK_ROW_CAP)))
        classes.push({ label, rows: snapshot.docs.map(entry => ({ id: entry.id, data: entry.data() })) })
      }
      for (const [name, label] of CHANGE_DOCUMENTS) {
        const snapshot = await getDocFromServer(doc(db, 'settings', name)).catch(() => null)
        classes.push({ label, rows: snapshot && snapshot.exists() ? [{ id: name, data: snapshot.data() || {} }] : [] })
      }
      setChanges(summarizeChanges({ publishedAt: index?.publishedAt || null, classes }))
      setChangesState('ready')
    } catch {
      setChanges(null)
      setChangesState('error')
    }
  }

  const read = async () => {
    const request = ++epoch.current
    setIndexState('loading')
    setServedState('loading')
    setReleaseState('loading')
    setPreviewState('loading')
    try {
      const snapshot = await getDocFromServer(doc(db, 'settings', 'packIndex'))
      if (request !== epoch.current) return
      setIndex(snapshot.exists() ? snapshot.data() || {} : null)
      setIndexState('ready')
    } catch {
      if (request !== epoch.current) return
      setIndex(null)
      setIndexState('error')
    }
    try {
      const response = await fetch(apiUrl(MANIFEST_READ), { cache: 'no-store' })
      if (request !== epoch.current) return
      const body = await response.json().catch(() => null)
      const manifest = response.ok ? validateManifest(body) : null
      setServed(manifest)
      setServedState(manifest ? 'ready' : 'error')
    } catch {
      if (request !== epoch.current) return
      setServed(null)
      setServedState('error')
    }
    try {
      const published = await readPublishedRelease(fetch)
      if (request !== epoch.current) return
      setRelease(published)
      setReleaseState(published ? 'ready' : 'error')
    } catch {
      if (request !== epoch.current) return
      setRelease(null)
      setReleaseState('error')
    }
    try {
      const result = await adminApi('/api/account', { action: 'pack_preview' }, 30000)
      if (request !== epoch.current) return
      setPreview(result.ok && result.gate ? result : null)
      setPreviewState(result.ok && result.gate ? 'ready' : 'error')
    } catch {
      if (request !== epoch.current) return
      setPreview(null)
      setPreviewState('error')
    }
  }

  useEffect(() => {
    read()
    return () => { epoch.current++ }
  }, [])

  const collections = previewState === 'ready' && Array.isArray(preview?.collections) ? preview.collections : []
  const documents = previewState === 'ready' && Array.isArray(preview?.documents) ? preview.documents : []
  // A read that came back with no classes is not a read that found everything under the cap.
  const collectionsMissing = previewState === 'ready' && !collections.length
  const blocked = previewState !== 'ready' || !preview?.gate?.ok || collectionsMissing
  const blockText = previewState !== 'ready'
    ? 'أعداد السجلات ما اتقرأتش، فالنشر مقفول: مش هنشر باكدج من غير ما نعرف حجمها.'
    : collectionsMissing
      ? 'الخادم رجّع قراءة من غير أي قسم، فمش عارفين حجم اللي هيتنشر. النشر مقفول لحد قراءة ناجحة.'
      : sizeBlockText(preview?.gate)
  const storedBuildNumber = Number(publishedBuild) > 0 ? Number(publishedBuild) : 0
  // Which builds can read a pack is a fact about the release, not about this screen. The stored value in settings
  // only moves when that form is saved, so it was printing 385 while the release route served 398 (2026-12-09).
  // The line now prints the build the release route serves, names the stored value when it lags, and says unread
  // when the route does not answer, instead of printing any number for it.
  const readerLine = packReaderLine({ releaseState, releaseBuild: release?.build || 0, storedBuild: storedBuildNumber })

  const publish = async () => {
    if (lock.current || blocked) return
    lock.current = true
    setBusy(true)
    setError('')
    setStatus('')
    try {
      const result = await adminApi('/api/account', { action: 'publish_packs' }, 55000)
      if (result.ok) {
        setConfirm(false)
        setStatus(publishResultText(result))
        await read()
      } else if (result.status === 409) {
        setConfirm(false)
        setError('الخادم رفض النشر: قسم عدّى الحد بين القراءة والكتابة. الأعداد اتقرأت تاني تحت.')
        await read()
      } else {
        setError(`النشر ما اكتملش: ${result.error || 'الخادم رفض الطلب.'} لو الكتابة اتوقفت في النص، الباكدجات اللي اتكتبت قبلها موجودة والمانيفست ممكن يكون لسه على النسخة القديمة، فاقرأ الحالة قبل ما تعيد.`)
      }
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  const rows = packRows(index, served)
  const publishedCount = rows.filter(row => row.published).length

  return <div className="space-y-4">
    <PageHeader title="نشر الباكدجات" subtitle="الباكدجات هي اللي بتخلي بيانات رفيق تتغير من غير تحديث التطبيق. النشر بيقرا البيانات الحية ويكتبها، مش بيبني ولا بيدبلوي." actions={<Button disabled={busy} onClick={read}>تحديث الحالة</Button>} />
    <Card title="اللي هيتنشر">
      {previewState === 'loading' && <p role="status" className="text-sm">لسه ما اتقرأش: أعداد السجلات.</p>}
      {previewState === 'error' && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">أعداد السجلات ما اتقرأتش، فمش عارفين حجم اللي هيتنشر. النشر مقفول لحد ما القراءة تنجح.</p>}
      {previewState === 'ready' && <>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-xs font-extrabold text-slate-600 dark:text-slate-300"><th className="py-2 text-start">الباكدج</th><th className="py-2 text-start">عدد السجلات</th><th className="py-2 text-start">الحد</th></tr></thead>
            <tbody>
              {collections.map(item => <tr key={item.name} className="border-t border-line dark:border-night-line">
                <td className="py-2">{packLabel(item.name)} <bdi className="text-xs text-slate-500 dark:text-slate-400">{item.name}</bdi></td>
                <td className={'py-2 font-bold ' + (Number(item.rows) > PACK_ROW_CAP ? 'text-rose-700 dark:text-rose-300' : '')}>{countText(item.rows)}</td>
                <td className="py-2">{PACK_ROW_CAP}</td>
              </tr>)}
              {documents.map(item => <tr key={item.name} className="border-t border-line dark:border-night-line">
                <td className="py-2">{packLabel(item.name)} <bdi className="text-xs text-slate-500 dark:text-slate-400">{item.name}</bdi></td>
                <td className="py-2" colSpan={2}>{item.present ? 'مستند واحد' : 'المستند مش موجود، فمش هيتنشر'}</td>
              </tr>)}
            </tbody>
          </table>
        </div>
        {blockText
          ? <p role="alert" className="mt-3 rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">{blockText}</p>
          : <p className="mt-3 text-sm leading-6">كل الأقسام تحت الحد. النشر هيكتب باكدج لكل قسم باسم بصمة محتواه؛ اللي ما اتغيرش بياخد نفس البصمة، فالأجهزة مش هتنزّل حاجة.</p>}
        {droppedText(preview?.dropped) && <p role="alert" className="mt-3 rounded-xl bg-amber-50 p-3 text-sm font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{droppedText(preview?.dropped)}</p>}
      </>}
      <p className="mt-3 text-sm leading-6">{readerLine}</p>
    </Card>
    <Card title="حالة النشر" actions={<Button variant="primary" disabled={busy || indexState !== 'ready' || blocked} onClick={() => { setError(''); setConfirm(true) }}>{busy ? 'جاري نشر كل الباكدجات…' : 'انشر كل الباكدجات'}</Button>}>
      {indexState === 'loading' && <p role="status" className="text-sm">جاري قراءة سجل النشر…</p>}
      {indexState === 'error' && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">سجل النشر ما اتقراش، فمش عارفين إيه المنشور دلوقتي. النشر مقفول لحد ما القراءة تنجح.</p>}
      {indexState === 'ready' && <>
        <p className="mb-2 rounded-xl border border-line px-3 py-2 text-sm leading-6 dark:border-night-line">ده بيمس <b>كل الباكدجات</b> ({rows.length})، مش الباكدج اللي انت واقف عليها. مفيش نشر لباكدج واحدة لوحدها.</p>
        <p className="text-sm leading-6">آخر نشر: <bdi>{publishedAtText(index?.publishedAt)}</bdi> · الناشر: <bdi>{publisherText(index?.publishedBy)}</bdi></p>
        {publishedCount === 0 && <p className="mt-2 rounded-xl bg-amber-50 p-3 text-sm font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">مفيش أي باكدج منشورة لسه. القناة فاضية، والأجهزة بتستخدم اللي عندها.</p>}
        <p className="mt-1 text-sm">منشور {publishedCount} من {rows.length} باكدج.</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-xs font-extrabold text-slate-600 dark:text-slate-300"><th className="py-2 text-start">الباكدج</th><th className="py-2 text-start">المنشور</th><th className="py-2 text-start">اللي الخادم بيخدّمه</th><th className="py-2 text-start">حالة الصف</th></tr></thead>
            <tbody>{rows.map(row => <tr key={row.name} className="border-t border-line dark:border-night-line">
              <td className="py-2">{row.label} <bdi className="text-xs text-slate-500 dark:text-slate-400">{row.name}</bdi></td>
              <td className="py-2"><bdi>{packVersionText(row.published)}</bdi></td>
              <td className="py-2">{servedState === 'loading' ? 'بيتقرأ…' : servedState === 'error' ? 'المانيفست ما اتقراش' : <bdi>{packVersionText(row.served)}</bdi>}</td>
              <td className="py-2">{servedState === 'loading' ? <span className="text-xs text-slate-500 dark:text-slate-400">بيتقرأ…</span> : servedState === 'error' ? <span className="text-xs font-bold text-amber-800 dark:text-amber-200">مش معروف</span> : !row.published ? <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700 dark:bg-white/10 dark:text-slate-200">مش منشور</span> : packDiffers(row) ? <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">منشور جديد، الأجهزة لسه على القديم</span> : <span className="rounded-full bg-mint-wash px-2 py-0.5 text-xs font-bold text-nile dark:bg-brand/20 dark:text-white">مطابق للخادم</span>}</td>
            </tr>)}</tbody>
          </table>
        </div>
        {droppedText(index?.dropped) && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">آخر نشر: {droppedText(index?.dropped)}</p>}
        <p className="mt-3 text-xs leading-6 text-slate-600 dark:text-slate-300">اللي الخادم بيخدّمه هو المانيفست اللي الأجهزة بتقراه، وبيتخزن على الحافة خمس دقايق، فممكن يتأخر عن آخر نشر بالوقت ده.</p>
      </>}
      {status && <p role="status" className="mt-3 text-sm font-bold">{status}</p>}
      {error && <p role="alert" className="mt-3 text-sm text-rose-700 dark:text-rose-300">{error}</p>}
    </Card>
    {/* The question a publish raises and the console could not answer: what is in it. Every record's own edit time
        against the manifest's publishedAt, with the undated ones counted separately instead of assumed unchanged. */}
    <Card title="اللي اتغير من آخر نشر" actions={<Button disabled={changesState === 'loading' || indexState !== 'ready'} onClick={readChanges}>{changesState === 'loading' ? 'بيقرا…' : 'اقرأ اللي اتغير'}</Button>}>
      {changesState === 'idle' && <p className="text-sm leading-6">مقروض لسه. الزر بيقرا السجلات الحيّة ويقارن وقت تعديل كل سجل بوقت آخر نشر، عشان تعرف إيه اللي هينزل للناس قبل ما تنشر.</p>}
      {changesState === 'loading' && <p role="status" className="text-sm">بيقرا السجلات ويقارنها بآخر نشر…</p>}
      {changesState === 'error' && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">القراءة ما نجحتش، فمفيش مقارنة. جرّب تاني، والنشر ما اتأثرش.</p>}
      {changesState === 'ready' && changes && <>
        <p className="rounded-xl border border-line px-3 py-2 text-sm font-bold dark:border-night-line">{changeHeadline(changes)}</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-xs font-extrabold text-slate-600 dark:text-slate-300"><th className="py-2 text-start">القسم</th><th className="py-2 text-start">السجلات</th><th className="py-2 text-start">اتغيّر بعد النشر</th><th className="py-2 text-start">من غير وقت</th></tr></thead>
            <tbody>{changes.classes.map(row => <tr key={row.label} className="border-t border-line dark:border-night-line">
              <td className="py-2">{row.label}</td>
              <td className="py-2"><bdi>{row.total}</bdi></td>
              <td className={'py-2 font-bold ' + (row.changed.length ? 'text-amber-800 dark:text-amber-200' : '')}>{row.changed.length}</td>
              <td className={'py-2 ' + (row.undated ? 'font-bold text-slate-700 dark:text-slate-200' : 'text-slate-500 dark:text-slate-400')}>{row.undated}</td>
            </tr>)}</tbody>
          </table>
        </div>
        {changes.classes.some(row => row.changed.length > 0) && <div className="mt-3 space-y-2">
          {changes.classes.filter(row => row.changed.length).map(row => <div key={row.label}>
            <p className="text-xs font-extrabold text-slate-600 dark:text-slate-300">{row.label}</p>
            <ul className="mt-1 space-y-0.5">{row.changed.slice(0, 6).map(item => <li key={item.id || item.name} className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-1 text-xs last:border-0 dark:border-night-line">
              <span className="min-w-0 break-words">{item.name || item.id}</span>
              <bdi className="shrink-0 text-slate-500 dark:text-slate-400">{publishedAtText(item.at)}</bdi>
            </li>)}{row.changed.length > 6 && <li className="py-1 text-xs text-slate-500 dark:text-slate-400">{`و${row.changed.length - 6} سجل كمان`}</li>}</ul>
          </div>)}
        </div>}
        <p className="mt-3 text-xs leading-6 text-slate-600 dark:text-slate-300">السجل اللي مالوش وقت تعديل مسجّل بيتحسب لوحده، مش «ما اتغيرش». لو الرقم ده كبير، فمعناه إن السجلات دي محتاجة تحمل وقت تعديل قبل ما حد يقدر يقول إنها قديمة ولا جديدة.</p>
      </>}
    </Card>
    <ConfirmModal open={confirm} title="تأكيد نشر الباكدجات" message={`هيتقرا كل قسم حي ويتكتب باكدج باسم بصمة محتواه، وبعدها يتكتب المانيفست. كل الأقسام تحت حد ${PACK_ROW_CAP} سجل. مش هيتبني ولا هيتدبلوي حاجة.${droppedText(preview?.dropped) ? ` ${droppedText(preview?.dropped)}` : ''} تحب تنشر؟`} confirmText="انشر" confirmDisabled={busy} cancelDisabled={busy} error={error} onConfirm={publish} onCancel={() => { if (!busy) setConfirm(false) }} />
  </div>
}
