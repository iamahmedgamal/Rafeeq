# Settings and studio restore proof

24 November 2026. Local continuation, not deployed.

Actual dashboard components and account API were exercised against isolated Auth/Firestore emulators for live control, entitlements, card templates and profile assets. Each branch passed review/cancel, rejected commit with review retained and confirm locked, cancel/retry, successful new version, restoredFrom metadata and atomic audit readback.

Card restore now shows the restored title, body, source, attribution, kind, palette, publication state and daily pin/date/hour/interval/notices settings. Asset restore was proved with real starter image bytes: enabled Free avatar, enabled Pro animated frame, and disabled Pro background. Readback confirmed only the two enabled assets in the public head and all three in the version archive. The 320px dark review screenshots, including scrolled lower asset contents, were inspected for readability and overflow.

Two source-version races were found and fixed. The dashboard sends the reviewed value for structural comparison before restore. A mismatch returns 409. The final atomic commit verifies the source version updateTime as well as the head, so replacement after read also returns 409 without head or audit writes. Structural comparison ignores object key order but preserves array order and value types. Legacy callers remain compatible when they omit the optional reviewed snapshot.

Validation: 943 regular tests, 98 rules tests, lint and production build passed. The four-branch UI harness and actual API stale-review/concurrent-source harness passed. Fixture date, users and images are isolated test content, not owner data or live configuration. This proves these branches, not every policy combination or native Android effect. No release notes, settings, owner data, production configuration or deployment were changed.
