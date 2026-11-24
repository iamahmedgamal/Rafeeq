# Captured sent-reply edit review, r195

Own sent support reply edits now capture exact ticket/message identity, recipient label, original text and replacement text for review before the existing server edit operation. Confirm uses the captured version and original-text precondition. Cancel retains draft. Switching to another reply or canceling a changed edit asks before discarding. Draft navigation also covers the edit review.

Existing server semantics unchanged: own attributed staff reply only; original/replacement private audit, atomic original-text/version precondition, last reply preview only when appropriate. No change to ticket status/read markers, no new client edit permission, no customer-visible edit marker promised.

Actual built dashboard and real local API/Firestore with independent fictional replies: declined discard and declined selection preserve edited text; review cancel preserves draft; confirmed captured edit saves and exact record readback matches.390light/320dark review pixels inspected, readable and no overflow.928 regular tests, lint and production build pass;96 rules result retained, no rule changes. Existing source assertion expanded to include the new edit-review navigation guard. No production reads/writes, CI, APK or publication.
