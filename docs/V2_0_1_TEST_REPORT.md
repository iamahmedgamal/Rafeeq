# Rafeeq V2.0.1 (Build 201) — Test Report

**Date:** 2026-11-18  
**Source:** `Rafeeq_V2_0_3_Final_Build200.zip` with the targeted Build 201 changes applied.  
**Environment:** Offline sandbox, Node.js 22.

## Automated checks

| Check | Result | Notes |
|---|---:|---|
| Existing Node test files | 159 / 159 passed | All test files except the hotfix file's ESLint-spawning test. |
| Release hotfix regression checks | 9 / 9 passed | Includes permission onboarding, scheduler permission behavior, Admin broadcast batching, and service-worker cache checks. |
| Total executed Node tests | **168 / 168 passed** | No failed executed tests. |
| JavaScript syntax | Passed | `node --check` on notification utilities, Firebase module, and messaging service worker. |
| JS/JSX parse | Passed | TypeScript transpile parser checked 101 JS/JSX files in `src/`, `api/`, and `public/`. |
| JSON validation | Passed | Package, lockfile, manifest, Capacitor config, and version manifest parse successfully. |
| ESLint | Not run | Dependency installation timed out; ESLint is not available in the sandbox. |
| Vite production build | Not run | Dependency installation timed out; Vite is not available in the sandbox. |

## Manual / external checks still required

- Android 13+ notification permission dialog and denial/re-enable behavior.
- Five-second local notification delivery with the app foregrounded, backgrounded, and device locked.
- Exact-alarm permission behavior and manufacturer battery restrictions.
- Web/PWA FCM token registration, foreground/background push, and notification click behavior.
- Production `/api/notify` delivery with the deployed Firebase service account.
- GitHub Actions Android APK build and installation.

A passing source-level test does not prove OS-level notification delivery. Complete `docs/NOTIFICATION_QA.md` before publishing Build 201 as a production APK.
