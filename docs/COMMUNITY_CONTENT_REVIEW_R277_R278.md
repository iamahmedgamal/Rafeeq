# r277–278 community content authoring and comment history

Local only after8f6e72d, production0b86bda unchanged.

Post/comment text edits now capture exact target/account/old/new full text in a review, cancel retains draft, pending/error state prevents rapid or uncertain resubmission, and navigation protects drafts. Existing endpoint revision/text fence and atomic content+audit retained. API now rejects oversize title/body rather than silently cutting staff's reviewed text. Published state, author and points unchanged; edit marker remains visible to users.

Four endpoint cases: oversize/stale rejection; forced atomic failure no text/audit; exact post save preserving hidden state/author731points; comment save/stale replay with edit marker and exactlyone audit each. Actual post UI review/cancel-retains/save-once passed.320px review screenshot visually inspected: complete old/new text and readable stacked action labels. Comment actual UI still to be added; endpoint branch passed.

Comment history previously ordered by createdAt, excluding undated records. Now50-row ID pages with51lookahead, exact provider IDs, per-post synchronous read locks, failure-retained rows/cursor and explicit ID-order/date-inclusive label. Actual155comment fixture includes undated records and embedded wrong IDs, pages50/100, denied nextpage retains100, retry150 then155/end. No false nextpage.320px terminal-count screenshot inspected. It is an ID order, not recency, explicitly stated.

976regular tests/lint/exact emulatorbuild pass. One old source-shape test updated from limit50 to51lookahead+50render and IDorder assertions, no acceptance removed. A combined two-harness run hit reused-auth fixture failure on its second seed; isolated edit proof rerun on fresh emulator passed. No production mutations or new deployment.

r279 actual comment-edit UI complete: exact p1/c-active/old/new review, cancel retains text and no request, confirmed save sends captured comment body/baseline once.320px dialog pixels inspected separately, title/old/new/actions fully readable.
