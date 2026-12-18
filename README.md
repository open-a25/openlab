# OpenLab

Eine Lern-App für Schule und Studium, die komplett im Browser läuft. Sie braucht kein Konto und keinen Server, und es gibt keine Werbung. Alle Lerndaten bleiben auf dem Gerät. Die Oberfläche gibt es auf Deutsch, Englisch und Französisch (umschaltbar unter Mehr → Einstellungen → Sprache).

OpenLab hat zwei Teile:

- **VocabLab – Vokabeln** in vielen Sprachen und in jede Richtung, zum Beispiel Englisch–Deutsch, Arabisch–Türkisch oder Russisch–Englisch. Dazu Fachbegriffe mit Erklärung. Man kann tippen, mit der Hand schreiben, hören und spielen.
- **ExamLab – Prüfungen und Klassenarbeiten** mit Themen, Karteikarten, offenen Fragen, Multiple Choice, Reihenfolge, Sortieren, Fehler finden, „Leeres Blatt“ und Probearbeit. Falsche Antworten landen im Fehlerheft, und die Wiederholung wird automatisch geplant.
- **Material lesen**: PDF, Word, PowerPoint, Excel, OpenDocument, Text und Fotos mit Texterkennung, alles auf dem Gerät.
- **Lerncode**: Mit jeder KI-App (ChatGPT, Claude, Gemini …) aus eigenen Dateien Lernstoff machen, ganz ohne API-Schlüssel.
- **Klausurgenerator**: Übungsklausuren im Stil der echten Prüfung. Mit Punkteschema und zweitem Prüfdurchgang. Man schreibt unter Zeit und wertet selbst aus.
- **KI mit eigenem Schlüssel** (freiwillig): Claude, OpenAI, Gemini, DeepSeek.
- **Extras**: Fokus-Timer, Lernduell, Begriffe erklären, mündlich üben, „Morgen ist die Arbeit“, Kapitel und Definitionen aus Skripten, Anki-Import, Formeln.

Die App funktioniert auch offline, nachdem sie einmal geöffnet wurde.

---

## Auf GitHub Pages veröffentlichen (ohne Programmierkenntnisse)

Du brauchst nur ein kostenloses GitHub-Konto.

1. **Neues Repository anlegen**: Auf github.com oben rechts auf **+** und dann **New repository** klicken. Einen Namen eingeben, z. B. `openlab`, und **Public** wählen. Dann **Create repository** klicken.
2. **Dateien hochladen**: Im neuen Repository auf **uploading an existing file** klicken. Den **Inhalt** des Ordners `OpenLab` hineinziehen (nicht den Ordner selbst). Es müssen alle Ordner dabei sein: `css`, `js`, `icons`, `vendor` und dazu `index.html`, `sw.js`, `manifest.webmanifest`, `.nojekyll`. Nicht nötig sind die Ordner aus der `.gitignore`-Liste.
   - Ziehst du alles in einem Rutsch hinein, kann der Browser bei vielen Dateien hängen. Lade dann zuerst alles außer `vendor` hoch und danach `vendor` einzeln.
   - Unten auf **Commit changes** klicken.
3. **Pages einschalten**: **Settings → Pages** öffnen. Unter „Build and deployment“ bei **Source** die Option **Deploy from a branch** wählen. Bei **Branch** `main` und `/ (root)` einstellen und dann **Save** klicken.
4. Nach ein bis zwei Minuten steht oben die Adresse, etwa `https://DEIN-NAME.github.io/openlab/`. Fertig.

