package nl.rene.spelletjes;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.graphics.Color;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.View;
import android.view.WindowInsets;
import android.net.Uri;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

public class MainActivity extends Activity {
    private static final int FELT = Color.parseColor("#0f3d2a");
    private WebView web;
    private OnBackInvokedCallback backCallback;
    Updates updater;
    /** Het venster dat het laatst in beeld kwam: daar gaan de uitkomsten van Bijwerken heen (App). */
    static volatile java.lang.ref.WeakReference<MainActivity> live = new java.lang.ref.WeakReference<>(null);
    /** Versie van de gedownloade interface die nu geladen is (0 = de meegeleverde). */
    private int webCode = 0;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        updater = new Updates(this);

        // Root container paints behind the status/navigation bars (edge-to-edge on Android 15+).
        // Start in the menu colour of the last start (the page passes it on), so the old green never flashes first.
        int start = getSharedPreferences("uiterlijk", 0).getInt("startkleur", FELT);
        FrameLayout root = new FrameLayout(this);
        applyBars(root, start);

        web = new WebView(this);
        web.setBackgroundColor(start);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        // hardening: the game only needs its own bundled page (assets stay readable)
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        s.setGeolocationEnabled(false);
        s.setSaveFormData(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportMultipleWindows(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        if (Build.VERSION.SDK_INT >= 26) s.setSafeBrowsingEnabled(true);
        WebView.setWebContentsDebuggingEnabled(false);
        s.setTextZoom(100);
        s.setSupportZoom(true);
        s.setBuiltInZoomControls(true);
        s.setDisplayZoomControls(false);
        web.setWebViewClient(new LocalOnlyClient(this));
        web.addJavascriptInterface(new Bridge(this, root), "Android");
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);

        // Keep the WebView clear of the system bars, camera cutout and on-screen keyboard.
        root.setOnApplyWindowInsetsListener(new InsetsHandler());

        if (Build.VERSION.SDK_INT >= 33) registerBack();

        loadContent();   // game state lives in localStorage, so a fresh load is always safe
        handleInstallStatus(getIntent());
        handleGameIntent(getIntent());
    }

    // ---- home-screen shortcuts: open one game directly ----
    private String pendingGame = null;
    private boolean pageReady = false;
    void pageLoaded() {
        pageReady = true;
        // Startbewaking (kern WebStart): startte de gedownloade interface echt? Anders na twee keer de vorige versie.
        final int code = webCode;
        if (code > 0) web.evaluateJavascript("(typeof Shell!=='undefined'&&typeof GAMES!=='undefined')?'ok':'nee'", v -> {
            if (v != null && v.contains("ok")) updater.gestart(code);
            else if (updater.nietGestart(code)) loadContent();
        });
        if (pendingGame != null) { String g = pendingGame; pendingGame = null; openGame(g); }
    }
    private void handleGameIntent(Intent intent) {
        if (intent == null) return;
        String id = intent.getStringExtra("game");
        if (!Shortcuts.validId(id)) return;          // only plain game ids ever reach the page
        intent.removeExtra("game");
        Shortcuts.used(this, id);
        if (pageReady) openGame(id); else pendingGame = id;
    }
    private void openGame(String id) { js("window.openGame&&openGame('" + id + "')"); }

