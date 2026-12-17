// A phone with no vault of its own is not automatically a new vault.
//
// The account may already hold a lock and the documents sealed under it. A new lock written over that one
// leaves every document already there unopenable by any PIN, because the salt that derived their key is
// gone, and nothing on the screen said so. These checks pin the guard, the one explicit way past it, and
// the wording that used to tell people the opposite of what the app does.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { cloudLockState } from '../src/utils/vaultCloud.js'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const screen = read('../src/components/Vault.jsx')
const cloud = read('../src/utils/vaultCloud.js')
// English vault copy lives in the dictionary since 17 Dec 2026 (vaultI18n.js).
const dict = read('../src/utils/vaultI18n.js')
const setup = screen.split('const saveNewPinBody=')[1].split('const startOverAnyway=')[0]

const lockData = { salt: 'AAAAAAAAAAAAAAAAAAAAAA==', iterations: 310000, verifier: { iv: 'aXY=', ct: 'Y3Q=' } }
const fakeApi = snapshot => ({
  doc: (db, ...path) => ({ db, path }),
  getDoc: async () => snapshot,
})
const exists = data => ({ exists: () => true, data: () => data })

test('the account is asked whether it already has a lock, without this phone flagging anything on', async () => {
  const found = await cloudLockState({ uid: 'ahmed', api: fakeApi(exists(lockData)), db: { name: 'db' } })
  assert.equal(found.ok, true)
  assert.equal(found.exists, true, 'an account with a lock must be recognised')
  assert.deepEqual(found.meta, { salt: lockData.salt, iterations: lockData.iterations, verifier: lockData.verifier })

  const none = await cloudLockState({ uid: 'ahmed', api: fakeApi({ exists: () => false }), db: {} })
  assert.deepEqual({ ok: none.ok, exists: none.exists }, { ok: true, exists: false }, 'an account with no lock is a clean setup')

  const damaged = await cloudLockState({ uid: 'ahmed', api: fakeApi(exists({ salt: '' })), db: {} })
  assert.equal(damaged.ok, false, 'a damaged lock is not "no lock"')
  assert.equal(damaged.reason, 'bad-lock')
  assert.equal(damaged.exists, true)

  const broken = await cloudLockState({ uid: 'ahmed', api: { doc: () => ({}), getDoc: async () => { throw new Error('offline') } }, db: {} })
  assert.equal(broken.ok, false, 'a read that did not answer is not a licence to write a new lock')
  assert.equal(broken.reason, 'unreachable')
  assert.equal(broken.exists, false, 'and it does not claim the account has one either')
})

test('a new lock is never written over an account lock without an explicit choice', () => {
  const ask = setup.indexOf('cloudLockState({uid:cloudUidFor(scope)})')
  const make = setup.indexOf('createVaultMeta(pin)')
  assert.ok(ask > 0, 'the setup path asks the account first')
  assert.ok(ask < make, 'and it asks before any new lock exists')
  assert.ok(setup.includes('if(state.ok&&state.exists)'), 'an existing lock is refused')
  assert.ok(setup.indexOf('if(state.ok&&state.exists)') < make, 'and the refusal happens before the new lock is made')
  assert.ok(setup.includes('setOverwriteOpen(true)'), 'the only way on is the explicit button')
  assert.ok(setup.includes('if(!state.ok)'), 'a read that could not answer does not pass as "no lock"')
  assert.ok(setup.includes('if(!startOver.current)'), 'the check is skipped only for the explicit start-over')
})

test('starting over anyway says, in words, that the old documents stay locked for good', () => {
  const startOver = screen.split('const startOverAnyway=async()=>{')[1].split('const removePinBody=')[0]
  assert.ok(startOver.includes('askConfirm('), 'it is a confirmation, not a tap')
  assert.ok(startOver.includes('danger:true'), 'and it is marked as the destructive choice')
  assert.ok(startOver.includes('مفيش رقم سري هيفتحها تاني'), 'the Arabic wording says no PIN will open them again')
  assert.ok(dict.includes('No PIN will open them again'), 'and so does the English')
  assert.ok(startOver.includes('startOver.current=true'), 'only then does the setup path skip the check')
  assert.ok(screen.includes('ابدأ قفل جديد رغم كده'), 'the button is on the screen with the consequence in its label')
})

test('every cloud call resolves a database, because the screen never passes one', () => {
  assert.ok(cloud.includes("const loadDb = () => import('../firebase')"), 'the module can reach the app database')
  assert.ok(cloud.includes('const connect = async (api, db) =>'), 'and resolves the pair in one place')
  for (const name of ['async function writeDoc(', 'async function removeDoc(', 'export async function pullCloudDocs(', 'export async function pullCloudLock(', 'export async function cloudLockState(']) {
    const body = cloud.split(name)[1].split('\n}')[0]
    assert.ok(body.includes('await connect(api, db)'), `${name} must resolve its database instead of passing undefined`)
  }
  assert.equal(cloud.includes('const fs = api || (await loadFirestore())\n  const reference'), false, 'no call may keep the old shape that failed on the first argument')
})

test('the screen no longer tells people their documents are never uploaded or unrecoverable', () => {
  assert.equal(screen.includes('مش بتترفع على أي سيرفر'), false, 'the intro must not deny the cloud copy that exists')
  assert.equal((screen + dict).includes('Never uploaded'), false)
  assert.equal(screen.includes('ومحدش يقدر يسترجعها'), false, 'the locked screen must not deny the restore button under it')
  assert.equal((screen + dict).includes('nobody can recover them'), false)
  assert.ok(screen.includes('لو فعّلت النسخة السحابية'), 'it says what the cloud copy does instead')
  assert.ok(dict.includes('With the cloud copy on'), 'in both languages')
})
