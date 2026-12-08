import test from 'node:test'
import assert from 'node:assert/strict'
import {
  planRestore, applyRestore, restoreLocalFromAccount, restoreLine, RESTORE_LABELS, syncUnreachableLine,
} from '../src/utils/userRestore.js'
import {
  SYNC_COLLECTIONS, LOCAL_SOURCES, collectLocalEntries, toDocument, planImport, planMigration, documentIdFor,
} from '../src/utils/userSync.js'
import { restoreFromAccount, syncDocumentId } from '../src/utils/userSyncStore.js'
import { runUserDataSync, SYNC_RUN_KEY, SYNC_EVENT } from '../src/utils/userDataSyncRunner.js'

// A plain object standing in for localStorage. A restore is checked by reading it back, which is
// the only thing the screens do, so the test measures the thing the user would see.
const memoryStorage = (values = {}) => {
  const map = new Map(Object.entries(values))
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    map,
    value: (key) => {
      const raw = map.get(key)
      return raw == null ? undefined : JSON.parse(raw)
    },
  }
}

// A stand-in for firebase/firestore holding what the account already has. The point is that the
// documents have exactly the shape readUserCollection() returns: the document id, then the fields.
function fakeFirestore(remote = {}) {
  const commits = []
  const api = {
    collection: (db, ...path) => ({ path: path.join('/') }),
    doc: (db, ...path) => ({ path: path.join('/') }),
    getDocs: async (ref) => ({
      docs: (remote[ref.path] || []).map((item) => ({ id: item.id, data: () => item.data })),
    }),
    writeBatch: () => ({
      set(ref, data) { commits.push({ path: ref.path, data }) },
      async commit() {},
    }),
    setDoc: async (ref, data) => { commits.push({ path: ref.path, data }) },
  }
  return { api, commits }
}

const account = { uid: 'uid-ahmed', isAnonymous: false }

// Shapes copied field for field from the screens that write them, so these tests fail if the app
// changes a shape and the restore does not follow:
//   src/components/Family.jsx        members, meds, fevers, growth, labs, self role, grace end
//   src/components/VitalsLog.jsx     readings, through utils/vitals.js normalizeReading
//   src/utils/expensesStore.js       the expense entry and the settings object
const realSelf = { id: 'self', name: 'أنا', relation: 'شخصي', birthDate: '', vaccines: [], vacMeta: {} }
const realMember = { id: 'm_1764936000000', name: 'سارة', relation: 'ابنة', birthDate: '2019-04-02', vaccines: [], vacMeta: {} }
const realMed = {
  id: 'med_1764936000000', memberId: 'self', name: 'باراسيتامول', dose: '500 مجم', hrs: [8, 20], days: 5,
  total: 10, taken: 3, ongoing: false, stopped: false, doctor: 'د. سامي', diagnosis: 'التهاب حلق',
  startAt: '2026-12-05T06:00:00.000Z',
}
const realGrowth = { id: 'gr_1764936000000', memberId: 'm_1764936000000', date: '2026-12-05', w: 18.4, h: 104, head: 51 }
const realLab = {
  id: 'lb_1764936000000', memberId: 'self', name: 'هيموجلوبين', val: '12.5', min: '11', max: '15',
  date: '2026-12-05', labCenter: 'معمل النور', photo: 'data:image/jpeg;base64,AAAA', note: 'صايم',
}
const realFever = {
  id: 'fv_1764936000000', memberId: 'm_1764936000000', temp: '38.5', note: '',
  at: '2026-12-05T20:00:00.000Z', remindAt: '2026-12-06T02:00:00.000Z',
}
const realBp = { id: 'vbp1', memberId: 'self', type: 'bp', at: 1764936000000, note: 'بعد المشي', sys: 120, dia: 80, pulse: 72 }
const realSugar = { id: 'vsug1', memberId: 'self', type: 'sugar', at: 1764936000000, note: '', v: 96, ctx: 'fasting' }
const realExpense = { id: 'ex_lx3k9a1b', amount: 45.5, category: 'transport', note: 'مترو', date: '2026-12-05', createdAt: 1764936000000 }
const realSettings = { startDay: 25 }


// What the account holds for a local value: the same document the app would have uploaded.
const documentsFor = (collection, storage) => {
  const { byCollection } = collectLocalEntries(storage)
  return (byCollection[collection] || []).map((entry) => ({
    id: syncDocumentId(collection, entry),
    ...toDocument(collection, entry, { uid: 'uid-ahmed', deviceId: 'phone', now: '2026-12-05T10:00:00.000Z' }),
  }))
}

