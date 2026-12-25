// Cloudflare Pages Functions entry point for all /api/* routes.
// Adapts the existing Vercel-style (req, res) handlers to the Pages Functions
// (context.request -> Response) contract so the tested handler code runs unchanged.
//
// Routing: /api/<name>[/...] -> api/<name>.js default export, same as Vercel.
// Build notes for the repo:
//   - This directory (functions/) must sit at the repository root.
//   - Pages project settings: build command `npm run lint && npm test && npm run build`,
//     output directory `dist`, compatibility flag `nodejs_compat` (for node:crypto in
//     some handlers), NODE_VERSION 20.
//   - Environment variables to recreate in the Pages project (Production + Preview):
//     CRON_SECRET, EXCHANGERATE_API_KEY, FIREBASE_PROJECT_ID, FIREBASE_SERVICE_ACCOUNT,
//     FIREBASE_WEB_API_KEY, GEMINI_API_KEY, GENEH_API_KEY, RAFEEQ_DAILY_GOLD_ENABLED.

import accountHandler from '../../api/account.js'
import aiHandler from '../../api/ai.js'
import automationHandler from '../../api/automation.js'
import communityHandler from '../../api/community.js'
import familyHandler from '../../api/family.js'
import healthHandler from '../../api/health.js'
import ipHandler from '../../api/ip.js'
import notifyHandler from '../../api/notify.js'
import promoHandler from '../../api/promo.js'
import radarHandler from '../../api/radar.js'
import syncSchoolsHandler from '../../api/sync-schools.js'
import transitHandler from '../../api/transit.js'

const ROUTES = {
  account: accountHandler,
  ai: aiHandler,
  automation: automationHandler,
  community: communityHandler,
  family: familyHandler,
  health: healthHandler,
  ip: ipHandler,
  notify: notifyHandler,
  promo: promoHandler,
  radar: radarHandler,
  // /api/suggestions is the path the first shipped client calls; the actions live on the shared account function
  // (api/account.js), because the Hobby plan allows twelve function files and this is not a thirteenth.
  suggestions: accountHandler,
  'sync-schools': syncSchoolsHandler,
  transit: transitHandler
}

// Handlers read configuration from process.env (Node convention). Bridge the Pages
// env bindings into process.env so the same code path works on both platforms.
function bridgeEnv(env) {
  if (typeof process === 'undefined') {
    globalThis.process = { env: {}, versions: {} }
  }
  if (!process.env) process.env = {}
  for (const [key, value] of Object.entries(env || {})) {
    if (typeof value === 'string') process.env[key] = value
  }
}

function buildQuery(url) {
  const query = {}
  for (const [key, value] of url.searchParams) {
    if (key in query) {
      query[key] = Array.isArray(query[key]) ? [...query[key], value] : [query[key], value]
    } else {
      query[key] = value
    }
  }
  return query
}

export const MAX_BODY_CHARS = 1_000_000
const payloadTooLarge = () => Object.assign(new Error('Payload too large'), { status: 413 })

async function readCappedText(request) {
  if (!request.body || typeof request.body.getReader !== 'function') return await request.text()
  const reader = request.body.getReader()
  const chunks = []
  let bytes = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    bytes += value.byteLength
    if (bytes > MAX_BODY_CHARS) {
      try { await reader.cancel() } catch {}
      throw payloadTooLarge()
    }
    chunks.push(value)
  }
  const all = new Uint8Array(bytes)
  let at = 0
  for (const chunk of chunks) { all.set(chunk, at); at += chunk.byteLength }
  return new TextDecoder().decode(all)
}

