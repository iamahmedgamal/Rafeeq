# Shared public-settings subscription transport, r169

24 November 2026. Implements Ahmed's01:47:57resource-budget steering within the integrated application work. No production probes or paid resources. Not an attribution of the aggregate140Kdashboard reads.

## Scope

Multiple simultaneous usePublishedConfig consumers of the same settings document previously created separate realtime watches and separate2.5second fallback reads. appContent, liveControl, entitlements and cardTemplates have overlapping hook consumers in current source. Active consumers now share one document watch and at most one delayed fallback probe per subscription lifetime. This is only the existing public-settings hook, not private user/account data.

No stale TTL or security-policy delay was added. Each consumer retains its own normalizer, cache key,8second status timeout and permission/offline state. Successful server changes fan out immediately. Cache-only snapshots are not promoted as server proof. A consumer leaving does not stop another consumer's watch; the final consumer leaving clears the timer, unsubscribes and removes the shared entry. Remount starts fresh. Late fallback success/failure cannot overwrite a newer live response, and stopped transports cannot update a new lifetime. No automatic retry loop was added. Existing Firestore SDK reconnect behavior remains.

## Evidence

889regular tests, lint and production build pass. Existing large-bundle warning remains,12API unchanged/no rules change. Six new transport tests cover dedup/probe, late subscriber replay, immediate policy updates, isolated kinds, partial/final unmount, fresh remount, cached-event rejection, permission-error fanout and delayed fallback failure after live success or fallback success after a subsequent permission denial.

Actual React usePublishedConfig consumers with independent synthetic Firestore boundary prove one watch for two consumers, immediate shared updates, no premature unsubscribe on partial unmount, late subscriber current event, denial fanout, recovery, final unsubscribe and fresh remount. Counter result: two watches across two distinct lifetimes, zero fallback probes after prompt server updates, one final unsubscribe before the second lifetime.320lightdenied/darkready pixels inspected, readable/no overflow. This is not production quota measurement or actual Firebase recovery proof.

## Quota-aware remaining execution

Keep tests local/synthetic first, gather required live assertions into one bounded post-reset compatibility check, stop on quota errors, and inspect current free capacity/budgets before any heavy native run. No additional CI run is authorized by this change. Do not claim that test traffic caused the140Kaggregate. No admin presence/listener/read semantics were silently disabled. Source-only inventory notes eager admin loads and unbounded presence as separate candidates requiring preserved metric/readiness semantics and actual proof, not a quick quota workaround.

Immutable310/c1472e3 remains the source-matched private Android baseline. r168+r169source needs eventual exact-source native verification if selected for release. Publicmetadata305 unchanged. Fixed21score66.67% unchanged, broad original data/editor/physical proof remains open.
