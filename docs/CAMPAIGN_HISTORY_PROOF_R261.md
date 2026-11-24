# Campaign history continuation, local r261

24 November 2026. Production remains2045ac5. Local acceptance only, no campaign sent and no owner data changed.

The previous latest15timestamp query is replaced by explicit25document-ID ordered pages with one lookahead. This includes messages without a timestamp. Provider document identity overrides embedded identity. Arabic text states the order, loaded scope, absence of a frozen snapshot, and that scheduling is not delivery evidence.

Actual dashboard running against Auth/Firestore emulators loaded68fictional messages, half without timestamp, through25/50/68. Denying the next query kept50rows and cursor; reallow/retry reached68without duplication and removed the next button. Refresh reset to25. A true undated last row was reachable. Dark320px screenshot inspected: cards, IDs, undated labels and text fit. Header screenshot also inspected separately.

Tests970PASS, lint PASS, emulator build PASS. The previous test that required history clearing alongside the audience sample was updated to require separate history refresh. Sample users/tickets/tokens still clear at reload; independent history preserves prior verified rows on failed reads. Two helper tests cover page ceiling, lookahead, real IDs, empty results, and overlap merge.

No change to recipients, sending/notification semantics, roles, security rules, Android, owner content, or authored release notes. All targeting/privacy/device/concurrent history combinations remain broader acceptance work. No overall score change claimed.
