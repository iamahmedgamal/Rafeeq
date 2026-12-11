#!/usr/bin/env bash
# Turn this repo into a release-ready Android project, the same way CI does.
#
#   bash scripts/prepare-android-project.sh <version> <build>
#
# The body below is the "Create Android project" step of .github/workflows/android-apk.yml,
# copied verbatim with two changes: the two lines that read the release plan out of
# $RUNNER_TEMP now take the version and build from the arguments, and the apt install of
# imagemagick and ffmpeg is a check that they already exist. Everything else, including the
# manifest patch, the res and java overlays from android-src, and the icon and audio copies,
# is what CI runs today. If CI changes, this file has to be re-cut from it, not hand-edited.
set -eu

VERSION_ARG="${1:?usage: prepare-android-project.sh <version> <build>}"
BUILD_ARG="${2:?usage: prepare-android-project.sh <version> <build>}"
case "$VERSION_ARG" in
  [0-9]*.[0-9]*.[0-9]*) ;;
  *) echo "version must look like 2.10.56: $VERSION_ARG" >&2; exit 1 ;;
esac
case "$BUILD_ARG" in
  ''|*[!0-9]*) echo "build must be a number: $BUILD_ARG" >&2; exit 1 ;;
esac
[ -f capacitor.config.json ] || { echo "run this from the repo root" >&2; exit 1; }
[ -d node_modules/@capacitor/android ] || { echo "node_modules/@capacitor/android is missing: npm ci first" >&2; exit 1; }
[ -f google-services.json ] || { echo "google-services.json is missing" >&2; exit 1; }
[ -d android-src/res ] && [ -d android-src/eg/rafeeq/app ] || { echo "android-src overlay is missing" >&2; exit 1; }
[ -d dist ] || { echo "dist is missing: build the web app first" >&2; exit 1; }
if [ -d android ]; then
  echo "removing the existing generated android/ project"
  rm -rf android
fi

