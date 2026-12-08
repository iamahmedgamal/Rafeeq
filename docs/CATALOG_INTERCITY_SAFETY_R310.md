# Intercity import verification safety r310

24 November 2026, post317 follow-up. Found bulk importer could change a route or schedule while retaining existing fareVerifiedAt/scheduleVerifiedAt, unlike individual intercity editing. New helper makes imported route text manual/unconfirmed and clears verification markers without deleting underlying fare/schedule values or owner extras. Exact review exposes both old markers and their removal. Exact rollback restores old values and original absence. Reimport creates no duplicate draft.

1054regular tests,110rules/workflows, lint, production and emulator builds pass. Actual emulator review/cancel/publish/customer320/rollback passed. Customer pixels show changed route, manual/unconfirmed source, current price unverified and old schedule unconfirmed. Review pixels show both check markers before and cleared after; confirm/cancel visible. Arabic changed-field labels added, rerendered, actual review/cancel/publish/customer/rollback rerun passed and updated review pixels inspected.

Separate worktree /downloads/rafeeq-post317-safety branch staging/rafeeq-post317-safety, based on d79a7f1. Not in private317 already running; no source substitution, new binary or production claim. No live data writes. Existing radio/device limits and original21 denominator unchanged. No authored release notes.