test('a value that goes up comes back down the way it left', () => {
  const cases = [
    ['rfq_fam_members', SYNC_COLLECTIONS.family, [realSelf, realMember]],
    ['rfq_fam_meds', SYNC_COLLECTIONS.meds, [realMed]],
    ['rfq_fam_growth', SYNC_COLLECTIONS.family, [realGrowth]],
    ['rfq_fam_labs', SYNC_COLLECTIONS.family, [realLab]],
    ['rfq_fam_fevers', SYNC_COLLECTIONS.family, [realFever]],
    ['rfq_fam_vitals', SYNC_COLLECTIONS.family, [realBp, realSugar]],
    ['rfq_expenses_v1', SYNC_COLLECTIONS.expenses, [realExpense]],
    ['rfq_expenses_settings_v1', SYNC_COLLECTIONS.budgets, realSettings],
    ['rfq_fam_self_role', SYNC_COLLECTIONS.family, 'أب'],
    ['rfq_med_grace_end', SYNC_COLLECTIONS.meds, 1765000000000],
    ['rfq_monthly_budget_limit', SYNC_COLLECTIONS.budgets, 5000],
  ]
  for (const [key, collection, value] of cases) {
    const source = memoryStorage({ [key]: JSON.stringify(value) })
    const plan = planRestore({ [collection]: documentsFor(collection, source) }, memoryStorage())
    const write = plan.writes.find((item) => item.key === key)
    assert.ok(write, `${key} comes back`)
    assert.deepEqual(write.value, value, `${key} keeps its shape`)
  }
})

test('a fresh install gets its medications back, without the account fields riding along', () => {
  const source = memoryStorage({
    rfq_fam_meds: JSON.stringify([{ id: 'm1', name: 'باراسيتامول', dose: '500', times: ['08:00'] }]),
  })
  const storage = memoryStorage()
  const plan = planRestore({ [SYNC_COLLECTIONS.meds]: documentsFor(SYNC_COLLECTIONS.meds, source) }, storage)
  applyRestore(plan, storage)
  const meds = storage.value('rfq_fam_meds')
  assert.equal(meds.length, 1)
  assert.equal(meds[0].name, 'باراسيتامول')
  assert.equal(meds[0].id, 'm1', 'the real local id survives')
  for (const field of ['owner', 'collection', 'createdAt', 'updatedAt', 'deviceId', 'origin', 'deleted', 'sourceKey']) {
    assert.equal(field in meds[0], false, `${field} is not written into the record`)
  }
})

test('a synthetic document id never becomes a local id', () => {
  const plan = planRestore({
    [SYNC_COLLECTIONS.expenses]: [
      { id: 'expenses_fp_9a1b2c3d', date: '2026-12-05', amount: 45, category: 'مواصلات', sourceKey: 'rfq_expenses_v1', updatedAt: '2026-12-05T10:00:00.000Z' },
    ],
  }, memoryStorage())
  assert.deepEqual(plan.writes[0].value, [{ date: '2026-12-05', amount: 45, category: 'مواصلات' }])
})

test('the key a document names decides where it lands, so the transit log is not the manual log', () => {
  const plan = planRestore({
    [SYNC_COLLECTIONS.expenses]: [
      { id: 'expenses_a', date: '2026-12-01', amount: 10, category: 'مواصلات', sourceKey: 'rfq_transit_expense_log' },
      { id: 'expenses_b', date: '2026-12-02', amount: 60, category: 'أكل', sourceKey: 'rfq_expenses_v1' },
    ],
  }, memoryStorage())
  const byKey = Object.fromEntries(plan.writes.map((write) => [write.key, write.value]))
  assert.equal(byKey.rfq_transit_expense_log.length, 1)
  assert.equal(byKey.rfq_transit_expense_log[0].amount, 10)
  assert.equal(byKey.rfq_expenses_v1.length, 1)
  assert.equal(byKey.rfq_expenses_v1[0].amount, 60)
})

test('a document that names no key falls back to the collection, it does not vanish', () => {
  const plan = planRestore({
    [SYNC_COLLECTIONS.khatma]: [{ id: 'khatma_1', date: '2026-12-01' }],
  }, memoryStorage())
  assert.deepEqual(plan.writes, [{ key: 'rfq_khatmah_done', value: { '2026-12-01': true }, action: 'created' }])
})

test('a deleted record does not come back, and is not uploaded again either', () => {
  const tombstone = { id: 'expenses_fp_x', date: '2026-11-01', amount: 30, category: 'أكل', note: '', deleted: true, updatedAt: '2026-11-05T10:00:00.000Z' }
  const live = { id: 'expenses_fp_y', date: '2026-11-02', amount: 60, category: 'أكل', note: '', deleted: false }
  const plan = planRestore({ [SYNC_COLLECTIONS.expenses]: [tombstone, live] }, memoryStorage())
  assert.equal(plan.writes.length, 1)
  assert.equal(plan.writes[0].value.length, 1, 'only the live record is restored')
  assert.equal(plan.restoredByCollection.expenses, 1)
  // and the device that still holds it does not push it back up
  const local = [{ date: '2026-11-01', amount: 30, category: 'أكل', note: '' }]
  assert.equal(planImport(SYNC_COLLECTIONS.expenses, local, [tombstone]).toWrite.length, 0)
})

