// Labels the links shown on a service. A link is shown as an official authority page only when its host is a .gov.eg
// site. digital.gov.eg is the national digital portal (a catalogue), so it is labelled as that and not as the issuing authority.
const AUTHORITY_NAMES = {
  'khadamatmisr.gov.eg': 'بوابة خدمات مصر',
  'moi.gov.eg': 'وزارة الداخلية',
  'traffic.moi.gov.eg': 'المرور (وزارة الداخلية)',
  'cso.moi.gov.eg': 'الأحوال المدنية (وزارة الداخلية)',
  'mfa.gov.eg': 'وزارة الخارجية',
  'moj.gov.eg': 'وزارة العدل',
  'nosi.gov.eg': 'الهيئة القومية للتأمين الاجتماعي',
  'eta.gov.eg': 'مصلحة الضرائب المصرية',
  'portal.eta.gov.eg': 'مصلحة الضرائب المصرية',
  'gafi.gov.eg': 'الهيئة العامة للاستثمار',
  'portal.gafi.gov.eg': 'الهيئة العامة للاستثمار',
  'gafiadmin.gafi.gov.eg': 'الهيئة العامة للاستثمار',
  'egyptpost.gov.eg': 'البريد المصري',
  'alexandria.gov.eg': 'محافظة الإسكندرية',
  'cairo.gov.eg': 'محافظة القاهرة',
  'manpower.gov.eg': 'وزارة العمل',
  'rta.gov.eg': 'هيئة تنمية الاستثمار الرقمي والنقل',
  'eao.gov.eg': 'جهة حكومية (eao.gov.eg)',
  'eservices.eehc.gov.eg': 'الشركة القابضة لكهرباء مصر',
  'uhia.gov.eg': 'هيئة التأمين الصحي الشامل',
  'moere.gov.eg': 'وزارة الكهرباء'
}
const DIGITAL = 'digital.gov.eg'
export const hostOf = url => { try { return new URL(url).hostname.replace(/^www\./, '').toLowerCase() } catch { return '' } }
const isGovHost = h => /(^|\.)gov\.eg$/.test(h)
// Named public-sector operators are already cited in the catalogue. Domain identity is not evidence of fee accuracy.
const OTHER_PUBLIC_HOSTS = {'dsp.hcww.com.eg':'بوابة خدمات مياه الشرب','hcww.com.eg':'الشركة القابضة لمياه الشرب والصرف الصحي','gcww.com.eg':'شركة مياه الشرب بالقاهرة','100millionseha.eg':'مبادرة 100 مليون صحة','smcegy.com':'المجالس الطبية المتخصصة'}
const isHttps = u => { try { const x=new URL(u); return x.protocol==='https:' && !!x.hostname && !x.username && !x.password } catch { return false } }
export function authorityName(host) {
  if (AUTHORITY_NAMES[host]) return AUTHORITY_NAMES[host]
  const parent = Object.keys(AUTHORITY_NAMES).find(k => host.endsWith('.' + k))
  return parent ? AUTHORITY_NAMES[parent] : 'الموقع الرسمي (' + host + ')'
}
// {portal:{url,label}|null, authority:{url,label}|null, other:{url,label}|null}
export function serviceOfficialLinks(row = {}) {
  const urls = [row.link, row.sourceUrl, ...(Array.isArray(row.extraSources) ? row.extraSources : [])].filter(isHttps)
  let portal = null, authority = null, other = null
  for (const url of urls) {
    const host = hostOf(url)
    if (host === DIGITAL) { if (!portal) portal = { url, label: 'بوابة مصر الرقمية' } }
    else if (isGovHost(host)) { if (!authority) authority = { url, label: authorityName(host) } }
  }
  if (!portal && !authority && urls.length) other = { url: urls[0], label: OTHER_PUBLIC_HOSTS[hostOf(urls[0])] || 'رابط المصدر (' + hostOf(urls[0]) + ')' }
  return { portal, authority, other }
}
