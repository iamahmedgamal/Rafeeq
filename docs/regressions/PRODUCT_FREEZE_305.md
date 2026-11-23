# Product-directory CPU freeze, emergency305candidate

Exact delivered304APK assets reproduced offline using a fresh local browser profile:13,445ms main-thread task and13,537ms maximum timer gap. The loaded fallback had2571OpenFoodFacts records. Navigation could not run during synchronous work while the painted screen still reported loading.

Root cause: currentProductClassification called findBrandReference for every row on every render. That repeatedly scanned and normalized all brand aliases and reference rows. The family-policy lookup amplified that repeated work. The standalone2571-row pass took11.1seconds on the test host.

Fix: immutable first-match exact-alias, direct-reference and campaign-target indexes built once; same precedence and outputs; memoized confirmed records by records/criteria. No new identity inference, policy/data change or saved-record mutation. Exhaustive existing alias/reference/relation parity plus explicit unknown identity tests compare against the previous implementation.

Same offline actual entry harness after fix:114ms maximum main-thread task,182ms maximum timer gap, no task over200ms. Standalone2571-row classification2.7ms. These are host measurements, not a promise for every physical device. Local comparison script is read-only and blocks all HTTPSrequests. Native repeated entry/AndroidBack evidence is required independently before publication.

Published304remains immutable. Private travel checkpoint b18835f is not included. Version305is a separate emergency candidate under the user's explicit23November12:22Cairo approval. No forced update or data clearing.
