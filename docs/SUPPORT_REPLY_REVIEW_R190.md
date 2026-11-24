# Support reply capture and draft boundary, r190

Local implementation only. Support now captures the intended ticket, recipient UID and reply words into a review before saving/sending. Cancel retains draft; confirmed save uses the captured words/UID and refuses a changed ticket identity. Existing atomic reply/thread+ticket update and notification result wording retained. Navigation protects typed replies and sent-reply edits; back to list and another-ticket selection require draft-discard confirmation, modal/busy blocks switch, canned replies ask before replacing a draft. This does not authorize any actual real-customer message.

Actual built dashboard/local Auth/Firestore with independently fictional tickets: typed reply→review, source thread unchanged before confirmation, cancel preserves text, declined back-navigation preserves text, confirmed send saves exactly one matching thread row, clears draft and reports unconfirmed mobile notification honestly.390light/320dark pixels inspected with no overflow.923 regular tests, lint and production build pass;95 rules retained and no rule change. Updated old source assertion from current-row UID to captured-approved UID without weakening the UID-vs-token check.

No real-customer messages or external notification delivery. No production reads/writes, CI, APK, push, publication or policy changes.
