# Release settings save review, r175

Local implementation only. No release settings, production data, APK, manifest, deployment, or notification were changed.

The existing release-settings save now captures all release fields in a review dialog, keeps the draft on cancellation, protects dirty navigation, and locks form/manifest-sync/announcement controls during review. A new explicit server reload is available after a stale-source conflict.

Saving now checks the actual current release-field snapshot in a transaction and writes settings with a before/after audit atomically. Unrelated settings changed by another editor are preserved with merge semantics. A synchronous guard blocks repeated submission. The existing source and value checks remain in place. Review copy distinguishes changing update settings from publishing an APK or sending an announcement.

Validation:
- 902 regular tests, 90 rules/emulator tests, lint, and production web build passed.
- Actual release settings component and real local Firestore exercised review/cancel, retained draft, save/readback, preserved unrelated settings and false/zero values, concurrent conflict, disabled confirmation, and source reload.
- Real rules test rejected an audit actor mismatch and confirmed settings unchanged, then accepted a valid paired settings/audit transaction.
- Inspected 390 px light review and 320 px dark conflict screenshots.

This does not authorize or perform forced-update policy changes, live publication, or announcements. Existing notification workflow is not represented as newly verified delivery.