test('a restore never destroys what the device already holds', () => {
  const storage = memoryStorage({
    rfq_expenses_v1: JSON.stringify([
      { id: 'typed-offline', date: '2026-12-04', amount: 25, category: 'أكل', note: 'عيش' },
      { id: 'e1', date: '2026-12-05', amount: 45, category: 'مواصلات', note: 'مترو' },
    ]),
  })
  const plan = planRestore({
    [SYNC_COLLECTIONS.expenses]: [
      { id: 'expenses_e1', date: '2026-12-05', amount: '45.00', category: ' مواصلات ', note: 'مترو ', sourceKey: 'rfq_expenses_v1' },
      { id: 'expenses_e2', date: '2026-12-03', amount: 70, category: 'دوا', note: '', sourceKey: 'rfq_expenses_v1' },
    ],
  }, storage)
  applyRestore(plan, storage)
  const expenses = storage.value('rfq_expenses_v1')
  assert.equal(expenses.length, 3, 'the offline entry stays and the account adds only what is new')
  assert.equal(expenses[0].id, 'typed-offline')
  assert.equal(expenses.filter((entry) => entry.date === '2026-12-05').length, 1, 'the same expense is not doubled')
  assert.equal(plan.restoredByCollection.expenses, 1)
  assert.deepEqual(plan.mergedKeys, ['rfq_expenses_v1'])
})

test('the same record edited on another device does not arrive as a second copy of itself', () => {
  const storage = memoryStorage({
    rfq_expenses_v1: JSON.stringify([{ id: 'e1', date: '2026-12-05', amount: 45, category: 'مواصلات', note: 'مترو' }]),
  })
  const plan = planRestore({
    [SYNC_COLLECTIONS.expenses]: [
      { id: 'e1', date: '2026-12-05', amount: 60, category: 'مواصلات', note: 'مترو', sourceKey: 'rfq_expenses_v1', updatedAt: '2026-12-05T12:00:00.000Z' },
    ],
  }, storage)
  assert.equal(plan.writes.length, 0, 'the local copy wins and nothing is written over it')
  assert.equal(storage.value('rfq_expenses_v1').length, 1)
  assert.equal(storage.value('rfq_expenses_v1')[0].amount, 45)
})

test('a record that happens to carry a key field is still a record', () => {
  const plan = planRestore({
    [SYNC_COLLECTIONS.family]: [
      { id: 'family_f1', key: 'member-list', name: 'سارة', role: 'بنت', sourceKey: 'rfq_fam_members' },
    ],
  }, memoryStorage())
  assert.deepEqual(plan.writes[0].value, [{ id: 'family_f1', key: 'member-list', name: 'سارة', role: 'بنت' }])
})

test('a value this device already holds wins on the first pull', () => {
  const storage = memoryStorage({ rfq_monthly_budget_limit: '6000' })
  const plan = planRestore({
    [SYNC_COLLECTIONS.budgets]: [
      { id: 'budgets_monthly-limit', key: 'monthly-limit', amount: 5000, sourceKey: 'rfq_monthly_budget_limit', updatedAt: '2026-12-05T10:00:00.000Z' },
    ],
  }, storage)
  assert.equal(plan.writes.length, 0)
  assert.deepEqual(plan.keptLocalKeys, ['rfq_monthly_budget_limit'])
  assert.equal(storage.value('rfq_monthly_budget_limit'), 6000)
  assert.equal(plan.restoredCount, 0)
})

test('khatma days are a union: no day is lost and no day is counted twice', () => {
  const storage = memoryStorage({ rfq_khatmah_done: JSON.stringify({ '2026-12-01': true }) })
  const plan = planRestore({
    [SYNC_COLLECTIONS.khatma]: [
      { id: 'khatma_a', date: '2026-12-01', sourceKey: 'rfq_khatmah_done' },
      { id: 'khatma_b', date: '2026-12-02', sourceKey: 'rfq_khatmah_done' },
    ],
  }, storage)
  applyRestore(plan, storage)
  assert.deepEqual(storage.value('rfq_khatmah_done'), { '2026-12-01': true, '2026-12-02': true })
  assert.equal(plan.restoredByCollection.khatma, 1)
})

