# B4 conversation metrics, local proof

Unpublished accumulated batch. This does not change the accepted 11/21 scope score.

- Source failures and malformed query bodies now fail instead of becoming a successful empty conversation list, including the owner's own history read.
- The dashboard distinguishes confirmed empty results (0) from unavailable results (dash).
- Counts describe loaded conversation documents, distinct nonempty identifiers, and stored user messages. Identifiers are not people, and the last 60 stored messages are not a lifetime count.
- Missing or malformed message arrays are unknown, not estimated from half a message count. Assistant fallback counts do not include user-message model fields.
- Unknown account type is not silently counted as registered or guest.
- Direct fallback requires a server-confirmed Firestore read. A manual retry restores the connection and retries the server path.
- Pages are merged by document identity.

## Executed proof

`harness-local/conversation-proof.cjs` ran the actual AI HTTP handler and real dashboard against isolated synthetic Auth/Firestore emulators. External requests were blocked or replaced.

The fixture produced 4 loaded documents, 2 identifiers, 2 stored user messages, 1 fallback conversation, and an explicit unknown message counter/account type. Handler checks covered no auth, missing permission, exact summaries, no full-answer leakage in list summaries, confirmed zero, failed query, malformed query, and owner-history source failure. UI checks covered server source, confirmed direct fallback, failure of both sources, confirmed zero, and manual server recovery. The mobile screenshots were visually inspected.

No production data was used or changed. No physical phone was tested. B4 remains partial because this is not proof of the whole dashboard and every metric family.