    // ---- backup files via the system file picker (Drive, Downloads, ...) ----
    static final int REQ_SAVE = 41, REQ_OPEN = 42;
    private String pendingSave = null;
    void saveFile(String name, String text) {
        pendingSave = text;
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, name);
        try { startActivityForResult(i, REQ_SAVE); } catch (Exception e) { js("window.onBackupSaved&&onBackupSaved(false)"); }
    }
    void openFile() {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
        try { startActivityForResult(i, REQ_OPEN); } catch (Exception e) { js("window.onBackupLoaded&&onBackupLoaded(null)"); }
    }
    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        final android.net.Uri uri = (res == RESULT_OK && data != null) ? data.getData() : null;
        if (req == REQ_SAVE) {
            final String text = pendingSave; pendingSave = null;
            if (uri == null || text == null) { js("window.onBackupSaved&&onBackupSaved(false)"); return; }
            new Thread(() -> {
                boolean ok = false;
                try (java.io.OutputStream out = getContentResolver().openOutputStream(uri, "wt")) { out.write(text.getBytes(java.nio.charset.StandardCharsets.UTF_8)); ok = true; } catch (Exception ignored) {}
                js("window.onBackupSaved&&onBackupSaved(" + ok + ")");
            }).start();
        } else if (req == REQ_OPEN) {
            if (uri == null) { js("window.onBackupLoaded&&onBackupLoaded(null)"); return; }
            new Thread(() -> {
                String text = null;
                try (java.io.InputStream in = getContentResolver().openInputStream(uri)) {
                    java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream(); byte[] buf = new byte[16384]; int n, tot = 0;
                    while ((n = in.read(buf)) > 0) { tot += n; if (tot > 8 * 1024 * 1024) throw new Exception("size"); bo.write(buf, 0, n); }
                    text = new String(bo.toByteArray(), java.nio.charset.StandardCharsets.UTF_8);
                } catch (Exception ignored) {}
                js("window.onBackupLoaded&&onBackupLoaded(" + (text == null ? "null" : org.json.JSONObject.quote(text)) + ")");
            }).start();
        }
    }

    /** Loads the newest game content: a downloaded update if there is one, otherwise the built-in version. */
    void loadContent() {
        nl.rene.kern.Updater.Web w = updater.loadWeb();
        pageReady = false;
        webCode = w != null ? w.code : 0;
        if (w != null) web.loadDataWithBaseURL("file:///android_asset/", w.html, "text/html", "utf-8", null);
        else web.loadUrl("file:///android_asset/index.html");
    }

    /** Een uitkomst van Bijwerken (JSON) naar de pagina: window.onUpdateStatus in kern/web/script/bijwerken.js. */
    void updateStatus(String json) { js("window.onUpdateStatus&&onUpdateStatus(" + json + ")"); }

    /** Installeren lukte niet: met de versie die nog klaarstaat (dan hoeft Installeren alleen nog te installeren). */
    private String installFout(String tekst) {
        try {
            org.json.JSONObject o = new org.json.JSONObject().put("state", "error").put("kind", "apk").put("error", tekst);
            org.json.JSONObject k = nl.rene.kern.Updater.klaar(this);
            if (k != null) o.put("klaar", k.optString("versionName"));
            return o.toString();
        } catch (Exception e) { return "{\"state\":\"error\",\"kind\":\"apk\",\"error\":\"Installatie afgebroken\"}"; }
    }

    /** Run JavaScript in the page from any thread. */
    void js(String code) {
        runOnUiThread(() -> { if (web != null) web.evaluateJavascript(code, null); });
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleInstallStatus(intent);
        handleGameIntent(intent);
    }

    @SuppressWarnings("deprecation")
    private void handleInstallStatus(Intent intent) {
        if (intent == null || !Updates.ACTION_INSTALL_STATUS.equals(intent.getAction())) return;
        int status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, -999);
        // this activity is exported: only trust status intents from our own install session
        if (!updater.validInstallToken(intent.getStringExtra("tok"))) return;
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent confirm = intent.getParcelableExtra(Intent.EXTRA_INTENT);
            if (confirm == null || (confirm.getFlags() & (Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION)) != 0) {
                updateStatus(installFout("Installeren kon niet starten")); return;
            }
            updateStatus("{\"state\":\"confirm\",\"kind\":\"apk\"}"); // Android vraagt om te bevestigen
            try { startActivity(confirm); } catch (Exception e) { updateStatus(installFout("Installeren kon niet starten")); }
        } else if (status != PackageInstaller.STATUS_SUCCESS) {
            // De download blijft bewaard (Installeren hoeft dan alleen nog te installeren), behalve als hij nooit kan lukken
            if (status == PackageInstaller.STATUS_FAILURE_INVALID || status == PackageInstaller.STATUS_FAILURE_INCOMPATIBLE
                    || status == PackageInstaller.STATUS_FAILURE_CONFLICT) nl.rene.kern.Updater.klaarWeg(this);
            updateStatus(installFout(status == PackageInstaller.STATUS_FAILURE_ABORTED ? "Installatie geannuleerd" : "Installatie afgebroken"));
        }
    }

    /** Never navigate away from the game: the JavaScript bridge must only ever be visible to our own page. */
    static final class LocalOnlyClient extends WebViewClient {
        static long lastCrash = 0;
        private final MainActivity act;
        LocalOnlyClient(MainActivity a) { act = a; }
        @Override public void onPageFinished(WebView v, String url) { act.pageLoaded(); }
        // the page's renderer crashed or was killed: start fresh instead of closing the app
        @Override public boolean onRenderProcessGone(WebView v, android.webkit.RenderProcessGoneDetail d) {
            // two crashes in a minute: the downloaded web update is probably broken (kern WebStart: twice = rejected)
            long now = System.currentTimeMillis();
            if (now - lastCrash < 60_000) { try { act.updater.afkeuren(act.webCode); } catch (Exception ignored) {} }
            lastCrash = now;
            act.recreate(); return true;
        }
        private boolean block(Uri u) {
            if (u != null && "file".equals(u.getScheme()) && u.getPath() != null && u.getPath().startsWith("/android_asset/")) return false;
            if (u != null && "https".equals(u.getScheme())) {
                try { act.startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE)); } catch (Exception ignored) {}
            }
            return true;
        }
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return block(r.getUrl()); }
        @Override @SuppressWarnings("deprecation") public boolean shouldOverrideUrlLoading(WebView v, String url) { return block(Uri.parse(url)); }
    }

    static final class InsetsHandler implements View.OnApplyWindowInsetsListener {
        @Override
        @SuppressWarnings("deprecation")
        public WindowInsets onApplyWindowInsets(View v, WindowInsets insets) {
            if (Build.VERSION.SDK_INT >= 30) {
                // We consume these insets here. Reserve the larger of the keyboard and navigation bar, not both.
                Insets i = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout()
                        | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            }
            v.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                    insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets.consumeSystemWindowInsets();
        }
    }

    private void registerBack() {
        backCallback = this::handleBack;
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, backCallback);
    }

    private void handleBack() {
        web.evaluateJavascript("(window.appBack && window.appBack()) ? 'yes' : 'no'", value -> {
            if (value == null || !value.contains("yes")) finish();
        });
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        handleBack(); // Android 12 and older
    }

    @Override
    protected void onPause() {
        super.onPause();
        web.evaluateJavascript("window.dispatchEvent(new Event('pagehide'))", null);
        web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        live = new java.lang.ref.WeakReference<>(this);
        nl.rene.kern.Bijwerken.kijkVanzelf(this); // hooguit eens per half uur, volgens Updates ophalen (auto/wifi/manual)
    }

    @Override
    protected void onDestroy() {
        if (Build.VERSION.SDK_INT >= 33 && backCallback != null)
            getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(backCallback);
        super.onDestroy();
    }

    /** Paint the window, the root view and the system bars in one colour (dark icons on a light bar). */
    void applyBars(View root, int c) {
        root.setBackgroundColor(c);
        getWindow().getDecorView().setBackgroundColor(c);
        if (Build.VERSION.SDK_INT < 35) {
            getWindow().setStatusBarColor(c);
            getWindow().setNavigationBarColor(c);
        }
        if (Build.VERSION.SDK_INT >= 30 && getWindow().getInsetsController() != null) {
            boolean light = (0.299 * Color.red(c) + 0.587 * Color.green(c) + 0.114 * Color.blue(c)) > 170;
            int f = android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            getWindow().getInsetsController().setSystemBarsAppearance(light ? f : 0, f);
        }
    }

    static final class Bridge {
        private final Context ctx;
        private final MainActivity act;
        private final View root;
        Bridge(MainActivity a, View r) { act = a; root = r; ctx = a.getApplicationContext(); }

        @JavascriptInterface
        public void setShortcuts(String json) { if (json != null && json.length() < 2_000_000) Shortcuts.setDynamic(ctx, json); }

        @JavascriptInterface
        public void setUpdateMode(String m) { if ("auto".equals(m) || "wifi".equals(m) || "manual".equals(m)) nl.rene.kern.Bijwerken.kijkenZet(ctx, m); }

        @JavascriptInterface
        public void saveFile(String name, String text) {
            if (text == null || text.length() > 8 * 1024 * 1024) return;
            final String n = name != null && name.matches("[A-Za-z0-9 ._-]{1,60}") ? name : "backup.json";
            act.runOnUiThread(() -> act.saveFile(n, text));
        }

        @JavascriptInterface
        public void openFile() { act.runOnUiThread(act::openFile); }

        @JavascriptInterface
        public void shareText(String subject, String text) {
            if (text == null || text.length() > 100000) return;
            Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_SUBJECT, subject == null ? "" : subject).putExtra(Intent.EXTRA_TEXT, text);
            act.runOnUiThread(() -> { try { act.startActivity(Intent.createChooser(i, "Delen")); } catch (Exception ignored) {} });
        }

        @JavascriptInterface
        public boolean canPinShortcut() { return Shortcuts.canPin(ctx); }

        @JavascriptInterface
        public boolean pinShortcut(String id, String label, String png) { return Shortcuts.pin(ctx, id, label, png); }

        @JavascriptInterface
        public void keepScreenOn(boolean on) {
            act.runOnUiThread(() -> {
                if (on) act.getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else act.getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        @JavascriptInterface
        public void checkUpdates() { nl.rene.kern.Bijwerken.controleer(ctx, true); }

        @JavascriptInterface
        public void installUpdate() { nl.rene.kern.Bijwerken.installeer(ctx); }

        @JavascriptInterface
        public void reloadContent() { act.runOnUiThread(act::loadContent); }

        @JavascriptInterface
        public String updateInfo() {
            return "{\"installed\":" + act.updater.installedCode() + ",\"web\":" + act.updater.webCode() + ",\"native\":" + Updates.NATIVE_LEVEL + "}";
        }

        @JavascriptInterface
        public void setBarColor(String hex) {
            final int c;
            try { c = Color.parseColor(hex); } catch (IllegalArgumentException e) { return; }
            act.runOnUiThread(() -> act.applyBars(root, c));
        }

        /** The menu colour to open the app with next time (the page sends it when the look changes). */
        @JavascriptInterface
        public void setStartColor(String hex) {
            final int c;
            try { c = Color.parseColor(hex); } catch (IllegalArgumentException | NullPointerException e) { return; }
            ctx.getSharedPreferences("uiterlijk", 0).edit().putInt("startkleur", c).apply();
        }

        @JavascriptInterface
        @SuppressWarnings("deprecation")
        public void vibrate(int ms) {
            ms = Math.max(1, Math.min(ms, 400));          // never trust values from the page
            Vibrator v = (Vibrator) ctx.getSystemService(Context.VIBRATOR_SERVICE);
            if (v == null || !v.hasVibrator()) return;
            if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createOneShot(Math.max(1, ms), VibrationEffect.DEFAULT_AMPLITUDE));
            else v.vibrate(ms);
        }
    }
}