test('a document the client cannot place is skipped, not thrown', () => {
  const plan = planRestore({
    habits: [{ id: 'habits_1', name: 'قراية' }],
    [SYNC_COLLECTIONS.meds]: [{ id: 'meds_1', name: 'دوا', sourceKey: 'rfq_fam_meds' }],
  }, memoryStorage())
  assert.equal(plan.skippedCount, 1)
  assert.equal(plan.writes.length, 1)
  assert.equal(plan.writes[0].key, 'rfq_fam_meds')
})

test('a storage that refuses a key is reported, and the rest still lands', () => {
  const full = { quota: true }
  const storage = {
    getItem: () => null,
    setItem: (key) => { if (key === 'rfq_fam_meds') throw new Error('QuotaExceededError'); },
  }
  const plan = planRestore({
    [SYNC_COLLECTIONS.meds]: [{ id: 'meds_1', name: 'دوا', sourceKey: 'rfq_fam_meds' }],
    [SYNC_COLLECTIONS.khatma]: [{ id: 'khatma_1', date: '2026-12-01', sourceKey: 'rfq_khatmah_done' }],
  }, storage)
  const applied = applyRestore(plan, storage)
  assert.equal(applied.applied, 1)
  assert.deepEqual(applied.failedKeys, ['rfq_fam_meds'])
  assert.equal(full.quota, true)
})

test('a device with no writable storage loses nothing and crashes nothing', () => {
  const plan = planRestore({
    [SYNC_COLLECTIONS.meds]: [{ id: 'meds_1', name: 'دوا', sourceKey: 'rfq_fam_meds' }],
  }, { getItem: () => null })
  const applied = applyRestore(plan, { getItem: () => null })
  assert.equal(applied.applied, 0)
  assert.deepEqual(applied.failedKeys, ['rfq_fam_meds'])
})

test('the quiet line counts records in Egyptian Arabic with Western digits', () => {
  assert.equal(
    restoreLine({ meds: 12, expenses: 40 }),
    'رجّعنا بياناتك من حسابك: 12 دواء، 40 مصروف.',
  )
  assert.equal(restoreLine({ meds: 0, expenses: 0 }), null)
  assert.equal(restoreLine({}), null)
  assert.equal(restoreLine({ budgets: 3 }), null, 'settings are not records and are not announced')
  for (const line of [restoreLine({ family: 4, khatma: 30 })]) {
    assert.equal(/[٠-٩]/.test(line), false, 'no Arabic-Indic digits')
    assert.equal(line.includes('٤'), false)
  }
  assert.deepEqual(Object.keys(RESTORE_LABELS).sort(), ['expenses', 'family', 'khatma', 'meds'])
})

test('signing in restores first and uploads second, so nothing comes back up twice', async () => {
  const remote = {
    'users/uid-ahmed/meds': [
      { id: 'meds_m1', data: { id: 'm1', name: 'باراسيتامول', dose: '500', sourceKey: 'rfq_fam_meds', owner: 'uid-ahmed', collection: 'meds', updatedAt: '2026-12-01T10:00:00.000Z' } },
    ],
    'users/uid-ahmed/expenses': [
      { id: 'expenses_e9', data: { date: '2026-12-02', amount: 60, category: 'أكل', note: '', sourceKey: 'rfq_expenses_v1', updatedAt: '2026-12-02T10:00:00.000Z' } },
    ],
  }
  const { api, commits } = fakeFirestore(remote)
  const storage = memoryStorage({
    rfq_expenses_v1: JSON.stringify([{ id: 'offline', date: '2026-12-04', amount: 25, category: 'أكل', note: 'عيش' }]),
  })
  const result = await runUserDataSync({ db: {}, storage, user: account, api, now: Date.parse('2026-12-05T10:00:00.000Z') })

  assert.equal(result.ok, true)
  assert.equal(storage.value('rfq_fam_meds')[0].name, 'باراسيتامول', 'the medication is on the device')
  assert.equal(storage.value('rfq_expenses_v1').length, 2, 'the account expense joined the offline one')
  assert.equal(result.restoredByCollection.meds, 1)
  assert.equal(result.restoredByCollection.expenses, 1)
  assert.equal(result.line, 'رجّعنا بياناتك من حسابك: دواء واحد، مصروف واحد.')

  const uploaded = commits.filter((commit) => commit.data.date === '2026-12-02')
  assert.equal(uploaded.length, 0, 'the record that just came down is not uploaded again')
  const offline = commits.filter((commit) => commit.data.date === '2026-12-04')
  assert.equal(offline.length, 1, 'the entry typed offline goes up')
  assert.equal(result.written, 1)
})

