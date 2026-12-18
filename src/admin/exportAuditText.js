// The export audit row is read by the owner after the fact, so every value on it has to say what it is: the section
// used to print as its raw key while the picker right above showed the Arabic name, and the document id, the operator
// and the collection printed with no label at all.
export const sectionText = (section, labels = {}, lang = 'ar') =>
  labels[section] || (section ? (lang === 'en' ? `Section: ${section}` : `قسم: ${section}`) : (lang === 'en' ? 'Section not recorded' : 'القسم مش مسجّل'))

export const auditField = (value, missing) => (value === null || value === undefined || value === '' ? missing : String(value))
