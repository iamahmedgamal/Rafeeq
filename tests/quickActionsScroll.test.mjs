import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const read = path => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8')

test('Quick Actions modal lock follows rendered visibility and clears stale open/drag state', () => {
  const source = read('src/components/LifeTimeline.jsx')
  assert.match(source, /const hasActions = \['worship','bills','family','vault','transit'\]\.some/)
  assert.match(source, /const visible = open && hasActions/)
  assert.match(source, /useModal\(visible,/)
  assert.match(source, /if \(hasActions\) return\s+setOpen\(false\)\s+dragRef\.current\.active = false/)
  assert.match(source, /if \(!hasActions\) return null/)
  assert.match(source, /\{visible && typeof document !== 'undefined' && createPortal/)
})

test('Quick Actions uses the shared viewport-bounded, internally scrolling dialog panel', () => {
  const source = read('src/components/LifeTimeline.jsx')
  assert.match(source, /ref=\{panelRef\}[^\n]+rf-dialog-panel/)
  assert.match(read('src/index.css'), /\.rf-dialog-panel\s*\{[^}]*max-height:\s*calc\(100dvh - 32px\);[^}]*overflow-y:\s*auto;/)
})
