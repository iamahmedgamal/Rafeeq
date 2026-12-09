import { createServer } from 'vite'
import http from 'node:http'
const PORT = 8793
const vite = await createServer({ server: { port: PORT, host: '127.0.0.1', strictPort: true }, logLevel: 'error' })
await vite.listen()
http.createServer(async (req, res) => {
  if (!req.url.startsWith('/qfa/')) { res.statusCode = 404; res.end('no'); return }
  try {
    const up = await fetch('https://files.quran.app' + req.url.slice(4), { headers: req.headers.range ? { Range: req.headers.range } : {} })
    res.statusCode = up.status
    for (const h of ['content-type', 'content-range', 'content-length']) { const v = up.headers.get(h); if (v) res.setHeader(h, v) }
    res.end(Buffer.from(await up.arrayBuffer()))
  } catch (e) { res.statusCode = 502; res.end(String(e)) }
}).listen(PORT + 1, '127.0.0.1', () => console.log('READY'))
