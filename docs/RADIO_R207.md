# Radio local candidate r207

Owner physical build312 report 24Nov2026 11:33:23: slow start, background/screen-lock stops, notification stop removes ability to resume. This candidate is not built into312 and has not passed physical audio/background testing.

## Changes
- Remove artificial 20-second native-service cutoff and automatic WebView fallback, both the play flow and failed-state callback. Service owns native retry state. Android failure is visible, not relabeled success through a foreground-only engine.
- Start known station immediately. Optional station-directory refresh runs in background, no extra four-second first-start wait.
- App pause uses explicit pause-only native action, separate from notification toggle. Repeated/delayed pause cannot resume an already paused service. Notification keeps native MediaSession and resume action. Close remains explicit destruction.
- Permanent focus loss pauses instead of destroying the session. Transient loss/noisy behavior retained.
- Existing 12-second native prepare timeout now covers redirect resolution as well as MediaPlayer prepare. Generation guard still rejects stale redirect callbacks. Timer cancellation still occurs on pause/stop/switch/prepared/destroy. Retries may still take multiple bounded attempts, no instant-start claim.
- Diagnostic engine caption distinguishes native service from browser.

## Evidence
947 regular tests, lint and production web build pass. Java source syntax parsed with installed JDK compiler parser, no Android SDK type/link compile yet. Static generation and pause-only guards pass. Actual Worship component controlled bridge proof covers hung directory, native failure without WebView play, native pause without hide/stop, and resume request. Existing controlled web-radio lifecycle regression passes. Synthetic bridge is not native execution. Actual rendered 364CSSpx radio panel inspected: title, server switch, pause button and engine caption readable, no overlap.

One public, unauthenticated bounded stream inspection per existing primary/n12 endpoint returned audio/mpeg200 and first1024bytes around1second. Their HTTPS entries redirect to HTTP host. This check is from a remote network, not Ahmed's phone or Android decoder, and cannot prove station latency in Cairo, background continuity, rights, or audible content. No source replacement or authorization inference. Raw result retained in research.

No APK generated, no CI dispatch, no push, deploy, live policy change, or public metadata change. Next actual Java/Android build belongs to the reviewed batched candidate. Acceptance still needs real device foreground/background/lock/notification pause-resume and audible identity tests.
