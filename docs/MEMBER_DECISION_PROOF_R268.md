# Community member action review, local r268

24 November2026. Member ban/unban and report-card mute/ban first read the exact member profile from the server. Review captures UID/name/current restriction/reason/action/account. Text states the existing replacement semantics: mute replaces current ban, ban clears current mute, unban clears both; no policy change. Cancel sends nothing, destructive review focuses Cancel. Successful state is not inferred before the handler reply.

API requires an existing profile, optionally compares reviewed restriction values, and atomically writes revision-fenced public restriction flags, revision-fenced private moderation detail and create-only private audit. Points, cosmetics and public profile privacy stay intact. No new role grant. Missing profile no longer creates a partial phantom profile.

Actual emulator API: missing member/ordinary denial, stale restriction, forced commit failure with no partial writes/audit, concurrent ban-vs-mute single winner/audit, private reason/audit denied to ordinary reader,731points/tag preserved, unban clears both. Actual UI server-read review/cancel/no-send and exact one-request mute save pass. Dark320px screenshot inspected.971tests/lint/emulatorbuild pass. Legacy security fixture updated with a real target profile and asserts exact updateMask/revision/audit, not relaxed.

Production10bafe6 unchanged. No live sanctions, points, policies, rules, roles, Android, name or release notes changed. Broader member lifecycle acceptance remains open, including all device/session/legacy combinations. No tiny deployment.
