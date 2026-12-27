import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

// Execute the actual event handlers without React, production auth or a network.
const source = readFileSync(new URL('../src/components/AiAssistant.jsx', import.meta.url), 'utf8')
const handlers = source.slice(source.indexOf('  const startNew ='), source.indexOf('  const [reportIdx'))
function fixture(user, result, failStorage = false) {
  const state = { busy: true, deleted: false, calls: 0, aborted: false }
  const noop = () => {}
  const env = {
    AbortSignal, CLIENT_TIMEOUT_MS: 25000, busy: false, deleting: false, auth: { currentUser: user }, confirm: () => true, isEn: true,
    apiUrl: x => x, fetch: async () => { state.calls++; return { ok: true, json: async () => result } },
    STORE_KEY: 'fixture', localStorage: {
      removeItem() { if (failStorage) throw Error('blocked'); state.deleted = true },
      getItem: () => state.deleted ? null : '[]'
    },
    runRef: { current: 3 }, abortRef: { current: { abort() { state.aborted = true } } },
    newId: () => 'new', welcome: {}, setTimeout: noop, setChatId: noop, setMessages: noop,
    setUnsaved: noop, setChats: noop, setView: noop, setBusy: x => { state.busy = x },
    setNotice: x => { state.notice = x }, setDeleting: x => { state.deleting = x }
  }
  return { state, env, ...runInNewContext(handlers + '\n;({clearHistory,startNew,openChat})', env) }
}
const signedIn = { getIdToken: async () => 'fixture' }
test('new and saved chat both release the sender and invalidate the old reply', () => {
  for (const name of ['startNew', 'openChat']) {
    const f = fixture(null)
    f[name]({id:'saved',messages:[]})
    assert.equal(f.state.busy, false)
    assert.equal(f.state.aborted, true)
    assert.equal(f.env.runRef.current, 4)
  }
})
test('failed credentials never take the guest deletion path', async () => {
  for (const getIdToken of [async () => '', async () => { throw Error('offline') }]) {
    const f = fixture({ getIdToken })
    await f.clearHistory()
    assert.equal(f.state.deleted, false)
    assert.equal(f.state.calls, 0)
    assert.equal(f.state.deleting, false)
  }
})
test('partial, failed and ambiguous acknowledgements keep the retry path', async () => {
  for (const result of [{ok:true,hasMore:true}, {ok:true}, {ok:false,hasMore:false}, null]) {
    const f = fixture(signedIn, result)
    await f.clearHistory()
    assert.equal(f.state.deleted, false)
    assert.equal(f.state.calls, 1)
    assert.match(f.state.notice, /incomplete|Could not/)
  }
})
test('account switch during token refresh cancels deletion', async () => {
  const f = fixture(signedIn, {ok:true,hasMore:false})
  const pending = f.clearHistory()
  f.env.auth.currentUser = null
  await pending
  assert.equal(f.state.calls, 0)
  assert.equal(f.state.deleted, false)
})
test('guest and confirmed final page clear locally, storage errors remain visible', async () => {
  for (const user of [null,signedIn]) {
    const f = fixture(user, {ok:true,hasMore:false})
    await f.clearHistory()
    assert.equal(f.state.calls, user ? 1 : 0)
    assert.equal(f.state.deleted, true)
    assert.match(f.state.notice, /deleted/)
  }
  const blocked = fixture(null, null, true)
  await blocked.clearHistory()
  assert.match(blocked.state.notice, /Could not/)
})

test('saving detects quota errors and silent failures before retrying locally', () => {
  let value = null
  const storage = { getItem: () => value, setItem() { throw Error('quota') } }
  const code = source.slice(source.indexOf('const saveChats ='), source.indexOf('// Turns the last turns'))
  const save = runInNewContext(code+'\n;saveChats', {localStorage:storage,STORE_KEY:'fixture',MAX_LOCAL_CHATS:2})
  const chats = [{id:1},{id:2},{id:3}]
  assert.equal(save(chats),false)
  storage.setItem = () => {}
  assert.equal(save(chats),false)
  storage.setItem = (_,next) => { value = next }
  assert.equal(save(chats),true)
  assert.deepEqual(JSON.parse(value),chats.slice(0,2))
})

test('website keeps an accessible menu and does not consume a download before auth', () => {
  const page = readFileSync(new URL('../src/site/SiteLanding.jsx', import.meta.url),'utf8')
  const log = page.slice(page.indexOf('export function logDownloadClick'))
  assert.ok(log.indexOf('if (!uid) return') >= 0 && log.indexOf('if (!uid) return') < log.indexOf('if (!downloadOnce('))
  assert.match(page,/aria-label=\{tx\('القائمة', 'Menu'\)\} ref=\{menuButton\}/)
  assert.ok(page.includes('aria-expanded={faq.includes(q)}'))
  assert.ok(page.includes('className="rs-gallery" tabIndex={0}'))
})
