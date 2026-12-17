import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync, spawnSync} from 'node:child_process'
import {mkdtempSync, readFileSync, writeFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

// The two spellings a shopper types - «Flamin' Hot أشكيف» and «ليز ستاكس» - cannot come from the corpus, because
// every generated key is folded. They live in docs/data/brand_alias_spelling.json, and this test holds the two
// promises that file makes: the generated tables come out byte-identical to what ships, and an entry that matches
// no generated key fails the build instead of sitting there pretending to matter.
const root=fileURLToPath(new URL('..',import.meta.url))
const script=join(root,'scripts/generate-brand-reference.mjs')
const corpus=join(root,'docs/data/boycott-corpus-2026-12-06.json')
const run=(spelling,outDir)=>{
  const args=[script,'--corpus',corpus,'--out',join(outDir,'ref.js'),'--aliases-out',join(outDir,'aliases.js')]
  if(spelling) args.push('--spelling',spelling)
  return spawnSync(process.execPath,args,{cwd:root,encoding:'utf8'})
}

test('the shipped tables are exactly what the generator writes',()=>{
  const dir=mkdtempSync(join(tmpdir(),'brandspell-'))
  try{
    const r=run(null,dir)
    assert.equal(r.status,0,r.stderr)
    assert.equal(readFileSync(join(dir,'aliases.js'),'utf8'),readFileSync(join(root,'src/data/brandAliases.js'),'utf8'),'aliases are byte-identical')
    assert.equal(readFileSync(join(dir,'ref.js'),'utf8'),readFileSync(join(root,'src/data/boycottBrandReference.js'),'utf8'),'reference is byte-identical')
  } finally { rmSync(dir,{recursive:true,force:true}) }
})

test('the two spelled keys keep the spelling people type',()=>{
  const text=readFileSync(join(root,'src/data/brandAliases.js'),'utf8')
  assert.match(text,/'Flamin\\' Hot أشكيف': \['فلامين هوت أشكيف', 'Doritos Flamin\\' Hot أشكيف'\]/)
  assert.match(text,/'ليز ستاكس': \['Lays Stax', 'Lay\\'s Stax'\]/)
})

test('an entry that matches nothing fails the build',()=>{
  const dir=mkdtempSync(join(tmpdir(),'brandspell-'))
  try{
    const bad=join(dir,'bad.json')
    writeFileSync(bad,JSON.stringify({_note:'test','no such folded key':{key:'x',aliases:['y']}}))
    const r=run(bad,dir)
    assert.notEqual(r.status,0,'a stale spelling entry is an error, not a no-op')
    assert.match(r.stderr,/spelling entries that match no generated key/)
  } finally { rmSync(dir,{recursive:true,force:true}) }
})

// A catalogue token can be the company's legal name, parenthesis included — «هارفست فوودز (ش.م.م)».
// The alias table folds punctuation but keeps parentheses, while the patch writer's fold strips them,
// so a row whose name already answered the company silently left this token unresolved (17 Dec 2026).
// The token is now an explicit alias; this test keeps the class of bug from coming back silently.
test('a company token carrying an Arabic legal-form parenthesis resolves to its row', async () => {
  const { findBrandReference } = await import('../src/utils/brandPresentation.js')
  const withParenthesis = findBrandReference('هارفست فوودز (ش.م.م)')
  const withoutParenthesis = findBrandReference('هارفست فوودز')
  assert.ok(withParenthesis, 'the legal-form token must resolve, not fall through as a gap')
  assert.equal(withParenthesis.id, withoutParenthesis.id)
  assert.equal(findBrandReference('Corona'), null)
})
