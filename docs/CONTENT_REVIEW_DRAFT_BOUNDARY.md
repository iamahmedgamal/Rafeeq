# App-content retained draft boundary, November26

Actual behavior change: historical-version preview, published-override removal review, and server refresh ask permission without clearing dirty state in advance. The guard is cleared by successful source replacement/publication or intentional editor/record switch. Review cancellation and failed refresh leave the unchanged draft protected.

Before: cancelled preview kept exact form text but cleared dirty=false, allowing subsequent shared navigation to discard it silently. Removal-review cancellation and failed refresh shared that premature-clear helper.

After: actual AdminAppContent bundled with isolated read/history/preview provider. LocalUI proof verifies exact retained input and cancelable shared navigation after preview cancellation, removal cancellation and failed refresh. No save/restore/production call allowed in provider. Before patch replay fails at cancelled-preview lost-protection assertion; after patch all branches pass.320px retained-form pixels inspected, input/labels/source fields fit with normal scrolling.

Repro: `node harness-local/content-review-draft-build.mjs` then `python harness-local/content-review-draft-proof.py`. This is a synthetic provider with the actual component, not a claim of Firestore/native acceptance. Supplemental source regression ensures nondiscard boundaries do not route through destructive abandon helper. Existing success/history/atomic publish tests remain separate.

This closes one concrete cross-editor data-loss path in B1/B2. Whole B1/B2 remain open, no production owner record write and no source-freshness certification.