test('the restore can be run on its own, without an upload', async () => {
  const remote = {
    'users/uid-ahmed/khatma': [{ id: 'khatma_1', data: { date: '2026-12-01', sourceKey: 'rfq_khatmah_done' } }],
  }
  const { api, commits } = fakeFirestore(remote)
  const storage = memoryStorage()
  const result = await restoreFromAccount({ db: {}, storage, user: account, api })
  assert.equal(result.ok, true)
  assert.equal(result.restoredCount, 1)
  assert.deepEqual(storage.value('rfq_khatmah_done'), { '2026-12-01': true })
  assert.equal(commits.length, 0)
})

test('a signed-out device restores nothing and writes nothing', async () => {
  const { api, commits } = fakeFirestore()
  const storage = memoryStorage()
  const anonymous = { uid: 'uid-anon', isAnonymous: true }
  const restore = await restoreFromAccount({ db: {}, storage, user: anonymous, api })
  assert.equal(restore.ok, false)
  assert.equal(restore.restoredCount, 0)
  assert.equal(restore.line, null)
  const run = await runUserDataSync({ db: {}, storage, user: anonymous, api })
  assert.equal(run.ok, false)
  assert.equal(storage.map.size, 0)
  assert.equal(commits.length, 0)
})

test('the runner hands the restore line to the screen that shows it', async () => {
  const remote = {
    'users/uid-ahmed/meds': [{ id: 'meds_m1', data: { id: 'm1', name: 'باراسيتامول', sourceKey: 'rfq_fam_meds' } }],
  }
  const { api } = fakeFirestore(remote)
  const storage = memoryStorage()
  const events = []
  globalThis.window = { dispatchEvent: (event) => events.push(event) }
  const at = Date.parse('2026-12-05T10:00:00.000Z')
  try {
    const result = await runUserDataSync({ user: account, storage, db: {}, api, now: at })
    assert.equal(result.ok, true)
    assert.equal(storage.getItem(SYNC_RUN_KEY), String(at), 'the day is marked after the restore')
    const detail = events[0].detail
    assert.equal(events[0].type, SYNC_EVENT)
    assert.equal(detail.line, 'رجّعنا بياناتك من حسابك: دواء واحد.')
    assert.equal(detail.restored.meds, 1)
  } finally {
    delete globalThis.window
  }
})

test('a read that fails leaves the device untouched, the day unmarked, and says so', async () => {
  const storage = memoryStorage({ rfq_fam_meds: JSON.stringify([{ id: 'm1', name: 'دوا' }]) })
  const api = { collection: () => ({}), doc: () => ({}), getDocs: async () => { throw new Error('offline') } }
  const events = []
  globalThis.window = { dispatchEvent: (event) => events.push(event) }
  try {
    // It reports instead of throwing: a rejected promise used to vanish into a .catch on the caller's
    // side, and the person whose record never left the phone was never told.
    const result = await runUserDataSync({ user: account, storage, db: {}, api, now: Date.now() })
    assert.equal(result.ok, false)
    assert.equal(result.unreachable, 'offline')
    assert.equal(storage.getItem(SYNC_RUN_KEY), null, 'the day stays unmarked, so the next open tries again')
    assert.equal(storage.value('rfq_fam_meds').length, 1, 'local data is exactly as it was')
    const detail = events.find((event) => event.type === SYNC_EVENT).detail
    assert.equal(detail.failedLine, syncUnreachableLine())
  } finally {
    delete globalThis.window
  }
})

test('the store-facing helper hands back the counts and the one line together', () => {
  const result = restoreLocalFromAccount({
    remoteByCollection: {
      [SYNC_COLLECTIONS.meds]: [{ id: 'meds_fp_1a2b3c4d', name: 'دوا', sourceKey: 'rfq_fam_meds' }],
    },
    storage: memoryStorage(),
  })
  assert.equal(result.restoredCount, 1)
  assert.deepEqual(result.restoredKeys, ['rfq_fam_meds'])
  assert.equal(result.applied, 1)
  assert.deepEqual(result.failedKeys, [])
  assert.equal(result.line, 'رجّعنا بياناتك من حسابك: دواء واحد.')
})

test('a real expense keeps its own createdAt, a number, not the sync layer string', () => {
  const source = memoryStorage({ rfq_expenses_v1: JSON.stringify([realExpense]) })
  const storage = memoryStorage()
  applyRestore(planRestore({ [SYNC_COLLECTIONS.expenses]: documentsFor(SYNC_COLLECTIONS.expenses, source) }, storage), storage)
  const [entry] = storage.value('rfq_expenses_v1')
  assert.equal(typeof entry.createdAt, 'number')
  assert.equal(entry.createdAt, realExpense.createdAt)
  assert.equal(typeof entry.amount, 'number')
  assert.equal(entry.category, 'transport', 'the category id, not its Arabic label')
})

