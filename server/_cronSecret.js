// The cron endpoints answer to a bearer secret and to nothing else, so the comparison is the whole guard. One
// definition, constant-time, because a string comparison leaks how much of a guess matched through its timing and
// four endpoints had their own copy of it (24 Dec 2026).
//
// The reason names the state of the server's own configuration, never the secret: a missing secret, a secret below
// the floor and a wrong secret used to answer the same 401, which made a misconfiguration indistinguishable from an
// attack in the log.
import { timingSafeEqual } from 'node:crypto'

export const MIN_CRON_SECRET_LENGTH = 24

export function secretMatchReason(header, secret) {
  if (!secret || typeof secret !== 'string') return 'secret_missing'
  if (secret.length < MIN_CRON_SECRET_LENGTH) return 'secret_short'
  const given = typeof header === 'string' && header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!given) return 'header_missing'
  const a = Buffer.from(given), b = Buffer.from(secret)
  if (a.length !== b.length) return 'mismatch'
  return timingSafeEqual(a, b) ? 'ok' : 'mismatch'
}

export function secretMatches(header, secret) {
  return secretMatchReason(header, secret) === 'ok'
}
