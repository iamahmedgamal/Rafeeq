# Where the code lives, where the releases live

Two repositories, not one renamed into the other:

- **iamahmedgamal/Rafeeq** holds the code. A push to `main` here is what publishes the website and the dashboard
  (Cloudflare Pages builds from this repo).
- **iamahmedgamal/Rafeeq-eg** holds the Android releases. Each release publishes `rafeeq.apk` and
  `android-release.json` beside it.

An API client pointed at `iamahmedgamal/Rafeeq/releases` sees the release list of the code repository, which is not
where the app is published. That mistake has been made once already.

The release manifest is public and needs no token:
`https://github.com/iamahmedgamal/Rafeeq-eg/releases/latest/download/android-release.json`
It exists because api.github.com's unauthenticated budget is 60 requests an hour per IP and Cloudflare's shared egress
exhausts it. Anything that needs the newest release reads this file, not the API.

## The version gate

`npm run release:check` (also part of `prebuild`) compares `public/version.json`, which is what the site and the
dashboard display, with the newest release in that manifest.

- A manifest that cannot be fetched never fails a build: it prints that the version could not be checked and carries on.
- A manifest that answers and disagrees stops the build and prints both numbers.
- For an urgent publish, set `RAFEEQ_ALLOW_STALE_VERSION=1` or commit a file named `.release-gate-off` at the repo root.
- The manifest carries only the newest release, so the gate can say the site is behind, not by how many releases.
