# r59 local currency safety checkpoint

This checkpoint does not choose a new currency provider and is not ready for publication. Ahmed requires all rates and the calculator to remain inside Rafeeq, free of charge, with fresher-than-daily data if a supported permitted source can provide it. He has not accepted an hourly compromise or external Google links.

## Implemented locally
- Reject missing/invalid/future/over-age source timestamps instead of calling fetch time a quote timestamp.
- Reject malformed/nonpositive/nonfinite rates, wrong base and unsuccessful provider results.
- Preserve full cross-rate precision until final display. 100 USD at53.813894 gives5381.39EGP rather than5381.00.
- Use a new validated cache format. Old rounded caches are not silently trusted.
- Refresh on visibility and hourly checks, with coalesced in-flight requests. The current provider still updates daily. Client checks do not create newer provider rates.
- Show source attribution, full Cairo source timestamp, actual source cadence and failed-refresh warning. Hide quote/calculator if the source is older than48hours.
- Retain the in-app calculator. No external quote replacement.

## Proof
661regular tests, lint and production build pass. Isolated real component proof with external networking blocked verifies full precision, reciprocal direction, source/time/frequency/attribution, stale warning and too-old quote suppression. Mobile pixels inspected in ready, failed-refresh and expired states. Fixture values/times are synthetic, not new current-rate claims.

## Not completed
Faster provider production permission, final provider integration, final source freeze, new matched Android proof and public release. No account signup/provider outreach/main promotion in this checkpoint. API entry count remains12; Firebase/rules/server/signing/update identity are unchanged fromr58.

## Existing r58 proof
Private run45062925869 succeeded at exact sourcecff81ca2b05382f977a563f21b19e670a9676cc3, signed2.10.8/build300APK SHA256f63ea9b95f37b71504c49eb3227c7f185fc240beb80fa096e83b3435d96388de. Signed299to300emulator upgrade and seven offline navigation/cold-launch screenshots passed and were visually inspected. This proof does not coverr59currency changes. All original data/dashboard/physical-device/random-freeze limitations remain.
