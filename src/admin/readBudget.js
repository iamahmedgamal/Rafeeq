export const TAB_SOURCES={home:['settings','subsCount'],users:['users','usersTotal','subsCount'],ai:['settings','users','profiles'],referrals:['users','profiles'],releases:['settings','users','usersTotal'],website:['settings'],audio:['settings'],set:['settings']}
export const adminSourcesForTab=tab=>[...new Set(['settings',...(TAB_SOURCES[tab]||[])])]
// There used to be a SOURCE_LIMITS table here claiming settings 1, users 50, profiles 50, subs 50, payments 50, ai 50.
// No query read it: the only place it appeared was a label in Admin.jsx, so it described a bound nothing enforced. The
// real bound is PAGE_SIZE in pagedSources.js, which every reader passes to limit(). A limit that is only printed makes
// the next reader believe the reads are bounded when they are not, so the table is gone and the label prints PAGE_SIZE.
export function selectAdminReaders(readers,tab,explicit){const wanted=new Set(explicit||adminSourcesForTab(tab));return Object.fromEntries(Object.entries(readers).filter(([key])=>wanted.has(key)))}

export const mayReadTab = (tab, gated, opened) => !gated.has(tab) || opened.has(tab)

// Replace only the queried ids. A missing row in a successful query removes its stale copy.
export function replaceRecordChunk(previous, ids, docs) {
  const requested = new Set(ids)
  const keep = (previous || []).filter(row => !requested.has(row.uid))
  return [...keep, ...docs.filter(doc => requested.has(doc.id)).map(doc => ({ ...doc.data(), uid: doc.id }))]
}
