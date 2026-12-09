# Firestore rules tests

The security rules in `firestore.rules` are the only thing between one user's records and another
user's client. They are tested against the real Firestore emulator, with the real rules file loaded,
by `tests/emulator/*.test.mjs`.

## Run them

```
npm run test:rules
```

That is the whole command. It starts the Firestore emulator on the port in `firebase.json` (8085),
runs every file in `tests/emulator/`, and shuts the emulator down again. Nothing else to start by
hand and nothing to seed first.

## What it needs

| Thing | Why | Present here |
| --- | --- | --- |
| Node 18+ | `node --test` | v22 |
| Java 11+ | the Firestore emulator is a JAR; without a JDK it will not start | OpenJDK 11 |
| `firebase-tools` | the `firebase` binary in `npm run test:rules` | a devDependency, so `npm ci` provides it |
| network on the first run | the emulator JAR is downloaded once and cached | — |

`JAVA_HOME` does not need to be set when `java` is on `PATH`; set it if the CLI cannot find a JVM.

The port comes from `firebase.json` (8085). Every test file takes the address from
`FIRESTORE_EMULATOR_HOST` when it is set and falls back to `127.0.0.1:8085`, so a run that lands on
another port still works.

## When it will not start

- **`Port 8085 is not open`** or the run dies immediately: an earlier emulator is still alive and
  holding the port (a killed run leaves the Java process behind). Kill it and run again:
  `pkill -f cloud-firestore-emulator`.
- **`Could not spawn java`**: no JDK on `PATH` and no `JAVA_HOME`. The unit suite does not need Java;
  this one does.

## Why it is not in CI

Nothing builds or runs on GitHub: that allowance is Ahmed's and it was being spent by scheduled
triggers (see the header of `.github/workflows/pr-check.yml`). Every workflow here is
`workflow_dispatch` only; `.github/workflows/android-apk.yml` does run `npm run test:rules`, but only
when someone starts it by hand. So this is a **local gate**: run it
before handing over a patch that touches `firestore.rules`, the sync layer, or anything that writes
to Firestore. The numbers belong in the hand-over note next to `npm test`.

## What is covered

| Collection | Covered by | What it pins |
| --- | --- | --- |
| `users/{uid}/expenses` (the manual log, the transit log, «مشاويري») | `userDataIsolation.test.mjs`, `userDataSync.test.mjs`, `tombstoneShape.test.mjs` | owner reads and writes their own; a stranger, an anonymous session and a forged `owner` are refused with `permission-denied`; a hard delete is refused; a tombstone replaces the document instead of merging into it |
| `users/{uid}/family` (members, growth, labs, fevers, vitals) | `userDataIsolation.test.mjs`, `userDataSync.test.mjs` | the same, on a medical record |
| `users/{uid}/meds`, `khatma`, `budgets` | `userDataSync.test.mjs` | the same rule block, one collection each |
| `communityProfiles` | `userDataIsolation.test.mjs` | a public `get`, a signed-in `list`, and no client write at all, the owner included |
| `communityPosts` (+ comments) | `userDataIsolation.test.mjs`, `communityAdminAccess.test.mjs` | an active post is readable, a held one only by its author, an anonymous session reads none, and writes are server-only |
| `families`, `familyInvites`, `medLogs`, `familyGuides` history | `familyGuideHistoryR179.test.mjs`, `firestore.rules.test.mjs` | membership scoping and the renewal grace |
| `tickets`, `events`, `paymentRequests`, `paymentReceipts`, `promoCodes`, `subscriptions`, `rateLimits`, `rewardGrants`, `aiConversations`, `auditLog`, `settings`, `admins` | `firestore.rules.test.mjs` and the `*Atomic*` files | server-only writes, staff scoping, per-account caps |

## What is not covered, and why

- **Vault files.** The vault is an encrypted IndexedDB store on the device (`src/components/Vault.jsx`)
  and has no Firestore collection, so there is no rule to test. A vault document never leaves the
  phone.
- **Deleted-account purge.** `api/account.js` deletes with a service account, which bypasses rules by
  design. It is covered by its own unit tests, not by this suite.

## Writing a new one

Each file builds its own `initializeTestEnvironment` with its own `projectId` and the real
`firestore.rules`, then asks for a client with `authenticatedContext(uid, { email, email_verified,
firebase: { sign_in_provider: 'google.com' } })`. Use `assertSucceeds` for what must work, and the
`denied()` helper in `userDataIsolation.test.mjs` for what must not: it asserts the failure code is
`permission-denied`, because a request that dies for another reason never tested the rule.
