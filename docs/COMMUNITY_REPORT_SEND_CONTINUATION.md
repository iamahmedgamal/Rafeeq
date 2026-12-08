# Existing Community report-send recovery

The report dialog previously closed after a rejected/null API response, discarding selected target/reason; network rejection had no local feedback and repeated clicks were unguarded.

The existing report workflow now captures target/reason/account, locks duplicate submissions, has a15-second deadline, retains the dialog on rejection or unconfirmed delivery and releases its lock in finally. Success closes only its captured report dialog. While sending, reason/cancel/block controls and Escape close are held so a later response cannot affect a different selected target. Account reset excludes old responses. Unconfirmed delivery warns against immediate resend; no idempotency or exactly-once claim. Report policy and server writes unchanged.

Normal-account client transport-mock acceptance: rejected409 response keeps exact personal-information reason/target and dialog; two immediate clicks create one attempt. Rejected network request retains state with explicit uncertain delivery. Later successful response sends same target/reason and closes.320px dark rejection/uncertain screenshots inspected, controls readable. These mocks do not assert live server delivery or automatic moderation behavior.

1083 regular tests, lint, production+emulator builds pass. No API/rules/production/package change.
