export const LIVE_CARD_IDS = ['community','services','transit','family','vault','worship','bills','schools','abroad','emergency','goals','products','cards','expenses']
export const LIVE_SECTION_IDS = [...LIVE_CARD_IDS, 'inbox', 'profile', 'suggest', 'ask']
export const LIVE_STATES = ['active', 'maintenance', 'hidden']
const text = (value, limit) => typeof value === 'string' ? value.trim().slice(0,limit) : ''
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
      title:text(row.title,65), titleEn:text(row.titleEn,65),
      description:text(row.description,140), descriptionEn:text(row.descriptionEn,140)
    })
  }
  const banner = {
    showOnSite:raw.banner?.showOnSite===true,
    text:text(raw.banner?.text,180), textEn:text(raw.banner?.textEn,180),
    target:LIVE_CARD_IDS.includes(raw.banner?.target) && !cards.some(card=>card.id===raw.banner.target&&(card.state ? card.state==='hidden' : card.hidden)) ? raw.banner.target : ''
  }
  return { schemaVersion:1, cards, banner }
}

export function applyLiveCards(cards, config, lang) {
  const map=new Map(cards.map(card=>[card.id,card]))
  const result=[]
  for(const override of config?.cards||[]){
    const base=map.get(override.id)
    if(!base)continue
    map.delete(override.id)
    if(override.state ? override.state!=='hidden' : !override.hidden) result.push({...base,liveTitle:lang==='en'?override.titleEn:override.title, liveDescription:lang==='en'?override.descriptionEn:override.description})
  }
  return [...result,...map.values()]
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
