import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
test('product preview exposes full normalized record including source, alternatives and evidence before checkbox',()=>{const source=fs.readFileSync('src/admin/AdminProducts.jsx','utf8'),full=source.indexOf('<ProductReview product={normalized}');assert.ok(full>0);const view=fs.readFileSync('src/admin/ProductReview.jsx','utf8');for(const label of ['الشركة الأم','العلامة التجارية','البدائل المرشحة','أدلة معايير المراجعة'])assert.ok(view.includes(label));assert.ok(view.includes('<details>'));assert.ok(!view.includes('max-h-'));assert.ok(full<source.indexOf('checked={reviewed}'));assert.ok(source.includes("\\n الهوية: {id}"));assert.ok(source.includes('id:draft.id'))})
