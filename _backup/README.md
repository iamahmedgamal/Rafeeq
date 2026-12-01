Full private copy of Rafeeq at commit b7c41b1 (play-disclosure), taken 01/12/2026.
Contains the whole repo, google-services.json, and android-debug.keystore (debug signing key, restored from history commit 99667a4, deleted in 87eb3ae).
Not here: the release keystore, its passwords and alias, GH_PAT and PUBLIC_RELEASE_TOKEN. They exist only as GitHub Actions secrets (names: ANDROID_KEYSTORE_BASE64, ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_ALIAS, ANDROID_KEY_PASSWORD, KEYSTORE_PASS, KEY_ALIAS, KEY_PASS, GH_PAT, PUBLIC_RELEASE_TOKEN). GitHub does not let anyone read secret values back.
This branch must stay in a private repo.
