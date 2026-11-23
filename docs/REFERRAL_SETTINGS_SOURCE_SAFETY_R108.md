# Referral settings source/save safety,private r108

The real referral dashboard formerly initialized15/5awards and enabled saving before its settings read succeeded. A failed read could leave invented visible values, then a cached/default-rule save could overwrite current sibling values. The same view's code-holder empty state could imply no members/codes even with unavailable profiles.

## Changes

- Read current settings from server with loading/failure/retry state. Clear retained form values during reload. No fallback award. Missing keys stay blank, explicit zero stays0. Invalid recorded types/negative/fractional values reject the source rather than coercing to zero.
- Disable inputs/save while source unverified or saving, and reject blank/negative/fractional/exponent/unsafe-integer input. Reload asks before discarding an edited draft.
- Save through a Firestore transaction with fresh current document and award baseline comparison. Conflicting award changes are refused; sibling rules and unrelated settings preserved. This is concurrency safety for the existing action, not a new reward policy or authority grant.
- Save success explicitly leaves historical awards unchanged. Audit failure, if encountered after committed settings, reports partial success and warns not to save again merely to repair logging. Settings and audit still are not one atomic operation, a retained limitation.
- Code-holder empty view distinguishes missing profiles from a confirmed empty result. Inviter count footnote identifies ledger identities independently from optional profile names. Historical points never projected from current rates.

## Proof

766regular tests;84rules/handler tests;lint;production build. Actual component with synthetic emulators: forbidden settings blank/disabled, retry loads real0/5, blank does not become0, save12/0preservespost0/like4/sentinel/unrelatedfield, concurrent27award prevents attempted14write, reload accepts27, missing settings remain blank/disabled. Discard-cancel keeps draft. Independent ledger retry confirmed-empty produces0while missing profile/code-holder result remains unavailable rather than false empty. No production settings writes or real reward grants.

Inspected390failure/save/conflict,320darkmissing and768/1440sample pixels. First pixels revealed narrow save button wrapping after message, fixed layout and re-rendered. One first harness run passed state assertions then failed only screenshot heading selector; correctedh2/h3selector, full rerun passed. Final artifacts/logs included.

No new API,rule,role,entitlement or billing change. No deployment,release or notification. Published305untouched. B1/B4/B7remain their prior original states; bounded referral safety is not all-dashboard/analytics/rewards completion.
