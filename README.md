# OpenLab

**Free, open-source study app for vocabulary and exams. By learners, for learners.**
No account, no server, no ads, no tracking. Everything stays on your device.

🇩🇪 [Deutsche Version weiter unten](#deutsch)

[![Support OpenLab on Ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/A5X32CL8GO)

OpenLab is and stays free. If it helps you, you can buy me a coffee. Completely voluntary, there are no extra features for supporters.

## Get the app

| Platform | How |
|---|---|
| **Android** | Download `OpenLab.apk` from [Releases](../../releases), open it and allow "install unknown apps" for your browser or file manager. |
| **Web app** (any phone or computer) | Open **https://open-a25.github.io/openlab/** in your browser. On iPhone and iPad: Safari, Share, then "Add to Home Screen" – it then opens like an app from the App Store. On Android: menu, then "Install app". On PC/Mac: the install icon in Chrome or Edge, or File → "Add to Dock" in Safari. |
| **iPhone app** | Use the web app from your home screen. |
| **In Claude** (18+, Claude account) | Open **[OpenLab in Claude](https://claude.ai/artifact/FzmEwgTJ9WVje3YxFf3mZP)**. All AI features then run on your own Claude account – no API key, no copying. Data stays in that browser, separate from the web app. |

Updates: the web app installs new versions with one tap (More → App version). The Android app checks GitHub for a newer APK and downloads it; install it over the old one. Your data stays.

## Features

- **VocabLab:** vocabulary in any language pair and direction (English–German, Arabic–Turkish, Russian–English …), terms with definitions; type, write by hand, listen, play
- **ExamLab:** exams and class tests with topics, flashcards, open questions, multiple choice, order, sort, find the mistake, "blank page" and mock exams; mistakes go to the mistake book, repetition is planned automatically
- **Read your material:** PDF, Word, PowerPoint, Excel, OpenDocument, text and photos with text recognition, all on the device
- **Learning lamp:** do one lesson a day (10 tasks) and your lamp glows brighter – from a glimmer to “always on” after 30 days. One day off is allowed.
- **AI helper (chat):** in VocabLab, ExamLab and Material – add a photo, file or pasted text, ask for flashcards, a summary or an explanation, take the cards over and practise. Works with your own key or by copy and paste with any AI app
- **Learning code:** turn your own files into study material with any AI app (ChatGPT, Claude, Gemini …), no API key needed
- **Exam generator:** practice exams in the style of the real one, with marking scheme and a second check; you write under time and mark yourself
- **Extras:** focus timer, study duel, explain terms, oral practice, "the test is tomorrow", chapters and definitions from lecture notes, formulas (KaTeX)
- **Anki:** import Anki decks (.apkg or text) and save any set or test as an Anki file
- **School or university mode**, light and dark, works offline after the first visit
- **Backup** to iCloud Drive or Google Drive via your device, or as a file
- Languages: German, English, French

AI features are optional and use **your own** API key, which stays on your device: **Anthropic Claude**, **OpenAI**, **Google Gemini** or **DeepSeek**. The app explains step by step how to get a key and shows an estimate of the cost. Without a key you can paste answers from any AI app.

## AI: with or without

OpenLab works completely **without AI**. You choose one of four ways:

| | Without AI | Learning code | Your own key (API) | In Claude |
|---|---|---|---|---|
| **How** | You write cards and questions yourself | OpenLab writes a prompt, you paste it into your own AI app (ChatGPT, Gemini, Claude …) and paste the answer back | OpenLab asks the AI directly, no copying | Open OpenLab in Claude; the AI buttons use your Claude account |
| **Cost** | Free | Free in OpenLab; the AI app has its own free tier or subscription | A few cents per request, paid to the AI provider | Free in OpenLab; counts toward your Claude plan |
| **Your data** | Stays on your device | Goes to your AI app | Requests go to Claude; study data stays in the browser |

What AI does for you: turns long notes into flashcards and questions in minutes, writes practice exams and checks them a second time, answers questions from your own material and gives feedback on open answers (no grades). AI can be wrong – check what matters.

**Who gets the money?** OpenLab is and stays free: no subscription, no in-app purchases, no ads. OpenLab earns nothing from AI and never sees your key. If you use your own key, you pay **only the AI provider** (Anthropic, OpenAI, Google or DeepSeek), directly and by usage. In Claude it counts toward your own Claude plan. OpenLab shows the estimated cost before larger requests, a monthly counter and your own limit.

## Privacy

There is no OpenLab server. Data is stored only on your device (Android app) or in your browser (web app). Only if you use it: your own API key sends the text of a request directly to the provider you chose. Backups go wherever you save them (for example your own iCloud Drive or Google Drive); OpenLab never signs in anywhere. Your API key is never part of a backup.

In the web app, data lives in the browser. Back up regularly (More → Back up data) and add the app to your home screen, otherwise some browsers may clear it.

AI providers usually require users to be 18 or to have parental consent. Learning without AI works just as well.

## Build from source

The web app is plain JavaScript without a build step: serve the folder with any static web server (GitHub Pages serves `main` directly).

Android: Java 21 and Android build tools 35 (`aapt2`, `d8`, `zipalign`, `apksigner`, platform `android-35`).

```bash
bash android/baue-apk.sh         # builds OpenLab.apk from the web app
```

The script creates your own signing key on first run. Never commit it.

Project layout:

```
index.html, js/, css/     app source (plain JavaScript)
js/sprache-en.js, -fr.js  translations (German string → target language)
vendor/                   PDF.js, JSZip, Tesseract.js, KaTeX, sql.js, fzstd
android/                  Android wrapper (WebView, offline files, save dialog, printing)
sw.js                     offline cache (raise VERSION with every release)
```

## Translations

The app is written in German. `js/sprache-en.js` and `js/sprache-fr.js` map German strings to English and French. Keep `{}` placeholders and punctuation. The translations were machine-made and spot-checked – corrections from native speakers are very welcome.

## What is tested

Phone, iPad and PC sizes in Chromium (light and dark, all three languages), offline mode and the update button in Chrome, backup and restore, the APK build and signature. **Not yet tested:** real iPhones/iPads with Safari, the APK on a real Android device, saving to iCloud/Google Drive on real devices, AI answers with a valid key. The Claude version was tried once in Chrome with a real Claude answer (owner account); not yet with other accounts or on phones.

## License

[GPL-3.0](LICENSE). You may use, change and share it, but derived apps must stay open source.

Third-party libraries and their licenses: see [LIZENZEN.md](LIZENZEN.md) (PDF.js, Tesseract.js: Apache 2.0; JSZip, KaTeX, sql.js, fzstd: MIT).

---

<a name="deutsch"></a>

# OpenLab (Deutsch)

**Kostenlose Open-Source-Lern-App für Vokabeln und Prüfungen. Von Lernenden für Lernende.**
Kein Konto, kein Server, keine Werbung, kein Tracking. Alles bleibt auf deinem Gerät.

[![OpenLab auf Ko-fi unterstützen](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/A5X32CL8GO)

OpenLab ist und bleibt kostenlos. Wenn dir die App hilft, kannst du mir einen Kaffee ausgeben. Ganz freiwillig, Unterstützer bekommen keine Extra-Funktionen.

## So bekommst du die App

- **Android:** `OpenLab.apk` unter [Releases](../../releases) laden, öffnen und „Unbekannte Apps installieren“ für Browser oder Dateimanager erlauben. Die App meldet neue Versionen selbst. Die Daten bleiben.
- **Web-App:** **https://open-a25.github.io/openlab/** öffnen. iPhone und iPad: in Safari auf Teilen, dann „Zum Home-Bildschirm“ – dann wirkt OpenLab wie eine App aus dem App Store. Android: Menü, „App installieren“. PC/Mac: Installieren-Symbol in Chrome oder Edge, in Safari Ablage → „Zum Dock hinzufügen“.
- **iPhone-App:** die Web-App vom Home-Bildschirm nutzen.
- **In Claude** (ab 18, mit Claude-Konto): **[OpenLab in Claude öffnen](https://claude.ai/artifact/FzmEwgTJ9WVje3YxFf3mZP)**. Alle KI-Funktionen laufen dann über dein eigenes Claude-Konto – ohne API-Schlüssel, ohne Kopieren. Die Daten bleiben in diesem Browser, getrennt von der Web-App.

## Was die App kann

- **VocabLab:** Vokabeln in jeder Sprache und Richtung, Fachbegriffe mit Erklärung; tippen, mit der Hand schreiben, hören, spielen
- **ExamLab:** Klassenarbeiten und Prüfungen mit Themen, Karteikarten, offenen Fragen, Multiple Choice und mehr; Fehlerheft und automatische Wiederholung
- **Material lesen:** PDF, Word, PowerPoint, Excel, Fotos mit Texterkennung – alles auf dem Gerät
- **Lernlampe:** jeden Tag eine Lektion (10 Aufgaben), dann leuchtet deine Lampe heller – vom Glimmen bis zum Dauerlicht nach 30 Tagen. Ein Tag Pause ist erlaubt.
- **KI-Helfer im Chat:** in VocabLab, ExamLab und Material – Foto, Datei oder Text rein, Karteikarten, Zusammenfassung oder Erklärung wünschen, Karten übernehmen und üben. Mit eigenem Schlüssel oder per Kopieren mit jeder KI-App
- **Lerncode:** mit jeder KI-App aus eigenen Dateien Lernstoff machen, ohne API-Schlüssel
- **Klausurgenerator**, Fokus-Timer, Lernduell, Formeln
- **Anki:** Stapel laden (.apkg oder Text) und jedes Set und jede Arbeit als Anki-Datei speichern
- **Sicherung** nach iCloud Drive oder Google Drive, **Update-Knopf**, offline nutzbar
- KI mit **eigenem Schlüssel** (freiwillig): Claude, OpenAI, Gemini, DeepSeek – mit Schritt-für-Schritt-Anleitung und Kostenbeispiel

## KI: mit oder ohne

OpenLab geht komplett **ohne KI**. Du hast vier Wege:

- **Ohne KI:** Karten und Aufgaben selbst anlegen. Kostenlos, alles bleibt auf dem Gerät.
- **Lerncode:** OpenLab schreibt einen Prompt, du fügst ihn in deine eigene KI-App ein (ChatGPT, Gemini, Claude …) und die Antwort zurück in OpenLab. Kostet in OpenLab nichts; die KI-App hat ihre eigene Gratis-Stufe oder ein Abo.
- **Eigener Schlüssel (API):** OpenLab fragt die KI direkt. Kostet wenige Cent pro Anfrage – an den KI-Anbieter.
- **In Claude öffnen:** OpenLab läuft in Claude, die KI-Knöpfe nutzen dein Claude-Konto. Kostet in OpenLab nichts, zählt zu deinem Claude-Plan. Ab 18.

Was die KI dir abnimmt: aus langen Skripten in Minuten Karten und Fragen machen, Übungsarbeiten schreiben und prüfen lassen, Fragen an dein Material, Rückmeldung zu offenen Antworten (ohne Note). KI kann sich irren – Wichtiges prüfen.

**Wer bekommt das Geld?** OpenLab ist und bleibt kostenlos: kein Abo, keine Käufe in der App, keine Werbung. OpenLab verdient nichts an der KI und sieht deinen Schlüssel nie. Mit eigenem Schlüssel zahlst du **nur den KI-Anbieter** (Anthropic, OpenAI, Google oder DeepSeek), direkt und nach Verbrauch. In Claude zählt es zu deinem eigenen Claude-Plan. OpenLab zeigt vorher die geschätzten Kosten, einen Monatszähler und dein eigenes Limit.

## Datenschutz

Es gibt keinen OpenLab-Server. Die Daten liegen nur auf deinem Gerät bzw. in deinem Browser. Nur wenn du es nutzt: Dein eigener API-Schlüssel schickt den Text einer Anfrage direkt an den gewählten Anbieter. Sicherungen landen dort, wo du sie speicherst; OpenLab meldet sich nirgends an. Die Anbieter verlangen meist 18 Jahre oder die Zustimmung der Eltern – unter 18 entscheidest du das mit deinen Eltern.

## Mitmachen

Fehler melden und Ideen unter [Issues](../../issues). Übersetzungen siehe oben unter „Translations“.

Lizenz: [GPL-3.0](LICENSE).
