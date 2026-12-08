# check-android-java

Type-checks every Java source under `android-src` in about ten seconds, without Gradle.

```
tools/check-android-java.sh [generated-android-project]
```

Exits 0 when the native Java type-checks, 1 on any javac error (printing the compiler's `file:line:
error: …` lines), 2 when the machine is missing something the check needs, with a message naming it.

## What it proves

That the native Java still compiles as a whole against the real Android platform jar: every class
the service, the plugins, the widgets and the pure playback classes reference resolves, every method
call matches a signature, every argument matches its parameter type, and every field exists. The
whole of `android-src` compiles in one pass, so a change in one file that breaks another is caught
here rather than at the end of a Gradle build.

The three ways wiring breaks silently after a refactor, and what this catches:

| breakage | caught |
| --- | --- |
| wrong method name | yes — `cannot find symbol` |
| wrong number or type of argument | yes — `cannot be applied to given types` |
| return type mismatch | yes |
| two parameters of the same type swapped | **no** — the compiler cannot see it; make the order distinguishable by type or assert it in a Check |

## What it does not prove

- **No execution.** Nothing runs. A class that compiles can still do the wrong thing; that is what
  `tests/*Behaviour.test.mjs` and their `tests/java/*Check.java` are for.
- **No resource linking beyond R.** `aapt2` runs only far enough to generate `R.java` from
  `android-src/res` plus the launcher icon. A broken layout, a missing style or a bad manifest is not
  reported here — the Gradle build still owns resources.
- **No Kotlin.** There is none today; if one is added it is not in this pass.
- **No packaging, signing, minification or R8.** The build owns those.

## The one error it shows without the launcher icon

`android-src/res` does not carry `mipmap/ic_launcher`; the generated Capacitor project supplies it.
Without the icon overlay the pass reports exactly one error:

```
android-src/eg/rafeeq/app/RafeeqSystemPlugin.java:159: error: cannot find symbol
      .setLargeIcon(android.graphics.BitmapFactory.decodeResource(ctx.getResources(), R.mipmap.ic_launcher))
  symbol:   variable mipmap
```

That is a resource from the generated project, not a Java defect. The script refuses to run without
the icon and says so, so this never arrives as a mystery compiler error.

## What it needs on the machine

- `ANDROID_HOME` with `build-tools/*/aapt2` and `platforms/android-*/android.jar` (newest of each).
- A JDK 17, through `JAVA_HOME` or on `PATH`.
- The project's dependency jars in the Gradle cache (`~/.gradle/caches`, or `GRADLE_USER_HOME`), from
  at least one Gradle build on this machine: `androidx.media3`, `androidx.core` and friends are what
  `RafeeqAudioService` needs.
- `node_modules/@capacitor/android/capacitor/src/main/java`, the source of `com.getcapacitor`.

The generated Android project is the optional first argument, or `RFQ_ANDROID_PROJECT`, or
`<repo>/android` if it exists.

## When to run it

Before every patch batch and before every build. It is cheap enough to run on each patch, and the
result to look for is `ok — 19 sources, 127 classes` (the class count grows with the Capacitor
sources the app pulls in).
