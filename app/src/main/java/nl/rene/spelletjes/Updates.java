package nl.rene.spelletjes;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

import nl.rene.kern.Kern;
import nl.rene.kern.Updater;
import nl.rene.kern.WebStart;

/**
 * Bijwerken via de kern (nl.rene.kern.Updater): de updatelijst update/update.json, ondertekend met de sleutel van de APK
 * (merk renes-spelletjes). Dit is het stuk dat de app zelf maakt (kern/OVERSTAPPEN.md stap 7): het houdt de bestaande
 * afspraken met de interface aan (onUpdate, onUpdateProgress, updateInfo, setUpdateMode).
 */
final class Updates {
    /** Niveau van de native code; de release zet het in de bouwkopie (tools/build_apk.sh). */
    static final int NATIVE_LEVEL = 12;
    static final String UPDATE_BASE = "https://raw.githubusercontent.com/renevanes/renes-spelletjes/main/update/";
    static final String ACTION_INSTALL_STATUS = "nl.rene.spelletjes.INSTALL_STATUS";
    /** Alleen voor het adres van melden (feedbackUrl), dat nog in de oude updatelijst staat. */
    private static final String OUDE_LIJST = "https://raw.githubusercontent.com/renevanes/renes-spelletjes/main/update.json";

    private final MainActivity act;
    private final Context app;
    private final SharedPreferences prefs;
    private volatile boolean busy = false;

    Updates(MainActivity a) {
        act = a;
        app = a.getApplicationContext();
        prefs = a.getSharedPreferences("updates", 0);
    }

    long installedCode() { return Updater.app().code; }
    long webCode() { return Updater.webCode(app); }

    /** De gedownloade interface en haar versie, of null voor de meegeleverde. */
    Updater.Web loadWeb() { return Updater.geladen(app); }

    // ---------- startbewaking (WebStart) ----------
    void gestart(int code) { if (code > 0) WebStart.gemeld(app, code); }
    /** Deze gedownloade versie startte niet: na twee keer afgekeurd, dan weer de vorige of de meegeleverde. */
    boolean nietGestart(int code) { return code > 0 && WebStart.nietGestart(app, code); }
    /** Twee keer vastgelopen binnen een minuut: deze gedownloade versie meteen afkeuren (zoals vroeger dropWeb). */
    void afkeuren(int code) { for (int i = 0; i < WebStart.MAX && code > 0; i++) if (WebStart.nietGestart(app, code)) return; }

    // ---------- wanneer vanzelf kijken ----------
    void setMode(String m) { prefs.edit().putString("mode", m).apply(); }

    boolean shouldAutoCheck() {
        String mode = prefs.getString("mode", "auto");
        if ("manual".equals(mode)) return false;
        if ("wifi".equals(mode) && Updater.betaaldNet(app)) return false;
        return System.currentTimeMillis() - prefs.getLong("lastCheck", 0) > 30 * 60 * 1000L;
    }

    void check(final boolean manual) {
        if (busy) return;
        busy = true;
        new Thread(Kern.veilig(() -> {
            try {
                prefs.edit().putLong("lastCheck", System.currentTimeMillis()).apply();
                JSONObject r = Updater.check(app, Updater.NONE, manual);
                String state = r.optString("state");
                String name = r.optString("versionName", "");
                if ("web".equals(state) || "apk".equals(state)) {
                    act.js("window.onUpdate&&onUpdate({type:'" + state + "',name:" + JSONObject.quote(name)
                            + ",notes:" + JSONObject.quote(notes(name)) + "})");
                } else if (manual) {
                    act.js("window.onUpdate&&onUpdate({type:'" + ("error".equals(state) ? "error" : "none") + "'})");
                }
            } finally { busy = false; }
        }), "update-controle").start();
    }

    /** Wat er nieuw is in deze versie, uit de ondertekende updatelijst ("" als die het niet noemt). */
    String notes(String versie) {
        try {
            JSONObject m = new JSONObject(Updater.prefs(app).getString("manifest", "{}"));
            JSONArray cl = m.optJSONArray("changelog");
            for (int i = 0; cl != null && i < cl.length(); i++) {
                JSONObject o = cl.optJSONObject(i);
                if (o != null && versie.equals(o.optString("v"))) return o.optString("notes", "");
            }
        } catch (Exception ignored) { }
        return "";
    }

    void installApk() {
        if (busy) return;
        if (Build.VERSION.SDK_INT >= 26 && !app.getPackageManager().canRequestPackageInstalls()) {
            act.js("window.onUpdateProgress&&onUpdateProgress(-2)");
            act.runOnUiThread(() -> {
                try { act.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + app.getPackageName()))); }
                catch (Exception ignored) { }
            });
            return;
        }
        busy = true;
        new Thread(Kern.veilig(() -> {
            String probleem;
            try { probleem = Updater.downloadAndInstall(app, new Voortgang(act)); }
            catch (Throwable t) { probleem = "fout"; }
            finally { busy = false; }
            if (probleem == null) act.js("window.onUpdateProgress&&onUpdateProgress(100)");
            else if ("uptodate".equals(probleem)) act.js("window.onUpdate&&onUpdate({type:'none'})");
            else if ("needs-permission".equals(probleem)) act.js("window.onUpdateProgress&&onUpdateProgress(-2)");
            else if (!"busy".equals(probleem)) {
                Kern.log(app, "UPDATE", "nieuwe app niet geïnstalleerd");
                act.js("window.onUpdateProgress&&onUpdateProgress(-1)");
            }
        }), "update-installatie").start();
    }

    /** Downloaden in procenten naar de knop (hooguit eens per procent). */
    static final class Voortgang implements Updater.Progress {
        private final MainActivity act;
        private int laatst = -1;
        Voortgang(MainActivity a) { act = a; }
        @Override public void step(String fase, long klaar, long totaal) {
            if (!"download".equals(fase) || totaal <= 0) return;
            int pct = (int) Math.min(99, klaar * 100 / totaal);
            if (pct != laatst) { laatst = pct; act.js("window.onUpdateProgress&&onUpdateProgress(" + pct + ")"); }
        }
    }

    /** Alleen statusberichten van onze eigen installatiesessie tellen (MainActivity is geëxporteerd). */
    boolean validInstallToken(String t) { return t != null && t.equals(App.token(app)); }

    // ---------- adres van melden (feedbackUrl uit de oude updatelijst) ----------
    String feedbackUrl() { return prefs.getString("feedbackUrl", null); }

    void loadFeedbackUrl() {
        try {
            HttpURLConnection c = (HttpURLConnection) new URL(OUDE_LIJST + "?t=" + System.currentTimeMillis()).openConnection();
            c.setInstanceFollowRedirects(false); c.setConnectTimeout(15000); c.setReadTimeout(30000); c.setUseCaches(false);
            try {
                if (c.getResponseCode() != 200) return;
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                try (InputStream in = c.getInputStream()) {
                    byte[] buf = new byte[8192]; int n;
                    while ((n = in.read(buf)) > 0) { out.write(buf, 0, n); if (out.size() > 64 * 1024) return; }
                }
                String fb = new JSONObject(new String(out.toByteArray(), StandardCharsets.UTF_8)).optString("feedbackUrl", "");
                if (fb.startsWith("https://") && fb.length() < 300) prefs.edit().putString("feedbackUrl", fb).apply();
                else prefs.edit().remove("feedbackUrl").apply();
            } finally { c.disconnect(); }
        } catch (Exception ignored) { }
    }
}
