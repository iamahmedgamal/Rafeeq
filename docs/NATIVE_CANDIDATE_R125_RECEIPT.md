# Private native candidate r125 verification receipt

23 November 2026, inspected16:19 Cairo.

Run: https://github.com/iamahmedgamal/Rafeeq/actions/runs/45189926986
Repository verified private. Branch staging/rafeeq-native-radio-r125, exact compiled commit0de3fae392a1148ae1b0467ea992ffb05466e2e7. Candidate2.10.14/build306. publish=false; publication job skipped. This is not published to the app/site/public download.

CI completed success. Dependency checks,792 regular tests, lint, production web build, Firestore rules emulator, Java/Android signed compilation, approved signer verification and install-in-place305→306 passed. The emulator upgrade test retained its private application-data marker, not a full database/Auth/Vault migration proof.

Downloaded artifacts: Rafeeq-v2.10.14-Build-306-Signed-APK and Rafeeq-final-native-evidence-224. Actual APK/build-info checked against the run commit. Native result has7 identity-checked screens, cold launch/relaunch, no reported exceptions, offline IPv4/IPv6 isolation and2 product-directory entry/back cycles. Directly inspected rendered screenshots for Home, services, transit, family, worship, bills, cold relaunch and both product-directory cycles in a contact sheet. They show the intended screens, readable content and offline limitations; no blank or crash screen. This is bounded offline navigation, not every control/source operation. Product entry/back timing includes capture overhead and is not isolated interaction latency.

Native redirect guard now compiles. This CI does not exercise deliberately delayed live redirect completion after stop/switch/pause, audible radio, physical Android background/lock-screen/notification/camera/widget behavior. A2 remains PARTIAL; A13 remains NOT-DONE. No row promotion, fixed21 stays8DONE-LOCAL/11PARTIAL/2NOT-DONE=64.29%.

Separate concern: generated android-plan.json inherits old product-freeze release notes. No release is authorized. If later publication is authorized, update accurate release notes and verify the selected exact artifact rather than silently publishing these stale notes.
