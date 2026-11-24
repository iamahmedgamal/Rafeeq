# Independent bus and hub creation, r182

Local implementation only. The transport manager can now create independent cloud hubs and bus routes, separately from reviewed corrections bound to bundled identities. New hubs require explicit name, city and at least one destination. New buses require explicit line identity and route. Both require source HTTPS URL and nonfuture source-reading date. No coordinates, fare, current operation or verification are invented.

A random identity is captured before review; cancellation retains the draft. The r180 transaction rejects existing identities and atomically writes record, null-before version and audit. The actual customer hub and bus cards show separate manual/unconfirmed provenance and unverified fare/operation. Bundled corrections retain their original separate path.

Validation:909 regular tests, lint and production web build passed. Actual full built dashboard/local Firestore tested both creations, review/cancel, atomic audit, row readback and actual customer bus and hub cards. Inspected320dark creation previews and both320customer cards. Full93 rules tests last passed r180; no rule change here. No production data, research expansion, role, spend, CI, source push or deployment.
