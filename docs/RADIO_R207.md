# Radio local candidate r207

Owner physical build312 report 24Nov2026 11:33:23: slow start, background/screen-lock stops, notification stop removes ability to resume. This candidate is not built into312 and has not passed physical audio/background testing.

## Changes
- Remove artificial 20-second native-service cutoff and automatic WebView fallback, both the play flow and failed-state callback. Service owns native retry state. Android failure is visible, not relabeled success through a foreground-only engine.
- Start known station immediately. Optional station-directory refresh runs in background, no extra four-second first-start wait.
- App pause uses explicit pause-only native action, separate from notification toggle. Repeated/delayed pause cannot resume an already paused service. Notification keeps native MediaSession and resume action. Close remains explicit destruction.
- Permanent focus loss pauses instead of destroying the session. Transient loss/noisy behavior retained.
- Existing 12-second native prepare timeout now covers redirect resolution as well as MediaPlayer prepare. Generation guard still rejects stale redirect callbacks. Timer cancellation still occurs on pause/stop/switch/prepared/destroy. Retries may still take multiple bounded attempts, no instant-start claim.
- Diagnostic engine caption distinguishes native service from browser.
- Live pause/focus-loss during connection clears loading. Only a racing initial state snapshot is ignored, not current service events.
- Playing app button now says pause rather than stop, matching retained session.

## Evidence
947 regular tests, lint and production web build pass. Both changed Java classes also type-compile successfully against official Android35 platform, Capacitor6.2.3 and AndroidX core1.13.1, using ECJ Java17 target. Only generated drawable R integer is a local compile stub; real Android classes and Capacitor signatures used. Nine existing deprecation warnings, zero errors. This is not Gradle packaging, device install or Android runtime proof. Service separately passed installed JDK11 compiler against unmodified Android35 platform. Static generation and pause-only guards pass. Actual Worship component controlled bridge proof covers hung directory, native failure without WebView play, native pause without hide/stop, and resume request. Existing controlled web-radio lifecycle regression passes. Synthetic bridge is not native execution. Actual rendered 364CSSpx radio panel inspected: title, server switch, pause button and engine caption readable, no overlap.

One public, unauthenticated bounded stream inspection per existing primary/n12 endpoint returned audio/mpeg200 and first1024bytes around1second. Their HTTPS entries redirect to HTTP host. This check is from a remote network, not Ahmed's phone or Android decoder, and cannot prove station latency in Cairo, background continuity, rights, or audible content. No source replacement or authorization inference. Raw result retained in research.

No APK generated, no CI dispatch, no push, deploy, live policy change, or public metadata change. Next actual Java/Android build belongs to the reviewed batched candidate. Acceptance still needs real device foreground/background/lock/notification pause-resume and audible identity tests.

## Local compile inputs
Official platform https://dl.google.com/android/repository/platform-35_r02.zip , Capacitor https://repo.maven.apache.org/maven2/com/capacitorjs/core/6.2.3/core-6.2.3.aar , AndroidX https://dl.google.com/dl/android/maven2/androidx/core/core/1.13.1/core-1.13.1.aar , ECJ https://repo.maven.apache.org/maven2/org/eclipse/jdt/ecj/3.33.0/ecj-3.33.0.jar . ECJ platform classpath excludes duplicate java/javax platform stubs to avoid modular-JDK package conflict, uses JDK11 system classes. Both source class outputs produced.

## Native-service lifecycle execution
Three Robolectric4.11.1 Android28 modeled-runtime tests execute the actual unmodified candidate service: explicit pause during preparation invalidates generation and repeated pause remains paused with session retained; permanent focus loss pauses and retains session; notification toggle starts/pauses/resumes the same modeled MediaPlayer and paused foreground notification still has two actions with first labeled Play. All pass in a clean temporary test project via tests/native-radio-r207/run.sh. No network media used. Android framework, MediaPlayer and scheduling are Robolectric shadows, R icon is synthetic. Expected synthetic-icon warnings are not suppressed. This is materially beyond regex/type checks, but not a physical device, full emulator, background process-kill/OEM battery test, real screen lock, decoding or audible sound proof. A2 remains open.
