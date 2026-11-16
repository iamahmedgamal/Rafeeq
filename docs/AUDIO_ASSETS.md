# Prayer-alert audio

The three files in `public/audio/` (`adhan_cairo.mp3`, `adhan_makkah.mp3`, `adhan_husary.mp3`) are **8.5-second
synthetic placeholder tones**, not adhan recordings. Until v1.2.0 the app labelled them as recitations by named
reciters; the labels are now neutral ("نغمة تنبيه 1/2/3") in `src/utils/notificationPrefs.js`.

To ship real adhan audio:
1. Obtain recordings you have the right to distribute (licence in writing).
2. Replace the three files, keeping the same file names (lower-case, no spaces — Android `res/raw` rules).
3. Restore the reciter labels in `MUEZZINS` in `src/utils/notificationPrefs.js`.
4. Android notification channels cache their sound: bump the channel ids in `adhanChannelFor()` (e.g. add `_v2`)
   so existing installs pick up the new audio.
