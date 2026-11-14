import { useState } from 'react'
import { Copy, Check, Printer, AlertTriangle, FileText } from 'lucide-react'
import { CONTRACTS_META, CONTRACT_TEMPLATES } from '../data/contracts'

export default function Contracts() {
  const [selectedId, setSelectedId] = useState(CONTRACT_TEMPLATES[0].id)
  const [form, setForm] = useState({})
  const [copied, setCopied] = useState(false)

  const tpl = CONTRACT_TEMPLATES.find(t => t.id === selectedId) || CONTRACT_TEMPLATES[0]
  const currentData = form[tpl.id] || {}
  const renderedText = tpl.render(currentData)

  const updateField = (k, v) => {
    setForm(prev => ({ ...prev, [tpl.id]: { ...(prev[tpl.id] || {}), [k]: v } }))
  }

  const handleCopy = () => {
    navigator.clipboard?.writeText(renderedText).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }).catch(() => {})
  }

  const handlePrint = () => {
    const w = window.open('', '_blank')
    if (!w) return
    w.document.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${tpl.title}</title>
      <style>body{font-family:'Cairo',Tahoma,sans-serif;padding:36px;line-height:2;color:#0f172a;max-width:760px;margin:auto;}
      pre{white-space:pre-wrap;font-family:inherit;font-size:15px;}
      .warn{border:1px solid #cbd5e1;padding:10px 14px;border-radius:8px;font-size:12px;margin-bottom:20px;color:#475569;}</style></head>
      <body><div class="warn">${CONTRACTS_META.disclaimer}</div><pre>${renderedText.replace(/</g, '&lt;')}</pre></body></html>`)
    w.document.close()
    w.print()
  }

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-amber-300 bg-amber-50 p-4 text-xs leading-6 text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200">
        <p className="flex items-start gap-2 font-semibold">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <span>{CONTRACTS_META.disclaimer}</span>
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {CONTRACT_TEMPLATES.map(t => (
          <button
            key={t.id}
            onClick={() => setSelectedId(t.id)}
            className={'rounded-2xl px-4 py-2 text-xs font-bold ' + (selectedId === t.id ? 'bg-[#047857] text-white' : 'bg-white shadow-sm dark:bg-slate-800')}
          >
            {t.title}
          </button>
        ))}
      </div>

      <div className="rounded-3xl bg-white p-5 shadow-sm dark:bg-slate-800">
        <h3 className="mb-1 flex items-center gap-2 font-bold"><FileText size={18} className="text-emerald" />{tpl.title}</h3>
        <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">{tpl.subtitle}</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {tpl.fields.map(f => (
            <div key={f.key}>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">{f.label}</label>
              <input
                type="text"
                value={currentData[f.key] || ''}
                onChange={e => updateField(f.key, e.target.value)}
                placeholder={f.placeholder}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-700"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-3xl bg-white p-5 shadow-sm dark:bg-slate-800">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-bold">معاينة العقد</h4>
          <div className="flex gap-2">
            <button onClick={handleCopy} className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold dark:bg-slate-700">
              {copied ? <Check size={14} className="text-emerald" /> : <Copy size={14} />}
              {copied ? 'تم النسخ' : 'نسخ النص'}
            </button>
            <button onClick={handlePrint} className="inline-flex items-center gap-1.5 rounded-xl bg-[#047857] px-3 py-2 text-xs font-bold text-white">
              <Printer size={14} />طباعة / حفظ PDF
            </button>
          </div>
        </div>
        <pre className="whitespace-pre-wrap rounded-2xl bg-slate-50 p-4 font-sans text-sm leading-8 dark:bg-slate-900/60">{renderedText}</pre>
      </div>

      <p className="text-center text-xs text-slate-500 dark:text-slate-400">
        المصدر: {CONTRACTS_META.source} · آخر مراجعة: {CONTRACTS_META.verifiedAt}
      </p>
    </div>
  )
}
