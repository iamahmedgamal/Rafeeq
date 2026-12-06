import test from 'node:test'
import assert from 'node:assert/strict'
import { releasePreview } from '../src/utils/releases.js'

// The dashboard preview is the only place an admin can see what a user will get, so the guard is here
// rather than on decideUpdateUi alone: the defect was the screen passing a zeroed minimum.
test('release preview honours the minimum supported build from the form', () => {
  const form = { latestBuild: 400, minSupportedBuild: 390, updateMode: 'optional' }
  assert.equal(releasePreview({ ...form, previewBuild: '380' }).result, 'mandatory')
  assert.equal(releasePreview({ ...form, previewBuild: '390' }).result, 'optional')
  assert.equal(releasePreview({ ...form, previewBuild: '399' }).result, 'optional')
  assert.equal(releasePreview({ ...form, previewBuild: '400' }).result, 'none')
})

test('release preview defaults to one build behind and says which build it used', () => {
  const p = releasePreview({ latestBuild: 400, minSupportedBuild: 0, updateMode: 'optional' })
  assert.equal(p.currentBuild, 399)
  assert.equal(p.result, 'optional')
  assert.equal(releasePreview({ latestBuild: 400, minSupportedBuild: 0, updateMode: 'mandatory', previewBuild: '400' }).result, 'none')
})