test('a medication keeps its nested hours list and its dose counts as numbers', () => {
  const source = memoryStorage({ rfq_fam_meds: JSON.stringify([realMed]) })
  const storage = memoryStorage()
  applyRestore(planRestore({ [SYNC_COLLECTIONS.meds]: documentsFor(SYNC_COLLECTIONS.meds, source) }, storage), storage)
  const [med] = storage.value('rfq_fam_meds')
  assert.deepEqual(med.hrs, [8, 20])
  assert.equal(typeof med.total, 'number')
  assert.equal(med.taken, 3)
  assert.equal(med.stopped, false)
  assert.equal(med.startAt, realMed.startAt)
})

test('a family member keeps its empty vaccine list and its vacMeta object', () => {
  const source = memoryStorage({ rfq_fam_members: JSON.stringify([realSelf, realMember]) })
  const storage = memoryStorage()
  applyRestore(planRestore({ [SYNC_COLLECTIONS.family]: documentsFor(SYNC_COLLECTIONS.family, source) }, storage), storage)
  const members = storage.value('rfq_fam_members')
  assert.equal(members.length, 2)
  assert.deepEqual(members[0], realSelf)
  assert.deepEqual(members[1], realMember)
})

test('a vitals reading comes back with its numbers still numbers', () => {
  const source = memoryStorage({ rfq_fam_vitals: JSON.stringify([realBp, realSugar]) })
  const storage = memoryStorage()
  applyRestore(planRestore({ [SYNC_COLLECTIONS.family]: documentsFor(SYNC_COLLECTIONS.family, source) }, storage), storage)
  const readings = storage.value('rfq_fam_vitals')
  const bp = readings.find((reading) => reading.type === 'bp')
  assert.equal(typeof bp.at, 'number', 'the reading time is a millisecond number, not a string')
  assert.equal(bp.sys, 120)
  assert.equal(bp.dia, 80)
  assert.equal(bp.pulse, 72)
  const sugar = readings.find((reading) => reading.type === 'sugar')
  assert.equal(sugar.v, 96)
  assert.equal(sugar.ctx, 'fasting')
})

test('the expenses settings object comes back as an object with its start day', () => {
  const source = memoryStorage({ rfq_expenses_settings_v1: JSON.stringify(realSettings) })
  const storage = memoryStorage()
  const plan = planRestore({ [SYNC_COLLECTIONS.budgets]: documentsFor(SYNC_COLLECTIONS.budgets, source) }, storage)
  applyRestore(plan, storage)
  assert.deepEqual(storage.value('rfq_expenses_settings_v1'), { startDay: 25 })
})

test('a lab photo passes through whole, however long it is', () => {
  const photo = 'data:image/jpeg;base64,' + 'A'.repeat(4000)
  const source = memoryStorage({ rfq_fam_labs: JSON.stringify([{ ...realLab, photo }]) })
  const storage = memoryStorage()
  applyRestore(planRestore({ [SYNC_COLLECTIONS.family]: documentsFor(SYNC_COLLECTIONS.family, source) }, storage), storage)
  assert.equal(storage.value('rfq_fam_labs')[0].photo, photo)
})

test('a delete from a phone you no longer have removes the record on the phone you do', () => {
  // tombstoneEntry() writes the delete at syncDocumentId(collection, entry), so a record that carries
  // its own id is deleted at meds_<id>. The fixture below is that document id, not the record's id.
  const storage = memoryStorage({ rfq_fam_meds: JSON.stringify([realMed]) })
  const tombstone = {
    id: 'meds_med_1764936000000', documentId: 'meds_med_1764936000000',
    deleted: true, deletedAt: '2026-12-05T12:00:00.000Z', sourceKey: 'rfq_fam_meds',
  }
  const plan = planRestore({ [SYNC_COLLECTIONS.meds]: [tombstone] }, storage)
  const removedWrite = plan.writes.find((write) => write.key === 'rfq_fam_meds')
  assert.deepEqual(removedWrite, { key: 'rfq_fam_meds', value: [], action: 'removed', removed: 1 },
    'the copy on this phone is dropped, not left behind')
  assert.equal(plan.removedCount, 1)
  assert.equal(plan.restoredByCollection[SYNC_COLLECTIONS.meds] || 0, 0, 'and the tombstone is not restored as a record')
  assert.deepEqual(planImport(SYNC_COLLECTIONS.meds, [realMed], [tombstone]).toWrite, [],
    'and the phone that still holds it does not push it back up')
  applyRestore(plan, storage)
  assert.deepEqual(storage.value('rfq_fam_meds'), [], 'and what the screen reads holds no trace of it')
})

