package io.github.opena25.openlab;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.MimeTypeMap;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Iterator;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/* OpenLab als Android-App. Alle Dateien liegen in der App (assets/www) und werden unter einer
   eigenen https-Adresse ausgeliefert. So gehen Speicher, Formeln, PDF und Texterkennung auch offline.
   Nur die freiwillige KI und die Update-Suche gehen ins Internet.
   Updates: Die App lädt update.json von GitHub Pages und holt nur geänderte Dateien (mit Prüfsumme) in den
   App-Speicher. Sie gelten ab dem nächsten ruhigen Moment, ohne neue APK. Nur wenn sich dieser Java-Teil
   ändert (NATIV höher), braucht es eine neue APK. */
public class MainActivity extends Activity {
    static final String HOST = "appassets.androidplatform.net";
    /* Stand der Brücke zur Web-App. Nur erhöhen, wenn sich dieser Java-Code so ändert, dass neue Web-Dateien ihn brauchen. */
    static final int NATIV = 2;
    static final String QUELLE = "https://open-a25.github.io/openlab/";
    File aktivOrdner; JSONObject aktivInfo; JSONObject basisInfo;
    volatile boolean sucht = false; long zuletztGesucht = 0;
    static final String START = "https://" + HOST + "/index.html";
    static final int DATEI_WAHL = 1, DATEI_SPEICHERN = 2;
    WebView web;
    ValueCallback<Uri[]> wahlRueckruf;
    byte[] speicherInhalt;
    /* Vorlesen: Die WebView kann kein speechSynthesis, deshalb spricht die Sprachausgabe von Android */
    TextToSpeech tts;
    volatile boolean ttsBereit = false;
    String ttsSprachen = "[]";

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        setContentView(web);
        farben();
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setUserAgentString(s.getUserAgentString() + " OpenLabApp/2.12.1");
        web.addJavascriptInterface(new Bruecke(), "OpenLabAndroid");
        tts = new TextToSpeech(this, st -> {
            if (st != TextToSpeech.SUCCESS) return;
            /* nur Stimmen, die ohne Internet sprechen: der Text bleibt auf dem Gerät */
            JSONArray l = new JSONArray();
            try {
                Set<Voice> alle = tts.getVoices();
                if (alle != null) for (Voice v : alle) {
                    if (v.isNetworkConnectionRequired() || v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
                    JSONObject o = new JSONObject(); o.put("name", v.getName()); o.put("lang", v.getLocale().toLanguageTag()); o.put("q", v.getQuality()); l.put(o);
                }
            } catch (Exception e) { /* manche Geräte melden nichts */ }
            if (l.length() == 0) try { Set<Locale> alle = tts.getAvailableLanguages(); if (alle != null) for (Locale x : alle) { JSONObject o = new JSONObject(); o.put("name", ""); o.put("lang", x.toLanguageTag()); o.put("q", 300); l.put(o); } } catch (Exception e) { /* egal */ }
            ttsSprachen = l.toString(); ttsBereit = true;
            tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String id) { melde("start", id); }
                @Override public void onDone(String id) { melde("end", id); }
                @Override public void onError(String id) { melde("error", id); }
            });
            runOnUiThread(() -> web.evaluateJavascript("window.__olStimmen&&__olStimmen()", null));
        });
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (!HOST.equals(u.getHost())) return null;
                String pfad = u.getPath();
                if (pfad == null || pfad.equals("/") || pfad.isEmpty()) pfad = "/index.html";
                try {
                    InputStream in = oeffne(pfad);
                    Map<String, String> kopf = new HashMap<>();
                    kopf.put("Cache-Control", "no-cache");
                    kopf.put("Access-Control-Allow-Origin", "https://" + HOST);
                    // abgeschottet: erlaubt der natürlichen Stimme mehrere Rechenkerne (SharedArrayBuffer)
                    kopf.put("Cross-Origin-Opener-Policy", "same-origin");
                    kopf.put("Cross-Origin-Embedder-Policy", "require-corp");
                    return new WebResourceResponse(typ(pfad), typ(pfad).startsWith("text/") || typ(pfad).contains("javascript") || typ(pfad).contains("json") ? "utf-8" : null, 200, "OK", kopf, in);
                } catch (Exception e) {
                    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<String, String>(), null);
                }
            }
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (HOST.equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { /* kein Browser */ }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> rueck, FileChooserParams p) {
                if (wahlRueckruf != null) wahlRueckruf.onReceiveValue(null);
                wahlRueckruf = rueck;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                if (p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                try { startActivityForResult(Intent.createChooser(i, "Datei wählen"), DATEI_WAHL); }
                catch (ActivityNotFoundException e) { wahlRueckruf = null; return false; }
                return true;
            }
        });
        updateVorbereiten();
        if (b != null) web.restoreState(b); else web.loadUrl(START);
        web.postDelayed(() -> updateSuchen(false), 6000);
    }

    /* ---------- Updates ohne neue APK ---------- */
    static String text(InputStream in) throws Exception {
        ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] puffer = new byte[16384]; int n;
        try (InputStream i = in) { while ((n = i.read(puffer)) > 0) o.write(puffer, 0, n); }
        return o.toString("UTF-8");
    }
    static String version(JSONObject o) { return o == null ? "0" : o.optString("version", "0"); }
    static boolean neuer(String a, String b) {
        String[] x = a.replaceFirst("^v", "").split("\\."), y = b.replaceFirst("^v", "").split("\\.");
        for (int i = 0; i < 3; i++) {
            int p = i < x.length ? zahl(x[i]) : 0, q = i < y.length ? zahl(y[i]) : 0;
            if (p != q) return p > q;
        }
        return false;
    }
    static int zahl(String t) { try { return Integer.parseInt(t.replaceAll("[^0-9]", "")); } catch (Exception e) { return 0; } }
    static void loeschen(File f) { if (f == null || !f.exists()) return; File[] k = f.listFiles(); if (k != null) for (File x : k) loeschen(x); f.delete(); }
    static boolean sichererPfad(String p) { return p.matches("[A-Za-z0-9._/-]+") && !p.contains("..") && !p.startsWith("/"); }
    String wirksameVersion() { return aktivInfo != null ? version(aktivInfo) : version(basisInfo); }

    /* Beim Start: fertig geladenes Update übernehmen, altes oder unpassendes wegwerfen */
    void updateVorbereiten() {
        try { basisInfo = new JSONObject(text(getAssets().open("www/update.json"))); } catch (Exception e) { basisInfo = null; }
        File aktiv = new File(getFilesDir(), "www"), bereit = new File(getFilesDir(), "www-bereit");
        if (new File(bereit, "update.json").exists()) { loeschen(aktiv); bereit.renameTo(aktiv); }
        loeschen(new File(getFilesDir(), "www-neu"));
        aktivOrdner = null; aktivInfo = null;
        try {
            JSONObject i = new JSONObject(text(new FileInputStream(new File(aktiv, "update.json"))));
            /* gilt nur, wenn es auf genau dieser APK aufbaut und neuer ist */
            if (basisInfo != null && version(basisInfo).equals(i.optString("basis")) && neuer(version(i), version(basisInfo)) && i.optInt("nativ", 99) <= NATIV) { aktivOrdner = aktiv; aktivInfo = i; }
            else loeschen(aktiv);
        } catch (Exception e) { loeschen(aktiv); }
    }

    InputStream oeffne(String pfad) throws Exception {
        if (aktivOrdner != null && sichererPfad(pfad.substring(1))) { File f = new File(aktivOrdner, pfad.substring(1)); if (f.isFile()) return new FileInputStream(f); }
        return getAssets().open("www" + pfad);
    }

    void meldeUpdate(String art, String v) {
        final String js = "window.LL&&LL.androidUpdate&&LL.androidUpdate(" + JSONObject.quote(art) + "," + JSONObject.quote(v) + ")";
        runOnUiThread(() -> { if (web != null) web.evaluateJavascript(js, null); });
    }

    void updateSuchen(boolean vonHand) {
        if (sucht || basisInfo == null) { if (vonHand) meldeUpdate(sucht ? "sucht" : "aktuell", wirksameVersion()); return; }
        if (new File(getFilesDir(), "www-bereit/update.json").exists()) { try { meldeUpdate("bereit", version(new JSONObject(text(new FileInputStream(new File(getFilesDir(), "www-bereit/update.json")))))); } catch (Exception e) { /* egal */ } return; }
        sucht = true; zuletztGesucht = System.currentTimeMillis();
        new Thread(() -> {
            File neu = new File(getFilesDir(), "www-neu");
            try {
                JSONObject ziel = new JSONObject(text(laden(QUELLE + "update.json?t=" + System.currentTimeMillis())));
                String v = version(ziel);
                if (!neuer(v, wirksameVersion())) { meldeUpdate("aktuell", wirksameVersion()); return; }
                if (ziel.optInt("nativ", 99) > NATIV) { meldeUpdate("apk", v); return; }
                loeschen(neu); neu.mkdirs();
                JSONObject dateien = ziel.getJSONObject("dateien"), basis = basisInfo.optJSONObject("dateien"), alt = aktivInfo == null ? null : aktivInfo.optJSONObject("dateien");
                Iterator<String> it = dateien.keys();
                while (it.hasNext()) {
                    String pfad = it.next(), soll = dateien.getString(pfad);
                    if (!sichererPfad(pfad)) throw new Exception("Pfad");
                    if (basis != null && soll.equals(basis.optString(pfad))) continue;
                    File z = new File(neu, pfad); z.getParentFile().mkdirs();
                    File vorher = aktivOrdner == null ? null : new File(aktivOrdner, pfad);
                    if (alt != null && soll.equals(alt.optString(pfad)) && vorher != null && vorher.isFile()) kopieren(new FileInputStream(vorher), z);
                    else kopieren(laden(QUELLE + pfad + "?v=" + v), z);
                    if (!soll.equals(sha256(z))) throw new Exception("Prüfsumme " + pfad);
                }
                ziel.put("basis", version(basisInfo));
                try (OutputStream o = new FileOutputStream(new File(neu, "update.json"))) { o.write(ziel.toString().getBytes("UTF-8")); }
                File bereit = new File(getFilesDir(), "www-bereit"); loeschen(bereit);
                if (!neu.renameTo(bereit)) throw new Exception("Umbenennen");
                meldeUpdate("bereit", v);
            } catch (Exception e) {
                loeschen(neu); meldeUpdate("offline", wirksameVersion());
            } finally { sucht = false; }
        }).start();
    }

    static InputStream laden(String adresse) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(adresse).openConnection();
        c.setConnectTimeout(15000); c.setReadTimeout(30000); c.setUseCaches(false);
        if (c.getResponseCode() != 200) throw new Exception("HTTP " + c.getResponseCode());
        return new BufferedInputStream(c.getInputStream());
    }
    static void kopieren(InputStream in, File ziel) throws Exception {
        byte[] puffer = new byte[65536]; int n;
        try (InputStream i = in; OutputStream o = new FileOutputStream(ziel)) { while ((n = i.read(puffer)) > 0) o.write(puffer, 0, n); }
    }
    static String sha256(File f) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256"); byte[] puffer = new byte[65536]; int n;
        try (InputStream i = new FileInputStream(f)) { while ((n = i.read(puffer)) > 0) md.update(puffer, 0, n); }
        StringBuilder sb = new StringBuilder(); for (byte x : md.digest()) sb.append(String.format("%02x", x)); return sb.toString();
    }

    static String typ(String pfad) {
        String p = pfad.toLowerCase();
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js") || p.endsWith(".mjs")) return "text/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".json") || p.endsWith(".webmanifest")) return "application/json";
        if (p.endsWith(".wasm")) return "application/wasm";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".woff2")) return "font/woff2";
        if (p.endsWith(".png")) return "image/png";
        String t = MimeTypeMap.getSingleton().getMimeTypeFromExtension(MimeTypeMap.getFileExtensionFromUrl(p));
        return t != null ? t : "application/octet-stream";
    }

    void farben() {
        boolean dunkel = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        Window w = getWindow();
        int f = dunkel ? Color.parseColor("#101016") : Color.parseColor("#F3F4F8");
        w.setStatusBarColor(f);
        w.setNavigationBarColor(f);
        View d = w.getDecorView();
        int flags = d.getSystemUiVisibility();
        if (dunkel) flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR; else flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        if (Build.VERSION.SDK_INT >= 26) { if (dunkel) flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR; else flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR; }
        d.setSystemUiVisibility(flags);
        if (web != null) web.setBackgroundColor(f);
    }

    @Override
    public void onConfigurationChanged(Configuration c) { super.onConfigurationChanged(c); farben(); }

    /* Brücke für Dinge, die eine WebView nicht selbst kann: Dateien speichern und drucken */
    class Bruecke {
        @JavascriptInterface
        public void speichern(final String name, final String mime, final String base64) {
            runOnUiThread(() -> {
                speicherInhalt = Base64.decode(base64, Base64.DEFAULT);
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType(mime == null || mime.isEmpty() ? "application/octet-stream" : mime);
                i.putExtra(Intent.EXTRA_TITLE, name);
                try { startActivityForResult(i, DATEI_SPEICHERN); }
                catch (ActivityNotFoundException e) { Toast.makeText(MainActivity.this, "Speichern geht auf diesem Gerät nicht.", Toast.LENGTH_LONG).show(); }
            });
        }
        @JavascriptInterface
        public void drucken() {
            runOnUiThread(() -> {
                PrintManager pm = (PrintManager) getSystemService(PRINT_SERVICE);
                if (pm != null) pm.print("OpenLab", web.createPrintDocumentAdapter("OpenLab"), new PrintAttributes.Builder().build());
            });
        }
        @JavascriptInterface
        public String version() { return "2.12.1"; }
        @JavascriptInterface
        public int nativ() { return NATIV; }
        @JavascriptInterface
        public void updateSuchen() { MainActivity.this.updateSuchen(true); }
        /* Fertig geladenes Update jetzt übernehmen: Dateien tauschen und die Seite neu laden */
        @JavascriptInterface
        public void updateAnwenden() { runOnUiThread(() -> { updateVorbereiten(); web.reload(); }); }
        @JavascriptInterface
        public String stimmen() { return ttsBereit ? ttsSprachen : ""; }
        @JavascriptInterface
        public boolean sprich(String id, String text, String lang, String stimme, float tempo, float hoehe) {
            if (!ttsBereit || tts == null) return false;
            try {
                Voice gewaehlt = null;
                if (stimme != null && !stimme.isEmpty() && tts.getVoices() != null) for (Voice v : tts.getVoices()) if (stimme.equals(v.getName())) { gewaehlt = v; break; }
                if (gewaehlt != null) tts.setVoice(gewaehlt);
                else if (lang != null && !lang.isEmpty()) tts.setLanguage(Locale.forLanguageTag(lang));
                tts.setSpeechRate(tempo > 0 ? tempo : 1f); tts.setPitch(hoehe > 0 ? hoehe : 1f);
                return tts.speak(text, TextToSpeech.QUEUE_ADD, null, id) == TextToSpeech.SUCCESS;
            } catch (Exception e) { return false; }
        }
        @JavascriptInterface
        public void ttsStopp() { if (tts != null) tts.stop(); }
    }

    @Override
    protected void onActivityResult(int code, int ergebnis, Intent daten) {
        super.onActivityResult(code, ergebnis, daten);
        if (code == DATEI_WAHL) {
            Uri[] uris = null;
            if (ergebnis == RESULT_OK && daten != null) {
                if (daten.getClipData() != null) {
                    int n = daten.getClipData().getItemCount(); uris = new Uri[n];
                    for (int k = 0; k < n; k++) uris[k] = daten.getClipData().getItemAt(k).getUri();
                } else if (daten.getData() != null) uris = new Uri[]{daten.getData()};
            }
            if (wahlRueckruf != null) wahlRueckruf.onReceiveValue(uris);
            wahlRueckruf = null;
        } else if (code == DATEI_SPEICHERN) {
            boolean ok = false;
            if (ergebnis == RESULT_OK && daten != null && daten.getData() != null && speicherInhalt != null) {
                try (OutputStream o = getContentResolver().openOutputStream(daten.getData(), "wt")) { o.write(speicherInhalt); ok = true; }
                catch (Exception e) { ok = false; }
            }
            speicherInhalt = null;
            final String js = "window.LL&&LL.androidGespeichert&&LL.androidGespeichert(" + ok + "," + (ergebnis == RESULT_OK) + ")";
            web.evaluateJavascript(js, null);
        }
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }

    @Override
    protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); web.saveState(b); }

    @Override
    protected void onResume() { super.onResume(); if (web != null && System.currentTimeMillis() - zuletztGesucht > 3600000L && zuletztGesucht > 0) updateSuchen(false); }

    @Override
    protected void onPause() { super.onPause(); if (tts != null) tts.stop(); web.evaluateJavascript("window.LL&&LL.jetztSpeichern&&LL.jetztSpeichern()", null); }

    @Override
    protected void onDestroy() { if (tts != null) { tts.shutdown(); tts = null; } super.onDestroy(); }

    void melde(String art, String id) {
        final String js = "window.__olTts&&__olTts(" + JSONObject.quote(art) + "," + JSONObject.quote(id) + ")";
        runOnUiThread(() -> { if (web != null) web.evaluateJavascript(js, null); });
    }
}
