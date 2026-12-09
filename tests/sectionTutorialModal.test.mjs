import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
test('section first-visit tutorials join shared modal ownership and bounded scroll surface',()=>{const source=fs.readFileSync(new URL('../src/components/SectionTutorial.jsx',import.meta.url),'utf8');assert.match(source,/useModal\(!!data && open, dismiss, \{ liveBottom: true \}\)/)/* 9 Dec: the call grew an options argument so the sheet stops owning the bottom of the screen. What this guards is unchanged: the tutorial joins the shared modal owner instead of rolling its own. */;assert.match(source,/ref=\{panelRef\}[\s\S]*?rf-dialog-panel/);assert.ok(source.indexOf('const panelRef = useModal')<source.indexOf('if (!data || !open) return null'))})

test('app popstate leaves active modal Back to its shared owner',()=>{const s=fs.readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8');assert.match(s,/if\(!hasActiveModal\(\)&&!hasPendingModalBack\(\)\)handleBack\(false/)});
