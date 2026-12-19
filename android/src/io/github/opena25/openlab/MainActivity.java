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

import java.io.InputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/* OpenLab als Android-App. Alle Dateien liegen in der App (assets/www) und werden unter einer
   eigenen https-Adresse ausgeliefert. So gehen Speicher, Formeln, PDF und Texterkennung auch offline.
   Nur die freiwillige KI und die Update-Suche gehen ins Internet. */
public class MainActivity extends Activity {
    static final String HOST = "appassets.androidplatform.net";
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
        s.setUserAgentString(s.getUserAgentString() + " OpenLabApp/2.6.1");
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
                    InputStream in = getAssets().open("www" + pfad);
                    Map<String, String> kopf = new HashMap<>();
                    kopf.put("Cache-Control", "no-cache");
                    kopf.put("Access-Control-Allow-Origin", "https://" + HOST);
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
        if (b != null) web.restoreState(b); else web.loadUrl(START);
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
        public String version() { return "2.6.1"; }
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
    protected void onPause() { super.onPause(); if (tts != null) tts.stop(); web.evaluateJavascript("window.LL&&LL.jetztSpeichern&&LL.jetztSpeichern()", null); }

    @Override
    protected void onDestroy() { if (tts != null) { tts.shutdown(); tts = null; } super.onDestroy(); }

    void melde(String art, String id) {
        final String js = "window.__olTts&&__olTts(" + JSONObject.quote(art) + "," + JSONObject.quote(id) + ")";
        runOnUiThread(() -> { if (web != null) web.evaluateJavascript(js, null); });
    }
}
