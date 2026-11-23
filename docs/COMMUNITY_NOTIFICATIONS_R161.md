# Community notification targeting and visibility, r161

Private local implementation, 23 November 2026. Owner source: completed Arabic voice transcripts for WhatsApp messages ending QTJFNTc1RgA= (23:35:59) and NzYwMzZFOQA= (23:37:46), recovered from original main runtime events. Scope: reactions/comments should open the actual post; deleted targets should not leave dead links. Identity requirement is separate and not implemented by this checkpoint.

## Changes

- Browser background push clicks and app URL startup now preserve validated post/comment IDs. Known native/web deep links preserve the same target.
- A targeted post is fetched directly, preserved across concurrent feed completion and not hidden by previous room/tag/search filters. An exact target comment and its parent are fetched even outside the initial comment sample.
- Deleted/hidden targets do not get injected into the public feed. An unavailable-target click gives an explicit message rather than silently failing. Existing security rules remain unchanged.
- Comment mentions now carry their exact comment ID, rather than only their parent post.
- The inbox watches only community targets already present in the current user's authorized messages. Only confirmed server-active targets appear; deleted, hidden, unreadable or pending/offline targets do not appear as actionable dead links. Unrelated notification history stays visible. Unknown status is not called deletion, and the inbox explains pending verification.
- Message IDs are deduplicated and the old user's messages cannot render after account switch. A target removed from the visible inbox also removes its visible toast and unread badge count.
- Delivered native push and browser notifications are selectively removed for known inactive/inaccessible targets when the app is running and can verify them. Other prayer/support/general notifications are untouched. No instant remote recall while the app is closed/offline is claimed. Physical device/system tray behavior is not yet verified.
- Notification history documents are not destructively deleted. This preserves audit/other history while meeting the visible-inbox behavior. Restoration after a permission-denied listener may require reopening the inbox/app; no automatic restored-notice guarantee.

## Proof

870 regular tests, lint and production build pass. Full Firestore emulator suite: 87 pass. Existing build chunk warning remains.

Actual built app with synthetic authenticated recipient: live reaction visible, deleted-target reaction hidden, unrelated notice retained; reaction opens post older70 outside initial feed page and deep-target comment outside initial 80 comments; deleting that comment removes its inbox notice, deleting the post removes its post-level notice, unrelated notice remains. Direct URL for deleted target shows unavailable message. Inspected 320px inbox, target comment and post-deletion pixels.

Unit tests verify exact URL/deep-link target, invalid IDs, source-state filtering, selective delivered-native cleanup with a mock plugin and service-worker routing/foreign-URL rejection. This is not physical Android proof. Test-only browser network reset avoids the isolated local HTTP emulator socket limit; application transport is unchanged.

## Limits

No public deployment, APK, production message cleanup, security-rule/role change, new API endpoint or score promotion. Frozen 21-row score remains 66.67%. Existing old notifications without target IDs cannot be reconstructed; they are hidden rather than routed to an arbitrary post. Original source accuracy, full app scope and device checks remain open.

Reproduction: tests/communityNotificationsR161.test.mjs, harness-local/community-notification-r161-proof.cjs and its isolated server. All fixtures are fictional and local.
