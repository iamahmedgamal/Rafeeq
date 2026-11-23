# Consular guide editor and missing-step display repair, r97

Private continuation of r96. Existing8guide records retained. Four existing step-only records lacked IDs and their steps were never rendered. Added stable explicit IDs to those4and render original steps, without inventing requirements. Every original row now warns locally that the text is general and not newly checked for each mission/country, particularly documents, timeframes and fines.

The new bounded consularGuide kind permits docs text, steps list and note only for those8existing IDs. Titles, missions, contact details, coordinates, fees, roles and other application records cannot be changed by this kind. Safe HTTPS source, nonfuture date, bounded nonempty fields and strict unknown-target rejection are required. Source/date attribution explicitly lists changed fields. Fields without new source remain original and unverified.

The same existing atomic AppContent review, settings-authorized save, revision conflict, retained history and restore route is reused. No rules or API entrypoint changed. No production save or deployment occurred. Demonstration content is synthetic and local.

740regular and81rules/handler tests pass. Lint, emulator-mode build and production build pass, with the existing large-chunk warning. New actual handler test verifies atomic save with independent existing content retained, unknown-target rejection, stale-revision rejection and restoration into a new version. Actual admin/customer proof verifies review cancellation without write, actual handler save, field-specific customer source/date, all8guide rows retained and original step lists visible. Final actual390mobile/768tablet/1440wide and390dark pixels inspected after strengthening the per-row caveats.

The additional kind is not compatible with302/303handlers after any future real save. Future rollback needs compatible handler or explicitly authorized revision-safe restoration, never silent deletion. This source retains inherited303metadata only as development baseline and is not a303release candidate, native APK or published update. Published302and frozen303unchanged.

B2remainsPARTIAL, B4remainsPARTIAL and fixed21score remains57.14%. The general guide's legal/consular requirements still need source-by-source checks; making them editable or visible does not verify them.