**Auf dem Handy oder iPad wie eine App nutzen** (in der App unter **Mehr → App installieren** erklärt)
- iPhone/iPad: Die Adresse in Safari öffnen, dann **Teilen → Zum Home-Bildschirm → Hinzufügen**. OpenLab liegt dann auf dem Home-Bildschirm und öffnet sich wie eine App: ohne Adressleiste, im ganzen Bildschirm, auch offline. Achtung: Die Home-Bildschirm-App hat ihren eigenen Speicher, getrennt von Safari – Daten mit einer Sicherung mitnehmen.
- Android: Die Adresse in Chrome öffnen, dann im Menü **App installieren**. Oder die **APK-Datei** unter [Releases](https://github.com/open-a25/openlab/releases/latest) laden und öffnen. Die APK enthält die ganze App und läuft ohne Internet.
- PC und Mac: In Chrome oder Edge auf **Installieren** in der Adressleiste. Safari am Mac: **Ablage → Zum Dock hinzufügen**.

**Daten sichern**: Unter **Mehr → Daten sichern**. Auf iPhone, iPad und Android über das Teilen-Menü bzw. den Speichern-Dialog direkt in iCloud Drive oder Google Drive. Am PC/Mac mit Chrome oder Edge einmal einen Speicherort wählen (z. B. den iCloud- oder Drive-Ordner), danach mit einem Tipp überschreiben oder von dort laden. OpenLab meldet sich dabei bei keinem Dienst an.

**Eine neue Fassung hochladen**
Die geänderten Dateien wieder hochladen. In `sw.js` steht oben `VERSION` und in `js/kern.js` `LL.VERSION`. Beides bei jeder neuen Fassung erhöhen. Die App meldet dann „Eine neue Fassung ist da“; unter **Mehr → App-Version** gibt es dafür auch einen Knopf. Die Android-App sieht unter Releases nach einer neueren APK.

---

## Datenschutz in kurz

- Alle Lerndaten liegen nur im Browser des Geräts (IndexedDB). Die App hat keinen eigenen Server und kein Tracking. Sie lädt nichts von fremden Servern nach.
- Die Datensicherung ist eine Datei, die man selbst speichert. Ein API-Schlüssel steht nie darin.
- Die KI über einen eigenen Schlüssel ist freiwillig. Die Anfrage geht dann direkt vom Gerät zum gewählten Anbieter, und vor dem ersten Senden sagt die App genau, was wohin geht. Bitte keine Namen und keine privaten Daten an eine KI schicken.
- Die Anbieter verlangen meist 18 Jahre oder die Zustimmung der Eltern (Google für Gemini: ab 18). Ob man die KI nutzt, entscheidet man selbst – unter 18 zusammen mit den Eltern. Lernen ohne KI ist genauso gut: Mit dem Lerncode geht alles auch ohne Schlüssel.

## Was getestet ist

Stand: 18.12.2026.

- **Getestet**:
  - Handygröße (375 × 812), iPad-Größe und PC im Browser-Bereich der Claude-App (Chromium), hell und dunkel.
  - Offline in Chrome: Server abgeschaltet, App startet aus dem Speicher, Hauptseiten und Formeln gehen (auch auf Französisch).
  - Sprachen: alle Seiten auf Englisch und Französisch durchgesehen; nichts ragt auf dem Handy seitlich heraus.
  - Ohne Schlüssel geht alles außer den KI-Knöpfen. Diese erscheinen nur mit eingerichtetem Schlüssel.
  - Lerncode-Prompts mit drei Claude-Modellen; die Verbindung zu allen vier KI-Anbietern mit einem absichtlich falschen Schlüssel.
  - Update-Knopf in Chrome: neue Fassung wird gefunden, installiert, Daten bleiben.
  - Sicherung: Datei erstellen, prüfen, Vorschau vor dem Laden, Abbrechen. Welche Knöpfe erscheinen (Teilen-Menü, Speicherort), hängt vom Browser ab.
  - APK: gebaut, signiert und von `apksigner` geprüft; Inhalt kontrolliert.
- **Nicht getestet**: Safari auf echtem iPhone/iPad, Firefox, echte Geräte; die APK auf einem echten Android-Gerät oder Emulator; Speichern in iCloud/Google Drive auf echten Geräten; Lerncode mit ChatGPT, Gemini oder DeepSeek; eine echte KI-Anfrage mit gültigem Schlüssel; Anki-Pakete aus echtem Anki (nur nachgebaute Testdateien).

**Zu den Sprachen**: Die Übersetzungen ins Englische und Französische sind maschinell erstellt und stichprobenartig geprüft, aber nicht von Muttersprachlern gegengelesen. Die Beispiel-Inhalte (Beispielsets und Beispielprüfungen) bleiben deutsch. Die Prompts für die KI sind deutsch. Mit englischem oder französischem Material ist das noch nicht getestet.

## Lizenzen

Siehe [LIZENZEN.md](LIZENZEN.md). Der eigene Code von OpenLab hat noch keine Lizenz. Wer ihn freigeben will, legt eine Datei `LICENSE` an (z. B. MIT).
