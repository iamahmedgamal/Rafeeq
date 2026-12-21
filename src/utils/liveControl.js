import { hasArabicIndicDigits, isValidHttpsUrl, isValidIsoDate } from './dataValidation.js'

export const LIVE_CARD_IDS = ['community','services','transit','vault','worship','bills','schools','abroad','emergency','goals','products','cards','expenses']
export const LIVE_SECTION_IDS = [...LIVE_CARD_IDS, 'inbox', 'profile', 'suggest', 'ask']
export const LIVE_STATES = ['active', 'maintenance', 'hidden']
const text = (value, limit) => typeof value === 'string' ? value.trim().slice(0,limit) : ''
const isDate = isValidIsoDate
const STAFF_EMAIL = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })

// A section label is our own copy and needs no authority. A maintenance message or a description that carries a
// figure, a date or a claim about the world does, and the source is the reviewer's answer to "how do you know".
const LIVE_FACTUAL = /\d|حكوم|وزار|جهة رسمية|قانون|رسمي|بموجب|يجب|ممنوع|مسموح|جنيه|%/
const FIELDS = ['title', 'titleEn', 'description', 'descriptionEn', 'maintenance', 'maintenanceEn']
// Ahmed 2026-12-17: one calm name per family. A dashboard title saved before the
// unification must not resurrect a retired label on the home cards.
export const BANNED_LABELS = ['بدّل منتجك', 'دليل المنتجات والمقاطعة', 'مقاطعة المنتجات', 'دليل المنتجات والبدائل', 'ورقك ومصالحك', 'ورقك والمصالح']
export const isBannedLabel = value => typeof value === 'string' && BANNED_LABELS.includes(value.trim())
const label = (value, limit) => { const v = text(value, limit); return isBannedLabel(v) ? '' : v }
export const liveNeedsSource = row => FIELDS.some(key => typeof row?.[key] === 'string' && LIVE_FACTUAL.test(row[key]))

// Who last reviewed these labels and when, taken from the session rather than typed.
export function stampLiveReview(value, { email = '', at = today() } = {}) {
  return { ...value, reviewedAt: at, reviewedBy: email }
}

// A label that carries a figure or a claim needs a source unless it is exactly what is already published: an older
// config is not retroactively blocked, and the moment someone rewrites that sentence the source becomes required.
export function liveSourceIssues(draft, baseline) {
  const rows = Array.isArray(draft?.cards) ? draft.cards : []
  const before = new Map((Array.isArray(baseline?.cards) ? baseline.cards : []).map(row => [row.id, row]))
  // Only the words that carry the figure or the claim decide whether a source is due: renaming a section must not
  // reopen the question about a sentence nobody touched.
  const factualText = row => FIELDS.map(key => text(row?.[key], 400)).filter(value => LIVE_FACTUAL.test(value)).join(' · ')
  return rows.filter(row => liveNeedsSource(row) && !isValidHttpsUrl(row.source) && factualText(row) !== factualText(before.get(row.id))).map(row => row.id)
}
// A section the owner cancelled is not a card to hide, it is a card that must not travel (owner, 21 Dec 2026, from
// Muse's review of the live screen: cancelled sections were still on it). The app reads the published document itself,
// so anything left in it is on the phone whatever the dashboard draws. `disabledTabs` is the owner's own list of
// cancelled tabs, and this is the one place that turns it into "not sent".
export function liveCardsWithoutDisabled(cards, disabledTabs) {
  const off = new Set(Array.isArray(disabledTabs) ? disabledTabs : [])
  return (Array.isArray(cards) ? cards : []).filter(row => row && !off.has(row.id))
}

export function liveConfiguration(raw) {
  if (raw?.schemaVersion !== 1) return null
  const cards = []
  const used = new Set()
  for (const row of Array.isArray(raw.cards) ? raw.cards : []) {
    if (!LIVE_SECTION_IDS.includes(row?.id) || used.has(row.id)) continue
    used.add(row.id)
    const state = LIVE_STATES.includes(row.state) ? row.state : undefined
    cards.push({
      id:row.id, hidden:row.hidden===true && !['emergency','services','worship'].includes(row.id),
      ...(state ? { state, maintenance:text(row.maintenance,180), maintenanceEn:text(row.maintenanceEn,180) } : {}),
      title:label(row.title,65), titleEn:label(row.titleEn,65),
      description:text(row.description,140), descriptionEn:text(row.descriptionEn,140),
      ...(isValidHttpsUrl(row.source) ? { source: row.source } : {})
    })
  }
  const banner = {
    showOnSite:raw.banner?.showOnSite===true,
    text:text(raw.banner?.text,180), textEn:text(raw.banner?.textEn,180),
    target:LIVE_CARD_IDS.includes(raw.banner?.target) && !cards.some(card=>card.id===raw.banner.target&&(card.state ? card.state==='hidden' : card.hidden)) ? raw.banner.target : ''
  }
  const strings=[...cards.flatMap(card=>[card.title,card.titleEn,card.description,card.descriptionEn,card.maintenance,card.maintenanceEn]),banner.text,banner.textEn]
  if(strings.some(hasArabicIndicDigits))return null
  // Provenance rides on the config as a whole, and only when it is real: a typed email of the wrong shape or a date
  // in the future is dropped rather than published as a review.
  return {
    schemaVersion:1, cards, banner,
    ...(isDate(raw.reviewedAt) && raw.reviewedAt <= today() ? { reviewedAt: raw.reviewedAt } : {}),
    ...(typeof raw.reviewedBy === 'string' && STAFF_EMAIL.test(raw.reviewedBy) ? { reviewedBy: raw.reviewedBy } : {})
  }
}

export function applyLiveCards(cards, config, lang) {
  // The dashboard order is the home order: cards the published config names come first in its order,
  // and any card it does not name keeps the app's own order after them. Hidden cards stay hidden.
  const overrides=new Map((config?.cards||[]).map(item=>[item.id,item]))
  const byId=new Map(cards.map(card=>[card.id,card]))
  const ordered=[...(config?.cards||[]).map(item=>byId.get(item.id)).filter(Boolean),
    ...cards.filter(card=>!overrides.has(card.id))]
  const result=[]
  for(const card of ordered){
    const override=overrides.get(card.id)
    if(!override){result.push(card);continue}
    if(override.state ? override.state!=='hidden' : !override.hidden) result.push({...card,liveTitle:lang==='en'?override.titleEn:override.title, liveDescription:lang==='en'?override.descriptionEn:override.description})
  }
  return result
}

// Legacy hidden flags only hid a home card. Section-wide state is explicit.
export function liveSection(config, id, lang = 'ar') {
  const row = config?.cards?.find(item => item.id === id)
  const state = LIVE_STATES.includes(row?.state) ? row.state : 'active'
  return {
    state,
    title:lang === 'en' ? row?.titleEn : row?.title,
    message:lang === 'en' ? row?.maintenanceEn : row?.maintenance
  }
}
