# Prayer-alert audio — preservation note

This release intentionally preserves the existing audio files and notification implementation. Do not replace the audio files, change notification channel IDs, or alter scheduling behavior as part of UI-only work.

## Current behavior
- `src/utils/notificationPrefs.js` provides three selectable Adhan entries and Android notification channels for full and takbir styles.
- Browser preview prefers the configured remote `streamUrl` while online, then falls back to the local file.
- Android APK CI attempts to fetch the configured remote MP3 recordings before packaging them into `android/app/src/main/res/raw`; the existing local files remain as fallback if a fetch fails.
- The three MP3 files currently present in `public/audio/` are approximately 8.54 seconds each. They are short fallback tones, not complete Adhan recordings. This means the successful online preview and the local offline fallback are not equivalent.
- Android notification channels cache their sound. If audio is ever intentionally replaced in a future release, update channel IDs only as part of a planned migration and test on a device.

## Release validation
Before publishing an APK, verify the generated `android/app/src/main/res/raw/` files and test an actual scheduled notification with the screen locked. Do not infer that a successful in-app preview guarantees background notification playback.
