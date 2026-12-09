#!/usr/bin/env bash
# Check the native Java before a build, with whatever this machine has.
#
# Two checks, both about the Java behind background playback and the service that owns it:
#
#   1. The behaviour checks — tests/*Behaviour.test.mjs — compile the real Java classes with javac and
#      run them, then assert what came back. This is the only place the audio gate is executed, so a
#      run that skips it proves nothing. It needs a JDK and node, and nothing else.
#   2. The whole-source type-check compiles every file under android-src in one pass against the
#      platform jar. It catches a wrong method name, a wrong number or type of argument, a return type
#      mismatch, a missing import and a typo in a field name. It needs ANDROID_HOME as well.
#
# A missing JDK is loud: the script exits non-zero and says the Java checks did not run, rather than
# printing a green line about a check it never performed. A missing ANDROID_HOME is loud too, but it
# only skips the second check — the behaviour checks still run.
#
# usage: tools/check-android-java.sh [generated-android-project]
#
# The optional argument is the generated Capacitor project (the one with app/src/main/res inside it),
# needed only for the type-check, and only for one file: R.mipmap.ic_launcher, the launcher icon, which
# the app's own res does not carry. Without it the compile reports exactly one error, in
# RafeeqSystemPlugin.java, and the script says so instead of leaving you to work it out.
#
# exit 0: every check that could run passed. 1: a check failed. 2: nothing could run (no JDK).
set -uo pipefail

REPO_ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
JAVA_SRC="$REPO_ROOT/android-src"
RES="$JAVA_SRC/res"
CAP_SRC="$REPO_ROOT/node_modules/@capacitor/android/capacitor/src/main/java"
BEHAVIOUR_GLOB="$REPO_ROOT/tests"

say() { printf 'check-android-java: %s\n' "$*"; }
die() { printf 'check-android-java: %s\n' "$*" >&2; exit 2; }

# --- the JDK: JAVA_HOME, then JAVAC, then javac on PATH, then the sandbox's own JDK -------------
find_jdk() {
  local candidate
  for candidate in \
    "${JAVAC:-}" \
    "${JAVA_HOME:+$JAVA_HOME/bin/javac}" \
    "$(command -v javac 2>/dev/null)" \
    /home/sandbox/work/jdk-17.0.21.1+2/bin/javac
  do
    [ -n "$candidate" ] || continue
    [ -x "$candidate" ] || continue
    "$candidate" -version >/dev/null 2>&1 || continue
    JAVAC_BIN="$candidate"
    JDK_BIN=$(dirname "$candidate")
    return 0
  done
  return 1
}

find_jdk || die "no JDK on this machine (looked at JAVA_HOME, JAVAC, javac on PATH and /home/sandbox/work/jdk-17*).
  The Java behaviour checks and the type-check DID NOT RUN. Install a JDK 17 or set JAVA_HOME."
export JAVA_HOME="${JAVA_HOME:-$(dirname "$JDK_BIN")}"
export PATH="$JDK_BIN:$PATH"
say "jdk $("$JAVAC_BIN" -version 2>&1) at $JDK_BIN"

status=0

# --- 1. the behaviour checks: the only place the Java actually runs -----------------------------
shopt -s nullglob
BEHAVIOUR=("$BEHAVIOUR_GLOB"/*Behaviour.test.mjs)
shopt -u nullglob
if [ "${#BEHAVIOUR[@]}" -eq 0 ]; then
  say "no tests/*Behaviour.test.mjs found: the Java behaviour checks DID NOT RUN"
  status=1
elif ! command -v node >/dev/null 2>&1; then
  say "node not found: the Java behaviour checks DID NOT RUN (they are driven by node --test)"
  status=1
else
  # CI=1 makes the harness fail instead of skipping when it cannot find a JDK: a skip here would be
  # the silent green run this script exists to prevent.
  BEHAVIOUR_LOG=$(mktemp "${TMPDIR:-/tmp}/rfq-behaviour.XXXXXX")
  if CI=1 node --test "${BEHAVIOUR[@]}" >"$BEHAVIOUR_LOG" 2>&1; then
    counts=$(grep -E '^# (tests|pass|fail|skipped)' "$BEHAVIOUR_LOG" | tr '\n' ' ')
    say "behaviour checks ok — ${counts:-no counts printed}"
    skipped=$(sed -n 's/^# skipped \([0-9]*\)$/\1/p' "$BEHAVIOUR_LOG" | tail -1)
    if [ "${skipped:-0}" != "0" ]; then
      say "but $skipped behaviour test(s) skipped, which proves nothing; failing the check"
      grep -E '^# Subtest.*skip|SKIP' "$BEHAVIOUR_LOG" | head -10 >&2
      status=1
    fi
  else
    say "behaviour checks FAILED:"
    grep -E '^not ok|^# (tests|pass|fail|skipped)|error:|AssertionError' "$BEHAVIOUR_LOG" | head -30 >&2
    status=1
  fi
  rm -f "$BEHAVIOUR_LOG"
fi

# --- 2. the whole-source type-check, when the platform jar is here ------------------------------
if [ -z "${ANDROID_HOME:-}" ] || [ ! -d "${ANDROID_HOME:-}" ]; then
  say "ANDROID_HOME is not set: the whole-source type-check DID NOT RUN (it needs platforms/android-*/android.jar). The behaviour checks above did run."
  exit "$status"
