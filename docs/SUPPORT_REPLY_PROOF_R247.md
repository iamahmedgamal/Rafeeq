# Reviewed support reply conflict fence

24 November 2026, local only.

Replaced unconditional message/head batch with an atomic transaction. It reads and verifies the reviewed recipient UID and ticket state before writing the reply, answered preview and private audit together. A concurrent close or recipient change cannot silently redirect the reviewed reply or reopen the changed ticket. Conflict retains draft/review and locks confirm until cancel and fresh review. The review names the current state and the intended answered transition, including the closed case. Notifications are attempted only after successful reply commit and are not claimed delivered without confirmation.

Actual dashboard/Firestore proof: cancel retains words; close after review; confirm rejected with locked review; fresh server review; one reply/one audit and answered state. Unit test also covers recipient change, missing ticket and zero writes on conflict. 949 tests, lint and production build passed. Rules unchanged. Dark320 conflict screenshot inspected. No real customer messages, notifications or owner data changed.
