# Community member authoring, r272–273

Local only. Production remains10bafe6. No live member data, grants or messages changed. Existing roles and grant replacement/extension semantics retained.

The older community member editor was a separate broad save path, not the already-reviewed User360 editor. It now reads the exact profile from the server, captures only changed fields and their exact missing/present baselines, validates points rather than silently zeroing, reviews recipient/old/new values and atomically saves via existing profile endpoint. Unchanged points/frame/emote/tag colors preserved. Name color/emote baseline support added to shared matcher. Manual fresh-read recovery, draft-navigation guard and focus-trapped editor retained.

The duplicate support-DM now previews exact member/UID/email and full message, identifies the support-ticket delivery surface, preserves draft on cancel and writes ticket+private audit together. Oversize message rejected instead of silently truncated. A failed/uncertain response blocks retry and asks staff to check tickets first.

The duplicate30-day Pro grant now freshly reads exact member/subscription, previews member/current expiration/additive semantics and cost boundaries, captures account, fences subscription/profile revisions and creates audit in the same commit. Previous separate best-effort audit removed. No owner grant executed.

Proofs:
- member-editor-r272-api:4 actual endpoint cases, ordinary denial, stale color, forced atomic failure, exact color save preserving731points/frame/emote/tag/manualbadges and stale replay.
- member-editor-r272-proof: actual UI stale731list versus fresh999profile, name-only review, cancel retains draft/no request, confirmed save sends only changed name once.
- member-communications-r273-api:4 actual endpoint cases, failed grant no partial subscription/flag/audit, grant save+audit/replay fence, oversize/failed DM no ticket/audit, successful DM ticket+audit.
- member-communications-r273-proof: actual UI grant review/cancel without send; DM full preview/cancel retains text then send.320px screenshots inspected for editor/DM/grant, full action labels visible.
-974 regular tests pass, lint and exact emulator build pass. These are isolated synthetic fixtures, not production write tests.

Remaining before rollout: full coherent compatibility/rules/production-build gate, grant concurrent-write variant and all entitlement branches, owner live readonly verification after deployment. No broad closure or score increase.
