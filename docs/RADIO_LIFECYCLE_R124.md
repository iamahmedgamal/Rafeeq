# Radio connection lifecycle r124

Private A2 repair, 23 November 2026. A2 remains PARTIAL, fixed21 remains64.29%. No provider, endpoint, native identity, role or release changes.

## Reproduced defect

Actual Worship component in isolated browser harness, controlled media promises and proportionally shortened relevant timers. The original25-second loading timeout only changed the UI. A still-pending fallback attempt could resolve after this timeout, turning the radio back on while the UI retained its connection-failed message. Retrying could overlap an old operation. Control run used unchanged HEAD e789910 component, then the same environment used the repaired component. No live streaming/audio quality conclusion follows from simulated playback.

## Repair

Each connection has an attempt token and synchronous connecting guard. Overall timeout invalidates the operation, stops/removes the current web media source, stops native notification/player through the existing helper, and clears connecting/on state. Async URL lookup, native state polling completion and each web fallback check the attempt token before changing state or advancing. A stale failed attempt cannot clear the current retry's media source. Stop invalidates the prior attempt. Unmount invalidates pending UI work without changing the existing background-playback policy.

## Verification

Actual component proof: timeout presents retryable stopped state; a new attempt starts; resolving the old media promise does not settle or change the new connecting attempt; resolving the current promise shows clean playing state with no old timeout error; stop removes src and returns to stopped state. Mobile390x844 timeout/retry screenshots inspected directly, readable, no overflow. Control/fixed logs and screenshots retained. 790 existing regular tests, lint and production build pass. New executable lifecycle harness includes assertions. No physical Android playback, background, lock-screen, station uptime or audible output claim. Native delayed event provenance remains a separate device test, not established by web promise simulation.
