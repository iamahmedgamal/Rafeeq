#!/usr/bin/env bash
# Type-check every Java source under android-src without running Gradle.
#
# A Gradle build takes minutes and fails at the end; this compiles the same native sources against
# the real platform jar in about ten seconds and fails with the file and line instead. It catches a
# wrong method name, a wrong number or type of argument, a return type mismatch, a missing import and
# a typo in a field name — the mistakes a patch batch actually makes.
#
# usage: tools/check-android-java.sh [generated-android-project]
#
# The optional argument is the generated Capacitor project (the one with app/src/main/res inside it).
# It is needed for one file only: R.mipmap.ic_launcher, the launcher icon, which the app's own res
# does not carry. Without it the compile reports exactly one error, in RafeeqSystemPlugin.java, and
# the script says so instead of leaving you to work it out.
set -uo pipefail

REPO_ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
JAVA_SRC="$REPO_ROOT/android-src"
RES="$JAVA_SRC/res"
CAP_SRC="$REPO_ROOT/node_modules/@capacitor/android/capacitor/src/main/java"

say() { printf 'check-android-java: %s\n' "$*"; }
die() { printf 'check-android-java: %s\n' "$*" >&2; exit 2; }

[ -d "$JAVA_SRC" ] || die "no android-src directory under $REPO_ROOT; run this from a Rafeeq checkout"
[ -d "$RES" ] || die "no resource directory at $RES"
[ -d "$CAP_SRC" ] || die "no Capacitor sources at $CAP_SRC; the plugin classes import com.getcapacitor and cannot resolve without them"

[ -n "${ANDROID_HOME:-}" ] || die "ANDROID_HOME is not set; it must point at an Android SDK with build-tools and platforms"
[ -d "$ANDROID_HOME" ] || die "ANDROID_HOME=$ANDROID_HOME does not exist"

AAPT2=$(find "$ANDROID_HOME/build-tools" -maxdepth 2 -name aapt2 -type f 2>/dev/null | sort -V | tail -1)
[ -n "$AAPT2" ] || die "no aapt2 under $ANDROID_HOME/build-tools"
ANDROID_JAR=$(find "$ANDROID_HOME/platforms" -maxdepth 2 -name android.jar -type f 2>/dev/null | sort -V | tail -1)
[ -n "$ANDROID_JAR" ] || die "no android.jar under $ANDROID_HOME/platforms"

if [ -n "${JAVA_HOME:-}" ] && [ -x "$JAVA_HOME/bin/javac" ]; then
  JAVAC="$JAVA_HOME/bin/javac"
else
  JAVAC=$(command -v javac) || die "no javac: set JAVA_HOME or put a JDK 17 on PATH"
fi

# The generated project is accepted either as the project itself or as the tree that holds it
# (the build keeps it at <tree>/android), because both are what someone types at a shell.
PROJECT=${1:-${RFQ_ANDROID_PROJECT:-$REPO_ROOT/android}}
ICON="$PROJECT/app/src/main/res/mipmap-hdpi/ic_launcher.png"
[ -f "$ICON" ] || { [ -f "$PROJECT/android/app/src/main/res/mipmap-hdpi/ic_launcher.png" ] && ICON="$PROJECT/android/app/src/main/res/mipmap-hdpi/ic_launcher.png"; }
if [ ! -f "$ICON" ]; then
  die "no launcher icon at $ICON
  Pass the generated Android project as the first argument, or set RFQ_ANDROID_PROJECT.
  That icon is the only reason a project path is needed: without it R.mipmap.ic_launcher is missing
  and RafeeqSystemPlugin.java reports one error. The resource lives in the generated project, not in
  this code, so that error is not a Java defect."
fi

GRADLE_CACHE="${GRADLE_USER_HOME:-$HOME/.gradle}/caches"
[ -d "$GRADLE_CACHE" ] || die "no Gradle cache at $GRADLE_CACHE; the dependency jars (androidx, media3) are needed — run one Gradle build first"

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
[ -n "$CLASSPATH_JARS" ] || die "no dependency jars found under $GRADLE_CACHE"

# The classpath runs to more than a thousand jars, which overflows argv, so it travels in an @argfile.
{
  printf -- '-proc:none\n-encoding\nUTF-8\n-nowarn\n'
  printf -- '-d\n%s\n' "$WORK/classes"
  printf -- '-cp\n%s:%s\n' "$ANDROID_JAR" "$CLASSPATH_JARS"
  printf -- '-sourcepath\n%s:%s\n' "$JAVA_SRC" "$CAP_SRC"
  find "$JAVA_SRC" -name '*.java' | sort
  printf '%s\n' "$R_JAVA"
} > "$WORK/javac.args"

if ! "$JAVAC" @"$WORK/javac.args" > "$WORK/javac.out" 2> "$WORK/javac.err"; then
  say "javac failed. Errors, with file and line:"
  # Everything javac said except the two advisory notes: the error lines, the symbol it could not
  # find and the caret under the argument are all part of reading the failure.
  grep -vE '^Note:' "$WORK/javac.err" >&2 || true
  exit 1
fi

SOURCES=$(find "$JAVA_SRC" -name '*.java' | wc -l | tr -d ' ')
CLASSES=$(find "$WORK/classes" -name '*.class' | wc -l | tr -d ' ')
say "ok — $SOURCES sources, $CLASSES classes, $("$JAVAC" -version 2>&1)"
grep -E '^Note:' "$WORK/javac.err" | sed 's/^/check-android-java: /' || true
exit 0
