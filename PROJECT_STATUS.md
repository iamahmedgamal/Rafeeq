# Rafeeq Status — 2.8.4 (Build 284)

- Current version: `2.8.4`, build `284` (2026-11-20).
- Local checks: lint PASS; 230/230 tests PASS; production web build PASS, zero warnings.
- API folder: strictly 12 endpoint files (`api/*.js`); server helpers isolated in `server/`.
- Android native features: FCM Push token registration, native background `RafeeqAudioService` with `MediaStyle` notification, redesigned 4 home screen widgets with instant prayer sync, double-back exit confirmation.
- Vault storage: strictly local on-device (`IndexedDB` + WebCrypto AES-GCM 256-bit / PBKDF2 310,000 iterations).
- CORS policy: restricted to official production domains and Capacitor/localhost origins.
