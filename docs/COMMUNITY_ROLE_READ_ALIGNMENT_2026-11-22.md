# Stock community moderator read alignment, 22 November 2026

## Confirmed mismatch

The existing `community_mod` staff role uses `tickets + analytics`. The community navigation and moderation handlers accepted tickets, but the post/comment read rules required an explicit `community` field that the current staff-permission form does not expose. A stock community moderator could therefore open a tab whose unfiltered retained-history reads failed. Owner/superadmin were not affected. A prior successful fixture had manually added `community:true` and did not represent the stock role.

## Narrow local repair

- Existing explicit community grants and owner/superadmin read behavior remain.
- A compatibility branch applies only to the already-assigned `community_mod` role with `tickets:true` and an absent or true community field. An explicit false/null/invalid community value is not overridden.
- Only post/comment reads use this compatibility branch. It does not grant direct writes, payment/settings access or points-ledger reads.
- Tab/mount visibility requires the moderator audience plus its tickets permission, since the full pane also reads user/support context. Generic tickets-only support accounts do not acquire retained-history access.
- The staff form explains the existing role/tickets combination. No new role, staff-record migration, API action or production grant was created. Existing moderation handlers are unchanged.

## Verification

- Two pure access-predicate tests, including support-only/unrelated/no-ticket/invalid-explicit values and owner/superadmin cases.
- Three actual Firestore-emulator tests: stock and explicit positives; support/editor/ordinary/explicit-denial/no-ticket negatives with active-feed positives; no direct writes/payment/ledger access or unverified-account access.
- Complete73 rules/handler tests and629 regular tests pass; ESLint and production/local builds pass.
- Actual isolated UI: exactly `role=community_mod`, `perms={tickets:true,analytics:true}` loads a hidden post and retained deleted comment. Switching to support-only and explicit-denial accounts removes the tab and unmounts history. Final pixels inspected.
- The first UI history check selected the first post, not the seeded comment-bearing post. Its selector was corrected; no app defect was inferred from that measurement error. The final full UI run passed.

Independent focused QA passed at20:31 on pristine r49 plus all six patch files, applied with offsets only and no dropped hunks. Real per-role tokens confirmed stock-role post/deleted-comment reads, support/tickets-only/explicit-denial/staff-less/payment denials, and an unchanged successful server hide action. Independent predicate2/2 and rules3/3 tests passed. Actual stock-role UI loaded3 posts,3 reports and64 members, showed retained deleted history and the admin-only note; support/denied/moderator tabs stayed absent and owner UI remained unaffected. The supplied independent screenshot was inspected. This closes this local defect, not the whole B1 audit. Rules and hosting remain unpublished; no B5 score change.
