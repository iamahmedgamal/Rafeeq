// Main, 10 Dec (transit offline): a lazy section whose chunk never arrives left the reader on «جاري تحميل القسم...»
// with nothing to press, and a hung request never reaches the error boundary. The section now gives up after ten
// seconds, says so, and offers one retry.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const app=fs.readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8')
const lazy=fs.readFileSync(new URL('../src/components/ui/LazySection.jsx',import.meta.url),'utf8')

test('the tab shell renders the section through LazySection, not a bare Suspense fallback', () => {
  assert.match(app,/import LazySection from '\.\/components\/ui\/LazySection'/,'it is wired in')
  assert.match(app,/<LazySection lang=\{lang\} text=\{lang==='en'\?'Loading\.\.\.':'جاري تحميل القسم\.\.\.'\}>/,'the tab shell uses it')
  assert.ok(!/<Suspense fallback=\{<LoadingState/.test(app),'no bare Suspense fallback is left around the tab body')
})

test('the timer only speaks when nothing mounted, so a slow compile is not called a failure', () => {
  assert.match(lazy,/function Ready\(\{onReady,children\}\)/,'children report when they mount')
  assert.match(lazy,/onReady=\{\(\)=>setLoaded\(true\)\}/,'and that is what clears the timer')
  assert.match(lazy,/if\(late&&!loaded\)return/,'a mounted section is never replaced by the error')
})

test('it gives up after ten seconds and says so', () => {
  assert.match(lazy,/timeoutMs=10000/,'ten seconds')
  assert.match(lazy,/data-testid="lazy-section-timeout"/,'the state is addressable')
  assert.match(lazy,/مقدرناش نحمّل القسم/,'it says what happened')
  assert.match(lazy,/يمكن النت واقف أو التحميل اتأخر/,'and why it can happen')
})

test('it takes lang, so the English UI is not shown Arabic', () => {
  assert.match(lazy,/lang='ar'/,'the component takes a language like every component that prints Arabic')
  assert.match(app,/<LazySection lang=\{lang\} text=/,'and the tab shell passes the app language through')
  assert.match(lazy,/en\?'We could not load this section':'مقدرناش نحمّل القسم'/,'the message has both languages')
})

test('the retry is one button, and it re-fetches the chunk', () => {
  const at=lazy.indexOf('lazy-section-timeout')
  const block=lazy.slice(at,lazy.indexOf('</section>',at))
  assert.match(block,/min-h-11/,'a real tap target')
  assert.match(block,/جرّب تاني/,'one label')
  assert.match(block,/window\.location\.reload\(\)/,'the retry reloads, so a stale chunk hash is re-fetched')
  assert.ok(!/href=/.test(block),'it is a button, not a link')
})
