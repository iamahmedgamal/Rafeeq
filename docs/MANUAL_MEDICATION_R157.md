# r157: user-entered medication reminders

Owner approval: 2026-11-23 22:43 Cairo voice, message ending MUEzOTRBODIA, recovered original before editing.

Removed fixed medication name/dose/frequency/course templates. New instructions have blank name, dose, interval, course and first-time inputs. No fallback of 8 hours, 5 days or ten-minutes-from-now. A pure validator accepts explicit valid input, or refuses saving without substituting medical values. Ongoing is opt-in and follows entered interval; 365-day stored horizon remains an implementation detail. Required scheduling fields are visible, not hidden in optional doctor/diagnosis details. Numeric dose examples removed.

Existing local records, IDs, history and reminder scheduler are unchanged. No cloud migration, entitlement change, unrelated health removal, store upload or public deployment. This is not a clinical validation or personal-account policy clearance.

Tests: 857 regular tests pass, including four manual-medication regression tests and updated historical test that previously required unsafe templates. Lint/build pass. Actual Family React component tested at 320px with mocked subscription/cloud/native boundaries and fictional independent data, without outbound requests. Blank fields, exact 7.5-hour/9-day save, start time, legacy record deep equality and history retained, reset to blank confirmed. Screenshots inspected: manual-blank320 and manual-saved320. No native alarm delivery/Play migration claim.
