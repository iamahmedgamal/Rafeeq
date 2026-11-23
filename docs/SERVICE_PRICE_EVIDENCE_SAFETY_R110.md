# Manual price editing preserves evidence boundaries, r110

Private continuation, 23 November 2026. No production edit or release.

## Defects repaired

The price editor reconstructed every fee row using label/price only. A one-row edit therefore dropped state and other metadata from untouched fees. It also retained service-level checkedFields for fees/current-tariff while replacing amounts, and overwrote the general source/date as though the new price-entry source covered unrelated fields. Its conflict guard compared only labels/amounts, so a concurrent evidence-state change at the same amount could be overwritten.

The editor now builds the patch from the fresh transaction read. Unchanged rows retain all metadata. Changed rows retain their descriptive metadata but become explicitly unconfirmed. A manual edit removes fees/current-tariff from inherited checkedFields and adds those keys to unresolvedFields. Non-fee checkedFields,sourceUrl,checkedAt,general source and sibling fields are preserved. New price-entry source/date is separately stored under priceEdit with verification unconfirmed. Audit and priceLog remain in the same transaction. The guard now compares full fee rows, including state/evidence, and refuses a concurrent difference.

The editor says this is unconfirmed entry, not official fee review. It does not introduce an official-price approval workflow. Existing source quality gaps and original B1/B2 remain open. This prevents evidence bleed rather than declaring any amount current. No roles,rules,entitlements,fees charged or endpoint changes.

## Actual proof

Isolated Auth/Firestore plus the actual AdminPrices component. External browser requests blocked. Synthetic staff and source values only.

- Seed current fee10 plus untouched undated fee20 and qualified docs/fees/current-tariff evidence.
- Save11 through the actual transaction. Confirm11unconfirmed,retained first-row note,untouched second-row state/evidence,original general source/sourceUrl/sentinel,checkedFields docs only and unresolved fee keys.
- Start draft12. Concurrently change only the stored evidence state at unchanged amount11, retaining row shape. Save refuses the stale draft and leaves11/conflict and newer source intact.
- Price history records10to11 once. No production API or records used.
- First harness attempt missed re-entering source after successful save cleared it, so correctly stopped at validation rather than exercising conflict. Harness corrected and run fresh. Final two runs passed.
- Initial320pixels exposed long service names escaping their card; fixed wrapping/min-width and visually reran. Final390save,320dark conflict and1440dark pixels inspected. Current actual-component proof file: harness-local/service-price-evidence-proof.cjs.

## Checks and boundaries

770regular tests,84rules/handler tests,lint,production build pass. Existing large-bundle warning remains. No QA process intentionally left running. Source helpers and two new tests: src/admin/servicePricePatch.js and tests/servicePricePatch.test.mjs.

B4acceptance is separately recorded in docs/B4_ACCEPTANCE_R109.md from parent's13:40:53decision. Accepted fixed21score59.52%,6DONE-LOCAL/13PARTIAL/2NOT-DONE. This r110safety repair promotes no further row. Production stays305;private zero-render,referral and price guards await a later authorized consolidated release and source-matched verification.