fi

AAPT2=$(find "$ANDROID_HOME/build-tools" -maxdepth 2 -name aapt2 -type f 2>/dev/null | sort -V | tail -1)
[ -n "$AAPT2" ] || die "no aapt2 under $ANDROID_HOME/build-tools; the type-check DID NOT RUN"
ANDROID_JAR=$(find "$ANDROID_HOME/platforms" -maxdepth 2 -name android.jar -type f 2>/dev/null | sort -V | tail -1)
[ -n "$ANDROID_JAR" ] || die "no android.jar under $ANDROID_HOME/platforms; the type-check DID NOT RUN"
[ -d "$JAVA_SRC" ] || die "no android-src directory under $REPO_ROOT; the type-check DID NOT RUN"
[ -d "$RES" ] || die "no resource directory at $RES; the type-check DID NOT RUN"
[ -d "$CAP_SRC" ] || die "no Capacitor sources at $CAP_SRC; the type-check DID NOT RUN"

PROJECT=${1:-${RFQ_ANDROID_PROJECT:-$REPO_ROOT/android}}
ICON="$PROJECT/app/src/main/res/mipmap-hdpi/ic_launcher.png"
[ -f "$ICON" ] || { [ -f "$PROJECT/android/app/src/main/res/mipmap-hdpi/ic_launcher.png" ] && ICON="$PROJECT/android/app/src/main/res/mipmap-hdpi/ic_launcher.png"; }
if [ ! -f "$ICON" ]; then
  say "no launcher icon at $ICON — the type-check DID NOT RUN.
  Pass the generated Android project as the first argument, or set RFQ_ANDROID_PROJECT.
  That icon is the only reason a project path is needed: without it R.mipmap.ic_launcher is missing
  and RafeeqSystemPlugin.java reports one error. The resource lives in the generated project, not in
  this code."
  exit 2
fi

GRADLE_CACHE="${GRADLE_USER_HOME:-$HOME/.gradle}/caches"
[ -d "$GRADLE_CACHE" ] || die "no Gradle cache at $GRADLE_CACHE; the dependency jars (androidx, media3) are needed — run one Gradle build first. The type-check DID NOT RUN"

WORK=$(mktemp -d "${TMPDIR:-/tmp}/rfq-java-check.XXXXXX")
trap 'rm -rf "$WORK"' EXIT
mkdir -p "$WORK/res" "$WORK/resextra/mipmap-hdpi" "$WORK/gen" "$WORK/classes"
cp "$ICON" "$WORK/resextra/mipmap-hdpi/"

cat > "$WORK/AndroidManifest.xml" <<'MANIFEST'
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="eg.rafeeq.app"><application/></manifest>
MANIFEST

"$AAPT2" compile --dir "$RES" -o "$WORK/res/app.zip" || die "aapt2 could not compile $RES"
"$AAPT2" compile --dir "$WORK/resextra" -o "$WORK/res/icon.zip" || die "aapt2 could not compile the launcher icon"
"$AAPT2" link -o "$WORK/r.apk" -I "$ANDROID_JAR" --manifest "$WORK/AndroidManifest.xml" \
  "$WORK/res/app.zip" "$WORK/res/icon.zip" --java "$WORK/gen" || die "aapt2 could not link the resources into R.java"
R_JAVA=$(find "$WORK/gen" -name R.java -type f | head -1)
[ -n "$R_JAVA" ] || die "aapt2 produced no R.java"

CLASSPATH_JARS=$( { find "$GRADLE_CACHE" -path '*transforms*' -name '*.jar'; find "$GRADLE_CACHE/modules-2" -name '*.jar'; } 2>/dev/null \
  | grep -viE 'sources|javadoc' | sort -u | tr '\n' ':')
[ -n "$CLASSPATH_JARS" ] || die "no dependency jars found under $GRADLE_CACHE; the type-check DID NOT RUN"

# The classpath runs to more than a thousand jars, which overflows argv, so it travels in an @argfile.
{
  printf -- '-proc:none\n-encoding\nUTF-8\n-nowarn\n'
  printf -- '-d\n%s\n' "$WORK/classes"
  printf -- '-cp\n%s:%s\n' "$ANDROID_JAR" "$CLASSPATH_JARS"
  printf -- '-sourcepath\n%s:%s\n' "$JAVA_SRC" "$CAP_SRC"
  find "$JAVA_SRC" -name '*.java' | sort
  printf '%s\n' "$R_JAVA"
} > "$WORK/javac.args"

if ! "$JAVAC_BIN" @"$WORK/javac.args" > "$WORK/javac.out" 2> "$WORK/javac.err"; then
  say "type-check FAILED. Errors, with file and line:"
  # Everything javac said except the two advisory notes: the error lines, the symbol it could not
  # find and the caret under the argument are all part of reading the failure.
  grep -vE '^Note:' "$WORK/javac.err" >&2 || true
  exit 1
fi

SOURCES=$(find "$JAVA_SRC" -name '*.java' | wc -l | tr -d ' ')
CLASSES=$(find "$WORK/classes" -name '*.class' | wc -l | tr -d ' ')
say "type-check ok — $SOURCES sources, $CLASSES classes"
exit "$status"
