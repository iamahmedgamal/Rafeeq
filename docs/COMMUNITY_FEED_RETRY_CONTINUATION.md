# Community older-feed-page recovery

A failed older-page read previously showed Retry wired to a first-page reset. The user lost their loaded position on retry. Concurrent older-page clicks also had no synchronous lock.

Each feed read now captures whether it resets or appends; Retry repeats that failed mode and unchanged cursor. Existing loaded rows are retained. Synchronous lock plus disabled button prevents duplicate concurrent appends. Account reset replaces operation identity and clears old feed/cursor/error state; late prior-account operations cannot replace cursor/loading state. The original chronological feed order and audience remain unchanged. This does not claim undated-feed completeness.

Actual normal-account emulator UI: first15, next30, deny third page while30 remain, restore and Retry yields45 (not15), double older-page click yields60 unique rows. Initial320px pixel review found the Retry button wrapping vertically; changed the error row to wrap with a nonshrinking touch target, reran and visually verified readable Retry. 1079 regular tests, lint, production and emulator builds pass. No production traffic, API/rules changes or transfer package.
