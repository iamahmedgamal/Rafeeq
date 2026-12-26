import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const nav = readFileSync(new URL('../src/admin/AdminNavigation.jsx', import.meta.url), 'utf8')
const overview = readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')
const users = readFileSync(new URL('../src/admin/AdminUsers.jsx', import.meta.url), 'utf8')

// Access work taken from the export the reviewer read: the sidebar search becomes a real form, the overview puts the
// card that asks for action first on a phone and beside the numbers from xl up, and a user's address is readable in
// full instead of truncated. Everything already on main stays: the handoff to app-content search, the heading dedupe,
// the queue card's permission gate and tickets shortcut, the once-per-session load and the user labels.

test('the sidebar search is a form: Enter opens the single match, and a clear button empties it', () => {
  assert.match(nav, /<form role="search" aria-label=\{at\('بحث في أقسام لوحة التحكم'\)\}[^>]*onSubmit=\{event\s*=>\s*\{\s*event\.preventDefault\(\);\s*if\s*\(needle\s*&&\s*matches\.length\s*===\s*1\)\s*go\(matches\[0\]\[0\]\)\s*\}\}/, 'Enter opens a single result and never a guess')
  assert.match(nav, /enterKeyHint="go"/, 'the phone keyboard offers Go')
  assert.match(nav, /aria-label=\{at\('امسح البحث'\)\}/, 'the clear button is named')
  assert.match(nav, /event\.currentTarget\.form\?\.querySelector\('input'\)\?\.focus\(\);\s*setSearch\(''\)/, 'clearing returns focus to the field')
  assert.match(nav, /نتيجة واحدة · Enter للفتح/, 'one result says Enter opens it')
  assert.match(nav, /at\('\{count\} نتائج', \{ count: matches\.length \}\)/, 'more than one result shows the count')
})

