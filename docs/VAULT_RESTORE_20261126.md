# Local Vault restore candidate, 2026-11-26

Base: 220ae25c5d8f70004a7fba443d52e4e536f71659. Local preparation only. No production records used, no release or Android changes.

## Existing behavior and concrete changes
The existing importer already required an empty Vault and existing entitlement/file limits. It accepted a docs array, changed metadata before writing each document in a separate transaction, and did not reload restored documents. This candidate keeps empty-only and the current limits.

It previews/cancels a selected file, validates all records and identities before persistence, checks the original encrypted backup PIN and decrypts every encrypted record, and restores documents, removes a stale biometric key, and records a commit marker in one IndexedDB transaction. A local journal holds before/after metadata. Recovery rolls metadata forward only when its matching commit marker exists; otherwise it restores the previous metadata. A metadata write failure leaves the journal for the next open. Journal failure before database opening changes no documents. UI success follows persistence/recovery, not the file selection.

AES-GCM, PBKDF2, iteration defaults, key derivation, metadata names, encrypted row fields, database version, and v2 export format are unchanged. Versionless/v1 compatible plain records and v2 encrypted records remain readable. Mixed plaintext/encrypted backup records are validated and sealed using the backup key before commit. Importing a plain backup into an empty already-PIN-locked Vault preserves that current PIN. A legacy-locked Vault must first unlock normally.

## Operation coexistence
A shared origin Web Lock serializes current-build restore, PIN unlock/setup/removal, biometric registration/unlock, read-with-migration, save/edit/delete, active selection and backup export. Metadata identities are checked at entry, with delayed-auth/pre-write rechecks. Storage events invalidate other documents' in-memory keys and hide documents until reload. Local explicit locking increments a session epoch so delayed biometric success cannot revive/persist the previous session key. Unsupported Web Locks engines retain existing PIN unlock/setup, edit/save/delete and export through a same-document guard plus identity/session/journal checks. Restore alone is unavailable there with specific copy. This is not cross-document serialization. A pending restore journal blocks the entire Vault with an update-without-clearing-data explanation; unsupported engines never guess recovery or reset the journal.

## Evidence
- Entire candidate: 1193 Node tests passed, lint passed, production build passed (existing chunk-size warning).
- Actual React Vault, real Chromium IndexedDB/WebCrypto, synthetic fixtures only, network HTTPS blocked.
- Plain restore and rendered document, cancel and duplicate input rejection, nonempty Vault refusal without overwrite.
- Encrypted restore, lock, PIN re-unlock, retained current PIN when importing plaintext.
- Before/after marker recovery, transaction abort with no rows committed, journal write rejection before DB opening, metadata write failure retaining the journal followed by successful recovery.
- Shared-lock serialization, delayed synthetic native biometric completion, second same-origin document lock contention and storage-event invalidation, delayed stale-key registration refusal.
- Actual PIN setup/removal, legacy unlock/migration, edit/save/delete and persisted state checks.
- Unsupported locks: actual PIN setup, lock/PIN re-unlock, edit/save and encrypted export remain functional; restore refused; a pending restore journal blocks access and is retained.
- 320px preview, encrypted re-unlock and unsupported read-only screenshots inspected. The PIN setup width/wrapping issue found in review was fixed.

Run `node harness-local/vault-restore-build.mjs` then `node harness-local/vault-restore-proof.cjs` after a production build. Harness stubs subscription/reminders and biometric hardware authentication, not Vault/crypto/storage logic. The harness uses the existing local CDP driver.

## Revised identity and session proof
Validation now returns decrypted normalized records, rejects inner id/createdAt overriding outer identity, and reseals records before storage. Actual restore/export-by-reading-the-same-v2-format/reimport proves exact id, createdAt, category, title and image fields, with stored outer keys limited to id, createdAt and enc and no nested enc in decrypted data. The export button itself is exercised separately. Explicit local locking during delayed PIN derivation and delayed biometric checkKey is proved not to reopen/render documents. Registration checks after key persistence and removes an orphan key if the session changed. Save completion checks the session before UI state.

## Limits, not closed by this candidate
- An already-open older app build that never requests this Web Lock cannot be made cooperative by this code. Restore copy instructs closing old Rafeeq pages first. Tests cover current-build documents plus stale identity checks, not arbitrary hostile/uncooperative writers.
- Existing PIN-removal/legacy migration remains per-document and is not crash-atomic. This candidate serializes those existing operations with restore, rather than claiming to redesign their crypto migration.
- Actual Android biometric hardware and native file handling are not device-verified. Capacitor v6 publishes WebView 60+ support (https://capacitorjs.com/docs/v6/android), while Chrome introduced Web Locks at 69 (https://developer.chrome.com/blog/new-in-chrome-69). We therefore preserve existing flows without Web Locks, disable only restore, and make no claim that fallback operations serialize across documents.
- Browser-origin storage deletion/account deletion outside this mounted workflow is not made an atomic Vault transaction here.
- Recovery needs localStorage to become writable; persistent storage failure leaves a clear blocked state and retains its journal/backup. No automatic destructive reset is provided.

A phased deployment could first distribute operation coordination, then enable restore only after old clients are no longer active, but the current system cannot prove that all old clients have closed. No code-only exclusion claim is made here and no such rollout was executed. Old/noncooperative writers can still race metadata and individual old-build writes against restore, despite this candidate's own one-transaction docs commit. Manual close-pages guidance reduces risk but is not proof. Publication review must explicitly accept that residual limitation or hold restore for a separately designed protocol.

## Import initiation session fence
The import captures identity and session epoch before file reading, validates that captured session after file read, backup PIN derivation, validation/decryption and resealing, before entering restore, before journal creation, after DB open and inside the final count callback before additions. Explicit lock during helper resealing aborts without a journal or writes; a lock after a valid commit still leaves recovery intact but blocks rendering decrypted content. The actual proof delays file reading and backup PIN derivation, explicitly locks locally, resumes and verifies no documents committed and no session reopened. A helper reseal-time session invalidation likewise proves no rows/journal.
