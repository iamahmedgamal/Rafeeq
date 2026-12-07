import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// The Play badge may only be a link when the dashboard says the listing is live. A constant in the code is the
// wrong source for that fact: the day Play goes live the site is wrong until someone ships a build, and if the
// listing goes back into review the site promises a download that is not there.
const source = fs.readFileSync(new URL('../src/site/SiteLanding.jsx', import.meta.url), 'utf8')

test('the Play badge follows the published setting instead of a switch in the code', () => {
  assert.equal(source.includes('SITE_PLAY_LIVE'), false, 'a hardcoded Play switch is back in the landing page')
  assert.equal(source.includes('SITE_PLAY_URL'), false, 'a hardcoded Play store URL is back in the landing page')
  assert.ok(source.includes('const playHref = playStoreUrl'), 'the Play badge no longer reads the published store URL')
  assert.ok(source.includes('const playSoonTop = playStoreUrl ?'), 'the badge label no longer follows the published store URL')
})

const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')

// The app shares a link and opens the rating prompt with the same published URL, and a link shared under his name
// is worse than no link: it reaches other people. Both places take the same acceptance rule the website uses.
test('the app shares and opens the Play link only when it is this app own listing', () => {
  const share = app.split('\n').find(line => line.includes('const shareLink=withReferral('))
  assert.ok(share, 'the share link line is gone; this guard needs rewriting, not deleting')
  assert.ok(share.includes('isPlayListing('), 'a Play URL that is not this app listing can reach a shared link')
  const rate = app.split('\n').find(line => line.includes('window.open(remoteCfg.playStoreUrl'))
  assert.ok(rate, 'the rating prompt no longer opens the store URL; this guard needs rewriting, not deleting')
  assert.ok(rate.includes('isPlayListing('), 'the rating prompt can open a URL that is not this app listing')
})
