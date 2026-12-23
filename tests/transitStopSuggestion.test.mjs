import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src=rel=>fs.readFileSync(new URL(`../${rel}`,import.meta.url),'utf8')

const between=(text,start,end)=>{const a=text.indexOf(start);assert.notEqual(a,-1,`missing: ${start}`);const b=text.indexOf(end,a+start.length);return text.slice(a,b===-1?undefined:b)}

const form=()=>src('src/components/CommunityTransit.jsx')
const rules=()=>src('firestore.rules')
const admin=()=>src('src/AdminTransit.jsx')

// A rider who knows a stop exists where we do not list it needs somewhere to say so. That somewhere is a
// record a reviewer reads, not a change to what everyone else sees.

test('the form offers a whole line or a single stop, and it starts on a line',()=>{
  const s=form()
  assert.match(s,/const \[entry, setEntry\] = useState\('line'\)/,'a line is the default, so nothing changes for the usual report')
  assert.ok(s.includes('أضف خط كامل'),'the line entry is offered')
  assert.ok(s.includes('أضف محطة هنا'),'the stop entry is offered')
  assert.match(s,/onSubmit=\{entry === 'line' \? submitRoute : submitStop\}/,'the one form submits whichever the rider picked')
})

test('each entry shows only its own fields',()=>{
  const s=form()
  assert.match(s,/\{entry === 'line' && <>/)
  assert.match(s,/\{entry === 'stop' && <>/)
  assert.ok(s.includes('ابعت اقتراح المحطة'),'the stop entry names what the button sends')
})

test('a stop suggestion goes to transitStops and never to the line records',()=>{
  const body=between(form(),'const submitStop = async e => {','const submitRoute')
  // التعاقد اتغير: الكتابة بقت من confirmedWrite.js اللي بيقرا المستند من السيرفر بعد addDoc،
  // عشان الشاشة ما تقولش «وصلنا اقتراح الموقف» على write اتطابور محلياً. نفس المجموعة، نفس الحقول.
  assert.ok(body.includes("addConfirmed({ db, path: 'transitStops'"),'the suggestion lands in its own collection')
  assert.ok(body.includes("status: 'unconfirmed'"),'it arrives unconfirmed, so it cannot be shown as fact')
  assert.ok(body.includes('createdBy: u.uid'),'it carries who sent it')
  assert.ok(!body.includes('transitRoutes'),'a stop suggestion never writes a route record')
  assert.ok(!body.includes('transitReports'),'and it is not filed as a line report')
})

test('the rule lets a signed-in rider create an unconfirmed suggestion in their own name',()=>{
  const block=between(rules(),'match /transitStops/{sid} {','match /transitVotes')
  assert.match(block,/allow create: if signedIn\(\)/)
  assert.match(block,/request\.resource\.data\.status == 'unconfirmed'/)
  assert.match(block,/request\.resource\.data\.createdBy == request\.auth\.uid/)
  assert.match(block,/keys\(\)\.hasOnly\(\[[^\]]*'name'[^\]]*'status'[^\]]*\]\)/,'only the known fields are accepted')
  assert.ok(!/allow create: if true/.test(block))
})

test('the rule lets a reviewer close a suggestion without rewriting the rider words',()=>{
  const block=between(rules(),'match /transitStops/{sid} {','match /transitVotes')
  assert.match(block,/allow read: if can\('catalog'\)/,'riders never read the queue')
  // 23 Dec 2026: the client used to close a suggestion itself, so the rule had to describe exactly what it could
  // touch. The decision is now /api/transit's `decide_stop`, which writes the status and its audit row together, so
  // the rule stops describing a client write and refuses it. The rule the test holds is unchanged: a suggestion is
  // closed by a staff decision and nothing the rider wrote can be rewritten.
  assert.match(block,/allow update: if false/,'the client cannot close a suggestion: the API does it, with its audit row')
  assert.match(block,/allow delete: if false/,'a client cannot delete a suggestion either: a row that is gone cannot be audited')
})

test('a reviewer sees the suggestions in AdminTransit, beside the reports',()=>{
  const s=admin()
  assert.ok(s.includes("'transitStops'"),'the admin list reads the suggestion collection')
  assert.ok(s.includes('اقتراحات المحطات والمواقف'),'the card is named for what it holds')
  assert.match(s,/await Promise\.all\(\[loadPage\('routes'\),loadPage\('reports'\),loadPage\('stops'\)\]\)/,'it loads with the rest of the page')
})

test('closing a suggestion changes its status only',()=>{
  // 23 Dec 2026: the panel used to write the stop itself from the browser, which left no audit row and no check that
  // the suggestion was still open. The decision now goes through /api/transit, which writes the status, the reviewer
  // and the time in one commit beside the audit row. What this test holds is unchanged: nothing the rider wrote is
  // rewritten, and the decision is the only field the reviewer sets.
  const body=between(admin(),'const decideStop = async (row, status) => {','const decideReport')
  assert.ok(body.includes("action: 'decide_stop'"),'the decision is the API call')
  assert.ok(!/\bname:/.test(body),'the rider name is never rewritten here')
  assert.ok(!/\bplace:/.test(body),'nor the place they gave')
  const api=src('api/transit.js')
  assert.match(api,/partialUpdateWrite\(`\$\{path\}\/transitStops\/\$\{stopId\}`, \{ status, reviewedAt: nowIso, reviewedBy: staff\.email \}/,'the server writes the status and who decided it, nothing else')
})
