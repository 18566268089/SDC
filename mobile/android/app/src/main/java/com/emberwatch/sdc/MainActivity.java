package com.emberwatch.sdc;

import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HashMap;
import java.util.Map;

public class MainActivity extends BridgeActivity {
    private static final String DEFAULT_REMOTE_BASE = "https://18566268089.github.io/SDC/";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }
        hideSystemBars();

        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().addJavascriptInterface(new UpdaterBridge(), "sdcAndroidUpdater");
            File activeDir = hotActiveDir();
            if (isHotActiveValid()) {
                getBridge().setServerBasePath(activeDir.getAbsolutePath());
            }
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars();
    }

    private void hideSystemBars() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        WindowInsetsControllerCompat ctrl = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (ctrl != null) {
            ctrl.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            ctrl.hide(WindowInsetsCompat.Type.systemBars());
        }
    }

    private File hotBaseDir() {
        File dir = new File(getFilesDir(), "hot-update");
        if (!dir.exists()) dir.mkdirs();
        return dir;
    }

    private File hotActiveDir() {
        return new File(hotBaseDir(), "active");
    }

    private JSONObject readAssetManifest() {
        try (InputStream is = getAssets().open("public/version.json")) {
            return new JSONObject(readAllText(is));
        } catch (Exception e) {
            JSONObject fallback = new JSONObject();
            try {
                fallback.put("version", "0.23.2");
                fallback.put("build", 0);
                fallback.put("baseUrl", DEFAULT_REMOTE_BASE);
                fallback.put("files", new JSONArray());
            } catch (Exception ignored) {}
            return fallback;
        }
    }

    private JSONObject readFileManifest(File dir) {
        File f = new File(dir, "version.json");
        if (!f.exists()) return null;
        try (InputStream is = new FileInputStream(f)) {
            return new JSONObject(readAllText(is));
        } catch (Exception e) {
            return null;
        }
    }

    private boolean isHotActiveValid() {
        File active = hotActiveDir();
        if (!new File(active, "index.html").exists()) return false;
        JSONObject hm = readFileManifest(active);
        if (hm == null) return false;
        JSONObject bm = readAssetManifest();
        return hm.optInt("build", 0) >= bm.optInt("build", 0);
    }

    private JSONObject currentVersionObject() {
        boolean hot = isHotActiveValid();
        JSONObject bm = readAssetManifest();
        JSONObject cur = hot ? readFileManifest(hotActiveDir()) : bm;
        if (cur == null) cur = bm;
        JSONObject out = new JSONObject();
        try {
            out.put("version", cur.optString("version", "0.23.2"));
            out.put("build", cur.optInt("build", 0));
            out.put("notes", cur.optString("notes", ""));
            out.put("time", cur.optString("time", ""));
            out.put("source", hot ? "hot" : "bundled");
            out.put("bundledVersion", bm.optString("version", "0.23.2"));
            out.put("baseUrl", cur.optString("baseUrl", DEFAULT_REMOTE_BASE));
            out.put("files", cur.optJSONArray("files") != null ? cur.optJSONArray("files") : new JSONArray());
        } catch (Exception ignored) {}
        return out;
    }

    private static String readAllText(InputStream is) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n;
        while ((n = is.read(buf)) > 0) out.write(buf, 0, n);
        return out.toString(StandardCharsets.UTF_8.name());
    }

    private static byte[] httpGetBytes(String urlStr) throws Exception {
        HttpURLConnection conn = (HttpURLConnection) new URL(urlStr).openConnection();
        conn.setConnectTimeout(12000);
        conn.setReadTimeout(25000);
        conn.setUseCaches(false);
        conn.setRequestProperty("Cache-Control", "no-cache");
        int code = conn.getResponseCode();
        if (code < 200 || code >= 300) throw new Exception("HTTP " + code);
        try (InputStream is = new BufferedInputStream(conn.getInputStream());
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buf = new byte[16384];
            int n;
            while ((n = is.read(buf)) > 0) out.write(buf, 0, n);
            return out.toByteArray();
        } finally {
            conn.disconnect();
        }
    }

    private static String sha256Hex(byte[] data) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        byte[] dig = md.digest(data);
        StringBuilder sb = new StringBuilder(dig.length * 2);
        for (byte b : dig) sb.append(String.format("%02x", b & 0xff));
        return sb.toString();
    }

    private static boolean safeRelPath(String p) {
        return p != null && p.matches("^[a-zA-Z0-9._/-]+$") && !p.contains("..") && !p.startsWith("/");
    }

    private static void deleteRecursive(File f) {
        if (f == null || !f.exists()) return;
        if (f.isDirectory()) {
            File[] kids = f.listFiles();
            if (kids != null) for (File k : kids) deleteRecursive(k);
        }
        f.delete();
    }

    private void copyAssetToFile(String assetPath, File dst) throws Exception {
        if (dst.getParentFile() != null) dst.getParentFile().mkdirs();
        try (InputStream is = getAssets().open(assetPath);
             FileOutputStream os = new FileOutputStream(dst)) {
            byte[] buf = new byte[16384];
            int n;
            while ((n = is.read(buf)) > 0) os.write(buf, 0, n);
        }
    }

    private void copyFileToFile(File src, File dst) throws Exception {
        if (dst.getParentFile() != null) dst.getParentFile().mkdirs();
        try (InputStream is = new FileInputStream(src);
             FileOutputStream os = new FileOutputStream(dst)) {
            byte[] buf = new byte[16384];
            int n;
            while ((n = is.read(buf)) > 0) os.write(buf, 0, n);
        }
    }

    private void copyBundledAssetsDir(String assetDir, File outDir) throws Exception {
        String[] entries = getAssets().list(assetDir);
        if (entries == null || entries.length == 0) return;
        outDir.mkdirs();
        for (String name : entries) {
            String childAsset = assetDir + "/" + name;
            File childFile = new File(outDir, name);
            String[] sub = getAssets().list(childAsset);
            if (sub != null && sub.length > 0) {
                copyBundledAssetsDir(childAsset, childFile);
            } else {
                copyAssetToFile(childAsset, childFile);
            }
        }
    }

    private void dispatchJs(String js) {
        runOnUiThread(() -> {
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().evaluateJavascript(js, null);
            }
        });
    }

    private class UpdaterBridge {
        @JavascriptInterface
        public String getVersionSync() {
            return currentVersionObject().toString();
        }

        @JavascriptInterface
        public void checkUpdateAsync(final String reqId, final String overrideBase) {
            new Thread(() -> {
                JSONObject res = new JSONObject();
                try {
                    JSONObject local = currentVersionObject();
                    String base = (overrideBase != null && !overrideBase.isEmpty()) ? overrideBase : local.optString("baseUrl", DEFAULT_REMOTE_BASE);
                    if (!base.endsWith("/")) base += "/";
                    byte[] raw = httpGetBytes(base + "version.json?t=" + System.currentTimeMillis());
                    JSONObject remote = new JSONObject(new String(raw, StandardCharsets.UTF_8));
                    Map<String, String> localMap = new HashMap<>();
                    JSONArray lf = local.optJSONArray("files");
                    if (lf != null) {
                        for (int i = 0; i < lf.length(); i++) {
                            JSONObject item = lf.optJSONObject(i);
                            if (item != null) localMap.put(item.optString("path"), item.optString("sha256"));
                        }
                    }
                    JSONArray rf = remote.optJSONArray("files");
                    JSONArray changed = new JSONArray();
                    long downloadBytes = 0;
                    if (rf != null) {
                        for (int i = 0; i < rf.length(); i++) {
                            JSONObject item = rf.optJSONObject(i);
                            if (item == null || !safeRelPath(item.optString("path"))) continue;
                            String p = item.optString("path");
                            String sha = item.optString("sha256");
                            if (!sha.equals(localMap.get(p))) {
                                changed.put(item);
                                downloadBytes += item.optLong("size", 0);
                            }
                        }
                    }
                    boolean hasUpdate = remote.optInt("build", 0) > local.optInt("build", 0)
                        || (!remote.optString("version").equals(local.optString("version")) && changed.length() > 0);
                    res.put("ok", true);
                    res.put("hasUpdate", hasUpdate);
                    res.put("local", local);
                    res.put("remote", remote);
                    res.put("changedFiles", changed);
                    res.put("downloadBytes", downloadBytes);
                } catch (Exception e) {
                    try {
                        res.put("ok", false);
                        res.put("error", e.getMessage() != null ? e.getMessage() : e.toString());
                    } catch (Exception ignored) {}
                }
                dispatchJs("window.sdcPlatform && window.sdcPlatform._resolveAndroid(" + JSONObject.quote(reqId) + "," + res.toString() + ")");
            }).start();
        }

        @JavascriptInterface
        public void applyUpdateAsync(final String reqId, final String overrideBase) {
            new Thread(() -> {
                JSONObject res = new JSONObject();
                File staging = new File(hotBaseDir(), "staging-" + System.currentTimeMillis());
                try {
                    JSONObject local = currentVersionObject();
                    String base = (overrideBase != null && !overrideBase.isEmpty()) ? overrideBase : local.optString("baseUrl", DEFAULT_REMOTE_BASE);
                    if (!base.endsWith("/")) base += "/";
                    byte[] rawManifest = httpGetBytes(base + "version.json?t=" + System.currentTimeMillis());
                    JSONObject remote = new JSONObject(new String(rawManifest, StandardCharsets.UTF_8));

                    Map<String, String> localMap = new HashMap<>();
                    JSONArray lf = local.optJSONArray("files");
                    if (lf != null) {
                        for (int i = 0; i < lf.length(); i++) {
                            JSONObject item = lf.optJSONObject(i);
                            if (item != null) localMap.put(item.optString("path"), item.optString("sha256"));
                        }
                    }
                    JSONArray rf = remote.optJSONArray("files");
                    JSONArray changed = new JSONArray();
                    if (rf != null) {
                        for (int i = 0; i < rf.length(); i++) {
                            JSONObject item = rf.optJSONObject(i);
                            if (item == null || !safeRelPath(item.optString("path"))) continue;
                            if (!item.optString("sha256").equals(localMap.get(item.optString("path")))) {
                                changed.put(item);
                            }
                        }
                    }

                    // Populate staging from bundled assets first, then overlay any existing active hot files
                    staging.mkdirs();
                    copyBundledAssetsDir("public", staging);
                    if (isHotActiveValid()) {
                        File prevAct = hotActiveDir();
                        if (rf != null) {
                            for (int i = 0; i < rf.length(); i++) {
                                JSONObject item = rf.optJSONObject(i);
                                if (item == null || !safeRelPath(item.optString("path"))) continue;
                                File prevFile = new File(prevAct, item.optString("path"));
                                if (prevFile.exists()) copyFileToFile(prevFile, new File(staging, item.optString("path")));
                            }
                        }
                    }

                    // Download & SHA-256 verify changed files
                    for (int i = 0; i < changed.length(); i++) {
                        JSONObject item = changed.getJSONObject(i);
                        String rel = item.getString("path");
                        String wantHash = item.optString("sha256", "");
                        JSONObject prog = new JSONObject();
                        prog.put("step", i + 1);
                        prog.put("total", changed.length());
                        prog.put("file", rel);
                        dispatchJs("window.sdcPlatform && window.sdcPlatform._onAndroidProgress(" + prog.toString() + ")");
                        byte[] data = httpGetBytes(base + rel + "?b=" + remote.optInt("build", 0));
                        if (!wantHash.isEmpty() && !wantHash.equals(sha256Hex(data))) {
                            throw new Exception("文件校验失败：" + rel);
                        }
                        File dst = new File(staging, rel);
                        if (dst.getParentFile() != null) dst.getParentFile().mkdirs();
                        try (FileOutputStream os = new FileOutputStream(dst)) {
                            os.write(data);
                        }
                    }

                    try (FileOutputStream os = new FileOutputStream(new File(staging, "version.json"))) {
                        os.write(rawManifest);
                    }

                    // Atomic swap staging -> active
                    File active = hotActiveDir();
                    File prev = new File(hotBaseDir(), "prev");
                    deleteRecursive(prev);
                    if (active.exists()) active.renameTo(prev);
                    if (!staging.renameTo(active)) throw new Exception("切换更新目录失败");
                    deleteRecursive(prev);

                    res.put("ok", true);
                    res.put("version", remote.optString("version"));
                    res.put("build", remote.optInt("build", 0));
                    res.put("downloadedCount", changed.length());
                } catch (Exception e) {
                    deleteRecursive(staging);
                    try {
                        res.put("ok", false);
                        res.put("error", e.getMessage() != null ? e.getMessage() : e.toString());
                    } catch (Exception ignored) {}
                }
                dispatchJs("window.sdcPlatform && window.sdcPlatform._resolveAndroid(" + JSONObject.quote(reqId) + "," + res.toString() + ")");
            }).start();
        }

        @JavascriptInterface
        public void reloadApp() {
            runOnUiThread(() -> {
                if (getBridge() == null) return;
                if (isHotActiveValid()) getBridge().setServerBasePath(hotActiveDir().getAbsolutePath());
                else getBridge().setServerAssetPath("public");
            });
        }

        @JavascriptInterface
        public void resetHotUpdate() {
            deleteRecursive(hotActiveDir());
            runOnUiThread(() -> {
                if (getBridge() != null) getBridge().setServerAssetPath("public");
            });
        }
    }
}
