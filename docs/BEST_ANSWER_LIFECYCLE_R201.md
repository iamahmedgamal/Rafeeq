# Future best-answer rewards and reviewed configuration, r201

24 November 2026. Checklist item5, local implementation only. Owner approved exact future-only transfer/withdraw semantics at10:39:43 in quote reply to10:39:05 proposal;10:39:57 voice requests dashboard configuration. No deployment, live policy save, migration, old-award rewrite, cash debt, temporaryPro or cosmetic revocation.

## Behavior and legacy boundary

A server-managed rewardPolicies/bestAnswer document activates the new path only when explicitly saved. Absent document preserves existing legacy first-answer earning unchanged. Already marked version1 awards still unwind if the configuration becomes absent. Unmarked historical awards and previously accepted unmarked questions are never migrated.

New marked events capture original bonus, Cairo month and policy version. The currently accepted undeleted answer holds that bonus. Replacement atomically transfers profile bonus/count, qualified reputation, spendable credit and original-month rank; deletion of accepted comment or its post atomically withdraws and clears acceptance. Repeated requests are no-ops or revision conflicts. Same-author replacement does not duplicate counters. Lifecycle history and version guards share the commit. Existing unknown fields remain. Paused/ineligible new selections record a zero marker, so a later replacement cannot accidentally fall into legacy earning.

After earned credits were spent, withdrawal may create an internal negative spendable balance; future earning offsets it. Store API exposes available floor0; existing grants are unchanged. No monetary debt. Existing balances include historical credits and are not converted or erased.

## Configuration and security

Dedicated owner-checked endpoint via existing community API, no new API count. Dashboard can set future bonus0–100 and pause new awards, with captured value/revision review, cancel, conflict lock, atomic policy+before/after audit, failure retry instructions and navigation protection. Existing marked awards keep original amount/month and continue unwind while paused. Fixed approved semantics are explained, not offered as arbitrary unapproved modes. Invalid authoritative policy fails closed. Absence is explicitly labeled as legacy path retained, not rewards globally off.

Initial WIP used public settings/app, which inherited settings-staff direct-write privilege and could bypass new audit. Corrected before commitment: authoritative document is server-managed under existing default client denial. No role/rule changes. Injected settings/app.bestAnswerPolicy is ignored. Existing generic legacy bestAnswer editor is labeled legacy, new policy belongs to reward store.

## Evidence

943 regular tests, lint and production build pass. Existing bundle warning remains.97 full rules/emulator tests pass, including settings-staff inherited app write allowed, direct new policy and lifecycle write denied. Handler tests use synthetic authentication boundaries and real isolated Firestore, never live records. They verify absent-policy legacy earning, award, failed replacement rollback, transfer, negative spent offset, API floor0 for actual negative recipient, retained grants, deletion/repeat, owner-only configuration, explicit failed read, failed save rollback, conflict/fresh save/stale repeat, ignored public policy injection, malformed authoritative policy failure, pause marker, and historical unmarked preservation. Separate planner real-commit proof covers original month/value despite changed settings and duplicate concurrent commit rejection. Fixture race initially replaced entire settings, corrected fixture to preserve sibling data; tests then passed. No application security changed to make fixtures pass.

Actual dashboard component with synthetic API verifies review/cancel no write/draft retained, conflict disables repeated confirmation, captured revision/value submitted, successful save locks until fresh read.390/320 dark review/conflict pixels inspected. No physical/native/audio proof follows from this UI test. Six tone files remeasured0.6–1.1sec and current existing radio lifecycle harness passed, still not hardwareaudibility.

## Remaining

Local technical slice, not full B7 or1–5 closure. Compatible deployment, exact signed candidate, actual hardware evidence forA13/A2/A10 and owner freeze verification remain. Production activation is separate: no policy saved here, no live balance read or altered. Existing legacy best-answer and vote/referral behavior outside new marked lifecycle remains intentionally unchanged. All original large scope criteria stay at their prior score. Two unrelated studio-pagination edits remain parked and excluded.
