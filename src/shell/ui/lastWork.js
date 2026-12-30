// When an app's code last moved, from its own public repository. It is the one live fact an app without a server has.
// GitHub allows 60 of these an hour for one address, so an answer is kept for half an hour.
const KEEP = 30 * 60000

export async function lastWork(repo, { fetcher = (...args) => fetch(...args), now = Date.now() } = {}) {
  const key = `rfq_last_work:${repo}`
  try {
    const kept = JSON.parse(sessionStorage.getItem(key))
    if (kept && now - kept.read < KEEP) return kept.at
  } catch { /* nothing kept */ }
  const response = await fetcher(`https://api.github.com/repos/${repo}/commits?per_page=1`)
  if (!response.ok) throw new Error(`github ${response.status}`)
  const at = Date.parse((await response.json())?.[0]?.commit?.committer?.date)
  if (!Number.isFinite(at)) throw new Error('github answered without a date')
  try { sessionStorage.setItem(key, JSON.stringify({ at, read: now })) } catch { /* asked again next time */ }
  return at
}
