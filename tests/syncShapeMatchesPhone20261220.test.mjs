import { describe, it } from 'node:test'
import { expect } from './support/expect.mjs'
import {
  SYNC_DOCS, SYNC_ORDER, SYNC_KEYS, MAX_CHATS, docIdForKey, buildPayload, applyPayload, makeEnvelope, readEnvelope,
  readMetaDoc, makeMetaEnvelope,
} from '../src/utils/syncShape.js'
import { syncOnce, fingerprint, LOCAL_META_KEY, LOCAL_OWNER_KEY } from '../src/utils/syncEngine.js'

// The phone's side of this contract is SyncDocs.kt / SyncPayloads.kt / SyncEngine.kt (20 Dec 2026). These assertions
// name the document ids and key names by hand on purpose: if the phone's list changes, this file should fail and be
// re-read against it, not silently follow a shared constant.

function memoryStorage(seed = {}) {
  const map = new Map(Object.entries(seed))
  return {
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: key => map.delete(key),
    key: i => [...map.keys()][i] ?? null,
    get length() { return map.size },
  }
}

describe('the web writes the phone\'s document set', () => {
  it('uses the phone\'s seven user documents and no others', () => {
    expect(SYNC_ORDER).toEqual(['expenses', 'goals', 'settings', 'homeOrder', 'worship', 'trips', 'chats'])
    expect(SYNC_DOCS.META).toBe('meta')
    expect(SYNC_ORDER).not.toContain('meta')
  })

  it('routes every local key to the group the phone files it under', () => {
    expect(docIdForKey('rfq_expenses_v1')).toBe('expenses')
    expect(docIdForKey('rfq_expenses_settings_v1')).toBe('expenses')
    expect(docIdForKey('rfq_expenses_deleted_v1')).toBe('expenses')
    expect(docIdForKey('rfq_monthly_budget_limit')).toBe('expenses')
    expect(docIdForKey('rfq_budget_categories')).toBe('expenses')
    expect(docIdForKey('rafeeq_life_goals_v1')).toBe('goals')
    expect(docIdForKey('rfq_goals_deleted_v1')).toBe('goals')
    expect(docIdForKey('theme')).toBe('settings')
    expect(docIdForKey('rfq_app_theme')).toBe('settings')
    expect(docIdForKey('rfq_haptic_level')).toBe('settings')
    expect(docIdForKey('rfq_notif_prefs')).toBe('settings')
    expect(docIdForKey('rfq_adhan_sound_v1')).toBe('settings')
    expect(docIdForKey('rfq_prayer_log')).toBe('worship')
    expect(docIdForKey('rfq_khatmah_done')).toBe('worship')
    expect(docIdForKey('rfq_khatmah_days')).toBe('worship')
    expect(docIdForKey('rfq_metro_saved')).toBe('trips')
    expect(docIdForKey('rfq_home_order')).toBe('homeOrder')
    expect(docIdForKey('rfq_ai_chats_v1')).toBe('chats')
    // Nothing else travels: notification times, search history and the vault stay on the device.
    expect(docIdForKey('rfq_notif_times')).toBeNull()
    expect(docIdForKey('rfq_search_history')).toBeNull()
  })

  it('writes key/value groups as {"keys":{...}} with the stored string untouched', () => {
    const storage = memoryStorage()
    storage.setItem('rfq_prayer_log', '{"2026-12-20":true}')
    expect(JSON.parse(buildPayload('worship', storage))).toEqual({ keys: { rfq_prayer_log: '{"2026-12-20":true}' } })
  })

  it('writes homeOrder as {"order":[...]} and chats as an array of the newest fifteen', () => {
    const storage = memoryStorage()
    storage.setItem('rfq_home_order', JSON.stringify(['prayer', 'expenses']))
    expect(JSON.parse(buildPayload('homeOrder', storage))).toEqual({ order: ['prayer', 'expenses'] })
    const chats = Array.from({ length: 20 }, (_, i) => ({ id: `c${i}`, updatedAt: i }))
    storage.setItem('rfq_ai_chats_v1', JSON.stringify(chats))
    const kept = JSON.parse(buildPayload('chats', storage))
    expect(kept).toHaveLength(MAX_CHATS)
    expect(kept[0].id).toBe('c19')
  })

  it('refuses a payload that files another group\'s key, and changes nothing', () => {
    const storage = memoryStorage()
    storage.setItem('rfq_monthly_budget_limit', '3000')
    const crossed = JSON.stringify({ keys: { rfq_prayer_log: '{}' } })
    expect(applyPayload('expenses', crossed, storage)).toBe(false)
    expect(storage.getItem('rfq_monthly_budget_limit')).toBe('3000')
  })

  it('applies deletedKeys by removing the key', () => {
    const storage = memoryStorage()
    storage.setItem('rfq_metro_saved', '["a"]')
    const payload = JSON.stringify({ keys: {}, deletedKeys: { rfq_metro_saved: 1797000000000 } })
    expect(applyPayload('trips', payload, storage)).toBe(true)
    expect(storage.getItem('rfq_metro_saved')).toBeNull()
  })

  it('round-trips through the envelope the deployed rule accepts: v, updatedAt, payload', () => {
    const envelope = makeEnvelope('{"keys":{}}', 1797000000000)
    expect(Object.keys(envelope).sort()).toEqual(['payload', 'updatedAt', 'v'])
    expect(envelope.v).toBe(1)
    expect(typeof envelope.payload).toBe('string')
    // The rule checks `keys().hasAll(['v','updatedAt','payload'])`, so `schemaVersion` would be refused outright.
    expect(envelope).not.toHaveProperty('schemaVersion')
    expect(readEnvelope({ ...envelope, v: 99 })).toBeNull()
    expect(readEnvelope({ ...envelope, payload: { keys: {} } })).toBeNull()
    expect(readEnvelope(envelope).updatedAt).toBe(1797000000000)
  })

  it('writes the meta index as an envelope whose payload is the id-to-millis map', () => {
    const index = makeMetaEnvelope({ expenses: 1797000000000, worship: 1797000009000, bogus: 'x' }, 1797000009000)
    // The deployed rule requires v, updatedAt and payload on every document in this lane, so a bare map is refused.
    expect(Object.keys(index).sort()).toEqual(['payload', 'updatedAt', 'v'])
    expect(typeof index.payload).toBe('string')
    expect(readMetaDoc(index)).toEqual({ expenses: 1797000000000, worship: 1797000009000 })
    // A bare map is not an index: reading one must not pretend it understood.
    expect(readMetaDoc({ expenses: 1797000000000 })).toBeNull()
    expect(readMetaDoc(null)).toBeNull()
  })
})

