import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { build } from 'esbuild'

// 9 ديسمبر 2026: قرار أحمد — كل حاجة بتتحسب لازم تتعرض. الشاشة كانت بتلمّ أقرب مشاركتين شبه اللي بيتكتب
// ومحدش بيشوفهم، فحد بيسأل سؤال متجاوب عليه. التست بيرندر البلوك بمشاركتين وبلا حاجة.
const require = createRequire(import.meta.url)
const root = path.resolve(nativeFilePath(new URL('..', import.meta.url)))

async function load() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'similar-'))
  const entry = `import React from 'react';import {renderToStaticMarkup as render} from 'react-dom/server';
import {SimilarPostsHint as H} from './src/components/ui/SimilarPostsHint.jsx';
export const html=(p)=>render(<H {...p}/>);`
  const out = path.join(dir, 'hint.cjs')
  await build({ stdin: { contents: entry, resolveDir: root, loader: 'jsx' }, bundle: true, format: 'cjs', platform: 'node', jsx: 'automatic', outfile: out, logLevel: 'silent' })
  return require(out)
}

test('مشاركات شبه اللي بيتكتب بتظهر بعناوينها، ومفيش مشاركات يعني مفيش بلوك', async () => {
  const { html } = await load()
  const two = html({ en: false, posts: [{ id: 'a', title: 'تجربة ميكروباص المهندسين' }, { id: 'b', body: 'حد جرب مترو العتبة الصبح؟' }] })
  assert.ok(two.includes('تجربة ميكروباص المهندسين'), 'عنوان أول مشاركة مش ظاهر')
  assert.ok(two.includes('حد جرب مترو العتبة'), 'مشاركة من غير عنوان مش ظاهرة بنصها')
  assert.ok(two.includes('فيه مشاركات شبه اللي بتكتبه'), 'عنوان البلوك مش ظاهر')
  assert.equal(html({ en: false, posts: [] }), '', 'بلوك فاضي بيترسم')
  assert.equal(html({ en: false, posts: undefined }), '', 'بلوك بيترسم من غير بيانات')
})
