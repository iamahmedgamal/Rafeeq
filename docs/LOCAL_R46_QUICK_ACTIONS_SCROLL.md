# Local r46, two more reproduced Quick Actions scroll traps

22 November 2026. Unpublished continuation of r45. Product counts and artwork are unchanged. No push, deploy or production mutation.

## Hidden modal owner

Before the fix, opening Quick Actions and then disabling every section represented by its actions removed the visible button/dialog but left its modal hook active. The page had zero dialogs, html and body overflow hidden, and an actual 500px wheel input moved the page 0px. This is another independent visibility-lifecycle trap beyond the earlier assistant/community/admin cases.

The lock now follows `open && hasActions`, the same condition that renders the dialog. When no action remains, stale open and drag state are cleared. Re-enabling sections does not reopen a stale dialog. Disabling only some actions keeps the remaining visible dialog and its legitimate owner. A second modal's independent lock is preserved until that modal closes. No blind global unlock.

## Short viewport

Before: at a 390x320 viewport with synthetic local reminders, the panel was 435.5px high, started 127.5px above the screen, had overflow visible, and locked the document. Its header and close button were outside the viewport.

The panel now uses the existing shared `rf-dialog-panel` class: maximum height `calc(100dvh - 32px)`, internal vertical scrolling and contained overscroll. At 390x320 the panel is 288px high, starts at 20px and ends at 308px, with its header/close control visible. Actual wheel and touch inputs scroll inside the dialog without moving the background. The panel also stays inside a 720x320 landscape viewport at normal and 17.5px UI scale.

## Validation

- 572/572 tests, lint and production build pass. Two new static regression guards complement the actual interaction proof.
- `harness-local/quick-actions-scroll-proof.cjs` passed short-panel wheel/touch, landscape/large scale, partial disable, all-hidden release, wheel recovery by 500px, stale-state prevention, close/Escape/Back/backdrop, fifteen disable/re-enable cycles, independent overlapping modal ownership, unmount cleanup and page-touch recovery.
- The fixture uses synthetic local family reminders and keeps Vault disabled throughout. It does not open real records, locate the user or send anything to production.
- Short-panel before/after and recovered-page pixels were inspected. Landscape pixels are checked with the checkpoint evidence.
- `LifeTimeline.jsx` is the only changed production UI component. Firebase/rules/config/signing/update identity, all twelve APIs and Vault component/crypto/storage files are byte-identical to r45. No Vault storage/crypto edits.

## Unchanged scope

The source extract remains 2,571 identity records after r45's latest-batch review, not independently verified SKUs. The latest 347 are accepted from 721 candidates, 374 held. Older 2,224 are unchanged and not newly semantically audited. Company reference remains 68 cards/63 logos, all twelve new company verdicts unknown. Logo image bytes remain 977,979.

Published r35 remains a separate checkpoint. No physical-phone validation and no claim that every reported random freeze is solved. The accepted broad-scope score remains 11/21. Review closeout remains 17:55 Cairo.
