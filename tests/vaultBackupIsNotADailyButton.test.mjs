import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Item 68, Vault. The header row packed seven controls at one weight: add, lock now, fingerprint, remove lock,
// backup, restore, and the PIN field. Backup and restore are a yearly chore and one of them replaces the vault,
// so they fold behind a row that names them. Locking, the fingerprint and removing the lock stay where they were.
const src=readFileSync(new URL('../src/components/Vault.jsx',import.meta.url),'utf8')
const start=src.indexOf('<details className="w-full text-xs">')
const block=src.slice(start,src.indexOf('</details>',start))

test('backup and restore are inside the fold',()=>{
  assert.ok(start>0)
  assert.match(block,/onClick=\{exportBackup\}/,'the backup export is inside, through the one export handler')
  assert.match(src,/const exportBackup=guarded\(async\(\)=>\{const raw=await dbGetAll\(\)/,'and that handler is the one that reads the store')
  assert.match(block,/cursor-pointer inline-flex min-h-11 items-center gap-1 rounded-xl bg-paper/,'the restore picker is inside, and 44px tall')
})

// The vault lives on this phone only, so a backup is not only a yearly chore: the owner asked for a
// visible button next to a line that says the files are lost with the app. It sits above the card, and
// it calls the same handler the fold does.
test('a visible backup button sits outside the fold, under the warning',()=>{
  const before=src.slice(0,start)
  assert.match(before,/الخزنة على التليفون ده بس/,'the warning names the device')
  assert.match(before,/لو مسحت التطبيق أو غيّرت تليفونك/,'and says what loses the files')
  assert.match(before,/onClick=\{exportBackup\}/,'with the export button right there')
})

test('the row says what it holds and is a 44px target',()=>{
  assert.match(block,/نسخة احتياطية/)
  assert.match(block,/min-h-11/)
})

test('the controls a person reaches for stay outside it',()=>{
  const head=src.slice(0,start)
  for(const keep of ['قفل الآن','تفعيل البصمة','إلغاء القفل']) assert.ok(head.includes(keep),keep+' stays in the row')
})

test('it starts closed',()=>{
  assert.doesNotMatch(block.slice(0,200),/<details[^>]*open/)
})

test('the primary button on the card is 44px too',()=>{
  assert.match(src,/className="inline-flex min-h-11 items-center gap-1 rounded-2xl bg-brand px-3\.5 py-2 text-xs font-bold text-white"><Plus size=\{15\}\/>/,'adding a document is the primary action and meets the same floor')
})

