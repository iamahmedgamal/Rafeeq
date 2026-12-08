# Building 2.10.58 / 400 locally

    KEYSTORE_FILE=/path/release.p12 KEYSTORE_PASS=... KEY_ALIAS=rafeeq KEY_PASS=... \
    JAVA_HOME=/path/jdk-17 ANDROID_HOME=/path/sdk \
    NODE_OPTIONS="--max-old-space-size=1100" \
    bash scripts/build-local-release.sh 2.10.58 400

`npm run android:local` runs the same script with the version and build number package.json declares.

## The heap window on a 1,982 MB box, measured 06/12/2026

| heap | result |
| --- | --- |
| 3,072 MB | killed by the OS during the web bundle |
| 1,200 MB | killed by the OS 43 s in, during "rendering chunks" |
| 1,100 MB | no kill; the web bundle was still rendering chunks at 120 s |
| 900 MB | V8 aborted on its own heap limit after 23 s |

So the window is between 900 and 1,200, and 1,100 is inside it. Below it, V8 gives up; above it,
the OS kills the process because the heap plus node's own overhead does not fit in 1,982 MB.

## What this box cannot do

A command here is cut at 120 seconds and a process left in the background is terminated when the
command returns, so a pipeline that needs the web bundle (2 to 4 minutes) and then gradle
(2 to 4 minutes) cannot be assembled out of pieces. The build needs one continuous shell with no
120-second ceiling.
