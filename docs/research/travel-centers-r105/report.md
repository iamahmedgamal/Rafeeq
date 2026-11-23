# Travel-center directory correction,23November2026

Private correction of the existing48travel-directory records using their responsible sources. The42medical centers match the official Wafid Egypt listing one-to-one, and the6existing visa branches now use Tasheer's actual operator directory. Stable record IDs and country/type identities are preserved. Two incomplete Arabic medical addresses are restored; ambiguous additional address lines are shown separately with a warning rather than treated as a single destination.

## Recommendation and scope

Keep this with the substantial private travel-authoring batch. Do not publish it alone, describe the branch list as complete, or promote B2/B4 to done. The published305emergency release is unchanged. No bookings, contacts, price quotes, paid services, new API entrypoints, role changes or owner-record writes occurred.

## Verification

Exact48rowcomparison.json and recorded source views.760regular tests, lint and build. Actual synthetic customer UI checked at320dark,390,768and1440;48row-level source links/dates, restored Arabic address, conflict warning and official branch URL asserted. Issuer authoring UI proof was rerun against this integrated source and passed. A subsequent second harness in the same emulator session could not reseed existing accounts; this was a fixture collision, not an application failure. The center proof passed in its own fresh emulator session.84rules/handler tests passed. Existing dashboard save/cancel/conflict/restore proof remains part of the combined private batch. Source-backed edits may change labels/addresses only through reviewed migration while identity ledger remains frozen.

## Unknowns

No guarantee a listed center is operating today, has an appointment or applies to a particular applicant. No selection from a map overrides operator text. Official source can itself contain conflicting or malformed data; preserved rather than silently repaired. No claim that broader application data is fully editable or fully source-verified.

See sources.md for exact observed URLs and notes.md for findings.
