import { Badge, Card, fmtNum } from './ui'
import {adminDir,adminText} from './adminI18n.js'
import { ageLabel, isStale, nullState, readCount, readLine, windowLine } from './summaryModel.js'

const fmt = v => fmtNum(v)
// The account numbers the strip has to read before it can call itself complete; the opens figure
// joins them at render time, as whichever of installsProd/installs is actually shown.
const COUNTED = ['usersTotal', 'usersGoogle', 'usersAnonymous', 'usersPassword', 'usersUnsplit']

// One cell: a label, the number or the state that replaced it, and at most one line under it. A cell that could not
// be read says one thing in one line; the cause the server gave rides along as the cell's tooltip.
function Cell({ label, value, why, foot, lang='ar' }) {
  const st = nullState(value, why, lang)
  return (
    <div>
      <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
      {st
        ? <p title={st.detail || undefined} className={'text-sm font-bold ' + (st.warn ? 'text-amber-700 dark:text-amber-300' : 'text-slate-500 dark:text-slate-400')}>{st.text}</p>
        : <p className="rf-num text-xl font-bold">{fmt(value)}</p>}
      {foot && !st && <p className="text-xs leading-5 text-slate-600 dark:text-slate-400">{foot}</p>}
    </div>)
}

// The server counts these on open, it does not read a saved copy. When it cannot count, it answers with the stored
// summary and says so, and this strip labels that honestly instead of presenting it as current.
// The build that first stamped its environment on every event row, read from the release record (version 2.10.55,
// commit 8d321b1b, dated 2026-12-06; the stamp itself landed in c8c05e55). Rows written before it carry no env, so the
// production figures count from this build - and the screen says the date instead of implying the count is all-time.
export const ENV_STAMPED_FROM = { version: '2.10.55', date: '06/12/2026' }
export default function SummaryStrip({ summary, state, onRetry, lang='ar' }) {
  const at=(ar,vars)=>adminText(lang,ar,vars)
  if (!summary) {
    // No summary is a state with a way out, not a dead sentence: loading says so, a failed
    // first read offers the retry instead of leaving the strip empty until the next open.
    return (
      <Card dir={adminDir(lang)} className="mb-4">
        <p role={state === 'loading' ? 'status' : 'alert'} className="text-sm text-slate-500 dark:text-slate-400">
          {state === 'loading' ? at('جاري تحميل الملخص…') : at('الملخص لسه مش متاح. الأرقام هتظهر مع أول قراءة ناجحة.')}
        </p>
        {onRetry && <p className="mt-2"><button type="button" onClick={onRetry} disabled={state === 'loading'}
          className="inline-flex min-h-11 items-center rounded-lg border border-line px-3 py-1 text-xs font-bold text-brand disabled:opacity-70 disabled:cursor-not-allowed sm:min-h-9 dark:border-night-line dark:text-mint">
          {state === 'loading' ? at('بيتحمّل…') : at('حاول تاني')}</button></p>}
      </Card>)
  }
  const s = summary, live = s.live === true
  // A key the server could not count says why, instead of leaving a dash the reader has to interpret. The wording
  // lives in summaryModel, so a cause the server sends with detail still reads the same on every screen.
  const whyOf = key => (s.reason && s.reason[key]) || ''
  const total = nullState(s.usersTotal, whyOf('usersTotal'), lang)
  const unsplit = nullState(s.usersUnsplit, whyOf('usersUnsplit'), lang)
  // First opens count production rows only once the server can say so. Until then the number on screen is the old one,
  // which includes rows written by test builds, and the card says that instead of showing it as current.
  const prodOpens = Number.isFinite(s.installsProd)
  const shownOpens = prodOpens ? s.installsProd : s.installs
  const opens = nullState(shownOpens, prodOpens ? '' : whyOf('installs'), lang)
  // Completeness counts the opens figure actually on screen: installsProd when the server sent
  // it, installs otherwise. Counting installs unconditionally called the strip incomplete while
  // a real production figure was showing (and complete while only the old figure was).
  const counts = readCount([...COUNTED.map(key => s[key]), shownOpens])
  return (
    <Card dir={adminDir(lang)} className="mb-4">
      <p className="mb-1.5 text-xs font-bold text-slate-600 dark:text-slate-400">{at('الاستخدام')}</p>
      <div className="mb-3">
        {/* The number is the count of account records - 5 Google, 527 anonymous, 0 password, 51 unmarked on the live
            panel - so calling it app opens made the tile disagree with the «أول فتح» cell two lines below it. */}
        <p className="text-xs text-slate-500 dark:text-slate-400">{at('سجلات الحساب')}</p>
        {total
          ? <p title={total.detail || undefined} className={'text-sm font-bold ' + (total.warn ? 'text-amber-700 dark:text-amber-300' : 'text-slate-500 dark:text-slate-400')}>{total.text}</p>
          : <p className="rf-num text-2xl font-bold">{fmt(s.usersTotal)}</p>}
      </div>
      <p className="mb-2 text-xs leading-5 text-slate-600 dark:text-slate-400">{at('كل سجل حساب في قاعدة البيانات، مسجّل أو بدون تسجيل. مش فتحات تطبيق ومش أشخاص فريدين.')}</p>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <Cell lang={lang} label={at('حساب Google')} value={s.usersGoogle} why={whyOf('usersGoogle')} />
        <Cell lang={lang} label={at('زوار بدون حساب')} value={s.usersAnonymous} why={whyOf('usersAnonymous')} />
        <Cell lang={lang} label={at('بريد وكلمة سر')} value={s.usersPassword} why={whyOf('usersPassword')} />
      </div>
      {/* Below the rule, but it opens with «منها» so the 51 reads as part of the 520 above it, not as a fourth
          count the reader has to add on the far side of a divider. */}
      <div className="mt-3 flex flex-wrap items-baseline gap-2 border-t border-line pt-2 dark:border-night-line">
        {unsplit
          ? <>
            <span className="text-xs text-slate-500 dark:text-slate-400">{at('مش محدد')}</span>
            <span title={unsplit.detail || undefined} className={'text-sm font-bold ' + (unsplit.warn ? 'text-amber-700 dark:text-amber-300' : 'text-slate-500 dark:text-slate-400')}>{unsplit.text}</span>
          </>
          : <>
            <span className="text-xs text-slate-500 dark:text-slate-400">{at('منها')}</span>
            <span className="rf-num text-sm font-bold">{fmt(s.usersUnsplit)}</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">{at('مش محدد')}</span>
            <span className="text-xs text-slate-600 dark:text-slate-400">{at('سجلات قديمة قبل ما يتسجل نوع الحساب')}</span>
          </>}
      </div>
      <p className="mb-1.5 mt-4 text-xs font-bold text-slate-600 dark:text-slate-400">{at('التطبيق')}</p>
      <div>
        <p className="text-xs text-slate-500 dark:text-slate-400">{at('أول فتح')}</p>
        {opens
          ? <p title={opens.detail || undefined} className={'text-sm font-bold ' + (opens.warn ? 'text-amber-700 dark:text-amber-300' : 'text-slate-500 dark:text-slate-400')}>{opens.text}</p>
          : <p className="rf-num text-xl font-bold">{fmt(shownOpens)}</p>}
        <p className="text-xs leading-5 text-slate-600 dark:text-slate-400">{at('أول مرة يفتح فيها المتصفح التطبيق. مش تثبيت من المتجر، ومش عدّاد نشاط.')}</p>
        {opens ? null : prodOpens
          ? <p className="text-xs leading-5 text-slate-600 dark:text-slate-400">{at('العدّ من أول نسخة بتسجّل بيئتها (2.10.55، 06/12/2026)، وبيئة الإنتاج بس. اللي اتسجّل قبلها مش داخل.')}</p>
          : <p role="status" className="text-xs leading-5 text-amber-700 dark:text-amber-300">{at('الرقم ده مش محدّث: بيشمل تسجيلات من نسخ تجريبية. العدّ الصح بيتحسب من أول نسخة جديدة.')}</p>}
      </div>
      <p className="mt-3 text-xs leading-5 text-slate-600 dark:text-slate-400">{windowLine(s, undefined, lang)}</p>
      <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>{live ? at('آخر تحديث {age}',{age:ageLabel(summary, Date.now(), lang)}) : at('أرقام محفوظة من قراءة سابقة، آخر تحديث {age}',{age:ageLabel(summary, Date.now(), lang)})}</span>
        {!live && isStale(summary) && <Badge tone="warn">{at('قديم')}</Badge>}
      </p>
      {/* Its own block: in the flex row it ran on from the age into one sentence, and it wraps differently by width. */}
      {!counts.complete && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{readLine(counts, lang)}</p>}
      {/* Its own line: inside the sentence it read as more text, and it is the only action on the card. */}
      {(!counts.complete || !live) && onRetry && (
        <p className="mt-2">
          <button type="button" onClick={onRetry} disabled={state === 'loading'}
            className="inline-flex min-h-11 items-center rounded-lg border border-line px-3 py-1 text-xs font-bold text-brand disabled:opacity-70 disabled:cursor-not-allowed sm:min-h-9 dark:border-night-line dark:text-mint">
            {state === 'loading' ? at('بيتحمّل…') : at('حاول تاني')}
          </button>
        </p>)}
    </Card>)
}
