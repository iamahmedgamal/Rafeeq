# Best-answer item5 activation readiness, r204

24 November 2026, 11:26 Cairo. Readiness and compatibility proof, not deployment or activation approval. No source change to signed312. This document is internal technical evidence, not an owner-facing handout.

## Current source of truth

- Live https://rafeeq-eg.vercel.app/build-info.json returns2.10.13/build305/2bba05284ffd29c678cf589cf6b856633e505110/main at11:23. GitHubmain returns the same SHA.
- Vercel https://vercel.com/iamahmedgamalag-1645/rafeeq/G2xAX123ypEnQzDAzyUdbcUqJ97G is Ready/Production/Current on the same source. Native312 still calls this production origin. An offline APK proof cannot validate live reward behavior.
- Vercel dashboard confirms Hobby. https://vercel.com/iamahmedgamalag-1645/~/usage shows813.86MB/10GBdeploymentstorage,2.3K/1Minvocations,4m12s/4hCPU. BuildCPU13h52mshown, but current daily build allowance was not established. Monthly headroom alone is not proof a new build is allowed.
- Firebase https://console.firebase.google.com/project/rafeeq-22196/overview confirmsSpark/no-cost. Reads171K is from chart rangeNov17–23, not a currentNov24dailyquota reading. Headroom remains unverified. No productiondata/API reads, writes or listeners performed for this investigation.
- New policy, community handler, helpers and dashboard match immutable312source36c6bcab5522a9f96f35504e17ab205bfce8c584 exactly. Current code has12APIentrypoints. Existing rules deny client policy/history access, no new policy query/index needed. Deployment of unrelated productindexes is not a dependency of this direct-document reward path. Existing reward leaderboard indexes still need ordinary release validation, not a blind redeploy.

## Owner authority, exact boundaries

Original WhatsApp proposal10:39:05 IDwamid.HBgMMjAxMDI3MzQ1MDIwFQIAERgSMjEzMUVDOTEyQUVGN0MxMjAzAA== and owner10:39:42yes IDwamid.HBgMMjAxMDI3MzQ1MDIwFQIAEhggQUM2RjVERTk3QjlGNkFGRUYxRTNDRkE0REY5RjI2NzQA establish future-only current-accepted-answer transfer/withdrawal, same captured value/month for rank and store, spent shortage offset from future earning, available floor0, no cash debt/cosmetic revocation, old awards unchanged. Voice10:39:57 IDwamid.HBgMMjAxMDI3MzQ1MDIwFQIAEhggQUMwOENCNTJBMDcyOTUyMUQ5NEREOUUxMkU0QjA2NUUA requests dashboard configuration.

No numeric initial bonus was supplied in that exchange. Recovered Nov21reward messages concern in-app useful-contribution rewards and explicitly await proposal before activation, not15approval. Searches across recorded WhatsApp numeric15/Arabic15/best-answer/bonus and userreward messages found no numeric approval.15 inPOINTS, QUALIFIED_POINTS and absent-policy editor is code fallback, not owner decision. Settings/app was absent in earlier10:10check, but this does not establish the present live value. Do not equate tests using15/17/23/99 with approved parameters.

Smallest owner choice AFTER technical gates: initial amount (recommend15 as preserving existing embedded default, explicitly a recommendation), and authorize when the new policy starts after the compatible server is verified. Suggested question for main to adapt: نعتمد15نقطة لبونص أفضل إجابة الجديدة، على السمعة ورصيد المتجر معًا، ونفعّل السياسة بعد نشر الخادم المتوافق والتحقق منه؟ القديم يفضل زي ما هو. If owner chooses another0–100value, review the exact captured value and state before save. No save was performed here. Existing strict instruction prohibits new activation until grounded approval, regardless of wider work scope.

## Compatibility proved locally

New real isolated Firestore handler proof: docs/research/best-answer-r201/rafeeq-r204-compatibility-proof.mjs and r204-compatibility-proof.log. All network destinations trapped except local emulator; synthetic auth and local test accounts only. Emulator starts/stops per run, zero production requests.