test('a deleted khatma day leaves the day map without that day and keeps the others', () => {
  const storage = memoryStorage({ rfq_khatmah_done: JSON.stringify({ '2026-11-01': true, '2026-11-02': true }) })
  const dayId = documentIdFor(SYNC_COLLECTIONS.khatma, { date: '2026-11-01' })
  const plan = planRestore({ [SYNC_COLLECTIONS.khatma]: [{ id: dayId, documentId: dayId, deleted: true, deletedAt: '2026-12-05T12:00:00.000Z' }] }, storage)
  const write = plan.writes.find((item) => item.key === 'rfq_khatmah_done')
  assert.deepEqual(write.value, { '2026-11-02': true }, 'only the deleted day goes')
  assert.equal(plan.removedCount, 1)
  applyRestore(plan, storage)
  assert.deepEqual(storage.value('rfq_khatmah_done'), { '2026-11-02': true })
})

test('a tombstone for a record this phone never held writes nothing and is not counted as removed', () => {
  const storage = memoryStorage()
  const plan = planRestore({
    [SYNC_COLLECTIONS.meds]: [{ id: 'meds_med_1764936000000', documentId: 'meds_med_1764936000000', deleted: true, deletedAt: '2026-12-05T12:00:00.000Z', sourceKey: 'rfq_fam_meds' }],
  }, storage)
  assert.deepEqual(plan.writes, [])
  assert.equal(plan.removedCount, 0)
})

// The three keys the reviewer found collapsing: none of them carries date, amount, category or note,
// so the expense fingerprint saw the same empty string in every one of them and seven local entries
// went up as two documents.
const budgetMonths = [
  { month: '2026-10', limit: 5000, spent: 4100 },
  { month: '2026-11', limit: 5000, spent: 5200 },
  { month: '2026-12', limit: 6000, spent: 900 },
]
const transitTrips = [
  { route: 'الدقي - المعادي', fare: 8, at: '2026-12-05T07:10:00.000Z' },
  { route: 'المعادي - الدقي', fare: 8, at: '2026-12-05T17:40:00.000Z' },
]
const savedTrips = [
  { name: 'أسوان', from: '2026-12-01', to: '2026-12-04', cost: 2400 },
  { name: 'الساحل', from: '2026-08-10', to: '2026-08-14', cost: 5200 },
]

test('five entries of shapes with no date or amount go up as five documents and come back as five', () => {
  const storage = memoryStorage({
    rfq_household_budget_history: JSON.stringify(budgetMonths),
    rfq_transit_expense_log: JSON.stringify(transitTrips),
    rfq_trips: JSON.stringify(savedTrips),
  })
  const { plans, toWriteCount } = planMigration(storage, {})
  const goingUp = Object.values(plans).flatMap((plan) => plan.toWrite)
  assert.equal(toWriteCount, 5, 'five records are planned, not two, and the basket is not one of them')
  assert.equal(goingUp.length, 5)
  const ids = new Set(goingUp.map((entry) => syncDocumentId('expenses', entry)))
  assert.equal(ids.size, 5, 'five distinct documents, so none overwrites another')

  const documents = goingUp.map((entry) => ({
    id: syncDocumentId('expenses', entry),
    ...toDocument('expenses', entry, { uid: 'uid-ahmed', deviceId: 'phone', now: '2026-12-05T10:00:00.000Z' }),
  }))
  const fresh = memoryStorage()
  const restored = restoreLocalFromAccount({ remoteByCollection: { expenses: documents }, storage: fresh })
  assert.equal(restored.restoredByCollection.expenses, 5)
  assert.equal(fresh.value('rfq_household_budget_history').length, 3)
  assert.equal(fresh.value('rfq_transit_expense_log').length, 2)
  assert.equal(fresh.value('rfq_trips'), undefined, 'the basket is not a synced list and nothing rebuilds it')
})

test('each month of the budget history is its own record', () => {
  const storage = memoryStorage({ rfq_household_budget_history: JSON.stringify(budgetMonths) })
  const { plans } = planMigration(storage, {})
  assert.equal(plans.expenses.toWrite.length, 3)
  const ids = new Set(plans.expenses.toWrite.map((entry) => syncDocumentId('expenses', entry)))
  assert.equal(ids.size, 3)
})

test('each transit trip is its own record, even with the same fare on the same day', () => {
  const storage = memoryStorage({ rfq_transit_expense_log: JSON.stringify(transitTrips) })
  const { plans } = planMigration(storage, {})
  assert.equal(plans.expenses.toWrite.length, 2)
  const ids = new Set(plans.expenses.toWrite.map((entry) => syncDocumentId('expenses', entry)))
  assert.equal(ids.size, 2)
})

