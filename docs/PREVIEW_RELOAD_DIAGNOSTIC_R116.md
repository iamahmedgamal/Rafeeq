# Specific AppPreview repeated-reload diagnostic, r116

Private diagnostic23November2026. No app code fix or source change afterr115. A1remainsPARTIAL; this is not a whole-app audit and does not close Ahmed's broader random-freeze report.

Actual built applicationr115, isolated Auth/Firestore emulators, verified synthetic non-owner staff. First sign-in goes through actual admin then navigates actual AppPreview URL. Repeated full browser loads alternatehome/products, asserting real#app-contentsettled.

Two runs with18secondsettlement limit reproduce on fullreload3: first0/1/2settleimmediately, fourth displays loading. Screenshot stored separately. Diagnostic CDP network tracker records pendingFirestoreListen/Writechannels and multiple aggregation/APIrequests. Tracker is global across navigations, so pending list may include oldpage requests; not proof that all remain currentlyactive. It records URLorigin+path only, no tokens or queryvalues.

A third run extends the observation window to80seconds. Reload3does recover by itself after58564ms; reload4immediate. Do not call this a permanent freeze or claim the earlier18secondfailure vanished. LocalHTTPstreamconnectionexhaustion or transport cleanup is a competing hypothesis, not an established cause. Earlier expectation of indefinite role loading is not verified.

useAuthRoleignores cached snapshots and waits for server/error for verified non-owner staff. That protects role freshness. No cachedprivilegefallback,rolegrant,time-basedauthorization or schema change was made. A bounded failure/retry interface may be useful but would need separate diagnosis and proper failclosedtests; do not treat as required fix based on this evidence alone.

Files: harness-local/preview-reload-diagnostic.cjs and cdp-reload-diagnostic.cjs; logs underdocs/research/preview-r116. Finalharnessallows80seconds and5reloads. Network-error screenshot from earlierfailure is evidence ofloading, not proof ofcause. No productionread/writeorcustomeraccountinvolved; emulators/QAserversstopped byexec/finally.

Fixed21A7acceptance recorded separately at64.29%=8DONE-LOCAL,11PARTIAL,2NOT-DONE. No percentagechange from this diagnostic. A13native limits unchanged; no deployment authority.
