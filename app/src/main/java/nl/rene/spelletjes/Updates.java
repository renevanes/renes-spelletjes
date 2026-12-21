package nl.rene.spelletjes;

import android.content.Context;

import nl.rene.kern.Updater;
import nl.rene.kern.WebStart;

/**
 * Bijwerken via de kern: de updatelijst update/update.json, ondertekend met de sleutel van de APK (merk renes-spelletjes).
 * Controleren, vanzelf downloaden en installeren doet nl.rene.kern.Bijwerken (kern 2.7.0, uitkomst naar onUpdateStatus in
 * kern/web/script/bijwerken.js); hier alleen wat bij Spelletjes hoort: de vaste gegevens, de gedownloade interface
 * laden, de startbewaking en het geheim van de eigen installatiesessie.
 */
final class Updates {
    /** Niveau van de native code; de release zet het in de bouwkopie (tools/build_apk.sh). */
    static final int NATIVE_LEVEL = 12;
    static final String UPDATE_BASE = "https://raw.githubusercontent.com/renevanes/renes-spelletjes/main/update/";
    static final String ACTION_INSTALL_STATUS = "nl.rene.spelletjes.INSTALL_STATUS";

    private final Context app;

    Updates(MainActivity a) { app = a.getApplicationContext(); }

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

    /** Alleen statusberichten van onze eigen installatiesessie tellen (MainActivity is geëxporteerd). */
    boolean validInstallToken(String t) { return t != null && t.equals(App.token(app)); }
}