# Local: the image and audio tools must already exist. CI installs them with apt.
command -v convert >/dev/null 2>&1 || command -v magick >/dev/null 2>&1 || { echo 'imagemagick is required' >&2; exit 1; }
command -v ffmpeg >/dev/null 2>&1 || { echo 'ffmpeg is required' >&2; exit 1; }
IMG_CMD=$(command -v convert || command -v magick)
npx cap add android
# Play App Signing and the Play Billing Library 8 plugin need minSdk 24
sed -i -E 's/(minSdkVersion *= *)[0-9]+/\124/' android/variables.gradle
grep -q 'minSdkVersion = 24' android/variables.gradle
BUILD="$BUILD_ARG"
VER="$VERSION_ARG"
sed -i "s/versionCode 1$/versionCode $BUILD/" android/app/build.gradle
sed -i "s/versionName \"1.0\"/versionName \"$VER\"/" android/app/build.gradle
grep -q "versionCode $BUILD" android/app/build.gradle
echo "dependencies { implementation 'com.google.android.gms:play-services-auth:21.2.0'; implementation 'com.android.installreferrer:installreferrer:2.2'; implementation 'androidx.media3:media3-exoplayer:1.3.1'; implementation 'com.google.firebase:firebase-messaging:23.3.1' }" >> android/app/build.gradle
M=android/app/src/main/AndroidManifest.xml
sed -i 's#<uses-permission android:name="android.permission.INTERNET" />#<uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />\n    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />\n    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />\n    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />\n    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />\n    <uses-permission android:name="android.permission.VIBRATE" />\n    <uses-permission android:name="android.permission.WAKE_LOCK" />#' "$M"
sed -i 's#<uses-permission android:name="android.permission.INTERNET" />#<uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission android:name="android.permission.CAMERA" />\n    <uses-feature android:name="android.hardware.camera.any" android:required="false" />#' "$M"
R=android/app/src/main/res
rm -rf $R/mipmap-anydpi-v26
for pair in mdpi:48 hdpi:72 xhdpi:96 xxhdpi:144 xxxhdpi:192; do
  d=${pair%%:*}; s=${pair##*:}
  for n in ic_launcher ic_launcher_round ic_launcher_foreground; do
    $IMG_CMD public/icon-512.png -resize ${s}x${s} $R/mipmap-$d/$n.png
  done
done
mkdir -p $R/raw
# only the five prayer alert voices ship (no adhan, no custom tones: Ahmed, 05/12/2026)
for f in public/audio/prayer_*.mp3; do
  [ -f "$f" ] && cp "$f" "$R/raw/$(basename "$f")"
done
# The adhan recordings that ship inside the app. Each one is a row in the app's own catalogue, and the native
# service plays it from res/raw; a recording that is not in the repository is simply not copied.
for f in public/audio/adhan/*.ogg; do
  [ -f "$f" ] && cp "$f" "$R/raw/$(basename "$f")"
done
# Firebase config (needed for Google sign-in on Android)
if [ -f google-services.json ]; then cp google-services.json android/app/google-services.json; else echo "ERROR: google-services.json not found!"; exit 1; fi
mkdir -p $R/xml android/app/src/main/java/eg/rafeeq/app
cp -R android-src/res/. "$R/"
cp public/icon-192.png "$R/drawable/ic_notification_rafeeq_large.png"
cp android-src/eg/rafeeq/app/*.java android/app/src/main/java/eg/rafeeq/app/
mkdir -p android/app/src/androidTest/java/eg/rafeeq/app
cp android-src/androidTest/eg/rafeeq/app/*.java android/app/src/androidTest/java/eg/rafeeq/app/
# the capacitor template ships an ExampleInstrumentedTest that asserts com.getcapacitor.myapp and always fails here
rm -f android/app/src/androidTest/java/com/getcapacitor/myapp/ExampleInstrumentedTest.java
echo "PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0idXRmLTgiPz4KPHBhdGhzPjxleHRlcm5hbC1maWxlcy1wYXRoIG5hbWU9ImFwa19kb3dubG9hZHMiIHBhdGg9IkRvd25sb2FkLyIgLz48Y2FjaGUtcGF0aCBuYW1lPSJhcGtfY2FjaGUiIHBhdGg9Ii4iIC8+PC9wYXRocz4K" | base64 -d > $R/xml/file_paths.xml
cp android-src/eg/rafeeq/app/ApkInstallerPlugin.java android/app/src/main/java/eg/rafeeq/app/ApkInstallerPlugin.java
python3 - << 'PYEOF'
import glob, pathlib
mp = pathlib.Path('android/app/src/main/AndroidManifest.xml')
ms = mp.read_text(encoding='utf-8')
prov = '<provider android:name="androidx.core.content.FileProvider" android:authorities="${applicationId}.fileprovider" android:exported="false" android:grantUriPermissions="true"><meta-data android:name="android.support.FILE_PROVIDER_PATHS" android:resource="@xml/file_paths" /></provider>'
if 'usesCleartextTraffic' not in ms:
    ms = ms.replace('<application ', '<application android:usesCleartextTraffic="true" ', 1)
if 'file_paths' not in ms and 'androidx.core.content.FileProvider' not in ms:
    ms = ms.replace('</application>', prov + '\n    </application>', 1)
svc_and_widgets = '''    <service android:name="eg.rafeeq.app.RafeeqAudioService" android:foregroundServiceType="mediaPlayback" android:exported="false" />
    <receiver android:name="eg.rafeeq.app.PrayerWidgetProvider" android:exported="false" android:label="رفيق — مواقيت الصلاة"><intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE" /><action android:name="android.intent.action.BOOT_COMPLETED" /><action android:name="android.intent.action.MY_PACKAGE_REPLACED" /><action android:name="android.intent.action.TIME_SET" /><action android:name="android.intent.action.TIMEZONE_CHANGED" /></intent-filter><meta-data android:name="android.appwidget.provider" android:resource="@xml/widget_prayer_info" /></receiver>
    <receiver android:name="eg.rafeeq.app.DhikrWidgetProvider" android:exported="true" android:label="رفيق — ذكر اليوم"><intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE" /></intent-filter><meta-data android:name="android.appwidget.provider" android:resource="@xml/widget_dhikr_info" /></receiver>
    <receiver android:name="eg.rafeeq.app.MedWidgetProvider" android:exported="true" android:label="رفيق — متابعة الأدوية"><intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE" /></intent-filter><meta-data android:name="android.appwidget.provider" android:resource="@xml/widget_med_info" /></receiver>
    <receiver android:name="eg.rafeeq.app.ExpensesWidgetProvider" android:exported="false" android:label="رفيق — مصروفاتك"><intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE" /></intent-filter><meta-data android:name="android.appwidget.provider" android:resource="@xml/widget_expenses_info" /></receiver>
    <activity android:name="eg.rafeeq.app.ExpenseQuickAddActivity" android:exported="false" android:theme="@android:style/Theme.Translucent.NoTitleBar" android:taskAffinity="" android:excludeFromRecents="true" android:launchMode="singleTask" android:windowSoftInputMode="stateVisible|adjustResize" />
    <receiver android:name="eg.rafeeq.app.RadioWidgetProvider" android:exported="false" android:label="رفيق — إذاعة القرآن"><intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE" /><action android:name="eg.rafeeq.app.RADIO_STATE" /></intent-filter><meta-data android:name="android.appwidget.provider" android:resource="@xml/widget_radio_info" /></receiver>
    <receiver android:name="eg.rafeeq.app.HijriWidgetProvider" android:exported="false" android:label="رفيق — التاريخ الهجري"><intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE" /></intent-filter><meta-data android:name="android.appwidget.provider" android:resource="@xml/widget_hijri_info" /></receiver>
    <receiver android:name="eg.rafeeq.app.TasbihWidgetProvider" android:exported="false" android:label="رفيق — السبحة"><intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE" /></intent-filter><meta-data android:name="android.appwidget.provider" android:resource="@xml/widget_tasbih_info" /></receiver>
    <receiver android:name="eg.rafeeq.app.RamadanWidgetProvider" android:exported="false" android:label="رفيق — رمضان"><intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE" /><action android:name="android.intent.action.BOOT_COMPLETED" /><action android:name="android.intent.action.MY_PACKAGE_REPLACED" /><action android:name="android.intent.action.TIME_SET" /><action android:name="android.intent.action.TIMEZONE_CHANGED" /></intent-filter><meta-data android:name="android.appwidget.provider" android:resource="@xml/widget_ramadan_info" /></receiver>
    <receiver android:name="eg.rafeeq.app.AdhanAlarmReceiver" android:exported="false"><intent-filter><action android:name="android.intent.action.BOOT_COMPLETED" /><action android:name="android.intent.action.MY_PACKAGE_REPLACED" /><action android:name="android.intent.action.TIME_SET" /><action android:name="android.intent.action.TIMEZONE_CHANGED" /></intent-filter></receiver><receiver android:name="eg.rafeeq.app.AdhanPermissionReceiver" android:exported="false"><intent-filter><action android:name="android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED" /></intent-filter></receiver>'''
if 'android:scheme="eg.rafeeq.app"' not in ms:
    links = '''    <intent-filter>
            <action android:name="android.intent.action.VIEW" />
            <category android:name="android.intent.category.DEFAULT" />
            <category android:name="android.intent.category.BROWSABLE" />
            <data android:scheme="eg.rafeeq.app" android:host="open" />
        </intent-filter>'''
    ms = ms.replace('</activity>', links + '\n        </activity>', 1)
if 'RafeeqAudioService' not in ms:
    ms = ms.replace('</application>', svc_and_widgets + '\n    </application>', 1)
for perm in ['android.permission.FOREGROUND_SERVICE', 'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK', 'android.permission.WAKE_LOCK']:
    if perm not in ms:
        ms = ms.replace('<application', f'<uses-permission android:name="{perm}" />\n    <application', 1)
metadata = {
    'com.google.firebase.messaging.default_notification_icon': '@drawable/ic_stat_rafeeq',
    'com.google.firebase.messaging.default_notification_color': '@color/rafeeq_notification',
}
for name, resource in metadata.items():
    if name not in ms:
        ms = ms.replace('</application>', f'<meta-data android:name="{name}" android:resource="{resource}"/>\n    </application>', 1)
mp.write_text(ms, encoding='utf-8')
pathlib.Path('android/app/src/main/res/drawable').mkdir(parents=True, exist_ok=True)
pathlib.Path('android/app/src/main/res/layout').mkdir(parents=True, exist_ok=True)
main_java = """package eg.rafeeq.app;

import android.os.Bundle;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {
  @Override
  public void onCreate(Bundle savedInstanceState) {
    registerPlugin(ApkInstallerPlugin.class);
    registerPlugin(PageRangePlugin.class);
    registerPlugin(MediaNotifPlugin.class);
    registerPlugin(WidgetBridgePlugin.class);
    registerPlugin(AdhanBridgePlugin.class);
    registerPlugin(RafeeqSystemPlugin.class);
    super.onCreate(savedInstanceState);
    // CI smoke hook: active only when the launch intent carries
    // --ez rfq_smoke true (scripts/test-android-native-smoke.py).
    // Seeds rfq_perms_done and reloads once so the first-run
    // permissions sheet never covers the navigation smoke: its
    // subtree is invisible to uiautomator and its modal ate every
    // nav tap (builds after 2.10.53/388). Inert on normal launches.
    if (getIntent().getBooleanExtra("rfq_smoke", false)) {
      final boolean[] seeded = { false };
      getBridge().addWebViewListener(new WebViewListener() {
        @Override
        public void onPageLoaded(WebView webView) {
          if (seeded[0]) return;
          seeded[0] = true;
          webView.evaluateJavascript("try{localStorage.setItem('rfq_perms_done','1')}catch(e){}", null);
          webView.reload();
        }
      });
    }
  }
}
"""
targets = glob.glob('android/app/src/main/java/**/MainActivity.java', recursive=True) or ['android/app/src/main/java/eg/rafeeq/app/MainActivity.java']
for p in targets:
    pathlib.Path(p).write_text('\n'.join(line[10:] if line.startswith('          ') else line for line in main_java.splitlines()) + '\n', encoding='utf-8')
PYEOF
grep -q "class MainActivity" android/app/src/main/java/eg/rafeeq/app/MainActivity.java
npx cap sync android
