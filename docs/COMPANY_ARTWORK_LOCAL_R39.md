# Company artwork r39 local checkpoint

Unpublished continuation of r38. No additional push or deploy. Accepted scope score remains 11/21.

Logo coverage is now 27/56. Added distinct Chevron, Microsoft, AXA and Disney+ artwork after inspecting their actual pixels, their article identity, the returned file descriptions, and source-returned rights metadata. The four source records say public domain and retain trademark restrictions. Their metadata and observed source/download URLs are in `src/data/brandLogosCommons.js` and `public/brand-logos/COMMONS_SOURCES.json`. The files are unmodified copies, not invented logos.

The broader asset lookup exposed a dangerous identity shortcut: Chipsy redirected to a Lay's article. Its Lay's artwork was not used as a Chipsy logo. Other candidates with fair-use-only or unreviewed attribution requirements were not added.

The public artwork host throttled downloads. No retry is arranged for that route. The 29 remaining logo gaps need another supported source or properly reviewed attribution, not repeated requests to the throttled host.

Company details now link to artwork provenance and make clear that identification does not imply sponsorship or endorsement. The real component's mobile and desktop views were rerun and visually inspected after the changes. Company source/reason and Arabic/English interactions passed again. 544/544 tests, clean lint, and a production build passed. Existing r37 conversation proof still applies; no conversation logic changed in r39.

This is a local source checkpoint, not a release or physical-phone validation. The logo work is not complete.
