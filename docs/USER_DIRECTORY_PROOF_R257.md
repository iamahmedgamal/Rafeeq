# Users beyond the bounded sample

24 November2026,19:21 Cairo. Local only.

Added an independent explicit100-record document-ID directory for users and communityProfiles, with lookahead, deduplication, continuation and retry. It includes records without lastSeen, not only the latest1000 sample. Separate exact server lookup supports UID, saved email and username. It states exact recorded spelling, app records rather than Firebase Auth, and no global partial-name search. Original sample filters remain clearly sample-only. No automatic full database scan.

Opening a directory result rereads both user and profile from the server and passes that pair into User360. This avoids the previous bounded-array fallback showing an empty profile for a user outside the sample. Failed reads never open an empty editable baseline.

Actual isolated dashboard proof:1047 undated fixture users beyond the original1000 ceiling, first100→200, denied continuation retaining200, retry through all pages; exact UID/email/username hit for last fixture, fresh profile opening shows731points and retained custom tag; exact missing result0; separate profile directory includes target. Dark320px directory and fresh modal inspected.966regular tests,lint,current emulator build pass. No rules,Auth identity,data policy or live owner writes.

Remaining: Firebase Auth-only accounts are not enumerated here; exact email/username is case-sensitive as stored; no global arbitrary substring search or cross-page snapshot consistency claim. Existing sample export remains sample-only.
