// First screen of the family section. Vaccines and growth are child tabs, so a household where every
// member is an adult opens on medications instead. Any child in the household keeps the vaccines tab.
export function initialFamilyTab(members, isAdult) {
  const list = Array.isArray(members) ? members.filter(Boolean) : []
  return list.length > 0 && list.every(m => isAdult(m)) ? 'meds' : 'vaccines'
}
