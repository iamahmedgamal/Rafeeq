export const isOfficialGovernmentHost = hostname => {
  const host = String(hostname || '').toLowerCase()
  return host === 'gov.eg' || host.endsWith('.gov.eg')
}

export const schoolPortalLabel = hostname => isOfficialGovernmentHost(hostname)
  ? 'البوابة الرسمية ←'
  : 'زيارة الموقع ←'
