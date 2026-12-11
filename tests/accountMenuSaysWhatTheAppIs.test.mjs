import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Item 56 (video): nothing in the account menu said what this app is and is not. The sentence already exists - the
// one every public-service screen ends with, editable from the dashboard - so the account menu shows that one
// instead of a second wording that could drift from it.
const app=readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8')
const text=readFileSync(new URL('../src/utils/independenceText.js',import.meta.url),'utf8')

test('the account screen ends with the app\'s own disclaimer',()=>{
  const banner=app.indexOf('<IndependenceBanner lang={lang} />')
  // 2026-12-11: the version line reads the build constants directly now that the profile no longer fetches the
// installed build for an update check. Same line, same place.
  const version=app.indexOf('Rafeeq v{APP_VERSION}')
  assert.ok(banner>0,'the banner renders in the profile')
  assert.ok(version>banner,'it sits above the version line, at the end of the menu')
})

test('it is the same sentence the public-service screens use, not a second copy',()=>{
  assert.match(app,/import IndependenceBanner from '\.\/components\/IndependenceBanner'/)
  assert.equal((app.match(/<IndependenceBanner/g)||[]).length,2,'one for the service screens, one for the account menu')
})

test('the sentence says what the app is and is not',()=>{
  assert.match(text,/غير حكومي/)
  assert.match(text,/ولا يمثل أي جهة رسمية/)
  assert.match(text,/ولا ينفذ المعاملات الحكومية نيابة عنك/)
  assert.match(text,/المعلومات استرشادية/)
})
