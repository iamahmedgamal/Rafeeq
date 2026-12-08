import { normalizeUsername } from './communityProfile.js'

export const ADMIN_USERNAME_MAX_LENGTH = 64
export const isStoredUsername = value => typeof value === 'string' && /^[a-z0-9_]{1,64}$/.test(value)

export function adminUsername(raw) {
  if (typeof raw !== 'string') return null
  const value = raw.trim().toLowerCase()
  return isStoredUsername(value) ? value : null
}

export function profileUsername(requested, current, minLength = 5) {
  const value = requested === undefined ? current : String(requested ?? '').trim().toLowerCase()
  if (isStoredUsername(current) && value === current) return { ok: true, username: current, retained: true }
  const username = normalizeUsername(value)
  return { ok: value.length <= 20 && username.length >= minLength, username, retained: false }
}

// Preserve the entire token. Longer invalid tokens must never notify or open a valid prefix account.
export function usernameMentions(text = '') {
  const value = String(text || ''), pattern = /(^|[^a-z0-9_@])@([a-z0-9_]{1,64})(?![a-z0-9_])/gi
  const parts = [], matches = []
  let end = 0, match
  while ((match = pattern.exec(value))) {
    const start = match.index + match[1].length
    if (start > end) parts.push({ text: value.slice(end, start) })
    const handle = match[2].toLowerCase(), shown = '@' + match[2]
    parts.push({ text: shown, handle }); matches.push(handle)
    end = start + shown.length
  }
  if (end < value.length) parts.push({ text: value.slice(end) })
  return { parts, handles: [...new Set(matches)].slice(0, 5) }
}

export const RESERVED_USERNAMES = [
  'rafeeq','rafeeqapp','rafeeq_app','rafeeqeg','rafeeq_eg','app_rafeeq','rafeeq_official','rafeeq_team','rafeeq_support',
  'admin','administrator','administration','admins','superadmin','super_admin','root','system','sysadmin','owner','founder','ceo',
  'support','support_team','support_admin','help','helpdesk','help_desk','customer_support','service','staff','staff_team','team',
  'mod','mods','moderator','moderation','official','official_team','verified','verification','security','safety','trust','abuse',
  'contact','info','mail','email','notifications','notification','noreply','no_reply','bot','api','app','www','web','website',
  'login','logout','signup','register','account','accounts','profile','settings','billing','payment','payments','refund','refunds',
  'free','pro','vip','premium','gold','platinum','diamond','legend','champion','king','queen','elite','top','best','one',
  'qwerty','asdfgh','zxcvbn','abcdef','abc123','123abc',
  // Religious names and institutions (exact match only; common personal names are never reserved)
  'allah','quran','alquran','azhar','alazhar','al_azhar','dar_alifta','daralifta','dar_al_ifta','mufti',
  // Government and public bodies people could impersonate (exact match only)
  'egypt','masr','egypt_gov','egypt_government','government','gov','ministry','moi','police','passports','civil_registry','cairo_governorate'
]
const fixedReserved = new Set(RESERVED_USERNAMES)
// Look-alike digits used to spoof role names, e.g. adm1n, supp0rt, r4feeq. Used only for the role-name prefix check.
const spoofNormalized = name => name.replace(/_/g, '').replace(/0/g, 'o').replace(/[1!]/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't')
export function isReservedUsername(value, configured = []) {
  const name = String(value || '').toLowerCase()
  if (fixedReserved.has(name) || configured.some(item => String(item).trim().toLowerCase() === name)) return true
  if (/^_*(?:rafeeq|admin|superadmin|support|official|moderator)[a-z0-9_]*$/.test(name)) return true
  if (/^(?:rafeeq|administrator|admin|support|official|moderator)[a-z]*$/.test(spoofNormalized(name))) return true
  if (/^([a-z0-9_])\1{2,}$/.test(name)) return true
  return name.length >= 3 && ['0123456789','1234567890','9876543210','abcdefghijklmnopqrstuvwxyz'].some(sequence => sequence.startsWith(name))
}
