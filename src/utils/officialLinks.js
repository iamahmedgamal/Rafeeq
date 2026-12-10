// Labels the links shown on a service. A link is shown as an official authority page only when its host is a .gov.eg
// site. digital.gov.eg is the national digital portal (a catalogue), so it is labelled as that and not as the issuing authority.
const AUTHORITY_NAMES = {
  'khadamatmisr.gov.eg': 'مركز خدمات مصر',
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
  'rta.gov.eg': 'مصلحة الضرائب العقارية',
  'eao.gov.eg': 'جهة حكومية (eao.gov.eg)',
  'eservices.eehc.gov.eg': 'الشركة القابضة لكهرباء مصر',
  'uhia.gov.eg': 'هيئة التأمين الصحي الشامل',
  'moere.gov.eg': 'وزارة الكهرباء',
  'tagned.mod.gov.eg': 'إدارة التجنيد والتعبئة (وزارة الدفاع)',
  'seglat.mod.gov.eg': 'وزارة الدفاع',
  'moss.gov.eg': 'وزارة التضامن الاجتماعي',
  'rdis.moss.gov.eg': 'وزارة التضامن الاجتماعي',
  'sys.ewra.gov.eg': 'جهاز تنظيم مياه الشرب والصرف الصحي',
  'petroleum.gov.eg': 'وزارة البترول والثروة المعدنية'
}
const DIGITAL = 'digital.gov.eg'
export const hostOf = url => { try { return new URL(url).hostname.replace(/^www\./, '').toLowerCase() } catch { return '' } }
const isGovHost = h => /(^|\.)gov\.eg$/.test(h)
// Named public-sector operators are already cited in the catalogue. Domain identity is not evidence of fee accuracy.
const OTHER_PUBLIC_HOSTS = {'dsp.hcww.com.eg':'بوابة خدمات مياه الشرب','hcww.com.eg':'الشركة القابضة لمياه الشرب والصرف الصحي','gcww.com.eg':'شركة مياه الشرب بالقاهرة','100millionseha.eg':'مبادرة 100 مليون صحة','smcegy.com':'المجالس الطبية المتخصصة','egyptera.org':'جهاز تنظيم مرفق الكهرباء وحماية المستهلك'}
const isHttps = u => { try { const x=new URL(u); return x.protocol==='https:' && !!x.hostname && !x.username && !x.password } catch { return false } }
export function authorityName(host) {
  if (AUTHORITY_NAMES[host]) return AUTHORITY_NAMES[host]
  const parent = Object.keys(AUTHORITY_NAMES).find(k => host.endsWith('.' + k))
  return parent ? AUTHORITY_NAMES[parent] : 'الموقع الرسمي (' + host + ')'
}
// {portal:{url,label}|null, authority:{url,label}|null, other:{url,label}|null}
// A host being government-run says who operates the site, not who issues the service. psm.gov.eg is a public
// services directory, digital.gov.eg is the national portal and khadamatmisr.gov.eg is a service-centre network:
// none of them is the body that publishes a service, so none of them may be shown as its official page.
const CATALOGUES = { 'psm.gov.eg': 'دليل الخدمات العامة', 'digital.gov.eg': 'بوابة مصر الرقمية', 'khadamatmisr.gov.eg': 'مركز خدمات مصر' }
export const catalogueName = host => CATALOGUES[catalogueOf(host)] || ''
const catalogueOf = host => Object.keys(CATALOGUES).find(c => host === c || host.endsWith('.' + c)) || ''
// A bare domain root, or a listing page, does not explain a service. It cannot back a line, so it is not a link.
const hasPath = url => { try { const u = new URL(url); if (u.pathname.replace(/\/+$/, '') !== '') return true; return [...u.searchParams.keys()].some(k => !/^(utm_|fbclid|gclid)/i.test(k)) } catch { return false } }
// A row that registers any link is not a service with no source. Whether that link can be presented as the
// service's own page (a bare domain root cannot) is a separate question, answered by serviceOfficialLinks.
export const hasRegisteredLink = (row = {}) =>
  [row.link, row.sourceUrl, ...(Array.isArray(row.extraSources) ? row.extraSources : [])]
    .some(u => typeof u === 'string' && u.trim() !== '')
export function serviceOfficialLinks(row = {}) {
  const urls = [row.link, row.sourceUrl, ...(Array.isArray(row.extraSources) ? row.extraSources : [])].filter(isHttps)
  let portal = null, authority = null, other = null, directory = null
  const used = new Set()
  for (const url of urls) {
    const host = hostOf(url)
    if (used.has(host)) continue
    const catalogue = catalogueOf(host)
    if (catalogue) {
      if (host === DIGITAL) { if (!portal && hasPath(url)) { portal = { url, label: 'بوابة مصر الرقمية', host }; used.add(host) } }
      else if (!directory && hasPath(url)) { directory = { url, label: CATALOGUES[catalogue], host }; used.add(host) }
      continue
    }
    if (!hasPath(url)) continue
    if (!authority) {
      if (isGovHost(host)) { authority = { url, label: authorityName(host), official: true, host }; used.add(host) }
      else if (OTHER_PUBLIC_HOSTS[host]) { authority = { url, label: OTHER_PUBLIC_HOSTS[host], official: false, host }; used.add(host) }
    } else if (!other) { other = { url, label: OTHER_PUBLIC_HOSTS[host] || 'رابط المصدر (' + host + ')', host }; used.add(host) }
  }
  if (!authority && !portal && !directory && urls.length) {
    const first = urls.find(hasPath) || ''
    if (first) other = { url: first, label: OTHER_PUBLIC_HOSTS[hostOf(first)] || 'رابط المصدر (' + hostOf(first) + ')', host: hostOf(first) }
  }
  return { portal, authority, other, directory }
}
