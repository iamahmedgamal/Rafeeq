# Referral settings review and atomic audit, r173

Local post-311 implementation only. No production data, policy activation, point values, rates, reward reversals, roles, CI, or publication were changed.

The existing referral settings editor now captures the proposed values and the baseline in a review dialog. Cancellation keeps the draft. Inputs and refresh are locked during review. Dirty navigation uses the existing draft protection. The save handler has a synchronous duplicate-submit guard.

The transaction now saves the settings and the before/after audit entry together. Audit failure cannot leave changed settings behind. The existing comparison still rejects a stale referral baseline while preserving other current settings and point-rule keys.

Validation:
- 897 regular tests passed; lint and production web build passed.
- Real local Firestore rules test rejected an audit with a mismatched actor, confirmed settings unchanged, then accepted the valid paired settings/audit transaction.
- Actual referral component tested failed server read, retry, blank rejection, zero, draft refresh cancellation, review cancellation, save, sibling preservation, stale conflict, reload, empty ledger, and missing settings.
- Inspected updated 390 px light review and 320 px dark conflict screenshots. Explicit current/proposed labels avoid RTL arrow ambiguity.
- One initial rules fixture used an invalid synthetic role label. Fixed it to the application's existing superadmin role and reran successfully. No production role was changed.

This closes a save-integrity gap in an already-present settings control. It does not choose or activate referral/reward policy and does not resolve the separate B7 lifecycle limitations.
