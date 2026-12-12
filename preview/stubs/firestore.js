// In-memory stand-in for firebase/firestore. The preview has no network: every read answers from the fixture map below,
// and every write throws so a preview can never look like it saved something.
const fixtures = new Map()
export function __setFixture(path, value) { fixtures.set(path, value) }
export function __resetFixtures() { fixtures.clear() }
const key = ref => (ref && (ref.__path || ref.path)) || ''
export function doc(_db, ...parts) { const path = parts.filter(p => typeof p === 'string').join('/'); return { __path: path, path, id: path.split('/').pop() } }
export function collection(_db, ...parts) { const path = parts.filter(p => typeof p === 'string').join('/'); return { __path: path, path } }
export const query = (ref, ...clauses) => ({ ...ref, __clauses: clauses })
export const orderBy = () => ({}), where = () => ({}), limit = () => ({}), startAfter = () => ({})
export const documentId = () => '__name__'
export const serverTimestamp = () => new Date('2026-12-12T00:00:00Z')
export class Timestamp { constructor(s) { this.seconds = s } static fromDate(d) { return new Timestamp(Math.floor(d.getTime() / 1000)) } toDate() { return new Date(this.seconds * 1000) } }
const snapshotOf = (ref, value) => ({
  exists: () => value !== undefined && value !== null,
  data: () => value ?? undefined,
  id: ref?.id || '',
  metadata: { fromCache: false, hasPendingWrites: false },
  docs: Array.isArray(value) ? value.map((v, i) => snapshotOf({ id: String(i) }, v)) : [],
  size: Array.isArray(value) ? value.length : 0,
  forEach: fn => (Array.isArray(value) ? value : []).forEach((v, i) => fn(snapshotOf({ id: String(i) }, v)))
})
export async function getDoc(ref) { return snapshotOf(ref, fixtures.get(key(ref))) }
export async function getDocFromServer(ref) { return snapshotOf(ref, fixtures.get(key(ref))) }
export async function getDocs(ref) { return snapshotOf(ref, fixtures.get(key(ref)) ?? []) }
export async function getDocsFromServer(ref) { return snapshotOf(ref, fixtures.get(key(ref)) ?? []) }
export async function getCountFromServer(ref) { return { data: () => ({ count: (fixtures.get(key(ref)) ?? []).length }) } }
export function onSnapshot(ref, ...rest) {
  const cb = typeof rest[0] === 'function' ? rest[0] : rest[1]
  const snap = snapshotOf(ref, fixtures.get(key(ref)))
  setTimeout(() => { try { cb(snap) } catch {} }, 0)
  return () => {}
}
const refuse = () => { throw new Error('the preview cannot write: this is a synthetic render, not a live dashboard') }
export const setDoc = refuse, addDoc = refuse, updateDoc = refuse, deleteDoc = refuse, runTransaction = refuse
export const deleteField = () => ({ __delete: true })
export const writeBatch = refuse
