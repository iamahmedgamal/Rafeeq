// «تم الإرسال» on a ticket the team never received.
//
// Firestore here is local-first (firebase.js opens it with persistentLocalCache), so addDoc and
// batch.commit() resolve as soon as the write is queued on the phone. Every ticket path printed its
// success line on that promise. These tests hold the rule that replaces it: the screen only says it
// was sent once the server's own copy has it, and when that copy cannot be read the answer is a
// failure with the text still in the box.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Loaded inside each test so a tree that does not have the module yet fails the tests that need it,
// including the source check below, instead of failing the whole file at import time.
const load = () => import('../src/utils/ticketWrite.js')
const TICKET_NOT_CONFIRMED = 'التذكرة ما وصلتش للسيرفر. اللي كتبته لسه عندك، جرّب تاني.'

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')

// The Firestore the app talks to, as far as these two functions use it: the write always "succeeds"
// (that is the whole problem), and the server's copy is whatever the test says it is.
const fakeFs = ({ onServer = true, readThrows = false, writeThrows = false } = {}) => {
  const writes = []
  let auto = 0
  // doc(collectionRef) and doc(db, 'tickets', id) are both real calls: the first one gets a generated
  // id, the second one is the id it was given.
  const docRef = (...args) => {
    const parts = args.length === 1 ? args : args.slice(1)
    if (parts.length === 1 && parts[0] && typeof parts[0] === 'object' && parts[0].path) {
      auto += 1
      return { path: `${parts[0].path}/auto${auto}`, id: `auto${auto}` }
    }
    const path = parts.join('/')
    return { path, id: parts[parts.length - 1] }
  }
  const api = {
    collection: (db, ...parts) => ({ path: parts.join('/') }),
    doc: docRef,
    serverTimestamp: () => 'SERVER_TS',
    addDoc: async (ref) => {
      if (writeThrows) throw new Error('permission-denied')
      writes.push(['addDoc', ref.path])
      return { path: `${ref.path}/t1`, id: 't1' }
    },
    setDoc: async (ref, data) => {
      if (writeThrows) throw new Error('permission-denied')
      writes.push(['setDoc', ref.path, data])
    },
    getDocFromServer: async () => {
      if (readThrows) throw new Error('unavailable')
      return { exists: () => onServer }
    },
    writeBatch: () => {
      const ops = []
      return {
        set: (ref) => ops.push(['set', ref.path]),
        update: (ref) => ops.push(['update', ref.path]),
        commit: async () => {
          if (writeThrows) throw new Error('permission-denied')
          writes.push(...ops)
        },
      }
    },
  }
  return { api, writes }
}

const payload = { text: 'المعلومة غلط', serviceId: 'passport', status: 'open' }

test('a ticket the server does not have is a failure, not «تم الإرسال»', async () => {
  const { api, writes } = fakeFs({ onServer: false })
  await assert.rejects(async () => (await load()).writeTicket({ db: {}, payload, api }), (error) => error.message === TICKET_NOT_CONFIRMED)
  assert.equal(writes.length, 1, 'the write was attempted; its resolution is what proved nothing')
})

test('a ticket that could not be read back is a failure too, not a pass', async () => {
  const { api } = fakeFs({ readThrows: true })
  await assert.rejects(async () => (await load()).writeTicket({ db: {}, payload, api }), (error) => error.message === TICKET_NOT_CONFIRMED)
})

test('a ticket the server has comes back with its id', async () => {
  const { api } = fakeFs({ onServer: true })
  assert.deepEqual(await (await load()).writeTicket({ db: {}, payload, api }), { ok: true, id: 't1' })
})

test('the anonymous path writes at the id it always used, and confirms that document', async () => {
  const { api, writes } = fakeFs({ onServer: true })
  const result = await (await load()).writeTicket({ db: {}, payload, anonUid: 'uid-ahmed_20000', api })
  assert.deepEqual(result, { ok: true, id: 'uid-ahmed_20000' })
  assert.deepEqual(writes[0].slice(0, 2), ['setDoc', 'tickets/uid-ahmed_20000'])

  const missing = fakeFs({ onServer: false })
  await assert.rejects(async () => (await load()).writeTicket({ db: {}, payload, anonUid: 'uid-ahmed_20000', api: missing.api }), (error) => error.message === TICKET_NOT_CONFIRMED)
})

test('a reply is confirmed by the thread document, which is the message itself', async () => {
  const ok = fakeFs({ onServer: true })
  const done = await (await load()).writeTicketReply({ db: {}, ticketId: 't1', text: 'رد', api: ok.api })
  assert.equal(done.ok, true)
  assert.ok(ok.writes.some((write) => write[0] === 'set' && write[1].endsWith('/thread/auto1')), 'the thread write is what carries the words')
  assert.ok(ok.writes.some((write) => write[0] === 'update' && write[1] === 'tickets/t1'), 'and the ticket is still marked open')

  const missing = fakeFs({ onServer: false })
  await assert.rejects(async () => (await load()).writeTicketReply({ db: {}, ticketId: 't1', text: 'رد', api: missing.api }), (error) => error.message === TICKET_NOT_CONFIRMED)
})

test('every ticket screen waits for the server before it says «تم»', () => {
  const app = read('../src/App.jsx')
  assert.equal((app.match(/await writeTicket\(/g) || []).length, 3, 'the report form, its anonymous branch, and the suggestion form')
  assert.equal((app.match(/await writeTicketReply\(/g) || []).length, 1, 'the reply inside a ticket')
  assert.equal(app.includes("await addDoc(collection(db,'tickets')"), false, 'no ticket path may keep its own unchecked write')
  assert.equal(app.includes("await setDoc(doc(db,'tickets'"), false, 'including the anonymous one')
  // The sentence follows the screen language now, so the assertion asks that the real reason is shown through
  // failureText rather than a generic line or the browser's own text (22 Dec 2026).
  assert.ok(/failureText\(e, (?:'ar'|lang)/.test(app), 'and the form shows what went wrong, in the reader\'s language, instead of a generic line or the browser text')

  const abroad = read('../src/components/Abroad.jsx')
  assert.ok(abroad.includes('await writeTicket('), 'the rate report goes through the same door')
  assert.equal(abroad.includes("await addDoc(collection(db, 'tickets')"), false)

  const rateReport = read('../src/components/RateReport.jsx')
  assert.ok(rateReport.includes("setState('failed')"), 'a rejection is a failure state')
  assert.ok(rateReport.includes('report-failed-alert'), 'with a sentence the reader can see')
})
