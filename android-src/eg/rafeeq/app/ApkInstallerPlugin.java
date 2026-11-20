package eg.rafeeq.app;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import androidx.core.content.pm.PackageInfoCompat;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.concurrent.atomic.AtomicBoolean;

@CapacitorPlugin(name = "ApkInstaller")
public class ApkInstallerPlugin extends Plugin {
  private final AtomicBoolean downloading = new AtomicBoolean();
  @PluginMethod
  public void downloadAndInstall(PluginCall call) {
    String urlStr = call.getString("url", "");
    String sha256 = call.getString("sha256", "");
    int expectedBuild = call.getInt("build", 0);
    if (!urlStr.matches("https://github\\.com/iamahmedgamal/Rafeeq-eg/releases/download/v[0-9.]+/rafeeq\\.apk")
        || !sha256.matches("[0-9a-f]{64}") || expectedBuild <= 0) {
      call.reject("UNVERIFIED_RELEASE");
      return;
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !getContext().getPackageManager().canRequestPackageInstalls()) {
      Intent permIntent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
      permIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      getContext().startActivity(permIntent);
      call.reject("NEEDS_PERMISSION");
      return;
    }
    if (!downloading.compareAndSet(false, true)) { call.reject("DOWNLOAD_IN_PROGRESS"); return; }
    new Thread(() -> {
      File outFile = null;
      HttpURLConnection conn = null;
      boolean handedOff = false;
      try {
        PackageManager packages = getContext().getPackageManager();
        String packageName = getContext().getPackageName();
        int signatureFlags = Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES;
        PackageInfo current = packages.getPackageInfo(packageName, signatureFlags);
        if (expectedBuild <= PackageInfoCompat.getLongVersionCode(current)) {
          call.reject("ALREADY_INSTALLED");
          return;
        }
        File dir = getContext().getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
        if (dir == null || (!dir.exists() && !dir.mkdirs())) { call.reject("STORAGE_UNAVAILABLE"); return; }
        outFile = new File(dir, "rafeeq-update.apk");
        String curUrl = urlStr;
        int code = 0;
        for (int hop = 0; hop < 8; hop++) {
          URL url = new URL(curUrl);
          if (!url.getProtocol().equals("https") ||
              !(url.getHost().equals("github.com") || url.getHost().equals("release-assets.githubusercontent.com") ||
                url.getHost().equals("objects.githubusercontent.com"))) {
            call.reject("UNVERIFIED_RELEASE");
            return;
          }
          conn = (HttpURLConnection) url.openConnection();
          conn.setUseCaches(false);
          conn.setInstanceFollowRedirects(false);
          conn.setRequestProperty("User-Agent", "Rafeeq-Android-Updater/2.6");
          conn.setRequestProperty("Accept", "application/vnd.android.package-archive,application/octet-stream,*/*");
          conn.setConnectTimeout(20000);
          conn.setReadTimeout(120000);
          conn.connect();
          code = conn.getResponseCode();
          if (code == 301 || code == 302 || code == 303 || code == 307 || code == 308) {
            String loc = conn.getHeaderField("Location");
            conn.disconnect();
            if (loc == null || loc.isEmpty()) break;
            curUrl = new URL(new URL(curUrl), loc).toString();
          } else {
            break;
          }
        }
        if (conn == null || code < 200 || code >= 300) {
          call.reject("HTTP_" + code);
          return;
        }
        long total = conn.getContentLength();
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        try (InputStream in = conn.getInputStream(); FileOutputStream out = new FileOutputStream(outFile)) {
          byte[] buf = new byte[8192];
          int n, lastPct = -1;
          long read = 0;
          while ((n = in.read(buf)) != -1) {
            out.write(buf, 0, n);
            digest.update(buf, 0, n);
            read += n;
            if (total > 0) {
              int pct = (int) ((read * 100L) / total);
              if (pct != lastPct) { lastPct = pct; JSObject d = new JSObject(); d.put("progress", pct); notifyListeners("apkProgress", d); }
            }
          }
        }
        StringBuilder actual = new StringBuilder(64);
        for (byte b : digest.digest()) actual.append(String.format(java.util.Locale.ROOT, "%02x", b & 0xff));
        PackageInfo downloaded = packages.getPackageArchiveInfo(outFile.getAbsolutePath(), signatureFlags);
        if (!sha256.equals(actual.toString()) || downloaded == null || !packageName.equals(downloaded.packageName)
            || expectedBuild != PackageInfoCompat.getLongVersionCode(downloaded)) {
          call.reject("INVALID_APK");
          return;
        }
        Signature[] oldSigners = signers(current);
        Signature[] newSigners = signers(downloaded);
        if (oldSigners == null || oldSigners.length != 1 || !Arrays.equals(oldSigners, newSigners)) {
          call.reject("SIGNATURE_MISMATCH");
          return;
        }
        Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", outFile);
        Intent intent = new Intent(Intent.ACTION_VIEW);
        intent.setDataAndType(uri, "application/vnd.android.package-archive");
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        handedOff = true;
        if (getActivity() != null) {
          getActivity().runOnUiThread(() -> {
            try { getActivity().startActivity(intent); call.resolve(); }
            catch (Exception ex) { call.reject("INSTALLER_UNAVAILABLE"); }
          });
        } else {
          getContext().startActivity(intent);
          call.resolve();
        }
      } catch (Exception e) { call.reject("DOWNLOAD_FAILED"); }
      finally {
        if (conn != null) conn.disconnect();
        if (!handedOff && outFile != null) outFile.delete();
        downloading.set(false);
      }
    }).start();
  }

  private Signature[] signers(PackageInfo info) {
    if (Build.VERSION.SDK_INT < 28) return info.signatures;
    return info.signingInfo == null ? null : info.signingInfo.getApkContentsSigners();
  }
}
