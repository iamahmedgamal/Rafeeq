import { fromFsDoc } from './_firebaseAdmin.js'
import { summarizeAiWindow } from '../src/admin/aiUsageMetrics.js'

// How many of the last seven days of AI usage rows one call is allowed to read. This was 2000, and it was the third
// biggest line in the daily read bill: every dashboard open that showed the assistant card paid for up to 2000
// documents. The card reports medians and a fallback share, which 400 recent rows describe as well as 2000 for the
// question it answers ("is the assistant healthy today"), and when the sample does not cover the window the answer
// already says `partial: true` and the screen prints the cap it used.
export const AI_STATS_SAMPLE_LIMIT = 400
// The current server writer stores ts as an ISO string. Never turn a failed query into []/zero.
export async function readAiUsageStats(base, headers, now = Date.now(), fetcher = fetch) {
  const lower = new Date(now - 7 * 864e5).toISOString(), upper = new Date(now).toISOString()
  const response = await fetcher(`${base}:runQuery`, { method: 'POST', headers,
    body: JSON.stringify({ structuredQuery: {
      from: [{ collectionId: 'aiUsageLogs' }],
      where: { compositeFilter: { op: 'AND', filters: [
        { fieldFilter: { field: { fieldPath: 'ts' }, op: 'GREATER_THAN_OR_EQUAL', value: { stringValue: lower } } },
        { fieldFilter: { field: { fieldPath: 'ts' }, op: 'LESS_THAN_OR_EQUAL', value: { stringValue: upper } } }
      ] } }, orderBy: [{ field: { fieldPath: 'ts' }, direction: 'DESCENDING' }], limit: AI_STATS_SAMPLE_LIMIT
    } })
  })
  if (!response.ok) throw new Error(`AI statistics source ${response.status}`)
  const payload = await response.json()
  if (!Array.isArray(payload) || payload.some(row => !row || row.error || row.document && (!row.document.fields || typeof row.document.fields !== 'object'))) throw new Error('Invalid AI statistics response')
  const rows = payload.filter(row => row.document).map(row => fromFsDoc(row.document))
  return { ...summarizeAiWindow(rows, now), source: 'server-iso-logs', sampleLimit: AI_STATS_SAMPLE_LIMIT, scanned: rows.length, partial: rows.length >= AI_STATS_SAMPLE_LIMIT }
}
