# Existing Community composer send recovery

The create-post handler awaited its request without try/finally and could leave the composer globally busy after rejection. A later success also cleared newer text typed during the request.

Existing composer submission now has a synchronous operation lock,15-second deadline and scoped finally release. Unconfirmed delivery keeps the draft and warns to inspect the feed before sending again. Refresh feed from start provides that check. No automatic resend, idempotency or exactly-once claim. Success/review response clears only an unchanged captured draft; newer title/body/topic/tag/helper fields remain. Account reset clears old compose state and excludes late responses.

Normal-account transport-mock UI: rejected fetch retains title/body and enables submit; double-submit makes one attempt. Refresh works. Delayed successful response adds one post while newer body remains in the open composer. Switching account before a later response excludes old post insertion and draft.320px dark error/recovered screenshots inspected: uncertainty wording, editable draft and publish/refresh buttons readable. These mocks prove client transport recovery, not live server persistence.

1082 regular tests, lint, production and emulator builds pass. No API/rules/production/transfer-package changes.
