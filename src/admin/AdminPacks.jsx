import { useEffect, useRef, useState } from 'react'
import { doc, getDocFromServer } from 'firebase/firestore'
import { db } from '../firebase'
import { validateManifest } from '../utils/packManifest'
import { readPublishedRelease } from '../utils/releases'
import { apiUrl } from '../utils/apiBase'
import { adminApi } from './api'
import { Button, Card, PageHeader } from './ui'
import ConfirmModal from '../components/ui/ConfirmModal'
import { packRows, packDiffers, packVersionText, publishedAtText, publisherText, publishResultText, countText, sizeBlockText, packLabel, emptyPackNote, packReaderLine, droppedText, isHiddenPack, PACK_ROW_CAP } from './packPublishText'

// The server has had a staff-only `publish_packs` action and no screen calling it, so the pack channel was empty and
// every device kept using whatever it had. This is the door: it shows how many rows each class would publish, blocks
// when a class is over the cap, reads the manifest the server actually serves, and publishes every class in one go.
const MANIFEST_READ = '/api/account?action=pack_manifest'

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
  const epoch = useRef(0)
  const lock = useRef(false)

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

  const collections = previewState === 'ready' && Array.isArray(preview?.collections) ? preview.collections.filter(item => !isHiddenPack(item?.name)) : []
  const documents = previewState === 'ready' && Array.isArray(preview?.documents) ? preview.documents.filter(item => !isHiddenPack(item?.name)) : []
  // A read that came back with no classes is not a read that found everything under the cap.
  const collectionsMissing = previewState === 'ready' && !collections.length
  const blocked = previewState !== 'ready' || !preview?.gate?.ok || collectionsMissing
  const blockText = previewState !== 'ready'
    ? 'أعداد السجلات ما اتقرأتش، فالنشر مقفول: مش هنشر باكدج من غير ما نعرف حجمها.'
    : collectionsMissing
      ? 'الخادم رجّع قراءة من غير أي قسم، فمش عارفين حجم اللي هيتنشر. النشر مقفول لحد قراءة ناجحة.'
      : sizeBlockText(preview?.gate)
  // The build in settings/app is read here rather than taken from the shell: the shell reads settings once at load, so
  // a save on the release screen left this line printing the old build until a full refresh (14 Dec 2026). A failed read
  // falls back to the prop, and neither is invented when both are missing.
  const [storedBuild, setStoredBuild] = useState(null)
  useEffect(() => {
    let alive = true
    getDocFromServer(doc(db, 'settings', 'app'))
      .then(snapshot => {
        if (!alive) return
        const value = Number(snapshot.exists() ? snapshot.data()?.latestBuild : 0)
        setStoredBuild(Number.isFinite(value) && value > 0 ? value : null)
      })
      .catch(() => { if (alive) setStoredBuild(null) })
    return () => { alive = false }
  }, [])
  const storedBuildNumber = storedBuild || (Number(publishedBuild) > 0 ? Number(publishedBuild) : 0)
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
    <PageHeader title="نشر الباكدجات" subtitle="النشر بيكتب البيانات الحية، مش بيبني التطبيق." actions={<Button variant="ghost" disabled={busy} onClick={read}>تحديث الحالة</Button>} />
    <Card title="اللي هيتنشر">
      {previewState === 'loading' && <p role="status" className="text-sm">لسه ما اتقرأش: أعداد السجلات.</p>}
      {previewState === 'error' && <div role="alert" className="rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-800 dark:bg-rose-950/40 dark:text-rose-200"><p>أعداد السجلات ما اتقرأتش، فمش عارفين حجم اللي هيتنشر. النشر مقفول لحد ما القراءة تنجح.</p><Button variant="primary" className="mt-2" disabled={busy} onClick={read}>اقرأ أعداد السجلات</Button></div>}
      {previewState === 'ready' && <>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-xs font-extrabold text-slate-600 dark:text-slate-300"><th className="py-2 text-start">الباكدج</th><th className="py-2 text-start">عدد السجلات</th><th className="py-2 text-start">الحد</th></tr></thead>
            <tbody>
              {collections.map(item => <tr key={item.name} className="border-t border-line dark:border-night-line">
                {/* The Arabic label is the title; the collection key stays as the diagnostic behind it instead of being
                    printed beside the label in a second language. */}
                <td className="py-2" title={`مفتاح القسم في البيانات: ${item.name}`}>{packLabel(item.name)}</td>
                <td className={'py-2 font-bold ' + (Number(item.rows) > PACK_ROW_CAP ? 'text-rose-700 dark:text-rose-300' : '')}>{countText(item.rows)}{Number(item.rows) === 0 && <span className="block text-xs font-normal leading-5 text-slate-500 dark:text-slate-400">{emptyPackNote(item.name)}</span>}</td>
                <td className="py-2">{PACK_ROW_CAP}</td>
              </tr>)}
              {documents.map(item => <tr key={item.name} className="border-t border-line dark:border-night-line">
                {/* The Arabic label is the title; the collection key stays as the diagnostic behind it instead of being
                    printed beside the label in a second language. */}
                <td className="py-2" title={`مفتاح القسم في البيانات: ${item.name}`}>{packLabel(item.name)}</td>
                <td className="py-2" colSpan={2}>{item.present ? 'مستند واحد' : <>{'المستند مش موجود، فمش هيتنشر'}<span className="block text-xs leading-5 text-slate-500 dark:text-slate-400">{emptyPackNote(item.name)}</span></>}</td>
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
      {(busy || indexState !== 'ready' || blocked) && <div role="status" className="mb-3 rounded-xl bg-amber-50 p-3 text-sm font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200"><p>النشر مقفول دلوقتي: {busy ? 'فيه نشر شغال.' : indexState === 'loading' ? 'سجل النشر لسه بيتقرا.' : indexState === 'error' ? 'سجل النشر ما اتقراش، فمش عارفين إيه المنشور.' : blockText}</p>{!busy && <Button className="mt-2" disabled={busy} onClick={read}>{indexState === 'ready' ? 'اقرأ أعداد السجلات' : 'اقرأ حالة النشر وأعداد السجلات'}</Button>}</div>}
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
    <ConfirmModal open={confirm} title="تأكيد نشر الباكدجات" message={`هيتقرا كل قسم حي ويتكتب باكدج باسم بصمة محتواه، وبعدها يتكتب المانيفست. كل الأقسام تحت حد ${PACK_ROW_CAP} سجل. مش هيتبني ولا هيتدبلوي حاجة.${droppedText(preview?.dropped) ? ` ${droppedText(preview?.dropped)}` : ''} تحب تنشر؟`} confirmText="انشر" confirmDisabled={busy} cancelDisabled={busy} error={error} onConfirm={publish} onCancel={() => { if (!busy) setConfirm(false) }} />
  </div>
}
