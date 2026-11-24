# Independent family QA creation, r177

Local implementation only. The existing family guide editor can now add an independent sourced question/answer record, not only edit existing QA records. A new random identity is captured before review and reused across cancellation/retry. It never replaces a similarly named built-in guide.

Required source/date and question/answer validation applies equally to creation. The review explains the independent addition, shows its source and date, and labels it unconfirmed. The transaction requires the chosen identity to be absent and writes a null-before/create audit atomically. Collision blocks the save. Cancellation retains the draft; success adds the actual saved row to the manager and invalidates reference cache.

Validation: 904 regular tests, lint and production web build passed. Actual built full dashboard and local Firestore exercised existing edit/conflict flow plus new independent creation, review/cancel with retained draft, saved row, create audit and actual customer QA card/source label. Inspected final320px dark create review and320px customer card screenshots. No production content, clinical policy, role, spend, CI or publication changed.

The bus note field introduced in r176 is now displayed on the actual customer bus card rather than remaining manager-only text.
