export const TAB_SOURCES={home:['settings','subs'],users:['users','profiles','usersTotal','subs'],ai:['settings','users','profiles'],referrals:['users','profiles'],releases:['settings','users','usersTotal'],website:['settings'],audio:['settings'],set:['settings']}
export const adminSourcesForTab=tab=>[...new Set(['settings',...(TAB_SOURCES[tab]||[])])]
// A screen shows a page, so a screen reads a page. These three used to be 1,000 / 1,000 / 300: one open of the users
// tab cost about 2,000 reads to draw a table of 50 rows. More rows are a cursor away, not a bigger first read.
// events and redemptions are gone with their readers: nothing requested them, so a limit for them described a read
// that never happened. payments and ai are pages too.
export const SOURCE_LIMITS={settings:1,users:50,profiles:50,subs:50,payments:50,ai:50}
export function selectAdminReaders(readers,tab,explicit){const wanted=new Set(explicit||adminSourcesForTab(tab));return Object.fromEntries(Object.entries(readers).filter(([key])=>wanted.has(key)))}
