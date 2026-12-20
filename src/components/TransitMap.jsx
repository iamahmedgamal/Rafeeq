import { englishUiText } from '../utils/englishUiText.js'
import { useRef, useState } from 'react'
import { getSavedLang } from '../utils/i18nData'
import { trEn } from '../utils/i18nContent'
import { Map, Maximize2, X, ZoomIn, ZoomOut } from 'lucide-react'

const ts = (ar, values) => trEn(ar, getSavedLang(), values)

export default function TransitMap({ mode = 'metro', includeLine4 = false }) {
  const [open, setOpen] = useState(false)
  const [full, setFull] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const dragRef = useRef(null)
  const pinchRef = useRef(null)
  const onTouchStart = (e) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX
      const dy = e.touches[0].clientY - e.touches[1].clientY
      pinchRef.current = { dist: Math.hypot(dx, dy), zoom }
    } else if (e.touches.length === 1) {
      dragRef.current = { x: e.touches[0].clientX - pan.x, y: e.touches[0].clientY - pan.y }
    }
  }
  const onTouchMove = (e) => {
    if (e.touches.length === 2 && pinchRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX
      const dy = e.touches[0].clientY - e.touches[1].clientY
      const next = Math.max(1, Math.min(3.5, pinchRef.current.zoom * (Math.hypot(dx, dy) / Math.max(1, pinchRef.current.dist))))
      setZoom(Number(next.toFixed(2)))
    } else if (e.touches.length === 1 && dragRef.current && zoom > 1) {
      setPan({ x: e.touches[0].clientX - dragRef.current.x, y: e.touches[0].clientY - dragRef.current.y })
    }
  }
  const onTouchEnd = () => { dragRef.current = null; pinchRef.current = null }

  const title =
    mode === 'metro' ? ts('خريطة شبكة مترو القاهرة') :
    mode === 'brt' ? ts('خريطة مسار الأتوبيس الترددي (BRT — الدائري)') :
    mode === 'lrt' ? ts('خريطة LRT والمونوريل (شرق وغرب النيل)') :
    ts('خريطة توزيع المواقف الكبرى')

  return (
    <div className="rounded-3xl border border-line bg-white p-3.5 shadow-sm dark:border-night-line dark:bg-night-2">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen(v => !v)}
          className="min-h-11 flex flex-1 items-center gap-2 text-right text-xs font-extrabold text-nile dark:text-white"
        >
          <Map size={16} className="shrink-0 text-brand" />
          <span>{title}</span>
          <span className="mr-auto shrink-0 whitespace-nowrap rounded-full bg-paper px-2.5 py-0.5 text-xs font-bold text-brand dark:bg-night">
            {open ? ts('إخفاء ▲') : ts('عرض الخريطة ▼')}
          </span>
        </button>
        {open && (
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => setZoom(z => Math.max(1, Number((z - 0.25).toFixed(2))))} aria-label={ts("تصغير")} className="min-h-11 rounded-lg bg-paper p-1.5 text-nile dark:bg-night dark:text-slate-200"><ZoomOut size={13} /></button>
            <button type="button" onClick={() => setZoom(z => Math.min(3, Number((z + 0.3).toFixed(2))))} aria-label={ts("تكبير")} className="min-h-11 rounded-lg bg-paper p-1.5 text-nile dark:bg-night dark:text-slate-200"><ZoomIn size={13} /></button>
            <button type="button" onClick={() => { setFull(true); setZoom(1.2); setPan({ x: 0, y: 0 }) }} aria-label={ts("ملء الشاشة")} className="min-h-11 rounded-lg bg-brand/15 p-1.5 text-brand-ink"><Maximize2 size={13} /></button>
          </div>
        )}
      </div>

      {open && (
        <div onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} className={(full ? "fixed inset-0 z-[9998] flex flex-col justify-center bg-white p-3 dark:bg-night" : "mt-3 overflow-auto rounded-2xl border border-line bg-[#F6F9F7] p-2 text-slate-900 dark:border-night-line dark:bg-night-2 dark:text-slate-100")}>
          {full && <div className="fixed inset-x-0 top-0 z-10 flex items-center justify-between border-b bg-white/95 px-4 py-3 text-xs font-extrabold text-nile dark:border-night-line dark:bg-night/95 dark:text-white"><button type="button" onClick={() => { setFull(false); setZoom(1); setPan({ x: 0, y: 0 }) }} className="min-h-11 shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 dark:bg-night-2"><X size={14} />{ts('إغلاق')}</button><span>{title}{" "}{englishUiText("(حرّك وزوّم بصباعك)")}</span><div className="flex gap-1"><button type="button" onClick={() => setZoom(z => Math.max(1, Number((z - 0.3).toFixed(2))))} className="min-h-11 rounded-lg bg-slate-100 p-1.5"><ZoomOut size={14} /></button><button type="button" onClick={() => setZoom(z => Math.min(3.5, Number((z + 0.3).toFixed(2))))} className="min-h-11 rounded-lg bg-slate-100 p-1.5"><ZoomIn size={14} /></button></div></div>}
          <div style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: 'center center' }} className="transition-transform duration-75">
            {mode === 'metro' && (
              <svg viewBox="0 0 360 240" className="w-full h-auto text-xs font-bold">
                {/* Line 1: Helwan - New El Marg (Blue) */}
                <line x1="180" y1="220" x2="180" y2="22" stroke="#2563EB" strokeWidth="4" strokeLinecap="round" />
                {/* Line 2: El Mounib - Shubra El Kheima (Red) */}
                <path d="M 110 210 L 145 140 L 210 115 L 210 35" fill="none" stroke="#DC2626" strokeWidth="4" strokeLinecap="round" />
                {/* Line 3: Adly Mansour - Rod El Farag / Cairo Univ (Teal) */}
                <path d="M 330 45 L 235 80 L 165 115 L 85 115 L 55 75" fill="none" stroke="#168B78" strokeWidth="4" strokeLinecap="round" />
                <path d="M 115 115 L 115 160 L 138 158" fill="none" stroke="#168B78" strokeWidth="3.5" strokeDasharray="4 2" />
                {/* Line 4 (Optional) */}
                {includeLine4 && (
                  <path d="M 28 190 L 140 168 L 180 155" fill="none" stroke="#D97706" strokeWidth="3.5" strokeDasharray="5 3" />
                )}
                {/* Key Interchange Nodes */}
                {[
                  [180, 125, 'السادات (1×2)', '#123F46'],
                  [180, 90, 'الشهداء (1×2)', '#123F46'],
                  [180, 112, 'ناصر (1×3)', '#123F46'],
                  [206, 112, 'العتبة (2×3)', '#123F46'],
                  [138, 158, 'جامعة القاهرة (2×3)', '#123F46'],
                  [330, 45, 'عدلي منصور (3×LRT)', '#168B78'],
                  [180, 22, 'المرج الجديدة', '#2563EB'],
                  [180, 220, 'حلوان', '#2563EB'],
                  [210, 35, 'شبرا الخيمة', '#DC2626'],
                  [110, 210, 'المنيب', '#DC2626'],
                  [55, 75, 'محور روض الفرج', '#168B78']
                ].map(([cx, cy, lbl, col], i) => (
                  <g key={i}>
                    <circle cx={cx} cy={cy} r="5" fill="#fff" stroke={col} strokeWidth="2.5" />
                    <text x={cx} y={cy - 8} textAnchor="middle" fill="currentColor" className="text-nile dark:text-white">{lbl}</text>
                  </g>
                ))}
                {includeLine4 && (
                  <g>
                    <circle cx="28" cy="190" r="4.5" fill="#fff" stroke="#D97706" strokeWidth="2.5" />
                    <text x="65" y="202" textAnchor="middle" fill="#D97706">{ts('حدائق الأشجار (خط 4)')}</text>
                  </g>
                )}
              </svg>
            )}

            {mode === 'brt' && (
              <svg viewBox="0 0 360 200" className="w-full h-auto text-xs font-bold">
                <ellipse cx="180" cy="100" rx="145" ry="72" fill="none" stroke="#168B78" strokeWidth="4.5" />
                {[
                  [180, 28, 'شبرا - بنها / بهتيم'],
                  [310, 68, 'عدلي منصور (مترو 3 + LRT)'],
                  [325, 105, 'طريق السويس / المشير'],
                  [265, 162, 'المعادي / الأوتوستراد'],
                  [180, 172, 'الزهراء / البحر الأعظم'],
                  [65, 152, 'المريوطية / طريق الفيوم'],
                  [45, 78, 'الإسكندرية الزراعي / الخصوص']
                ].map(([cx, cy, lbl], i) => (
                  <g key={i}>
                    <circle cx={cx} cy={cy} r="5" fill="#F4B942" stroke="#123F46" strokeWidth="2" />
                    <text x={cx} y={cy - 8} textAnchor="middle" fill="currentColor" className="text-nile dark:text-white">{lbl}</text>
                  </g>
                ))}
                <text x="180" y="103" textAnchor="middle" fill="#168B78" className="text-xs">{ts('الطريق الدائري — 30 محطة BRT')}</text>
              </svg>
            )}

            {mode === 'lrt' && (
              <svg viewBox="0 0 360 180" className="w-full h-auto text-xs font-bold">
                {/* LRT East */}
                <path d="M 190 45 L 250 45 L 305 60 L 330 115" fill="none" stroke="#168B78" strokeWidth="4" strokeLinecap="round" />
                {/* Monorail East */}
                <path d="M 155 75 L 220 95 L 320 125" fill="none" stroke="#2563EB" strokeWidth="4" strokeLinecap="round" />
                {/* Monorail West */}
                <path d="M 135 80 L 85 95 L 35 125" fill="none" stroke="#D97706" strokeWidth="4" strokeLinecap="round" />
                {[
                  [190, 45, 'عدلي منصور', '#168B78'],
                  [255, 45, 'بدر / الشروق', '#168B78'],
                  [325, 120, 'العاصمة الإدارية', '#168B78'],
                  [155, 75, 'الاستاد / التجمع', '#2563EB'],
                  [135, 80, 'وادي النيل / بشتيل', '#D97706'],
                  [35, 125, 'زايد / 6 أكتوبر', '#D97706']
                ].map(([cx, cy, lbl, col], i) => (
                  <g key={i}>
                    <circle cx={cx} cy={cy} r="5" fill="#fff" stroke={col} strokeWidth="2.5" />
                    <text x={cx} y={cy - 8} textAnchor="middle" fill="currentColor" className="text-nile dark:text-white">{lbl}</text>
                  </g>
                ))}
              </svg>
            )}

            {mode !== 'metro' && mode !== 'brt' && mode !== 'lrt' && (
              <svg viewBox="0 0 360 190" className="w-full h-auto text-xs font-bold">
                <rect x="12" y="12" width="336" height="166" rx="14" fill="none" stroke="#C4D6D2" strokeDasharray="4 3" />
                <path d="M 180 18 Q 175 95 168 175" fill="none" stroke="#38BDF8" strokeWidth="6" opacity="0.45" />
                {[
                  [185, 65, 'رمسيس / العتبة'],
                  [205, 32, 'عبود / شبرا'],
                  [295, 42, 'السلام / المرج'],
                  [290, 118, 'التجمع / الحي العاشر'],
                  [165, 145, 'الجيزة / المنيب'],
                  [55, 115, '6 أكتوبر / زايد'],
                  [220, 152, 'المعادي / حلوان']
                ].map(([cx, cy, lbl], i) => (
                  <g key={i}>
                    <circle cx={cx} cy={cy} r="5.5" fill="#168B78" stroke="#fff" strokeWidth="2" />
                    <text x={cx} y={cy - 9} textAnchor="middle" fill="currentColor" className="text-nile dark:text-white">{lbl}</text>
                  </g>
                ))}
              </svg>
            )}
          </div>
          <p className="mt-1.5 text-center text-xs text-slate-500">{ts('خريطة تخطيطية مدمجة — تعمل أوفلاين بالكامل')}</p>
        </div>
      )}
    </div>
  )
}
