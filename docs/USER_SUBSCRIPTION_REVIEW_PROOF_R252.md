# User360 subscription action review

24 November2026,18:39 Cairo. Local only.

Grant/extend and revoke now capture recipient UID/name/email, action and selected days before confirmation. Review explains existing active-expiry extension semantics and explicitly states revoke is not a refund. Cancel performs no action. Busy actions are disabled; completion only updates the same still-open account. Existing promo backend, entitlement rules and audit behavior remain unchanged.

- Three unit tests cover frozen recipient/action/day capture, valid1–365integer bounds, revoke without irrelevant days, and refund wording.
- Actual dashboard/API/emulator proof: cancel grant creates no subscription; confirmed30-day grant creates active subscription and grant audit; revoke review cancel preserves active state; confirmed revoke makes subscription free/revoked and clears profile Pro appearance expiry.
- Dark320px actual pixels inspected. Per parent feedback grant/revoke actions now use full-width mobile rows instead of tall narrow word stacks. Desktop retains two columns.
-958 regular tests, lint and current emulator build pass. Last unchanged-rules suite98pass at r251.

No live user/account/subscription write, policy activation, release notes or rollout. Remaining cross-session subscription mutation races and every payment/refund/expiry branch are not closed by this UI review proof.
