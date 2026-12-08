# Prayer-alert & notification audio — v1.6.9

## Prayer voice alerts (per-salah)

Files in `public/audio/`:

| File | Prayer | Android channel (v5) |
|------|--------|----------------------|
| `prayer_fajr.mp3` | الفجر | `rafeeq_prayer_voice_fajr_v5` |
| `prayer_dhuhr.mp3` | الظهر | `rafeeq_prayer_voice_dhuhr_v5` |
| `prayer_asr.mp3` | العصر | `rafeeq_prayer_voice_asr_v5` |
| `prayer_maghrib.mp3` | المغرب | `rafeeq_prayer_voice_maghrib_v5` |
| `prayer_isha.mp3` | العشاء | `rafeeq_prayer_voice_isha_v5` |

These are **short spoken alerts** (“حان الآن موعد أذان …”), not full adhan recordings. Suitable for notification sounds.

Silent mode uses channel `rafeeq_adhan_silent_v3`.

## App / family tones

| id | Label (AR) | File | Channel |
|----|------------|------|---------|
| tone1 | نغمة رفيق (رسالة) | `rafeeq_tone_1.mp3` | `rafeeq_family_tone_1_v6` |
| tone2 | نغمة خفيفة | `rafeeq_tone_2.mp3` | `rafeeq_family_tone_2_v6` |
| tone3 | نغمة تنبيه | `rafeeq_tone_3.mp3` | `rafeeq_family_tone_3_v6` |
| tone4 | نغمة ناعمة | `rafeeq_tone_4.mp3` | `rafeeq_family_tone_4_v6` |
| tone5 | نغمة ودّية | `rafeeq_tone_5.mp3` | `rafeeq_family_tone_5_v6` |
| **default** | **النغمة الافتراضية للموبايل** | _(none)_ | `rafeeq_family_default_v2` |

When `default` is selected, the notification is scheduled **without** a custom `sound`, so Android/iOS uses the system default ringtone.

## Replacing audio

1. Keep exact lower-case filenames (Android `res/raw` rules).
2. After any sound change, **bump channel ids** in `src/utils/notificationPrefs.js` so existing installs pick up the new files.
3. Prefer short clips (1–4 s) for notifications; long adhan is better as in-app playback only.
4. Only ship audio you have the right to distribute.

## Legacy placeholders

`adhan_cairo.mp3`, `adhan_makkah.mp3`, `adhan_husary.mp3` remain as optional long tones / stream fallbacks and are **not** the primary prayer notification sounds.
