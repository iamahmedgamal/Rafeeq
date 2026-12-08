import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Ahmed saved the golden frame and it appeared nowhere (19:46). The frame was saved to the profile
// doc, previewed in the edit sheet, and then hardcoded to 'default' in the one header that should
// have drawn it. The header now draws the frame the profile carries, and stays bare only when the
// person has not picked one.
const src=readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8')
const header=src.split('\n').find(line=>line.includes('<AvatarSvg avatarId={shownAvatar}'))

test('the profile header is given the frame the user saved',()=>{
  assert.ok(header,'the profile header still renders the account avatar')
  assert.match(header,/frameId=\{shownFrame\}/,'the saved frame id reaches the header avatar')
  assert.ok(!/frameId="default"/.test(header),'the frame is no longer hardcoded to default here')
})

test('a studio frame is drawn on the header too, the same way the edit sheet draws it',()=>{
  assert.match(header,/studioFrame=\{studioFrame\}/)
})

test('no frame picked still renders bare, so the header does not grow a ring nobody chose',()=>{
  assert.match(header,/bareFrame=\{shownFrame==='default'&&!studioFrame\}/)
})
