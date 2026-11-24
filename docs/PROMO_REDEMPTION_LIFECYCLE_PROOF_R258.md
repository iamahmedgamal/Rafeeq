# Promo redemption and refund-record boundaries

24 November2026,19:22 Cairo. Isolated actual API/Firestore proof only, existing policy unchanged.

Actual fixture proof covers expired/future/paused/revoked/exhausted rejection without subscription grant; concurrent last-use redemption by two accounts produces exactly one success, one count and one redemption; duplicate redemption rejects; forced atomic grant abort leaves no redemption/subscription and no count increase. Existing active subscription extends exactly7days from its expiry and preserves startsAt. Stale reviewed flags reject without overwriting current pause.

Recording an already-made fictional refund changes only payment status and one audit with previous/next state. Subscription stays byte-identical; settled refund cannot reopen. This is not a refund transaction, cancellation of subscription or proof that money moved. No wallet/provider action executed.

Rate-limit writes are expected even on failed redemption; test resets those only inside emulator fixtures. External services refused. No production code/policy changes for this proof. Remaining real provider delivery/payment/refund, all permutations and physical customer effects are not claimed.
