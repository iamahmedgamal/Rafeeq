# Users profile-source failure, r56

Local source-only follow-up from r55. B4 remains PARTIAL; the accepted54.76% is unchanged. No production role/rule/account/record changes.

## Reproduced defect

The actual full app, parent loader and Users route were used with two synthetic users. A valid matching Pro profile was loaded and Pro selected. Only communityProfiles reads were then denied in disposable emulator rules; user reads continued successfully.

Before repair, Pro became unknown in the metric card but the selected Pro table said no data and its filtered CSV export remained enabled. That combined a failed join source with a confirmed-empty result.

## Narrow correction

A Pro-filter result now requires profilesLoaded. If that source is unavailable, the table is replaced by an explicit profile-source warning and filtered export is disabled. Switching to the all-users filter remains usable; this is not a blanket block on successful user reads. The existing direct refresh permits retry.

## Actual after-proof

- Profile-only denial: users remain loaded, warning appears, no false-empty table, export disabled.
- Switching to all users shows both records and enables the unrelated export path.
- Restoring the exact normal rules and pressing refresh recovers the Pro row on the same mounted page, without reload.
- A separate confirmed-empty profile fixture produces Pro0 and a genuine empty filtered result, not an unavailable warning. The empty export path is enabled only in that successful-source case.
- Before/after desktop, narrow mobile denial and confirmed-empty pixels were inspected. The recovery image was also inspected.

The synthetic rule switch is in a loopback-only harness endpoint enabled only by RAFEEQ_QA_PROFILE_FAILURE. It replaces the matching profile read rule in the emulator's in-memory rules, not the source rules file. The normal branch restores the original rules. The confirmed-empty branch removes only the known seeded synthetic profile. No production service or general-purpose rule-edit path was added.

## Checks and handoff

647 regular tests pass, no failures/skips. Lint, production build and isolated target build pass. The focused full-app before/after proof passes; no broad passed audits or new native run were repeated. All QA processes ended.

At the profile-source repair stage, r55 was preserved and API/server/rules/Android/Firebase/signing/update/Vault/package paths were unchanged. The same r56 checkpoint later adds the release workflow ordering guard described in LAUNCH_READINESS.md, with its own tests. That changes the workflow and evidence checker, not the signer, package or protected application identities. Earlier rules/handler, other metric and native results remain their earlier evidence, not fresh claims.

The current release-planning priority is Ahmed's code-first/data-later proposal. See REMOTE_DATA_RELEASE_SPLIT_2026-11-22.md. The wider original scope remains open; this defect does not create another acceptance-row promotion or publication approval.
