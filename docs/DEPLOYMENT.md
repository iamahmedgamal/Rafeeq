# DEPLOYMENT.md — Rafeeq V10 Build & Deployment Guide

## 1. Environment Variables (Vercel)
- `FIREBASE_SERVICE_ACCOUNT`: Full JSON of the Firebase Admin service account (required for `/api/notify` and `/api/promo`).
- `FIREBASE_WEB_API_KEY` (optional override): Defaults to project Web API key.
- `FIREBASE_PROJECT_ID` (optional override): Defaults to `rafeeq-22196`.

## 2. Build & Test Commands
```bash
npm install
npm test
npm run build
```

## 3. Firebase Console
- Publish the updated `firestore.rules` in Firebase Console -> Firestore Database -> Rules.

## 4. GitHub & Vercel Auto-Deploy
```bash
git add .
git commit -m "Rafeeq V10 complete release"
git push origin main
```

## 5. Android APK (Capacitor)
```bash
npm run cap:sync
```
Or trigger `.github/workflows/android-apk.yml` on GitHub Actions.
