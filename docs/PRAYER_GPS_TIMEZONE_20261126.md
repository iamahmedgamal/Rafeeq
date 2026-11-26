# GPS prayer timezone repair, 26 November 2026

Base: 43219fd393fd08e96d7906292087cb76fe16bbde.

Existing GPS-based prayer calendars returned foreign wall-clock times but labelled each day Africa/Cairo. This shifted countdowns and scheduled notification instants, selected the wrong day near midnight, and displayed Egypt time next to foreign locations.

## Changes

- Carry validated provider IANA timezone through each calendar day, reject missing/invalid/inconsistent GPS timezone instead of silently using Egypt.
- Preserve manual Egypt city validation and Cairo timezone.
- Cover local-month boundaries west/east of UTC, including year changes. A west-of-UTC boundary may need one extra previous-month request.
- Select today in each returned day's timezone. Reuse same-day valid cache in that timezone.
- Reject pre-fix GPS caches via timezoneVersion2, forcing refresh rather than repeating an incorrectly tagged schedule. Existing manual city cache remains supported.
- Prayer view shows the actual timezone label. Home notification scheduling checks today in the returned timezone instead of the prior render's Cairo date.
- Fasting weekday advice uses the same location's timezone instead of the device weekday. Existing calculation method5, preferences, notification channels/IDs and native code are unchanged.

## Evidence

- Live provider response for New York carries America/New_York:
  https://api.aladhan.com/v1/calendar?latitude=40.7128&longitude=-74.006&method=5&month=11&year=2026
- Five behavioral tests cover GPS/DST/countdown, manual city, local month/year boundaries, invalid zones, cache migration/reuse and fasting weekday.
- Actual Worship component proof: old wrong GPS cache ignored, New York clock/date/countdown, manual Cairo switch, failed foreign refresh does not show Cairo data, retry restores foreign timezone, 320px fit, widget timezone propagation.
- Actual notification scheduling function executed with a synthetic plugin boundary: New York next Fajr at05:00 becomes10:00Z, not03:00Z. This proves JavaScript scheduling output only, not native device delivery.
- 1199 tests pass; lint/build pass. Existing >900kB chunk warning remains.
- Legacy source assertion updated for the new timezone-aware getFastingReminder call, keeping the hijri-first check.

## Limits

No native distribution, signing, notification receiver or device test was performed. No universal accuracy claim for every latitude, prayer calculation method or high-latitude fallback. The existing Egyptian calculation method is preserved. Provider/network failure is surfaced with retry; old wrong GPS cache is not used offline. This is not a new worldwide city picker or a new location-permission prompt.

## Migration follow-through

Shared readCachedPrayerSchedule now gates display initialization, location reads, widget snapshots and startup rescheduling. Pre-fix GPS cache yields no timings/calendar/timezone to widgets. Existing native prayer IDs9101–9106 and9200–9234 are cancelled through the existing serialized notification queue before refresh/startup rescheduling, even when offline or permission reads would fail. Web does not call native cancellation. Successful refresh replaces the schedule. Failed cancellation returns false and stops replacement; Worship and Home display a warning to temporarily disable app notifications in device settings and retry. No success guarantee is made if the device rejects cancellation.

Proof extended: actual startup and cleanup functions with synthetic plugin boundary cancel the existing prayer ID set, rejected legacy cache cannot reschedule, cancellation rejection returns false, actual Worship displays the failure alert at320px. Widget output suppresses the invalid legacy calendar/timezone. Notification-tone tests retain their real tone logic with the new cache dependency stubbed at the same existing test boundary. No native files changed.
