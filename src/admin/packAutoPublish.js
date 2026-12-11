import { invalidateRefCache } from '../utils/refCache'
import { adminApi } from './api'
import { createPackPublishQueue, flushOnHide } from './packPublishQueue'

// The classes travel with the request: the server renders and stores only those, so a save that changed one collection
// costs one collection's reads rather than the whole catalogue.
const queue = createPackPublishQueue({
  send: classes => adminApi('/api/account', { action: 'publish_packs', only: classes }, 20000)
})

// Leaving the page publishes what is still waiting: the five-minute window is for bursts of saves, not a reason to hold
// the last edit of a session.
flushOnHide(queue)

// Called after an admin save has already succeeded: drop the dashboard's own copy of the collection, then ask the
// server to republish it. The second half is what makes the edit reach devices in minutes instead of after the cache
// window; without it the manifest never changes and the version check on the device has nothing new to find.
export function afterRefChange(name) {
  invalidateRefCache(name)
  return queue.queue(name)
}
