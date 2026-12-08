// Who may be the source of a price. A price is set by its operator or by a government, so those two are the only
// source kinds: a press report is official for nothing, and an aggregator that resells other operators' seats is not
// the operator. One row per party, one domain per party, and the intercity rows here are the same rows the automation
// portal list shows for buses - one list, not two.
// Known gap, and it is a gap in this registry, not in the data. These rows keep the fare they already publish, but no
// new fare can be entered for them until the operator's own domain is established from an official source:
//   ic_eastdelta_portsaid, ic_eastdelta_suez, ic_eastdelta_sinai, ic_eastdelta_dahab - cite only
//     shaffl.com/ar/guides/east-delta-bus, which is a booking marketplace, not East Delta.
//   ic_eastdelta_ism, ic_westdelta_siwa, ic_westdelta_alex, ic_westdelta_mansoura, ic_upperegypt_minya,
//     ic_upperegypt_qena, ic_upperegypt_fayoum - cite no URL at all.
// Super Jet's booking flow sits on superjet.transport-ticket.com, which is its vendor; only superjet.com.eg counts.
// Nothing is guessed into this list: a domain arrives here from the operator's own site, or it does not arrive.
export const OFFICIAL_OPERATORS = [
  { id: 'gobus', label: 'جو باص (Go Bus)', aliases: ['جو باص', 'go bus', 'gobus'], domain: 'go-bus.com' },
  { id: 'bluebus', label: 'بلو باص (Blue Bus)', aliases: ['بلو باص', 'blue bus', 'bluebus'], domain: 'bluebus.com.eg' },
  { id: 'whitebus', label: 'وايت باص (White Bus)', aliases: ['وايت باص', 'white bus', 'whitebus'], domain: 'whitebusegypt.com' },
  { id: 'superjet', label: 'سوبر جيت (Super Jet)', aliases: ['سوبر جيت', 'super jet', 'superjet'], domain: 'superjet.com.eg' },
  { id: 'goldenhourse', label: 'الحصان الذهبي (Golden Horse)', aliases: ['الحصان الذهبي', 'golden horse', 'goldenhourse'], domain: 'goldenhorse-eg.com' }
]

export const hostOf = url => { try { return new URL(String(url)).hostname.replace(/^www\./, '').toLowerCase() } catch { return '' } }
const normalize = value => String(value ?? '').toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[()[\]،,]/g, ' ').replace(/\s+/g, ' ').trim()

// The operator a record names, or null when the company is not one this list can vouch for. A company nobody can
// place is not a licence to accept any host: the fare stays unpublished until the operator is on the list.
export const operatorOf = company => {
  const text = normalize(company)
  return text ? OFFICIAL_OPERATORS.find(operator => operator.aliases.some(alias => text.includes(normalize(alias)))) || null : null
}

// The operator whose own domain this link sits on, subdomains included, or null for anything else - a news site, a
// blog, or a booking marketplace that is not the operator.
export const operatorOfUrl = url => {
  const host = hostOf(url)
  return host ? OFFICIAL_OPERATORS.find(operator => host === operator.domain || host.endsWith('.' + operator.domain)) || null : null
}

export const officialFareDomains = operator => operator ? [operator.domain] : OFFICIAL_OPERATORS.map(operator => operator.domain)
