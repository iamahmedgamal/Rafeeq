# Existing Community comment-send recovery

The customer comment handler awaited a request without try/finally. A network rejection left the global busy state true and the draft stuck until remount.

The existing send now has a synchronous same-operation lock,15-second deadline and unconditional scoped release. Unconfirmed delivery preserves text and warns to check comments before sending again, since a missing response does not prove the server did not write. No automatic resend or exactly-once claim. Refresh comments from the start is available for that check. Captured account/operation fences prevent a late result from changing another account. A successful response clears only the exact sent text, never newer text typed while the request was pending. Common API caller checks account identity before send and after response.

Actual normal-account UI: synthetic rejected fetch preserves draft/unlocks with explicit uncertain-send message; two immediate clicks make one attempt. After refreshing, delayed successful synthetic response appends once while newer text typed during send remains. Account switch before a subsequent response prevents its insertion. These transport mocks do not assert actual API exactly-once behavior or successful production send.320px dark error/recovered screenshot inspected, text readable and send button accessible.

1081 regular tests, lint, production+emulator builds pass. No API/rules/production/publishing/package changes.
