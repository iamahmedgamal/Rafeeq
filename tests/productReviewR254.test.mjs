import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
test('product preview exposes full normalized record including source, alternatives and evidence before checkbox',()=>{const source=fs.readFileSync('src/admin/AdminProducts.jsx','utf8'),full=source.indexOf('aria-label="تفاصيل المنتج قبل النشر"');assert.ok(full>0);assert.ok(source.slice(full).includes('JSON.stringify({...normalized,evidence:draft.evidence||{}},null,2)'));assert.ok(full<source.indexOf('checked={reviewed}'));assert.ok(source.includes("'\\nالهوية: '+draft.id"))})