test('a saved trip stays on the device: it is never uploaded and never rebuilt from the account', () => {
  const storage = memoryStorage({ rfq_trips: JSON.stringify(savedTrips) })
  const { plans } = planMigration(storage, {})
  assert.equal(plans.expenses, undefined, 'the basket is not a collection the upload reads')
  const documents = savedTrips.map((entry) => ({
    id: syncDocumentId('expenses', { ...entry, sourceKey: 'rfq_trips' }),
    ...toDocument('expenses', { ...entry, sourceKey: 'rfq_trips' }, { uid: 'uid-ahmed' }),
  }))
  const fresh = memoryStorage()
  restoreLocalFromAccount({ remoteByCollection: { expenses: documents }, storage: fresh })
  assert.equal(fresh.value('rfq_trips'), undefined)
})

test('the net bill and the mobile bill are two documents, and both come back', () => {
  const storage = memoryStorage({ rfq_net_bill: '300', rfq_mob_bill: '150' })
  const { byCollection } = collectLocalEntries(storage)
  const entries = byCollection.budgets
  const ids = entries.map((entry) => syncDocumentId('budgets', entry))
  assert.equal(new Set(ids).size, 2, 'one document each, so neither overwrites the other')
  const documents = entries.map((entry) => ({
    id: syncDocumentId('budgets', entry),
    ...toDocument('budgets', entry, { uid: 'uid-ahmed' }),
  }))
  const fresh = memoryStorage()
  restoreLocalFromAccount({ remoteByCollection: { budgets: documents }, storage: fresh })
  assert.equal(Number(fresh.value('rfq_net_bill')), 300)
  assert.equal(Number(fresh.value('rfq_mob_bill')), 150)
})

test('a record with no id gets a real one, never expenses_undefined', () => {
  const withTextId = syncDocumentId('expenses', { id: 'undefined', name: 'أسوان' })
  assert.equal(withTextId.includes('undefined'), false)
  const noId = syncDocumentId('expenses', savedTrips[0])
  const other = syncDocumentId('expenses', savedTrips[1])
  assert.match(noId, /^expenses_fp_[0-9a-f]{8}$/)
  assert.notEqual(noId, other)
  assert.equal(syncDocumentId('expenses', { ...savedTrips[0] }), noId, 'the same record always lands on the same document')
})

test('every local key the app uploads is one the restore can put back', () => {
  const restorable = new Set(planRestoreSourceKeys())
  for (const source of LOCAL_SOURCES) {
    assert.ok(restorable.has(source.key), `${source.key} has a way back`)
  }
})

// The reverse map is only complete if each source can be rebuilt; this asks planRestore itself,
// one source at a time, rather than trusting a list that could drift from it.
function planRestoreSourceKeys() {
  const keys = new Set()
  for (const source of LOCAL_SOURCES) {
    const collection = source.collection
    const sample = { id: `${collection}_1`, sourceKey: source.key }
    const plan = planRestore({ [collection]: [sample] }, memoryStorage())
    for (const write of plan.writes) keys.add(write.key)
  }
  return keys
}

test('an account that only ever synced under the old code still restores its bill', () => {
  // The bill and the monthly limit changed document id in v3. An account whose only document for the
  // key sits at the old id must still get its value back.
  const storage = memoryStorage()
  const oldDocument = {
    id: 'budgets_bill', documentId: 'budgets_bill', owner: 'uid-ahmed', collection: 'budgets',
    deleted: false, updatedAt: '2026-11-01T10:00:00.000Z', key: 'bill', value: '300', sourceKey: 'rfq_net_bill',
  }
  applyRestore(planRestore({ budgets: [oldDocument] }, storage), storage)
  assert.equal(storage.value('rfq_net_bill'), '300')
})

test('an old-id document beside a current one is ignored, whichever arrives first', () => {
  // The wrong-value case: a user changed the bill after their last sync under the old code. The
  // current document must win both ways round, or a restore would put the old number back.
  const current = {
    id: 'budgets_rfq_net_bill', documentId: 'budgets_rfq_net_bill', owner: 'uid-ahmed', collection: 'budgets',
    deleted: false, updatedAt: '2026-12-01T10:00:00.000Z', key: 'bill', value: '450', sourceKey: 'rfq_net_bill',
  }
  const oldDocument = {
    id: 'budgets_bill', documentId: 'budgets_bill', owner: 'uid-ahmed', collection: 'budgets',
    deleted: false, updatedAt: '2026-11-01T10:00:00.000Z', key: 'bill', value: '300', sourceKey: 'rfq_net_bill',
  }
  for (const order of [[oldDocument, current], [current, oldDocument]]) {
    const storage = memoryStorage()
    applyRestore(planRestore({ budgets: order }, storage), storage)
    assert.equal(storage.value('rfq_net_bill'), '450')
  }
})
