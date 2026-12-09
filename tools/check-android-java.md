# check-android-java

Checks the native Java before a build, with whatever the machine has.

```
tools/check-android-java.sh [generated-android-project]
```

Two checks, both about the Java behind background playback and the service that owns it.

## 1. The behaviour checks (needs a JDK and node)

`tests/*Behaviour.test.mjs` compile the real Java classes with javac, run them, and assert what came
back. This is the only place the audio gate is executed, so a run that skips it proves nothing.

The script runs them with `CI=1`, which makes the harness fail instead of skipping when it cannot
find a JDK, and it fails the run if the summary reports any skipped test. A green line about a check
that never ran is the failure mode this script exists to prevent.

## 2. The whole-source type-check (needs a JDK, `ANDROID_HOME`, and one Gradle build behind it)

Compiles every file under `android-src` in one pass against the real platform jar. It catches a wrong
method name, a wrong number or type of argument, a return type mismatch, a missing import and a typo
in a field name.

| breakage | caught |
| --- | --- |
| wrong method name | yes — `cannot find symbol` |
| wrong number or type of argument | yes — `cannot be applied to given types` |
| return type mismatch | yes |
| two parameters of the same type swapped | **no** — the compiler cannot see it; make the order distinguishable by type or assert it in a Check |

## What it does not prove

- **No device.** Nothing runs on Android: these are desktop JVM runs of pure classes plus a type-check.
- **No resource linking beyond R.** `aapt2` runs only far enough to generate `R.java` from
  `android-src/res` plus the launcher icon. A broken layout, a missing style or a bad manifest is not
  reported here — the Gradle build still owns resources.
- **No Kotlin.** There is none today; if one is added it is not in this pass.
- **No packaging, signing, minification or R8.** The build owns those.

## The one error the type-check shows without the launcher icon

`android-src/res` does not carry `mipmap/ic_launcher`; the generated Capacitor project supplies it.
Without the icon overlay the pass reports exactly one error:

```
android-src/eg/rafeeq/app/RafeeqSystemPlugin.java:159: error: cannot find symbol
      .setLargeIcon(android.graphics.BitmapFactory.decodeResource(ctx.getResources(), R.mipmap.ic_launcher))
  symbol:   variable mipmap
```

That is a resource from the generated project, not a Java defect. The script refuses to run the
type-check without the icon and says so, so this never arrives as a mystery compiler error.

## Exit codes

| code | meaning |
| --- | --- |
| 0 | every check that could run passed |
| 1 | a check failed, or a behaviour test skipped |
| 2 | nothing could run — no JDK, or the type-check was asked for without a platform jar or icon |

A missing `ANDROID_HOME` is not a failure: the behaviour checks still run, and the script prints one
line saying the type-check did not run and why.

## What the machine needs

- A JDK 17: `JAVA_HOME`, `JAVAC`, `javac` on `PATH`, or the sandbox's own JDK at
  `/home/sandbox/work/jdk-17.0.21.1+2`.
- `node`, for the behaviour checks.
- For the type-check only: `ANDROID_HOME` with `build-tools/*/aapt2` and `platforms/android-*/android.jar`,
  the project's dependency jars in the Gradle cache (`~/.gradle/caches` or `GRADLE_USER_HOME`), and
  `node_modules/@capacitor/android/capacitor/src/main/java`.

The generated Android project is the optional first argument, or `RFQ_ANDROID_PROJECT`, or
`<repo>/android` if it exists.

## When to run it

Before every patch batch and before every build. The result to look for is a behaviour line with
`# fail 0 # skipped 0` and, when `ANDROID_HOME` is set, `type-check ok` with a source and class count.
