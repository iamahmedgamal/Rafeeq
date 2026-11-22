# Local synthetic QA checkpoints

These scripts are development evidence, not production migration or release commands. They require the local Auth/Firestore emulators and the isolated local web server/browser harness used for this project. Never point them at production data.

Current r34 proof:
- `post-edit-review-api.mjs`: 20 actual-handler permission, idempotence, stale-content, audit-rollback and race checks.
- `community-extension-api.mjs`: 15 regression checks for support-independent community editing and new-submission reviews.
- `post-edit-review-ui.cjs`: customer/staff proposal, rejection, approval, reload, draft retry and stale-form proof, in separate customer/staff sessions.
- `community-read-retry-ui.cjs`: failed server-read state, retained last-known rows, explicit reconnect retry and separate read-only report mirrors.

`community-extension-ui.cjs` is the earlier r33 queue/paging proof. Its result belongs to that checkpoint. The current edit review proof is the r34 multi-session script above. The scripts assume this project's original local paths and synthetic fixtures. The application source, rules and normal builds do not require these scripts.
