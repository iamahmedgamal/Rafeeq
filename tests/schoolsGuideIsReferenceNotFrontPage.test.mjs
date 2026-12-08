import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Item 68, Schools. The application guide card sat under every Schools pane - the wizard, the directory, the fees -
// so whichever one a parent opened, a long reference block followed it. It is reading, not a daily answer, so it
// folds behind a row that names it. The panes themselves are untouched.
const src=readFileSync(new URL('../src/components/Schools.jsx',import.meta.url),'utf8')
const start=src.indexOf('aria-expanded={guideOpen}')
const block=src.slice(src.lastIndexOf('<div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3">',start),src.indexOf('</div>}',start))

test('the guide folds behind a row that names it',()=>{
  assert.ok(start>0)
  assert.match(block,/دليل التقديم والتربية والتعليم/)
  assert.match(block,/min-h-11/,'the row is a 44px target')
  assert.match(block,/\{guideOpen && <div id="schools-education-guide"/)
})

test('the guide keeps everything it had',()=>{
  assert.match(block,/educationGuide\.map/)
  assert.match(block,/SchoolTextEvidence/)
})

test('it starts closed',()=>{
  assert.match(src,/const \[guideOpen, setGuideOpen\] = useState\(false\)/)
})

test('the panes are not inside the fold',()=>{
  const panes=src.slice(0,src.indexOf('aria-expanded={guideOpen}'))
  assert.match(panes,/SectionSwitch/,'the section switch is above the fold, not behind it')
})
