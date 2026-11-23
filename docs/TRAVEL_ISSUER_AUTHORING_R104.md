# Document issuer authoring, private23November2026

Continues the coherent travel data edit path on305base. Existing visa document editor now supports an explicit issuer description, HTTPSagency link and optional HTTPSbranch directory as part of the same reviewed document text/classification/source/date. It never inherits an old issuer after editing text. A guidance row cannot carry issuer fields. Text-only subsequent revisions clear the issuer; removing the whole override returns the original built-in document and its original issuer.

This design deliberately couples issuer evidence to the exact reviewed document, instead of applying an independent stale issuer patch to changing text. It adds no new document identity or inferred location and does not select an office for the user.

Verification: malformed/insecure/credential URLs, missing issuer pairs, guidance and wrong row targets rejected. Actual loopback account handler save/permission/conflict/fresh restore passed. Actual dashboard review shows all issuer fields/URLs before confirmation; cancel writes nothing. Customer text/agency/directory/source links, subsequent text-only noninheritance, guidance reclassification and removal-to-base passed.390pxreview/customer and dark320customer pixels inspected.84rules/handler tests passed. No production write or new release.

OriginalB2andA5remainpartial. This adds supported authoring, not a new verification of every source/office or any clinical/visa eligibility decision.
