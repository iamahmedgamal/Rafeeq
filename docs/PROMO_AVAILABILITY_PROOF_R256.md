# Promo inventory availability reporting

24 November2026,18:51 Cairo, local only.

Inventory previously showed use counts but no expiry/start/availability status. CSV labeled every non-paused/non-revoked code active, including expired/inactive/exhausted records. Both now distinguish revoked, inactive, paused, future start, expired, exhausted and provisionally available. Invalid dates are marked for review, never positively labeled available. Row shows original start/end; CSV includes original dates and active/paused/revoked flags as well as derived status.

This is reporting only. Backend redemption policy unchanged. Exact backend date comparisons and default use limits are tested; provisional availability explicitly says the server checks activation. Status is evaluated at render/export, not a continuing timer or guarantee for a particular user's redemption.

Three tests cover states/date boundary/default use count and CSV fields. Actual dashboard rendered six fictional states correctly; dark320px inspected, readable date/status and actions.964regular tests,lint,production build/current emulator build pass; rules unchanged since98pass. No live code issuance/redemption/payment/refund/policy writes or rollout.

Final local batch cross-compatibility18:53:964regular/98rules/lint/production build pass. Actual31dashboard first-view desktop/mobile harness passed against current r256 emulator build. This remains bounded first-view coverage, not a replacement for the operation-specific proofs or full website/dashboard closure.
