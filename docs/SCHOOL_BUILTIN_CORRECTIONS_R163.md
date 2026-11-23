# Built-in school correction path, r163

Private local follow-through to r159, completed 24 November 2026. This finishes the parked r160 selector path, not all-school source verification.

- Editors can choose a built-in school with a recorded stable ID, read its latest cloud override directly from server, and edit the effective merged record under the same ID. No duplicate independent identity is created.
- The form uses effective built-in plus cloud data, but save compares the exact raw cloud baseline, including absence, inside the existing atomic current-plus-audit transaction. A concurrent cloud creation or change blocks save.
- Existing unknown cloud fields are retained. Customer rendering treats changed fields as unconfirmed manual input, does not inherit old official evidence for them, and does not reuse verified map directions after identity/location change. Unchanged phone evidence survives.
- If the server read fails, the editor does not open. Existing review/cancel and draft protection remain.

## Verification

875 regular tests and lint pass. Production/emulator builds pass, with the existing bundle-size warning. Unchanged rule suite had 87 passing tests at r162. New unit tests cover same-ID/no-duplicate customer merge, raw-versus-effective baseline, unknown fields, absent baseline and concurrent override creation.

Actual authenticated dashboard to customer flow passed twice with synthetic data: once with no cloud override, once with an existing partial override. Both edit the built-in we-suez ID, review before save and render changed name/address as manual input. Inspected 390px review and 320px light/dark customer screenshots. No production records changed.

## Limits

Only 6 of the 68 current built-in schools have recorded stable IDs. The selector exposes only those and explains that other rows need identity mapping first. It does not invent IDs or claim full-school authoring coverage. No new verified factual school data was added. Imported/cache-source coverage, the other 62 identities and broad data completion remain open. Frozen original outcome score remains unchanged. No APK or deployment.
