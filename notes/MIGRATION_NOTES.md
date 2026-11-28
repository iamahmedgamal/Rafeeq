# Cloudflare Pages migration — repo changes (branch suggestion: cloudflare-pages)

## New files
- functions/api/[[path]].js — Pages Functions catch-all. Adapts every existing
  Vercel (req,res) handler in api/*.js to the Workers fetch contract. Handler code
  is NOT modified. Routing: /api/<name> -> api/<name>.js default export.
- public/_redirects — replaces the vercel.json rewrites/redirects
  (/version.json, /privacy, /delete-account, SPA fallback). Vite copies it to dist/.
- notes/cron-worker.js — paste into a standalone Worker; replaces the 2 Vercel crons.

## Modified files (both platforms keep working; verified by the repo gate)
- server/_firebaseAdmin.js — JWT signing moved from node:crypto.sign to Web Crypto
  (works on Node 18+ and Workers). No behavior change on Vercel.
- server/_publicPage.js — node:http/https/dns reader kept for Node, added a Workers
  fetch path (DoH public-IP validation, manual redirects, same size/type limits).
  NOTE: Workers cannot pin connections to the resolved IP, so the SSRF guard is
  validate-then-fetch instead of pinned-connect. Acceptable for the radar/source
  health tooling; flag if you disagree.
- server/_cors.js — added https://rafeeq-eg.pages.dev and preview subdomains
  (*.rafeeq-eg.pages.dev) to allowed origins.

## Pages project settings (dashboard)
- Build command: npm run lint && npm test && npm run build
- Build output: dist
- Root directory: (leave empty)
- Compatibility flags (Production + Preview): nodejs_compat
- Environment variable: NODE_VERSION = 20
- Variables/secrets to recreate (Production + Preview): CRON_SECRET,
  EXCHANGERATE_API_KEY, FIREBASE_PROJECT_ID, FIREBASE_SERVICE_ACCOUNT,
  FIREBASE_WEB_API_KEY, GEMINI_API_KEY, GENEH_API_KEY, RAFEEQ_DAILY_GOLD_ENABLED
  Values live in the Vercel project env (Instinct will copy them across).

## Known limits to watch after cutover
- Workers free CPU: 10 ms per request (waiting on Firestore/Gemini does not count).
  Heavy handlers (community, account export) should be watched in the first days.
- 100,000 function requests/day on free; static asset requests are free/unlimited.
- nodejs_compat covers node:crypto (hash/hmac/randomInt) used by handlers.