- Existing305/312best_answer request has onlyaction/postId/commentId. Success response remainsok/acceptedCommentId. Mark-best client does not compute award amount locally. RewardsCenter is byte-identical between deployed305 and candidate312; points_store response fields remain compatible.
- Same wire action succeeds under new handler; award15 then pause/bonus99 still transfers captured15. Enabled0 creates a marked0award and later enable15 cannot inflate it.
- Removing policy document after marked award still permits proper withdrawal under new handler. Pausing is the supported stop for NEW awards, not a reversal of already recorded history.
- An internal-15balance receives ordinary future10earning and becomes-5, while points_store still reports0 and an existing cosmetic remains intact.
- Existing actual-handler assertions reran successfully: absent-policy legacy earning, atomic failure rollback, transfer/delete/repeated delete, current policy owner restriction, failed read/save, revision conflict and paired audit save, ignored public settings injection, malformed policy fail-closed, pausezero marker, legacy award retained.
- Focused unit9/9pass. Earlier full945regular/97rules/lint/build/signed312provenance remain unchanged. This proof does not replace authenticated staging UI execution against a deployed compatible server, current quota proof or production result verification.

## Safe release/activation order

1. Keep authoritative policy absent while preparing rollout, preserving legacy earning. Do not save enabled:false as an innocent preparation: a PRESENT disabled policy starts zero markers for new selections and changes future earning. An absent document and a paused policy are different states. Existing dashboard states this distinction.
2. Obtain current daily free capacity evidence without collection listeners/probes. Vercel dailybuildavailability and Firebase currentread/writeheadroom unresolved. Bounded metrics-console check may establish it; chart through yesterday cannot. Never purchase capacity, enable paid plan or repeatedly probe quota.
3. Prepare one compatible server/dashboard deployment with exactly reviewedsource, preservedsecrets/roles/rules/12functions, no new publicAPKpublication. Deployment/current source must be reconciled immediately before promotion. Currentstagingbranches intentionallydisable automatic Vercel deployment. A mainpush would deploy publicweb/backend and cannot be used merely to obtain a private test. A staging preview using production credentials is also live-data capable and not a substitute for isolated testing.
4. Verify deployed build-info/commit and authenticated ownerpolicyread with no write once quota check and authority permit. Policy read must return an expected unconfigured state or reviewed existing state, correct owner boundary and revision. Do not assume absence from source. Verify old client action/response compatibility from immutable server artifact; never exercise test rewards against real users.
5. Capture exact approved enabled/bonus/schema/policyId and freshly read revision. Owner reviews dashboard modal. Owner-checked points_catalog_policy_save commits policy plus audit atomically using revision precondition. Do not direct-writeFirestore, use publicsettings or omit expectedRevision. On error re-read first, never blindrepeat.
6. Verify same policy/revision and paired audit, with bounded reads and no PII screenshots. No real point spend. Any deliberate synthetic production lifecycle exercise requires approved test-account identities and effects; isolated proofs already cover arithmetic and do not authorize productionfixtures.
7. Only after verified compatible deployment, reviewed activation, bounded result/audit verification and accounting scope completion can item5close. Physical1–4remain independent gates. No score promotion for readiness substeps.

## Rollback is monotonic once a version1 award exists

Before activation/no version1events, returning server to305 is possible only after checking current state, no races and no unrelated data changes. After activation NEVER restore305oranyhandlerwithoutversion1lifecycle support. Old305ignoresauthoritative policy/version1markers: it can reassign profilepoints15withoutmovingstore/rank, and delete withoutwithdrawingmarkedaward. That creates precisely the divergence being fixed.

Safe emergency response after activation: retain compatible newserver code, reviewed pauseenabled:false using freshrevision/audit, keep transfer/withdraw/unwind paths operating; forward-fix errors. Pausing does NOT undo issued awards or remove old history. Deleting policy is NOT a safe globaloff switch and resumes legacy earning for unmarkednew selections. No auto-reversion to legacy must be offered. No migration or oldaward rewrite is in scope. No helper here performs any rollout or live write.