export async function buildReq(request, url) {
  const headers = {}
  request.headers.forEach((value, key) => { headers[key.toLowerCase()] = value })
  // On Cloudflare the edge sets cf-connecting-ip and nothing else: every x-forwarded-for / x-real-ip /
  // x-vercel-forwarded-for that arrives came from the caller, so a client could send a fresh value per request and
  // step around any per-IP rate limit, or make /api/ip report an address it does not have. The edge's value is the
  // only one forwarded. On Vercel those headers are written by the platform itself, so they are left as they are.
  if (request.cf) {
    const edgeIp = request.headers.get('cf-connecting-ip') || ''
    delete headers['x-vercel-forwarded-for']
    delete headers['x-real-ip']
    // The same rule for the headers a client can also send: /api/ip reads the Vercel geo headers, and a forged
    // true-client-ip or x-forwarded-host would be believed by any handler that trusts a host or a country.
    delete headers['x-vercel-ip-country']
    delete headers['x-vercel-ip-country-region']
    delete headers['x-vercel-ip-city']
    delete headers['x-vercel-ip-timezone']
    delete headers['true-client-ip']
    delete headers['x-forwarded-host']
    if (edgeIp) {
      headers['x-forwarded-for'] = edgeIp
      headers['x-real-ip'] = edgeIp
    } else {
      delete headers['x-forwarded-for']
    }
  }
  // Off Cloudflare there is no edge address to trust, so a cf-connecting-ip the caller wrote is dropped here as well
  // as ignored by the handlers: two places, one rule.
  if (!request.cf) delete headers['cf-connecting-ip']
  let body
  if (!['GET', 'HEAD'].includes(request.method)) {
    // A declared length is refused before the body is read. Reading first and checking after would allocate the
    // very memory the cap exists to protect; the length check after the read stays as the backstop for a request
    // that declares no content-length.
    if (Number(headers['content-length'] || 0) > MAX_BODY_CHARS) throw payloadTooLarge()
    // A chunked upload declares no length, so the cap is enforced while reading: the stream stops at the limit
    // instead of buffering a multi-megabyte body first and checking after it is already in the isolate.
    const text = await readCappedText(request)
    if (text) {
      const type = headers['content-type'] || ''
      if (text.length > MAX_BODY_CHARS) throw payloadTooLarge()
      try { body = type.includes('application/json') ? JSON.parse(text) : text }
      catch { throw Object.assign(new Error('Invalid JSON'), { status: 400 }) }
    }
  }
  return {
    method: request.method,
    url: url.pathname + url.search,
    headers,
    query: buildQuery(url),
    body,
    // Cloudflare geo/metadata object (undefined on Vercel, which keeps the
    // Vercel header path below authoritative there).
    cf: request.cf || undefined,
    socket: undefined,
    on() {},
    end() {}
  }
}

function buildRes() {
  const headers = new Headers()
  const res = {
    statusCode: 200,
    headers: {},
    on() {},
    resume() {},
    destroy() {},
    setHeader(key, value) {
      // A Set-Cookie array is several cookies; String(value) would join them into one broken header.
      if (Array.isArray(value)) {
        headers.delete(key)
        for (const one of value) headers.append(key, String(one))
      } else headers.set(key, String(value))
      res.headers[key.toLowerCase()] = value
      return res
    },
    status(code) {
      res.statusCode = code
      return res
    },
    json(payload) {
      if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json; charset=utf-8')
      res._body = JSON.stringify(payload)
      return res
    },
    send(payload) {
      if (typeof payload !== 'string' && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json; charset=utf-8')
      res._body = typeof payload === 'string' ? payload : JSON.stringify(payload)
      return res
    },
    end(payload) {
      if (payload !== undefined) res._body = payload
      return res
    },
    redirect(codeOrTarget, maybeTarget) {
      const code = typeof codeOrTarget === 'number' ? codeOrTarget : 302
      const target = typeof codeOrTarget === 'number' ? maybeTarget : codeOrTarget
      res.statusCode = code
      headers.set('Location', target)
      return res
    },
    toResponse() {
      try {
        return new Response(res._body ?? null, { status: res.statusCode, headers })
      } catch (error) {
        console.error('api response build failed', res.statusCode, error)
        return new Response(JSON.stringify({ error: 'Internal error' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json; charset=utf-8' }
        })
      }
    }
  }
  return res
}

export async function onRequest(context) {
  bridgeEnv(context.env)
  const url = new URL(context.request.url)
  const name = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean)[0] || ''
  // A plain object lookup answers /api/constructor and /api/toString with Object's own methods, which run as a
  // handler and return an empty 200 (or throw). Only a key this file declares is a route.
  const handler = Object.hasOwn(ROUTES, name) ? ROUTES[name] : undefined
  if (!handler) {
    return new Response(JSON.stringify({ error: 'Not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    })
  }
  let req
  try {
    req = await buildReq(context.request, url)
  } catch (error) {
    // Only the two guards above speak for the client. Anything else is ours: it answers 500 with a generic body
    // and is logged, because calling a broken request stream "Invalid JSON" tells the client a lie.
    const status = error.status || 500
    if (status >= 500) {
      console.error('api request build failed', name, error)
      return new Response(JSON.stringify({ error: 'Internal error' }), {
        status,
        headers: { 'Content-Type': 'application/json; charset=utf-8' }
      })
    }
    return new Response(JSON.stringify({ error: error.message }), {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    })
  }
  const res = buildRes()
  try {
    if(name==='transit') {
      const {trainCrowdGate}=await import('../../server/_trainCrowdGate.js')
      await handler(req,res,{trainCrowdGate:trainCrowdGate(context.env?.TRAIN_CROWD_GATE),trainCrowdEnv:context.env})
    } else await handler(req, res)
  } catch (error) {
    if (!res._body) {
      res.status(500).json({ error: 'Internal error' })
    }
    console.error('api handler failed', name, error)
  }
  return res.toResponse()
}
