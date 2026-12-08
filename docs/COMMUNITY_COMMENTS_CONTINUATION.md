# Existing customer Community comment browsing

Opening comments previously queried an arbitrary 200 active rows and silently sliced 80. Replies with a parent outside that slice disappeared. Read failures were swallowed.

Active comments now use explicit 25-row record-identity pages with one lookahead, without date-field exclusion. Loaded rows/cursor survive a failed read; retry uses the same cursor. Scope wording names identity ordering, not chronology. Orphan/nested/cyclic legacy replies remain visible rather than being dropped; missing-parent context is stated. Once the top-level parent is loaded its ordinary replies group underneath it. No moderation grant or write policy changes.

Notification focus uses the same first-page load, then attempts a direct read of the exact comment target under existing permission. Account change/unmount fences asynchronous state, resets comments and draft/reply context. Ordinary comment toggling does not silently refetch/overwrite previously loaded rows.

Selected integration acceptance: 1078 regular tests, lint, production and emulator builds. Normal synthetic account loads 97 active undated comments, including a reply whose parent arrives on a later page, plus one hidden comment. 25 loaded, denied-page error retains rows, retry 50, then 75 and 97. Hidden text never rendered. Account switch clears old comments. 320px dark error and beyond80 screenshots inspected. Saved-post normal-account regression rerun on same final build passes. No production traffic or physical-device claim.

No transfer package or publication performed. This source remains a candidate for the single consolidated hosting handoff on the owner's home signal.
