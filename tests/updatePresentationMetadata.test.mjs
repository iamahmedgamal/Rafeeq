import test from 'node:test'
import assert from 'node:assert/strict'
import { buildAppUpdate } from '../server/_packs.js'
const release = {latestVersion:'2.12.0',latestBuild:462,apkSha256:'a'.repeat(64),apkUrl:'https://github.com/iamahmedgamal/Rafeeq-eg/releases/download/v2.12.0/rafeeq.apk',showWhatsNew:true,releaseNotesAr:'تحديث',releaseNotesEn:'Update'}
test('update presentation exposes only explicit release metadata',()=>{
  const actual=buildAppUpdate({...release,privateField:'private'},'2026-12-21')
  assert.deepEqual(actual.release,{version:'2.12.0',build:462,apkSha256:'a'.repeat(64),apkUrl:release.apkUrl,showWhatsNew:true,notesAr:'تحديث',notesEn:'Update'})
  assert.equal(actual.privateField,undefined)
})
test('malformed, noncanonical or unpinned presentation is not exposed',()=>{
  for(const patch of [{apkUrl:'https://example.org/test.apk'},{apkSha256:'bad'},{latestBuild:0},{latestVersion:'2.12'}]) {
    assert.equal(buildAppUpdate({...release,...patch},'date').release,undefined)
  }
})
