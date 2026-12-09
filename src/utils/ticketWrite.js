// A ticket that resolved is not a ticket the team has.
//
// Firestore here is local-first (firebase.js opens it with persistentLocalCache), so addDoc, setDoc
// and batch.commit() all resolve as soon as the write is queued on the phone. «تم الإرسال» printed on
// that promise tells the reader their report reached support while it is still sitting in a queue
// that a reinstall, a rules rejection or a dead connection can drop. The person who wrote it has no
// way to tell, and their complaint never arrives.
//
// So every ticket write is followed by a read from the server, and the success line waits for that
// read. When the read itself fails (offline, no permission) it throws, and the caller's catch already
// has a sentence for it: what the reader typed stays where it is, and the screen does not claim
// anything was sent.

const NOT_CONFIRMED = 'التذكرة ما وصلتش للسيرفر. اللي كتبته لسه عندك، جرّب تاني.'

// One sentence for both ways it can fail: the server does not have it, or the server could not be
// read at all. A raw Firebase error in either place is English on an Arabic screen, and the reader
// only needs to know the ticket is not there yet and their text is still in the box.
const readBack = async (fs, ref) => {
  let snap
  try {
    snap = await fs.getDocFromServer(ref)
  } catch {
    throw new Error(NOT_CONFIRMED)
  }
  if (typeof snap?.exists === 'function') return snap.exists()
  return Boolean(snap && (typeof snap.data === 'function' ? snap.data() : null))
}

// The ticket the reader wrote. anonUid is the document id the anonymous path has always used (one
// report per person per day); without it the account's own ticket gets an id from the server.
export async function writeTicket({ db, payload, anonUid, api } = {}) {
  const fs = api || (await import('firebase/firestore'))
  const ref = anonUid
    ? fs.doc(db, 'tickets', anonUid)
    : await fs.addDoc(fs.collection(db, 'tickets'), payload)
  if (anonUid) await fs.setDoc(ref, payload)
  if (!(await readBack(fs, ref))) throw new Error(NOT_CONFIRMED)
  return { ok: true, id: ref.id }
}

// A reply inside a ticket's thread. The thread document is what carries the words, so that is the
// document read back: the ticket's own status update is not the message.
export async function writeTicketReply({ db, ticketId, text, api } = {}) {
  const fs = api || (await import('firebase/firestore'))
  const threadRef = fs.doc(fs.collection(db, 'tickets', ticketId, 'thread'))
  const batch = fs.writeBatch(db)
  batch.set(threadRef, { by: 'user', text, ts: fs.serverTimestamp() })
  batch.update(fs.doc(db, 'tickets', ticketId), { status: 'open', lastBy: 'user', updatedAt: fs.serverTimestamp() })
  await batch.commit()
  if (!(await readBack(fs, threadRef))) throw new Error(NOT_CONFIRMED)
  return { ok: true, id: threadRef.id }
}

export const TICKET_NOT_CONFIRMED = NOT_CONFIRMED
