# Existing bookmark/vote/answer interaction error recovery

Bookmark, vote and best-answer selection previously could reject without local error feedback; votes/answer selection had no synchronous same-target submission fence.

All three now use15-second deadlines, same-target in-flight guards, current-account result checks and finally release. Unknown responses preserve displayed state and show uncertainty rather than claiming server failure or replaying automatically. No API/policy/idempotency change. Existing confirmed-result updates retained.

Normal-account client transport-mock UI verifies vote and bookmark rejection, immediate double clicks one attempt each, displayed count/save unchanged on rejection, then successful later attempts update count/save and prove locks released.320dark uncertainty screenshot inspected. Best-answer branch source-tested only, not exercised by this actual UI harness.1089regular tests/lint/production+emulator builds pass. No production/package action.
