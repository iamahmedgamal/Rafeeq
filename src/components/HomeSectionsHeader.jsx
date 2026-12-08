import { ArrowUpDown } from 'lucide-react'
// The heading over the section grid, and the only place the reorder controls exist.
//
// While the grid is being arranged the heading row grows a bar: «تم», «رجّع الترتيب الأصلي», and the one-line hint
// that says how to move a card. The moment «تم» is pressed the bar goes with the mode, so nothing from arranging is
// left on the screen. Ahmed, 8 Dec: after he pressed تم the «ترتيب الأقسام» pill was still sitting above «الأقسام
// الرئيسية», and it should exist only while reordering. The way in is the press-and-hold the hint describes: hold
// any section card and the grid enters arrange mode with that card already in hand.
//
// The way in used to be that pill, which made it look like a second heading over the grid. It is now a small quiet
// control on the heading row, sitting with the thing it acts on and nowhere near the title's line: «ترتيب» while
// browsing, gone the moment arranging starts, because from there «تم» and «رجّع الترتيب الأصلي» take over. One entry
// at a time, never both. The press-and-hold still enters arrange mode too: a hidden gesture is no way to learn a
// feature exists, and the people who learned it should not lose it.
export default function HomeSectionsHeader({title,lang='ar',editOrder=false,hasUserOrder=false,onDone=()=>{},onReset=()=>{},onEnter=()=>{}}){
  const ar=lang!=='en'
  return <div data-testid="home-sections-header" className="space-y-1">
    <div className="flex items-center justify-between gap-2 px-0.5">
      <h2 className="text-[14px] font-bold text-nile dark:text-white">{title}</h2>
      {!editOrder&&<button type="button" data-testid="home-reorder-enter" onClick={onEnter} aria-label={ar?'ترتيب':'Arrange'} title={ar?'ترتيب':'Arrange'} className="rf-tap inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-slate-400 dark:text-slate-400"><ArrowUpDown size={14} aria-hidden="true"/></button>}
      {editOrder&&<span data-testid="home-reorder-bar" className="flex items-center gap-2">
        <button type="button" onClick={onDone} className="inline-flex min-h-11 items-center rounded-full bg-mint-wash px-3 text-xs font-bold text-brand dark:bg-brand/15 dark:text-mint">{ar?'تم':'Done'}</button>
        <button type="button" onClick={onReset} disabled={!hasUserOrder} className="inline-flex min-h-11 items-center rounded-full border border-line px-3 text-xs font-bold text-slate-600 disabled:opacity-40 dark:border-night-line dark:text-slate-300">{ar?'رجّع الترتيب الأصلي':'Reset to default'}</button>
      </span>}
    </div>
    {editOrder&&<p data-testid="home-reorder-hint" className="rf-page-enter px-0.5 pb-0.5 text-xs font-semibold text-slate-500 dark:text-slate-400">{ar?'اضغط مطوّل على أي قسم واسحبه للمكان اللي تحبه.':'Press and hold a card, then drag it where you want.'}</p>}
  </div>
}