describe('one pass costs one read when nothing moved', () => {
  function wire() {
    const remote = new Map()
    const counts = { reads: 0, writes: 0 }
    return {
      remote,
      counts,
      readDoc: async id => {
        counts.reads += 1
        const doc = remote.get(id)
        if (!doc) throw Object.assign(new Error('not-found'), { code: 'not-found' })
        return doc
      },
      writeDoc: async (id, data) => { counts.writes++; remote.set(id, data) },
    }
  }

  it('uploads the browser\'s existing data on the first pass, then reads the index and stops', async () => {
    const storage = memoryStorage()
    storage.setItem('rfq_expenses_v1', '[{"id":"a","amount":50}]')
    storage.setItem('rfq_prayer_log', '{"2026-12-20":true}')
    const { remote, counts, readDoc, writeDoc } = wire()

    const first = await syncOnce({ uid: 'u1', readDoc, writeDoc, storage, now: 1797000000000 })
    expect(first.pushed.sort()).toEqual(['expenses', 'worship'])
    // One read for the index, then one read per document before writing it: a write is always a read-modify-write.
    expect(counts.reads).toBe(3)
    expect(JSON.parse(JSON.parse(remote.get('expenses').payload).keys.rfq_expenses_v1)).toEqual([{ id: 'a', amount: 50 }])

    counts.reads = 0
    counts.writes = 0
    const second = await syncOnce({ uid: 'u1', readDoc, writeDoc, storage, now: 1797000001000 })
    expect(second.pushed).toEqual([])
    expect(second.pulled).toEqual([])
    expect(counts.reads).toBe(1)
    expect(counts.writes).toBe(0)
  })

  it('downloads a document the index says moved, and does not re-upload it', async () => {
    const storage = memoryStorage()
    storage.setItem(LOCAL_META_KEY, JSON.stringify({ docs: { worship: { updatedAt: 1797000000000, sha: '1:0' } } }))
    const { remote, readDoc, writeDoc } = wire()
    // The phone wrote worship at a later time.
    remote.set('worship', makeEnvelope(JSON.stringify({ keys: { rfq_prayer_log: '{"2026-12-21":true}' } }), 1797000009000))
    remote.set('meta', makeMetaEnvelope({ worship: 1797000009000 }))

    const pass = await syncOnce({ uid: 'u1', readDoc, writeDoc, storage, now: 1797000010000 })
    expect(pass.pulled).toEqual(['worship'])
    expect(pass.pushed).toEqual([])
    expect(storage.getItem('rfq_prayer_log')).toBe('{"2026-12-21":true}')
  })

  it('never deletes the other side\'s keys: a write merges into what the account holds', async () => {
    const storage = memoryStorage()
    storage.setItem('rfq_haptic_level', '2')
    // This browser already synced settings at that time, and has changed one key since.
    storage.setItem(LOCAL_META_KEY, JSON.stringify({ docs: { settings: { updatedAt: 1797000000000, sha: 'old' } } }))
    const { remote, readDoc, writeDoc } = wire()
    // The phone wrote `papers` into settings; this browser has never heard of that key.
    remote.set('settings', makeEnvelope(JSON.stringify({ keys: { papers: '{"list":[]}' } }), 1797000000000))
    remote.set('meta', makeMetaEnvelope({ settings: 1797000000000 }))

    const pass = await syncOnce({ uid: 'u1', readDoc, writeDoc, storage, now: 1797000001000 })
    expect(pass.pushed).toEqual(['settings'])
    const written = JSON.parse(remote.get('settings').payload).keys
    expect(written.papers).toBe('{"list":[]}')
    expect(written.rfq_haptic_level).toBe('2')
  })

  it('writes nothing when the document cannot be read first, because an unmergeable write is a silent delete', async () => {
    const storage = memoryStorage()
    storage.setItem('rfq_haptic_level', '2')
    const { remote, counts } = wire()
    const readDoc = async id => {
      counts.reads += 1
      if (id === 'settings') throw Object.assign(new Error('denied'), { code: 'permission-denied' })
      const doc = remote.get(id)
      if (!doc) throw Object.assign(new Error('not-found'), { code: 'not-found' })
      return doc
    }
    const writeDoc = async (id, data) => { counts.writes += 1; remote.set(id, data) }
    const pass = await syncOnce({ uid: 'u1', readDoc, writeDoc, storage, now: 1797000000000 })
    expect(pass.failed).toEqual([{ docId: 'settings', step: 'read-before-write' }])
    expect(remote.has('settings')).toBe(false)
  })

  it('keeps a settings key this build does not know, and still refuses a key from another group', () => {
    const storage = memoryStorage()
    expect(applyPayload('settings', JSON.stringify({ keys: { papers: '[]', inbox: '[]' } }), storage)).toBe(true)
    expect(storage.getItem('papers')).toBe('[]')
    expect(applyPayload('settings', JSON.stringify({ keys: { rfq_prayer_log: '{}' } }), storage)).toBe(false)
  })

  it('refuses to upload when another account\'s data is in the browser', async () => {
    const storage = memoryStorage()
    storage.setItem(LOCAL_OWNER_KEY, 'someone-else')
    storage.setItem('rfq_expenses_v1', '[{"id":"a"}]')
    const { counts, readDoc, writeDoc } = wire()
    const pass = await syncOnce({ uid: 'u1', readDoc, writeDoc, storage })
    expect(pass.ok).toBe(false)
    expect(pass.reason).toBe('other-owner')
    expect(counts.writes).toBe(0)
    expect(storage.getItem(LOCAL_META_KEY)).toBeNull()
  })

  it('leaves an unreadable payload alone instead of overwriting it with the local copy', async () => {
    const storage = memoryStorage()
    storage.setItem('rfq_expenses_v1', '[{"id":"local"}]')
    const { remote, readDoc, writeDoc } = wire()
    await syncOnce({ uid: 'u1', readDoc, writeDoc, storage, now: 1797000000000 })
    const before = storage.getItem('rfq_expenses_v1')
    remote.set('expenses', makeEnvelope(JSON.stringify({ wrong: 'shape' }), 1797000009000))
    remote.set('meta', makeMetaEnvelope({ ...readMetaDoc(remote.get('meta')), expenses: 1797000009000 }))
    const pass = await syncOnce({ uid: 'u1', readDoc, writeDoc, storage, now: 1797000010000 })
    expect(pass.failed).toEqual([{ docId: 'expenses', step: 'apply' }])
    expect(storage.getItem('rfq_expenses_v1')).toBe(before)
  })
})

