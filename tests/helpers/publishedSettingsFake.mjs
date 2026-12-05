import { generateKeyPairSync } from 'node:crypto'
import { fromFsDoc } from '../../server/_firebaseAdmin.js'

// One fake for every published-settings test. A second fake is how the per-kind file broke: it
// decoded the commit from the call record instead of the call's body, and six kinds failed with
// "Cannot read properties of undefined (reading '0')" while the handler was fine.
// install() records every request and hands back the parsed commit body, so no test decodes it itself.
export const OWNER = { users: [{ email: 'iamahmedgamal.ag@gmail.com', emailVerified: true }] }
export const ROOT = 'projects/rafeeq-22196/databases/(default)/documents'

const pem = () => generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs8', format: 'pem' })

export function serviceAccount(name) {
  process.env.FIREBASE_WEB_API_KEY = 'test-key'
  process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify({
    project_id: 'rafeeq-22196',
    client_email: `probe-${name}@rafeeq-22196.iam.gserviceaccount.com`,
    private_key: pem()
  })
}

export function install({ current = null, token = 'ya29.test', commitOk = true } = {}) {
  const calls = []
  globalThis.fetch = async (url, opts) => {
    const href = String(url)
    let body = null
    if (opts?.body) { try { body = JSON.parse(opts.body) } catch { body = String(opts.body) } }
    calls.push({ href, body })
    if (href.includes('identitytoolkit')) return { ok: true, json: async () => OWNER }
    if (href.includes('oauth2.googleapis.com')) return token ? { ok: true, json: async () => ({ access_token: token }) } : { ok: true, json: async () => ({ error: 'invalid_grant' }) }
    if (href.endsWith(':commit')) return commitOk ? { ok: true, status: 200, json: async () => ({}) } : { ok: false, status: 409, json: async () => ({}) }
    if (current) return { ok: true, status: 200, json: async () => current }
    return { ok: false, status: 404, json: async () => ({}) }
  }
  const commitCall = () => calls.find(c => c.href.endsWith(':commit'))
  return {
    calls,
    commitCall,
    commit: () => commitCall()?.body || null,
    settingsDoc: () => {
      const body = commitCall()?.body
      return body ? fromFsDoc({ fields: body.writes[0].update.fields }) : null
    }
  }
}

export function respond() {
  const res = { code: 0, status(c) { this.code = c; return this }, json(b) { res.out = { code: this.code, body: b }; return this } }
  return res
}
