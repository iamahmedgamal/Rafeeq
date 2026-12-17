import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Item 68 (16:46): «شايف إن في رغي كتير قوي». The prayer pane is the screen people open every day, and it stacked
// four equal white cards: the next prayer, the times, the Quran khatma planner, the prayer log. The khatma planner is
// the one that is not about today's prayer, so it is the one that goes behind a row - everything daily stays in
// place, and the row says what is inside it instead of making people open it to find out.
const src=readFileSync(new URL('../src/components/Worship.jsx',import.meta.url),'utf8')
const start=src.indexOf('aria-expanded={prayerTools}')
const pane=src.slice(src.lastIndexOf('<div>',start),src.indexOf("sub === 'adhkar'",start))

test('the khatma planner is folded, not deleted',()=>{
  assert.match(pane,/aria-expanded=\{prayerTools\}/)
  assert.match(pane,/\{prayerTools && <div id="worship-prayer-tools"/)
  for(const keep of ['الورد اليومي','تقدمك الحالي','khatmahRemind','toggleKhatmahToday']) assert.ok(pane.includes(keep),keep+' survives inside the fold')
})

test('the row names what is inside it',()=>{
  assert.match(pane,/\{wt\("منظم ختمة القرآن"\)\}<\/span>/)
  assert.match(pane,/min-h-11/,'the row is a 44px target')
})

test('the times and the prayer log stay on the screen',()=>{
  assert.ok(src.includes('مواقيت الصلاة')&&src.includes('متابعة صلوات اليوم'))
  assert.ok(!/\{prayerTools &&[^\n]*مواقيت الصلاة/.test(src),'the times are not behind the fold')
  assert.ok(!/\{prayerTools &&[^\n]*متابعة صلوات اليوم/.test(src),"today's log is not behind the fold")
  assert.ok(!/\{prayerTools &&[^\n]*QiblaCard/.test(src),'the qibla stays on the screen')
})

test('it starts closed',()=>{
  assert.match(src,/const \[prayerTools, setPrayerTools\] = useState\(false\)/)
})
