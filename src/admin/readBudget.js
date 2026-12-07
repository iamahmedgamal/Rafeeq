export const TAB_SOURCES={home:['settings','subs'],users:['users','profiles','usersTotal','subs'],ai:['settings','users','profiles'],referrals:['users','profiles'],releases:['settings','users','usersTotal'],website:['settings'],audio:['settings'],set:['settings']}
export const adminSourcesForTab=tab=>[...new Set(['settings',...(TAB_SOURCES[tab]||[])])]
export const SOURCE_LIMITS={settings:1,users:1000,profiles:1000,subs:300,events:200,payments:200,redemptions:100,ai:100}
export function selectAdminReaders(readers,tab,explicit){const wanted=new Set(explicit||adminSourcesForTab(tab));return Object.fromEntries(Object.entries(readers).filter(([key])=>wanted.has(key)))}
