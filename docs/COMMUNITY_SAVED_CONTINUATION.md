# Existing Community saved posts, selected hosting continuation

The saved view previously read at most 50 bookmark IDs and filtered only the currently loaded feed. It could show an empty view even with older saved posts.

The saved view now pages bookmark document identity (25 plus one lookahead), including undated records, and resolves their actual post identities independently of the feed. Existing direct-read grants remain unchanged. Missing, held and unreadable targets are never exposed. Ten target reads are concurrent at most, 25 targets per page. No production data or Firestore rules change.

The UI states checked-entry count, loaded-only filter scope and unavailable-target behavior instead of claiming an exact total. Read failures retain rows and cursor for retry. Account changes/unmount fence old results. Bookmark writes cannot race a saved-page read; duplicate same-target clicks are fenced. Existing edit/vote/comment/delete outcomes update both displayed caches.

Acceptance on the selected integration: 1075 regular tests, lint, production build and emulator build pass. Normal synthetic account: 64 undated bookmarks, 63 active targets outside the first loaded feed, one held target; pages 25, denied read with rows retained, retry 50, then 64 checked and 63 visible. Held text absent. A simulated successful unsave removes the displayed saved target and fences duplicate clicks. Switching account clears prior saved results. 320px dark screenshots inspected for readability and no overflow. No physical Android assertion.

All four integrated Products regressions also passed on this selected build: admin image upload, customer suggestion image, captured target, public history (63 records, missing dates and Firestore timestamps, read-error retry). History fixture's redundant navigation disrupted the CDP promise; removed only that redundant navigation. No app workaround.

No final transfer package has been created. Assembly waits for the owner's home signal. Original 55aac transfer and prior Products delta remain recovery artifacts only.
