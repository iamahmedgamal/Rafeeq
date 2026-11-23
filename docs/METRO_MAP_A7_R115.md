# A7 metro map whole local criterion evidence, r115

23November2026. Parent acceptance requested, not self-promoted. A12was accepted14:47:49; fixed21is61.90% (7DONE-LOCAL,12PARTIAL,2NOT-DONE) until a further decision. No app publication.

## Original criterion and source

Historical A7is fullscreen map, good controls, high quality. Original Ahmed08:27:41Nov22voice asks a map filling the screen, easier hand control and scrolling/panning, and better quality. Message ID: wamid.HBgMMjAxMDI3MzQ1MDIwFQIAEhggQUMyODlBRDNGNzQxREU0RDc4OERFOTAwNzNCRTlEMjYA. At08:52:34he supplied cairo-metro-map-2024.png explicitly as the high-quality map: wamid.HBgMMjAxMDI3MzQ1MDIwFQIAEhgWM0VCMDQ4NDgzODM5OTkwNjI1QjM5RQA=. Originals reread in observations.

The integrated public/cairo-metro-map-hires.png is2676x4000,635949bytes, SHA256 f6f5171198afcc5cc4d06959b445af4d84d224ae7e68d4f07d0274f08411d4ca. The original08:54Nov22integration report retained in the parent transcript records unmodified integration from this attachment. Current regular tests verify natural dimensions; actual browser uses that image. The original attachment is not redownloadable from the current observation media_urls (empty), so no newly recovered source-attachment byte comparison is claimed. Current file bytes match the normal production build and the earlier published305APK asset exactly. The old685x1024JPG remains only the thumbnail.

This is the user's selected map, not a claim of up-to-date2026network coverage. The image has RATPDev/GreenLine3branding and dated April2022/2023footer. No replacement map/data/source permission was invented. Existing thumbnail calls it official; no new current-as-of claim added.

## Actual fixes, not just retesting

A reproducible defect remained: after pinch300%,pan60x170,close,reopen, scale reset100%but pan stayed translated. Both actual entry buttons now reset zoom,pan,touch mode and last-tap marker. Four viewer buttons were only28pxtall; now minimum44x44touch targets, without shrinking image into a nested panel.

## Decisive local proof

Actual Transit component and actual built application with isolated Auth/Firestore and external HTTPSblocked both pass. Fullapp harness asserts settled data-section=transit before actions. No live customer writes.

- Fullscreen body portal, top0/fullheight at390x844. Desktop scrollbar accounts for15pxwidth; no false claim of fullinnerWidthpixel match.
- Actual natural image2676x4000. CDPtouch pinch reaches300%; actual drag updates pan60x170. Final300%pixels show crisp Arabic/English station labels, complete visible controls, no floating-assistant overlay over the map.
- Reopen centered100%, plus/minus clamp100–500%, percentage reset centers. Doubleclick zoom/reset and synthetic DOM touch-doubletap pass. Touch-doubletap is explicitly synthetic, not hardware evidence.
-320x420,390x844,844x390landscape,1440x900all four controls visible with44minimumtargets. Small portrait header wraps; landscape image fits below controls. Pixel inspection confirms fit and readability at zoom.
- Escape closes/releases page lock,20open-close cycles without leak, actual CDPtouch swipe scrolls page after close.

Inspected final built-app pixels: map390-fit,map390-pan,map320x420,map844x390. Fit-to-screen necessarily has small labels; zoomed view proves source quality and usable panning rather than pretending every label fits readable at100%.

Actual service-worker script unit test verifies successful same-origin image fetch is network-first and stores exact bytes, subsequent online request refetches, and failed-network request returns identical cached image. This is executed SW-handler behavior, not browser installation/offline lifecycle proof. Normal build contains exact PNG. Published305APK zip asset contains identical PNG, not source-matchedr115native behavior. No new APK generated or installed.

780regular tests,lint,normal production build,emulator production build and both UI harnesses pass. Existing chunk-size warning remains. Source/tests/logs included. Emulator auth/firestore shut down after each proof. No QA server remains intentionally active.

## Honest harness corrections and boundaries

First fullscreen assertion wrongly required innerWidth despite15pxdesktop scrollbar; corrected tolerance. First clamp checks read React state before rendering; awaited a frame. Doubleclick reset was sent inside existing700msduplicate-touchguard; delayed beyond guard. First synthetic touch start/end dispatched in same JS turn did not commit touch-state; separated turns. None were masked app fixes or claimed physical success.

A13physical camera/audio/push/widget/background/native checks remainNOT-DONE. Real cutout,OSkeyboard,hardware pinch and current-sourceAPKcache/install remain unverified. A1repeated AppPreview reload initialization stall remains open in A12acceptance record. Data coverage in A6is independent and not closed by this image. Parent decides whether original A7local criterion is satisfied; no denominator/scope changes and no deployment permission requested here.
