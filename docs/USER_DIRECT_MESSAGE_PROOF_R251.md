# User360 direct-message lifecycle

24 November2026,18:36 Cairo, local only.

Repaired immediate send: capture and review recipient UID/name/email, title and full body before writing. Cancel keeps the draft without a message. Message and administrative audit now commit atomically. Only after successful commit is the draft cleared, for the same open account. A separate notification failure explicitly says the message was saved and warns against duplicate sending; it no longer looks like an unsent message.

- Four unit tests: captured recipient/content, exact atomic writes, failed commit skipping notification, notification thrown/false/zero/success outcomes.
- Actual Firestore rules proof: invalid audit actor rejects both writes; valid outbound staff creates both; tickets-only staff cannot create a message. Rules unchanged.
- Actual browser: cancelled review persists no message; valid save creates exactly one message with matching audit and clears the draft; unavailable synthetic notification returns saved-not-confirmed outcome.
- Dark320px pixels inspected, then fixed narrow send-button wrapping and re-ran the browser proof. Input and button are stacked and readable.
-955 regular tests,98 rules, lint and emulator production-format build pass. All fixtures fictional, external services refused. No owner/contact write, policy/role/rules change or rollout.

Remaining: every cross-account navigation/transport failure permutation and notification delivery on a physical device. Native confirm text is asserted in the browser, not photographed. This is selective closure, not full User360 acceptance.