test('the sidebar list scrolls itself, and its sections are separated', () => {
  assert.match(nav, /className="min-h-0 flex-1 space-y-\d+ overflow-y-auto overscroll-contain/, 'the list can shrink, so it scrolls instead of pushing the layout')
  // 18 Dec: Muse's audit gave the heading a 44px touch target (min-h-11), so the literal grew a class.
  // The guarantee is the same: the heading is a control that reads above its rows.
  assert.match(nav, /rf-nav-group-head mb-1 flex (?:min-h-11 )?w-full items-center justify-between gap-2 px-2\.5/, 'each section heading is a control that reads above its rows')
})

test('the handoff and the heading dedupe are still ours', () => {
  assert.match(nav, /setPendingContentSearch\(search\);\s*go\('appContent'\)/, 'a query that matches no section still hands over to app-content search')
})

// 2026-12-09: the card stopped sharing a row with the numbers. What is waiting now comes first at every width and
// the four numbers follow it (a decision taken with the owner), so the old side-by-side grid is gone on purpose.
// The guarantee this test still owns: the waiting card is the first block in the flow, and the numbers are two per
// row on a phone instead of one.
test('the waiting card comes before the numbers, and the numbers are two per row on a phone', () => {
  // 18 Dec: Muse's dashboard v3 dropped the flex order-1/order-2 wrappers, so the order is carried by source order
  // inside the same flex column instead of by the order classes. The guarantee is unchanged: the card comes first.
  const queueAt = overview.indexOf('{queueShown&&<div className="min-w-0">')
  const gridAt = overview.indexOf('<div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 xl:grid-cols-3">')
  assert.ok(queueAt > 0, 'the waiting card is in the flow')
  assert.ok(gridAt > 0, 'the numbers row is in the flow')
  assert.ok(queueAt < gridAt, 'the waiting card comes before the numbers at every width')
  assert.equal(/grid-cols-1 gap-3 sm:grid-cols-2/.test(overview), false, 'the numbers are not one per row on a phone')
})

test('the queue card keeps its permission gate and its tickets shortcut', () => {
  assert.match(overview, /const queueShown = visibleQueue\.length > 0 \|\| canReadTickets/, 'a role without tickets and with nothing waiting sees no card')
  // 18 Dec: same wrapper change as above; the gate is still the only thing that renders the card.
  assert.match(overview, /\{queueShown&&<div className="min-w-0">/, 'the card renders only behind that gate')
  assert.match(overview, /افتح قائمة المراجعة/, 'the quiet state still opens the review list')
})

test('the queue figure counts sections and says so', () => {
  assert.match(overview, /const measuredQueues = queue\.map\(item => overviewQueueRowCount\(queueCounts, ticketCount, item\.tab\)\?\.value\)\.filter\(Number\.isFinite\)/, 'only rows that were read are measured')
  assert.match(overview, /const queueNeeds = measuredQueues\.filter\(value => value > 0\)\.length/, 'the number is a count of sections with work')
  // 2026-12-09: the value and the line under it moved into queueCardState() so that a render test can check what
  // a person actually sees (tests/overviewQueueCardRenders.test.mjs). This guard names the same two things at the
  // card's call site instead of matching the expression that used to be inline.
  assert.match(overview, /<Stat lang=\{lang\} label=\{at\('أقسام فيها شغل مستني'\)\} value=\{typeof queueCard\.value==='number'\?fmtNum\(queueCard\.value\):at\(queueCard\.value\)\}/, 'the label matches the number, and an unknown count is a named state')
  assert.match(overview, /foot=\{queueFoot\|\|undefined\}/, 'the foot comes from the same decision as the value')
  assert.match(overview, /const queueFoot = !queue\.length \|\| !measuredQueues\.length[\s\S]*?at\('اتراجع \{read\} من \{total\} أقسام', \{ read: measuredQueues\.length, total: queue\.length \}\)/, 'the foot is the same read/total wording, through at()')
  assert.match(overview, /const queueCard = queueCardState\(\{ queueTotal: queue\.length, measured: measuredQueues\.length, needs: measuredQueues\.filter\(value => value > 0\)\.length \}, lang\)/, 'the card reads its state from queueCardState')
})

test('the overview reads once per mount, and the cache cannot cross accounts', () => {
  // 26 Dec 2026, web supplement (Ahmed's decision, relayed 26 Dec): the sessionStorage flag became an in-memory cache
  // with a five-minute life, so a reload pays one read instead of none. The two things this test exists for still
  // hold: a second autoload in the same mount is refused, and the cache key carries the account id, so one account
  // never inherits another account's data after a switch.
  assert.match(overview, /if\(!shouldAutoLoadOverview\(sourceBusy,autoBusy\.current,autoLoadedAt\)\)return/, 'the autoload has no guard')
  assert.match(overview, /const cacheKey=auth\.currentUser\?\.uid \? JSON\.stringify\(\[auth\.currentUser\.uid,/, 'the cache key does not carry the account id')
  assert.match(overview, /overviewCacheFor\(overviewCache,cacheKey\)/, 'the cached snapshot is not matched against the key')
  assert.equal(/onSnapshot/.test(overview), false, 'no live listener was added')
})

test('a user address is readable in full in the card, and the labels are still ours', () => {
  assert.match(users, /import \{ accountLabel, shownOr \} from '\.\/userRowLabel'/, 'the row labels stay')
  assert.match(users, /className="block max-w-full break-all text-sm text-slate-500 dark:text-slate-400" dir=\{\/@\/\.test\(accountLabel\(r,lang\)\.sub\) \? 'ltr' : 'auto'\}/, 'the address wraps instead of truncating, and only an address is forced LTR')
  assert.match(users, /<p className="truncate font-semibold text-brand dark:text-mint">\{accountLabel\(r,lang\)\.name\}<\/p>/, 'the name line is unchanged')
})

// 2026-12-14: the dedupe is gone from the merged tree - a section whose label equals its only screen's label now
// prints twice (heading, then the row). Left red on purpose: the guarantee has no code behind it any more, and it is
// the owner's/Muse's call whether the heading was dropped by design.
test('a section named after its only screen still prints once', () => {
  assert.match(nav, /const selfNamed\s*=\s*whole\.length\s*===\s*1\s*&&\s*whole\[0\]\[1\]\s*===\s*gl/, 'a section named after its only screen still prints once')
})
