// One list for the whole dashboard shell: the app's path, its name and its accent live here once.
// Ahmed renames these apps while they are still internal (ReadVox is a working name, CVLineo replaced CV Studio),
// so a rename is one line in this file and nothing else moves: the path, the rail entry and the section all read it.
//
// `state` is what the rail says under the name, and every one of them is a fact from that app's own repository:
//   مباشر        - it is published and people use it
//   منشور        - its website is live, its dashboard is not built
//   نسخة تجريبية - a test version is live on the web, nothing is on the stores
//   قيد التطوير  - no release is out
//   مصدر داخلي / تجربة داخلية - internal source only, nothing is published
// Nothing here is a number, because a number on this rail would read as a statistic and there is no statistic behind it.

export const SHELL_APPS = [
  { id: 'rafeeq', path: '/', nameAr: 'رفيق', nameLatin: 'Rafeeq', mark: 'ر', state: 'مباشر', accent: '#0f766e', accentSoft: '#e6f0ee', kind: 'console' },
  { id: 'tellmetoo', path: '/tellmetoo', nameAr: 'TellMeToo', nameLatin: 'TellMeToo', mark: 'T', state: 'نسخة تجريبية', accent: '#000000', accentSoft: '#ffc815', kind: 'state' },
  { id: 'cvlineo', path: '/cvlineo', nameAr: 'CVLineo', nameLatin: 'CVLineo', mark: 'CV', state: 'منشور', accent: '#17483f', accentSoft: '#e9efea', kind: 'state' },
  { id: 'readvoxa', path: '/readvoxa', nameAr: 'ReadVoxa', nameLatin: 'ReadVoxa', mark: 'RV', state: 'قيد التطوير', accent: '#963d24', accentSoft: '#f6ece6', kind: 'state' },
  { id: 'kaffini', path: '/kaffini', nameAr: 'كفّيني', nameLatin: 'Kaffini', mark: 'ك', state: 'تجربة داخلية', accent: '#324b32', accentSoft: '#eef0e4', kind: 'state' },
]

export const DEFAULT_APP_ID = 'rafeeq'

export function appById(id) {
  return SHELL_APPS.find(app => app.id === id) || SHELL_APPS[0]
}

// Trailing slashes and an unknown path both land on the default app: a hand-typed address should open
// Rafeeq's console, which is what the dashboard has always been at the root.
export function appForPath(pathname) {
  const path = '/' + String(pathname || '/').split('/').filter(Boolean).join('/')
  if (path === '/') return appById(DEFAULT_APP_ID)
  return SHELL_APPS.find(app => app.path === path) || appById(DEFAULT_APP_ID)
}

export function pathForApp(id) {
  return appById(id).path
}

// Which apps a signed-in staff member may open. Being on the Rafeeq team opens the Rafeeq console and nothing
// else: the other apps are separate products with separate data, so each one is a grant of its own
// (`app:tellmetoo`, `app:cvlineo`, …) on the staff record. The owner owns all of them.
//
// An app's own mailbox can also run that one app without being on the Rafeeq team. It only opens the page: the app's
// server keeps its own list and checks the sign-in again, and Rafeeq's data stays closed to it.
const APP_ADMINS = { tellmetoo: ['tellmetoo.app@gmail.com'] }

function runsApp(app, staff) {
  const user = staff?.user
  return user?.emailVerified === true && (APP_ADMINS[app.id] || []).includes(String(user.email).toLowerCase())
}

// Someone who is only an app's admin has nothing at the root, so every address brings them to their app.
export const onlyApp = staff => (staff?.role ? null : SHELL_APPS.find(app => runsApp(app, staff)) || null)

// An app whose own server keeps its list of moderators and refuses everyone else on every call. Any verified sign-in may
// knock at its address; the section itself says when the server said no. It never shows in the rail for them.
const KEEPS_ITS_LIST = ['tellmetoo']
export const mayKnock = (app, staff) => Boolean(app) && KEEPS_ITS_LIST.includes(app.id) && staff?.user?.emailVerified === true

export function mayOpenApp(app, staff) {
  if (!app || !staff) return false
  if (runsApp(app, staff)) return true
  if (!staff.role) return false
  if (app.id === DEFAULT_APP_ID) return true
  if (staff.role === 'owner') return true
  return staff.perms?.[`app:${app.id}`] === true
}
