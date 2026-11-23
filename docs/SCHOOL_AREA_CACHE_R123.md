# School area-cache correction r123

Private correction to r122, 23 November 2026. No deployment. A9 remains PARTIAL and fixed21 remains 64.29%.

Banha's ministry-supported area removed an old Ramla suffix. Name+area is an existing directory identity key, so old cached Ramla data could have reappeared as a duplicate despite reviewed address protection. Added a record-specific areaAliases entry for that exact prior label. Directory merge resolves this same identity in either catalog order. No broad campus matching, name-only matching, or nearby-campus merge. A different area with the same name remains separate in regression tests.

Area is now a field-specific evidence type. The reviewed Banha area remains protected against an unreviewed cache overwrite, and its source/date displays beside the reviewed address. Existing fields and coordinate warnings remain unchanged. UI at390x844 inspected directly: single Banha result, current area, address and both evidence lines readable, map search only.

790 regular tests, lint and production build pass. Source/cache regressions include actual prior Ramla label in both catalog orders plus unrelated-area exclusion. Actual Schools five-card proof rerun. Logs in docs/research/schools-r123. Screenshot r123-banha is decisive visual evidence. This checkpoint supersedes r122 source.
