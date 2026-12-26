import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
test('suggestion form constrains intrinsic file input and every grid label',()=>{
 const source=readFileSync('src/components/ProductsDirectory.jsx','utf8'),form=source.slice(source.indexOf('{showSuggest&&'),source.indexOf('{status&&'))
 assert.match(form,/grid min-w-0 grid-cols-1/)
 assert.equal((form.match(/<label className="min-w-0"/g)||[]).length,5)
 assert.match(form,/name="reviewIntent"[^>]*className=\{input\}/)
 assert.match(form,/name="alternativeTo"[^>]*className=\{input\}/)
 assert.match(form,/accept="image\/jpeg,image\/png,image\/webp,image\/gif" disabled=\{busy\} className="min-w-0 w-full max-w-full/)
})
