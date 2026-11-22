Local emulator harness (no production). Start from the tree root: npx firebase emulators:start --only auth,firestore --project rafeeq-22196
Build: VITE_FIREBASE_EMULATORS=1 npx vite build --outDir /tmp/dist-emu
Seed: node seedrt.cjs. Server: node rt-server.mjs (port 8803, real api/transit.js and api/community.js, Google hosts redirected to the emulators).
Browser: node cdp13.cjs URL OUT.png 'STEPS_JSON'. Test browser has a fake androidBridge: use SEED='delete window.androidBridge;' for website pages; for admin API calls prepend a fetch rewrite of https://rafeeq-eg.vercel.app to location.origin.
Paths inside the scripts point to /downloads/rafeeq-v2.10 and /tmp.
