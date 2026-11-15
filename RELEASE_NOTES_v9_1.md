# Rafeeq v9.1

- Fixed the Quran page source: the v9.0 URL pointed to a folder that does not exist (404). It now points to `SVG V1.01` at a pinned commit of the MushafDatabase repository (open license), so pages show surah/juz at the top and the page number at the bottom.
- Restored accessible button contrast (`#0F7A68` behind white text).
- Rewrote Goals and Achievements: goal with reason and optional deadline, "did you achieve it?" prompt on the deadline (yes / one more week / one more month), dated achievements timeline by year, "same day last year" card on Home and notification, optional steps, backup export/import. Data stays on the device.
- Added Life Journeys (new baby, school, renewals, travel, marriage) linking to services and sections, with progress and a one-tap "log as achievement".
- Goal and anniversary reminders use the same offline reminder engine as medications.

Not tested: Quran pages through jsDelivr from a real browser, APK build, notifications on a device.
