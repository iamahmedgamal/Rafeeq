# Remaining B4 reconciliation plan

Presence is delivered by PR27 and accepted with one confirmed-empty owner-session sample. Do not reopen that source or query it again for this plan. November26 owner-session settings was ready and existing Android release metadata rendered2.10.15/build319. These loaded observations do not establish other metric families.

## Existing UI costs, not permission to execute

| Family | Smallest current ordinary UI entry and bound | Decision |
| --- | --- | --- |
| Users, saved Google/guest/platform/version, DAU/WAU/MAU, firstSeen | Users tab: users1000 + profiles1000 + separate user-count aggregate (settings cached within same session). Server aggregation billed work is not bounded by returned documents. | Material but finite. Could reconcile user activity/provider sample in one selected session, using same loaded records. Do not run merely for another report. |
| Exact Auth providers/registered | Only shared Overview load currently invokes auth_stats: backend scans up to20000Auth records in500pages and additionally counts accountDeletions; ordinary UI also starts the large Overview batch. | Not a small isolated read. Do not call backend manually or trigger whole Overview under the accepted presence plan. Decouple metric families first or explicitly budget a later whole check. |
| Review queues, tokens, global user/event/install counters, payment/Pro sample, AI100 and charts | Overview button: up to5000events +1000users +1000profiles +200payments +100AI =7300document results, settings read, count aggregates, Auth scan, GitHub release query. Some source rules/aggregate work adds cost. | Too broad for a casual reconciliation. One-shot presence permission does not cover it. Need source-selective controls or a specifically budgeted reconciliation, not repeated refreshes. |
| AI detail7day/conversations | AI tab adds users1000 + profiles1000 parent data; child conversations150 plus server stats2000 + browser logs1000, before conversation opening. Opening a conversation writes audit. | Avoid this acceptance path until source reads are selectively requested/reused. No conversation opening, since it writes. |
| Referral ledger and historical points | Referrals tab parent users1000+profiles1000; child first101referrals plus settings read. | Partial loaded ledger can be reconciled once after a deliberate budget; not full history, not worth unplanned2101+reads just for a screenshot. |
| Release user-build distribution | Releases tab users1000 plus count aggregate and settings/manifest fetch. | Current Androidrelease metadata already rendered, but sample distribution still needs planned bounded read. No native install/publication implication. |
| Aged payments and product counts | Health or Products includes unrelated initial sources/audit/catalog reads. Health has optional operational probes. | Avoid health probes. Can reconcile separate aggregate result when UI supports isolated request; count scan/rule cost must be recorded, not called free because response is scalar. |
| Static content-health counters | Local dataValidation/status against bundled data. | Already deterministically checkable offline; no live production data query needed. Factual content freshness belongs to item audit. |

## Finite next choices

1. Keep current truth/definition/source labels and record unresolved live family checks, no fabricated global acceptance. Continue B1 support/export acceptance offline.
2. If B4 whole-row closure remains the next priority, implement one coherent source-selective read panel, no new endpoint or writes: users-only sample, Auth-only explicit expensive scan, separate queues/counts, bounded payment/profile/AI/referral pages. Show each bound/cost caveat and asOf, reuse loaded data. Review that full candidate once before a single planned acceptance per selected family. Do not add one-off microbuttons without a family-level plan.
3. A future budgeted Users-only tab visit is the lowest existing normal-UI route for several unresolved families together, but costs up to2000documents plus aggregate work and does not close Auth/AI/referral/queue families. No production read in this document was executed.

Queue source-state correction: before the explicit Overview request, list badges used loading while no queries ran. The ticket top card and all other metrics already used not_requested. Correction makes list badges use not_requested until requested, then loading while actually pending. Existing accepted presence session's four Firestore SDK transport fetches corresponded to settings and presence one-shot source requests; misleading loading list labels were not evidence of queue reads.
