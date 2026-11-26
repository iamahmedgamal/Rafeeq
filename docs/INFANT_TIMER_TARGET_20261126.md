# Infant feeding timer identity correction, November26

The existing feeding timer stored only a start timestamp. Changing selected child while it was running then pressing stop used the newly selected child ID and wrote the first child's feeding event into the second child's local history.

The timer now captures its original child ID/name, start timestamp and note at start. Stop saves only to that captured child. While another child is selected, a visible warning and stop-button label name the original child. Current-child quick feeding/diaper/sleep actions remain attached to the current child. Generated record IDs use UUIDs so rapid independent actions do not share a millisecond ID. No clinical values, suggested feeding times, reminder or entitlement policy changed.

Actual isolated InfantTracker component proof starts timer for child1, switches to child2, verifies warning/stop target, stops and inspects actual localStorage bytes, confirms child2 does not display child1's event, adds quick feed to child2 and returns to child1. A second cycle performs a current-child sleep event while the other child's timer runs, then confirms all four unique IDs and correct child/type ownership.320px warning and saved-result pixels inspected. No production account, Firestore or native provider is used.

This timer remains in-memory as before. Navigating away/unmounting or restarting can lose an unfinished timer, and this batch does not claim cross-session timer recovery or a whole local health-record audit. Existing200-record retention and user-entered values are unchanged.