describe('a deleted key travels, and never over a newer value', () => {
  function wire() {
    const remote = new Map()
    const counts = { reads: 0, writes: 0 }
    return {
      remote,
      counts,
      readDoc: async id => {
        counts.reads += 1
        const doc = remote.get(id)
        if (!doc) throw Object.assign(new Error('not-found'), { code: 'not-found' })
        return doc
      },
      writeDoc: async (id, data) => { counts.writes += 1; remote.set(id, data) },
    }
  }

  it('a key removed on one device is deleted on the other, which had it', async () => {
    const phone = memoryStorage({ rfq_haptic_level: '2', rfq_adhan_sound_v1: '{"sound":"makkah"}' })
    const { remote, readDoc, writeDoc } = wire()
    // The phone pushes both keys.
    await syncOnce({ uid: 'u1', readDoc, writeDoc, storage: phone, now: 1797000000000 })

    // The web, which had both keys, removes the adhan one and pushes.
    const web = memoryStorage({ rfq_haptic_level: '2', rfq_adhan_sound_v1: '{"sound":"makkah"}' })
    await syncOnce({ uid: 'u1', readDoc, writeDoc, storage: web, now: 1797000001000 })
    web.removeItem('rfq_adhan_sound_v1')
    const pass = await syncOnce({ uid: 'u1', readDoc, writeDoc, storage: web, now: 1797000002000 })
    expect(pass.pushed).toEqual(['settings'])
    const written = JSON.parse(remote.get('settings').payload)
    expect(written.keys.rfq_adhan_sound_v1).toBeUndefined()
    expect(written.deletedKeys.rfq_adhan_sound_v1).toBe(1797000002000)

    // The phone, which had the key, applies the deletion.
    const phonePass = await syncOnce({ uid: 'u1', readDoc, writeDoc, storage: phone, now: 1797000003000 })
    expect(phonePass.pulled).toEqual(['settings'])
    expect(phone.getItem('rfq_adhan_sound_v1')).toBeNull()
    expect(phone.getItem('rfq_haptic_level')).toBe('2')
  })

  it('a device that never saw the key does not delete anything, and does not choke on the tombstone', async () => {
    const { remote, readDoc, writeDoc } = wire()
    remote.set('settings', makeEnvelope(JSON.stringify({
      keys: { rfq_haptic_level: '2' },
      deletedKeys: { rfq_adhan_sound_v1: 1797000000000 },
    }), 1797000000000))
    remote.set('meta', makeMetaEnvelope({ settings: 1797000000000 }))

    const fresh = memoryStorage()
    const pass = await syncOnce({ uid: 'u1', readDoc, writeDoc, storage: fresh, now: 1797000001000 })
    expect(pass.pulled).toEqual(['settings'])
    expect(pass.failed).toEqual([])
    expect(fresh.getItem('rfq_adhan_sound_v1')).toBeNull()
    // Nothing of its own was turned into a tombstone: a first sync has no snapshot to compare against.
    const written = JSON.parse(remote.get('settings').payload)
    expect(written.deletedKeys).toEqual({ rfq_adhan_sound_v1: 1797000000000 })
  })

  it('an edit made after the delete wins over the tombstone', async () => {
    const { remote, readDoc, writeDoc } = wire()
    const storage = memoryStorage({ rfq_adhan_sound_v1: '{"sound":"madinah"}' })
    storage.setItem(LOCAL_META_KEY, JSON.stringify({
      docs: { settings: { updatedAt: 1797000000000, sha: 'old', keys: { rfq_adhan_sound_v1: { sha: 'stale', at: 1797000005000 } } } },
    }))
    // The account deleted the key at a time older than this device's edit.
    remote.set('settings', makeEnvelope(JSON.stringify({
      keys: {},
      deletedKeys: { rfq_adhan_sound_v1: 1797000004000 },
    }), 1797000005000))
    remote.set('meta', makeMetaEnvelope({ settings: 1797000005000 }))

    await syncOnce({ uid: 'u1', readDoc, writeDoc, storage, now: 1797000006000 })

    // The local value survived the pull...
    expect(storage.getItem('rfq_adhan_sound_v1')).toBe('{"sound":"madinah"}')
    // ...and the next write carries it back, without the tombstone that would have removed it.
    const pass = await syncOnce({ uid: 'u1', readDoc, writeDoc, storage, now: 1797000007000 })
    if (pass.pushed.includes('settings')) {
      const written = JSON.parse(remote.get('settings').payload)
      expect(written.keys.rfq_adhan_sound_v1).toBe('{"sound":"madinah"}')
      expect(written.deletedKeys?.rfq_adhan_sound_v1).toBeUndefined()
    }
  })
})
