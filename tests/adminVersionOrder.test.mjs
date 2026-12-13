// The releases endpoint only reaches back so far. On 13 December it returned 48 releases and the oldest tag
// was v2.4.0, so a stored v2.0.1 was "not in the list" - and the home screen read that as "not a published
// release on GitHub". A list that cannot see a version has not proven anything about it.
import test from 'node:test'
import assert from 'node:assert/strict'
import { compareVersionLabels, oldestLabel, beyondReleaseList } from '../src/admin/versionOrder.js'

const tags = ['2.10.73-test433', '2.10.56', '2.10.55', '2.4.0']

test('version labels compare numerically, not as text', () => {
  assert.equal(compareVersionLabels('2.10.56', '2.4.0'), 1)
  assert.equal(compareVersionLabels('2.4.0', '2.10.56'), -1)
  assert.equal(compareVersionLabels('2.10.56', '2.10.56'), 0)
  assert.equal(compareVersionLabels('2.10.56', '2.10.5'), 1)
})

test('the oldest label in a list is the lowest version in it, ignoring non-numeric tags', () => {
  assert.equal(oldestLabel([...tags, 'nightly', '']), '2.4.0')
  assert.equal(oldestLabel([]), null)
})

test('a version older than everything the list holds is unknown, not unpublished', () => {
  assert.equal(beyondReleaseList('2.0.1', tags), true, 'the list starts at 2.4.0, so it cannot judge 2.0.1')
  assert.equal(beyondReleaseList('2.4.0', tags), false, 'the oldest listed version is inside the list')
  assert.equal(beyondReleaseList('2.10.60', tags), false, 'a version inside the range is judged normally')
})

test('an empty or unread list judges nothing', () => {
  assert.equal(beyondReleaseList('2.0.1', []), false)
  assert.equal(beyondReleaseList('2.0.1', null), false)
  assert.equal(beyondReleaseList('', tags), false)
})
