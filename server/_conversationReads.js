import { fromFsDoc } from './_firebaseAdmin.js'

// A failed or malformed read must not become a confirmed empty history.
export async function readConversationQuery(base, headers, structuredQuery, fetcher = globalThis.fetch) {
  const response = await fetcher(`${base}:runQuery`, { method: 'POST', headers, body: JSON.stringify({ structuredQuery }) })
  if (!response.ok) throw new Error(`Conversation source unavailable (${response.status})`)
  const payload = await response.json()
  if (!Array.isArray(payload)) throw new Error('Invalid conversation query response')
  const result = []
  for (const row of payload) {
    if (!row || typeof row !== 'object' || row.error) throw new Error('Invalid conversation query row')
    if (!row.document) {
      if (typeof row.readTime === 'string') continue
      throw new Error('Invalid conversation query row')
    }
    const document = row.document
    if (typeof document.name !== 'string' || !document.name || !document.fields || typeof document.fields !== 'object' || Array.isArray(document.fields)) throw new Error('Invalid conversation document')
    result.push({ docId: document.name.split('/').pop(), ...fromFsDoc(document) })
  }
  return result
}
