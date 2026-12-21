package nl.rene.spelletjes;

import android.app.Application;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.util.Log;

import nl.rene.kern.Bijwerken;
import nl.rene.kern.Kern;
import nl.rene.kern.Updater;

/**
 * Start van de app: vult het contract van de kern in (kern/LEESMIJ.md, kern/OVERSTAPPEN.md stap 3), vóór al het andere.
 * Geen Kern.omgeving: Spelletjes stuurt geen logboek, statistieken of meldingen naar buiten.
 */
public final class App extends Application {

    @Override
    public void onCreate() {
        super.onCreate();
        Kern.naam("Spelletjes"); // slotscherm en logcat-label SpelletjesStart (kern 2.4.0)
        Kern.logboek(App::log);
        Updater.app(gegevens(this));
        // Bijwerken (kern 2.7.0): uitkomsten naar het venster dat in beeld is; zonder recht om te installeren de instellingen
        Bijwerken.melder(json -> { MainActivity m = MainActivity.live.get(); if (m != null) m.updateStatus(json); });
        Bijwerken.rechtVragen(() -> {
            MainActivity m = MainActivity.live.get();
            if (m == null || Build.VERSION.SDK_INT < 26) return;
            try { m.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()))); }
            catch (Exception ignored) { }
        });
    }

    /** Alleen vaste woorden uit de code, nooit gegevens van de speler; alleen in logcat. */
    static void log(Context c, String soort, String tekst) {
        Log.i("Spelletjes", soort + ": " + tekst);
    }

    static Updater.AppGegevens gegevens(Context c) {
        int code = 1; String naam = "1.0";
        try {
            PackageInfo pi = c.getPackageManager().getPackageInfo(c.getPackageName(), 0);
            code = Build.VERSION.SDK_INT >= 28 ? (int) pi.getLongVersionCode() : versionCode(pi);
            if (pi.versionName != null) naam = pi.versionName;
        } catch (Exception ignored) { }
        return new Updater.AppGegevens(Math.max(1, code), naam, Updates.NATIVE_LEVEL, "renevanes/renes-spelletjes",
                Updates.UPDATE_BASE, "Renes-spelletjes", "renes-spelletjes", MainActivity.class, Updates.ACTION_INSTALL_STATUS,
                App::token);
    }

    @SuppressWarnings("deprecation")
    private static int versionCode(PackageInfo pi) { return pi.versionCode; }

    /** Het geheim van deze installatie dat het installatiescherm controleert (alleen eigen installatiesessies tellen). */
    static synchronized String token(Context c) {
        SharedPreferences p = c.getSharedPreferences("installatie", Context.MODE_PRIVATE);
        String t = p.getString("tok", null);
        if (t == null || t.length() < 32) {
            byte[] b = new byte[24];
            new java.security.SecureRandom().nextBytes(b);
            t = Updater.hex(b);
            p.edit().putString("tok", t).commit();
        }
        return t;
    }
}
