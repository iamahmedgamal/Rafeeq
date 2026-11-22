# Rafeeq native smoke harness — diagnosis and hardened helper

Scope: independent harness diagnosis of run 45050696952 (evidence 193). No app-source,
repo, or production changes made or proposed by this pass; the attached script is a
drop-in QA-only replacement for the writer to review and apply on the private staging
branch. Signed artifact under test remains run 45044142745 (commit 0f1ae0ab); the
accumulated final source is newer and still needs its own signed build before this
smoke means anything for release.

## Finding 1 (proven, from run-193 XML): "transit shows services" is a tap-geometry bug, not an app defect

The home grid cards' accessibility bounds extend underneath the fixed bottom nav bar,
and the helper taps each card's geometric center:

- Transit card bounds [166,570][304,640], center (235,605). The nav row occupies
  y 585-640; x=235 lands inside the 'ورقك' nav button [213,585][267,640]. The tap
  opened the services section, and the capture was saved as 'transit'.
- Family card bounds [16,570][154,640], center (85,605) = the 'بيتك' nav button
  [53,585][107,640]. (Landed on family by coincidence of geometry.)
- services.xml and transit.xml from run 193 both describe the same services page.

The WebView reports full element bounds even where obscured by the fixed nav; the
tap goes to the topmost element, which is the nav bar.

Fix in the attached helper: home-card taps are clamped into the visible region above
the nav bar (verified: transit card now taps (235,576), services card unchanged at
(85,482)), and section navigation primarily uses the bottom nav directly, whose
targets are never obscured.

## Finding 2 (proven): settle() never checked page identity

settle() accepted any screen containing a 'الرئيسية' button, so the services page
passed as 'transit'. The rewrite requires the section title as a standalone TextView
marker before labeling a capture. Validated against run-193 trees:

- 'الأقسام الرئيسية' TextView: present on home, absent on services page.
- 'خلّص ورقك' TextView: present on services page, absent on home.
- 'أروح إزاي؟' TextView: absent on run 193's 'transit' capture — the new helper
  would fail that capture honestly ('page identity not confirmed') instead of
  mislabeling it.

Markers used: home 'الأقسام الرئيسية', services 'خلّص ورقك', transit 'أروح إزاي؟',
family 'بيتك وولادك', worship 'صلاتك ومصحفك', bills 'فواتيرك بكام؟' (titles from
src/App.jsx SECTIONS). If a marker ever mismatches, the run fails loudly rather
than shipping a wrong label.

## Finding 3: the 35s uiautomator dump timeout — device-side cause NOT established

The run died at the first dump of settle('family'). What the evidence rules out:

- Tree size: captured trees are small (54-182 nodes, ≤62 KB); the WebView does not
  expose its DOM to accessibility. Not a dump-size problem.
- The workflow's 5-minute step timeout: the run failed on the script's own
  subprocess.TimeoutExpired, not the step budget.
- An app freeze or crash: never tested either way. logcat was never collected (the
  script crashed before `logcat -d`), and no FATAL EXCEPTION evidence exists.
  src/components/Family.jsx shows no setInterval/CSS animation loops; its only
  mount-time async work is loadRefCollection('familyGuides'), a network read while
  offline. The family page is a hypothesis, not a verdict.

Contributing harness fragilities, all fixed in the rewrite:

- One shared dump path (/sdcard/rafeeq-smoke.xml) with check=False: a failed dump
  leaves the previous tree in place, so taps can be computed from stale bounds.
  Now: unique path per capture, old file deleted first, dump stdout success marker
  required before reading.
- No recovery from a wedged device-side uiautomator process. Now: one
  `pkill -f uiautomator` + retry, then a two-strike circuit breaker that ends XML
  capture while screenshots continue (run stays evidence-preserving).
- XML capture was on the critical path of screenshots. Now: screenshot first, XML
  best-effort.
- No finally block: run 193 produced no logcat.txt and no result.json. Now both are
  always written, with per-tab hierarchyCaptured / pageIdentityVerified flags and a
  requestedTabBehaviorVerified summary that stays false unless every tab verified.
- System animations now disabled after boot (window/transition/animator scale 0) to
  reduce dump idle-wait churn.

## Bounded alternative route (built into the same helper)

If accessibility capture stays unreliable on this emulator, the helper degrades
instead of dying: nav taps fall back to fixed six-slot coordinates (validated:
مواصلات slot lands at (186,611) inside [160,585][214,640] at 320x640), captures
continue screenshot-only with pageIdentityVerified=false and
requiresPixelInspection=true, and the logcat FATAL EXCEPTION scan plus pidof checks
still run. That is the bounded route: deterministic coordinate navigation + pixel
inspection, no dependency on the accessibility tree for evidence.

## Suggested staging-only workflow tweak

`.github/workflows/android-apk.yml`, native_smoke step "Launch signed APK offline
and capture actual screens": raise `timeout-minutes: 5` to `10`. The original
settle loop's worst case (14 attempts x up to 55s of dump+screencap) exceeds 5
minutes; the rewrite's worst case is far smaller (circuit breaker aborts after two
consecutive dump failures, ~95s), but headroom avoids a timeout masking a real
result.

## Validation performed here

- py_compile: OK.
- Function-level checks executed against the actual run-193 home.xml/services.xml:
  nav-top detection (584), services card tap (85,482), transit clamp (235,576),
  nav-button in-bar selection, marker discrimination (all four cases above), and
  fixed-slot fallback coordinates for all six nav labels.
- Not run: the full helper (needs the disposable rooted emulator in CI; none here).
