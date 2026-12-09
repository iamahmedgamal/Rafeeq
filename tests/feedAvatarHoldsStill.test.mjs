import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 9 Dec, in the «اسأل مجرب» post: «الصورة شايف الصورة دي ما بتتحركش، شايف دي بتتحرك كاني انزل
// البوست». A feed is a wall of pictures. Every avatar in it holds still; motion belongs to the places
// where a person is looking at an avatar on purpose, like the profile sheet or the picker.
const community = readFileSync(new URL('../src/components/Community.jsx', import.meta.url), 'utf8')
const svg = readFileSync(new URL('../src/components/AvatarSvg.jsx', import.meta.url), 'utf8')
const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')
const rank = readFileSync(new URL('../src/components/RankInsignia.jsx', import.meta.url), 'utf8')

test('every avatar on the feed screen holds still, the composer one included', () => {
  // The composer avatar was the only one on the screen still breathing and glancing on its own; the
  // post, comment and reply avatars had been frozen all along.
  for (const shape of [
    /<AvatarSvg still avatarId=\{profile\?\.avatarId/,
    /<AvatarSvg still avatarId=\{p\.authorAvatar\}/,
    /<AvatarSvg still avatarId=\{c\.authorAvatar\}/,
    /<AvatarSvg still avatarId=\{rc\.authorAvatar\}/
  ]) assert.match(community, shape, 'an avatar in the feed lost its still flag')
})

test('the profile sheet holds still too, so one avatar never moves in front of a post that does not', () => {
  // Ahmed, 9 Dec: «خلّيه still في شيت البروفايل كمان». The card was frozen and the sheet was not, so the
  // same avatar was a picture in the feed and a breathing character one tap later. Consistency wins over
  // the intent behind the loop; the picker is where a Pro member still sees their avatar move.
  assert.match(community, /<AvatarSvg still avatarId=\{shownModal\.avatarId\}/, 'the profile sheet avatar should hold still')
})

test('still drops the entrance as well as the loop', () => {
  // Rewritten 9 Dec: the gate also lets the picker ask for the arrival (`entrance`), a prop the feed never
  // passes, so every avatar in the feed still holds still.
  assert.match(svg, /const arrive = entrance \|\| \(!still && !av\.proOnly\) \? 'rf-av-in' : ''/)
  assert.match(svg, /const animCls = still \|\| av\.vipOnly \? '' :/)
})

test('a frozen avatar carries the class that freezes everything inside it', () => {
  // Rewritten 9 Dec: a card that asks for the arrival (`entrance`, the picker) skips the freeze class, since
  // `rf-av-still` would cancel the arrival too. Every avatar in the feed still carries it.
  assert.match(svg, /const stillCls = still && !entrance \? ' rf-av-still' : ''/)
  assert.match(svg, /\$\{arrive\}\$\{stillCls\}/)
  assert.match(svg, /\$\{stillCls\}`\} style=\{\{backgroundColor:av\.bg\}\}/, 'the studio-avatar branch freezes too')
})

test('the freeze reaches the frame and the ring, not only the character', () => {
  assert.ok(css.includes('.rf-av-still,.rf-av-still *{animation:none!important}'), 'one rule freezes the whole avatar')
})

test('the paid loop itself is untouched, so a pro avatar still moves where it is meant to', () => {
  assert.ok(css.includes('.rfa .rfa-m-pop{transform-origin:50% 100%;animation:m-pop 3.6s ease-in-out infinite}'))
  assert.ok(css.includes('.rf-frame-ember{animation:rf-frame-ember 2.6s ease-in-out infinite}'))
})

test('the Pro pill keeps its colours but not its sweep in the feed', () => {
  assert.ok(!community.includes('rf-pro-shimmer shrink-0'), 'the post header PRO pill should not shimmer')
  assert.ok(community.includes('rf-pro-shimmer rounded bg-nile'), 'the profile sheet PRO pill keeps its sweep')
})

test('no rank medal in the feed at all, and the profile sheet keeps its shine', () => {
  // The 3 s sheen fires the first time a post scrolls into view: still movement, still unasked for. The
  // medal left the post header entirely on 9 Dec (Ahmed: «شيل الميدالية من سطر 1»), so the strongest form
  // of "it does not shine" is that the card renders none.
  assert.ok(!/<RankInsignia rankId=\{tr\.id\} size=\{18\}/.test(community), 'the post header has no medal to shine')
  assert.match(community, /<RankInsignia rankId=\{tr\.id\} size=\{28\}\/>/, 'the profile sheet keeps its shine')
  assert.match(rank, /\{!still && <path className="rf-rank-sheen"/)
})
