import io

p = 'api/account.js'
s = io.open(p, encoding='utf-8').read()

# Item 8: an internal message stays internal. The person gets a stable code; the detail goes to the server log.
old = """        if (cur?.updateTime) await commitAll(base, headers, [
          partialUpdateWrite(reqName(uid), { state: 'failed', lastError: String(e?.message || 'failed').slice(0, 200) }, { updateTime: cur.updateTime }),"""
new = """        // The person sees a code, not our internals: "auth delete failed: 500" reached the account owner's own
        // deletion_status, which tells them about our stack and helps nobody (money path review, 23 Dec 2026). The
        // message goes to the log where an operator can read it.
        console.error('[account] deletion failed', uid, e?.message || e)
        if (cur?.updateTime) await commitAll(base, headers, [
          partialUpdateWrite(reqName(uid), { state: 'failed', lastError: 'deletion_failed' }, { updateTime: cur.updateTime }),"""
assert s.count(old) == 1
s = s.replace(old, new, 1)
io.open(p, 'w', encoding='utf-8').write(s)
print('patched item 8')
