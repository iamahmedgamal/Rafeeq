import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// The vaccines tab carried a second amber card listing records whose classification changed, above the schedule the
// reader came to tick. It is reference for the few who have old records, so it folds behind a row that names it. The
// checkboxes stay inside: nothing was removed, and ticking one still ticks it.
const src=readFileSync(new URL('../src/components/Family.jsx',import.meta.url),'utf8')

test('the old-records card is a row that opens, not an open card',()=>{
  assert.match(src,/<details className="rounded-3xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-500\/40 dark:bg-night-2">/,'it is a details, closed by default')
  assert.match(src,/<summary className="flex min-h-11 cursor-pointer select-none items-center justify-between gap-2 text-sm font-bold">سجلات قديمة اتعدّل تصنيفها/,'the row is the old heading, and it is 44px tall')
  assert.equal(/<h3 className="text-sm font-bold">سجلات قديمة اتعدّل تصنيفها<\/h3>/.test(src),false,'the heading is not printed over an open card any more')
})

test('the records and their checkboxes survive the fold',()=>{
  assert.ok(src.includes('LEGACY_VACCINE_RECORDS'),'the records are still read')
  assert.ok(src.includes('onChange={()=>toggleVac(id)}'),'ticking a record still ticks it')
  assert.ok(src.includes('راجع البنود المصحّحة تحت وعلّم عليها بنفسك.'),'the sentence that tells the reader what to do is inside the fold')
})
