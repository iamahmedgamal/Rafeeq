# User profile selective review and conflict safety

24November2026Cairo, local next batch only. User360 previously submitted the entire stale form immediately, including point defaults from loaded samples. It now reviews exact changed fields/target before send, cancellation retains draft, unrelated default fields are omitted, and expected before-values bind those fields. Actual handler refuses stale chosen values, retains current unedited fields/unknown fields/points, and writes the profile plus profile audit in one commit. Existing updateTime still fences a race between read/commit. Missing expectedProfile remains compatible with older clients, not a new mandatory account policy. Username claims/point-ledger rules retained.

Conflict is shown inside the user modal rather than hidden behind it. Explicit fresh-file read warns before replacing the draft and supplies the recovery path. No forced refresh over unsaved work. No live profile writes.

940regular tests,lint/build pass. Actual handler emulator proof: permission denial, exact-field conflict, commit failure saves neither profile nor audit, unrelated points80/unknown field retained, expected nullable-field matching. Actual full dashboard emulator proof: review/cancel retains name draft, changed-field save/audit, concurrent name rejects with retained draft and readable390light/320dark warning, explicit fresh-read recovery. UI and API run in fresh separate emulator sessions; a combined attempt hit duplicate fixture account provisioning after the passing UI suite, not app failure.

Initial API harness pointed to an old checkout. Replaced with checkout-relative selected-api-env before accepting any result. Earlier stale harness output is not counted. No publication or Android work.

r239 close-path follow-through: modal backdrop, close button and Escape now share dirty-form confirmation; busy operations cannot dismiss the user panel. Actual UI test changes fresh server draft, rejects close confirmation, and retains the same field value and open modal.940regular/lint/emulatorbuild plus full UI lifecycle pass. No automatic discard introduced.
