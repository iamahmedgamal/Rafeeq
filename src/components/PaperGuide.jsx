import { getSavedLang } from '../utils/i18nData'
import { trEn } from '../utils/i18nContent'
import { ChevronLeft } from 'lucide-react'
import { feeStateOf } from '../utils/feeState'
import { arDate } from '../utils/dateFormat.js'
import { feeCaveat } from '../utils/submissionChannel'
import {
  paperFacts, PAPER_WHERE_UNKNOWN, PAPER_HOW_UNKNOWN, PAPER_FEE_UNKNOWN, paperLookedSentence, paperLookedSource, PAPER_FEES,
  PAPER_LOOKED_EVIDENCE_LINE,
  PAPER_COPY_LINE, PAPER_SELF_LINE, PAPER_DATA_LINE, PAPER_NOTE_LINE, PAPER_ORIGINAL_LINE,
} from '../utils/paperGuide'

const ts = (ar, values) => trEn(ar, getSavedLang(), values)
const cardCls = 'rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2'

// One paper, on its own page: where it comes from, how it is issued, and what it costs.
//
// The three sections are the three questions a reader has when the checklist names a paper he does not hold. The
// page answers them from the issuing service's own record when the catalogue has one, from the authority row when
// one was read on the authority's own page, and says which answer the authority does not publish when neither
// exists — the same honesty the service page already applies to a service with no published papers.
//
// A row that is not an issued document says so instead: a photocopy points at the original, a form or a photo is
// the applicant's own, a field is not a paper, and a sentence about the service is not something to bring. It adds
// no design of its own: the header, the cards, the numbered steps and the fee rows are the shapes the service page
// already draws.
export default function PaperGuide({ paper, service, issuer, authority = null, kind = 'unknown', looked = null, onBack, onOpenService, onOpenAuthority }) {
  const facts = paperFacts(issuer, authority)
  const caseLine = [service && service.name, paper && paper.caseName].filter(Boolean).join(' — ')
  const notADocument = kind === 'self' || kind === 'data' || kind === 'note'
  const lookedSource = paperLookedSource(looked)
  const serviceFeeEntry = service && service.id ? PAPER_FEES[service.id] : null
  const serviceFees = serviceFeeEntry && serviceFeeEntry.rows ? serviceFeeEntry.rows.map(r => ({ label: r.channel + ' — ' + r.label, price: r.price })) : []
  const serviceFeeUrl = String((serviceFeeEntry && serviceFeeEntry.url) || '').trim()
  const lineFor = { self: PAPER_SELF_LINE, data: PAPER_DATA_LINE, note: PAPER_NOTE_LINE }[kind] || ''
  const openLabel = issuer ? ts('افتح خدمة {name} كاملة', { name: issuer.name })
    : authority ? ts('افتح صفحة الجهة')
      : ts('افتح صفحة الخدمة اللي بتطلبها')
  const openId = issuer ? issuer.id : service && service.id
  const openHref = !issuer && authority && authority.url ? authority.url : ''

  return <div className="space-y-2.5" data-testid="paper-guide">
    <div className={cardCls + ' flex items-center justify-between gap-2'}>
      <button type="button" data-testid="paper-back" onClick={onBack} className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold dark:bg-slate-700">{ts('رجوع')}</button>
      <h2 className="flex-1 text-center text-sm font-bold">{ts('إزاي أطلع الورقة؟')}</h2>
    </div>

    <div className={cardCls + ' space-y-1.5'}>
      <p data-testid="paper-text" className="text-sm font-extrabold leading-6 text-nile dark:text-white">{paper.text}</p>
      {!!paper.if && <p className="text-xs font-bold leading-5 text-brand-ink dark:text-mint">{paper.if}</p>}
      {!!paper.condition && <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{paper.condition}</p>}
      {!!caseLine && <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{ts('مطلوبة في: ')}<b className="text-nile dark:text-slate-200">{caseLine}</b></p>}
      {/* Where the list itself came from, in the same words and the same slot the service page uses (App.jsx):
          a paper's page must not look better sourced than the list that named it. */}
      {!!String((service && service.docsSource) || '').trim() && <p data-testid="paper-docs-source" className="text-xs leading-5 text-slate-500 dark:text-slate-400">{ts('مصدر القايمة: ')}{service.docsSource}</p>}
    </div>

    {notADocument && <section aria-label={ts('نوع الورقة')} className={cardCls + ' space-y-1.5'}>
      <p data-testid="paper-kind" className="text-xs leading-6 text-slate-600 dark:text-slate-300">{ts(lineFor)}</p>
    </section>}

    {!notADocument && <section aria-label={ts('تطلعها منين')} className={cardCls + ' space-y-1.5'}>
      <h3 className="text-[13px] font-extrabold text-nile dark:text-white">{ts('تطلعها منين')}</h3>
      <p data-testid="paper-where" className="text-xs leading-6 text-slate-600 dark:text-slate-300">
        {kind === 'copy'
          ? ts(PAPER_COPY_LINE) + (facts.where ? ' ' + ts(PAPER_ORIGINAL_LINE) + facts.where : '')
          : facts.gapWhere ? (looked ? <>
            {paperLookedSentence(looked, arDate(looked.checkedAt))}
            {!!lookedSource.url && <> <button type="button" data-testid="paper-looked-source" onClick={() => onOpenAuthority && onOpenAuthority(lookedSource.url)} className="break-all text-start font-bold text-brand underline dark:text-mint"><bdi dir="ltr">{lookedSource.url}</bdi></button></>}
            {!!lookedSource.evidence && <> <span data-testid="paper-looked-evidence" className="font-bold text-nile dark:text-slate-200">{ts(PAPER_LOOKED_EVIDENCE_LINE, { evidence: lookedSource.evidence })}</span></>}
          </> : ts(PAPER_WHERE_UNKNOWN)) : facts.where}
      </p>
    </section>}

    {!notADocument && (!!facts.online || facts.steps.length > 0 || (facts.gapHow && kind !== 'copy')) && <section aria-label={ts('إزاي تطلعها')} className={cardCls + ' space-y-1.5'}>
      <h3 className="text-[13px] font-extrabold text-nile dark:text-white">{ts('إزاي تطلعها')}</h3>
      {!!facts.online && <p data-testid="paper-online" className="text-xs leading-6 text-slate-600 dark:text-slate-300">{facts.online}</p>}
      {facts.steps.length > 0 && <ol className="space-y-1">{facts.steps.map((step, i) => <li key={i} className="flex items-start gap-2 text-xs leading-5 text-slate-600 dark:text-slate-300"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-paper text-xs font-extrabold text-brand rf-num dark:bg-night dark:text-mint">{i + 1}</span><span className="min-w-0">{step}</span></li>)}</ol>}
      {facts.gapHow && kind !== 'copy' && <p data-testid="paper-how-unknown" className="text-xs leading-6 text-slate-600 dark:text-slate-300">{ts(PAPER_HOW_UNKNOWN)}</p>}
    </section>}

    {!notADocument && <section aria-label={ts('بكام')} className={cardCls + ' space-y-1.5'}>
      <h3 className="text-[13px] font-extrabold text-nile dark:text-white">{ts('بكام')}</h3>
      {facts.fees.map((row, i) => {
        const state = feeStateOf(row)
        return <div key={i} data-testid="paper-fee-row" className="flex items-start justify-between gap-2 border-b border-slate-100 py-1 last:border-0 dark:border-night-line">
          <span className="min-w-0 text-xs leading-5 text-slate-600 dark:text-slate-300">{row.label}</span>
          {row.price
            ? <span className="shrink-0 text-xs font-extrabold text-brand rf-num dark:text-mint">{row.price}</span>
            : <span className="shrink-0 text-xs font-bold text-amber-700 dark:text-gold">{state ? state.badge : ts('مش منشور')}</span>}
        </div>
      })}
      {facts.gapFee && <p data-testid="paper-fee-unknown" className="text-xs leading-6 text-slate-600 dark:text-slate-300">{ts(PAPER_FEE_UNKNOWN)}</p>}
{facts.gapFee && serviceFees.length > 0 && <div data-testid="paper-service-fees" className="mt-1 space-y-1 border-t border-slate-100 pt-1 dark:border-night-line">
        {/* The figure belongs to the service, not to the paper: the sentence names the service and the rows carry
            its own channel labels, and the page it was read on sits right under them. A bare number here would read
            as the price of the paper. */}
        <p data-testid="paper-service-fees-title" className="text-xs font-bold leading-5 text-slate-600 dark:text-slate-300">{ts('الورقة نفسها مفيش رسم منشور ليها. الرسوم اللي تحت هي رسوم خدمة {name} اللي بتطلبها، مش رسوم الورقة:', { name: (service && service.name) || '' })}</p>
        {serviceFees.map((row, i) => <div key={i} className="flex items-start justify-between gap-2"><span className="min-w-0 text-xs leading-5 text-slate-600 dark:text-slate-300">{row.label}</span><span className="shrink-0 text-xs font-extrabold text-brand rf-num dark:text-mint">{row.price}</span></div>)}
        {!!serviceFeeUrl && <button type="button" data-testid="paper-service-fees-source" onClick={() => onOpenAuthority && onOpenAuthority(serviceFeeUrl)} className="break-all text-start text-xs font-bold text-brand underline dark:text-mint"><bdi dir="ltr">{serviceFeeUrl}</bdi></button>}
      </div>}
      {facts.gapFee && !facts.gapWhere && !!lookedSource.url && <p data-testid="paper-fee-source" className="text-xs leading-6 text-slate-600 dark:text-slate-300">{ts('الحكم ده من قراءة صفحة الجهة:')} <button type="button" data-testid="paper-fee-source-link" onClick={() => onOpenAuthority && onOpenAuthority(lookedSource.url)} className="break-all text-start font-bold text-brand underline dark:text-mint"><bdi dir="ltr">{lookedSource.url}</bdi></button>{!!lookedSource.evidence && <> <span data-testid="paper-fee-source-evidence" className="font-bold text-nile dark:text-slate-200">{ts(PAPER_LOOKED_EVIDENCE_LINE, { evidence: lookedSource.evidence })}</span></>}</p>}
      {!facts.gapFee && <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{feeCaveat(!!facts.online)}</p>}
    </section>}

    {!!openHref && <button type="button" data-testid="paper-open-authority" onClick={() => onOpenAuthority && onOpenAuthority(openHref)} className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-bold text-white"><ChevronLeft size={14} />{openLabel}</button>}
    {!openHref && !!openId && <button type="button" data-testid="paper-open-service" onClick={() => onOpenService(openId)} className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-bold text-white"><ChevronLeft size={14} />{openLabel}</button>}
  </div>
}
