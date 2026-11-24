#!/usr/bin/env bash
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
CASE=$(mktemp -d)
trap 'rm -rf "$CASE"' EXIT
cp "$ROOT/tests/native-radio-r207/pom.xml" "$CASE/"
cp -R "$ROOT/tests/native-radio-r207/src" "$CASE/"
mkdir -p "$CASE/src/main/java/eg/rafeeq/app"
cp "$ROOT/android-src/eg/rafeeq/app/RafeeqAudioService.java" "$CASE/src/main/java/eg/rafeeq/app/"
printf '%s\n' 'package eg.rafeeq.app; public final class R {public static final class drawable {public static final int ic_stat_rafeeq=1;}}' > "$CASE/src/main/java/eg/rafeeq/app/R.java"
cd "$CASE"
"${MVN:-mvn}" -B test-compile dependency:copy-dependencies -DincludeScope=test -DoutputDirectory="$CASE/target/runtime-deps"
# Maven does not put nested AAR classes.jar files on the test classpath.
python3 - <<'PY'
from pathlib import Path
import zipfile,io
out=Path('target/test-classes')
for p in Path('target/runtime-deps').glob('*.aar'):
 with zipfile.ZipFile(p) as aar:
  if 'classes.jar' not in aar.namelist():continue
  with zipfile.ZipFile(io.BytesIO(aar.read('classes.jar'))) as jar:
   for name in jar.namelist():
    if name.endswith('.class') and '..' not in Path(name).parts:
     target=out/name;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(jar.read(name))
PY
"${MVN:-mvn}" -B test
