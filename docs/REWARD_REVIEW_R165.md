# Reward catalog and grant review, r165

24 November 2026. Private original B1 workflow follow-through. No change to reward costs, default values, earning policy, exclusive targets, points spending or owner-only access.

## Changes

- Catalog save now captures exact identity, loaded revision, titles, type/target, cost, duration, stock, per-user limit, minimum reputation, visibility and season in a review. Cancel retains form without a write. New drafts get a captured stable ID before submission.
- Administrative grants review exact UID, kind, target and days. Copy explicitly states the existing behavior: expiry is set from time of save, not automatically added to an existing expiry. It asks the editor to match UID from the user's profile; it does not pretend to resolve the UID to a person's name.
- Source loading/failure/stale-after-save disables mutation controls. An explicit refresh retries failure. Source scope is labeled latest100 catalog rows/latest25 redemptions, not complete history.
- Forms and review controls lock while requests run. Navigation is blocked during submit, and dirty drafts use the existing discard boundary. Errors stop resubmission within the same review and warn to check existing outcome after connection loss. No automatic mutation retries.
- Catalog rows carry their Firestore revision. The new editor submits it and the handler rejects a changed/deleted/created-in-the-meantime baseline before the existing atomic catalog-plus-audit commit. Existing counters/unknown fields stay preserved. Older callers omitting the expected revision remain compatible but do not get the new stale-editor protection; updated client and server must ship together.

## Verification

879 regular tests, lint, production build and87 rule tests pass. Existing bundle-size warning remains. No rules changed.

Actual current community handler against isolated Auth/Firestore: create one synthetic reward; list revision; concurrent change then old-revision save gets409; fresh revision saves; redemption count9 and unknown field retained; duplicate create-with-absent-baseline gets409; ordinary nonowner denied; synthetic exclusive grant succeeds and absent target gets404. Owner identity is used only inside the isolated authentication emulator; no production identity/account was created.

Actual AdminRewards component with synthetic API services: source failure locks controls, refresh recovers; exact review and cancel produce no write; conflict captures revision and prevents immediate repeat; grant cancel has no write; held grant locks fields/modal/navigation and submits captured target/days once. Inspected320px light catalog review and dark grant review pixels; corrected Arabic word breaking in the grant explanation and re-inspected.

## Limits

No real catalog edits/grants/redemptions, payments, production records, APK or deployment. UI tests use mocked service boundaries; handler behavior is separately real-emulator-tested. No full large-history/redeem-store/all-B7 acceptance. Current existing grant expiry policy and lack of profile-name resolution are disclosed, not changed. Frozen21-row score remains66.67%, with no promotions. Native309/public305 unchanged.
