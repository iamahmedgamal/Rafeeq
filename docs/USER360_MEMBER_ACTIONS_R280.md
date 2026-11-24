# r280 User360 member actions

Local only. Main User360 still had separate direct mute/verify and vague ban-review paths. Actions now fresh-read exact member, review identity/current restrictions/verification and replacement semantics, bind account and send captured expected state. Existing users permission for verification retained, no role widening. Returned mute expiry now reflected in panel state.

Verification endpoint now requires existing profile, rejects changed reviewed flag, revision-fences flag+create-only audit in one commit, then retains existing author snapshot cascade. Three actual endpoint cases: missing/permission/stale; forced failure no partial flag/audit; concurrent verify one200/one409 and one audit preserving731points.

Actual UI mute cancel/no request then exact confirmed save; verify cancel then exact confirmed save with expected flag passed. Native confirmation text inspected programmatically for full identity/state/semantics, not claimed as screenshot proof. Resulting320px User360 action layout screenshot visually inspected.

User360 post deletion now reads exact live post, verifies author matches open user, reviews full current content/identity/state, captures account and uses existing atomic admin_moderate with content baseline instead of separate delete_item path. This last deletion path still needs actual UI cancel/save proof before acceptance.

976regular/lint/emulatorbuild previously passed before last deletion-path change, rerun required. No new production deployment or owner data changes.

r281 actual deletion UI passed: fresh exact post/state/full body reviewed, cancel sends none, confirm sends once to admin_moderate with exact author/content baseline. Last deletion-path acceptance gap closed for this case.976regular/lint/exact emulatorbuild pass after code change. No production save/deploy.
