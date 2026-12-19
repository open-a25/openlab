# OpenLab für Android

Eine schlanke Android-App, die die Web-App aus diesem Ordner enthält und offline ausliefert
(eigene `https`-Adresse in der App, Speichern über den Android-Speichern-Dialog, Drucken, Zurück-Taste).

Bauen: `android/baue-apk.sh` (braucht Java 21 und Android-Build-Tools 35 in `~/android-werkzeuge`).
Der Signierschlüssel liegt nur lokal (`~/android-werkzeuge/openlab.keystore`) und gehört nicht ins Repository.
Neue Fassungen müssen mit demselben Schlüssel signiert werden, sonst lässt Android das Update nicht zu.

## Updates ohne neue APK

Die App lädt beim Start (und höchstens einmal pro Stunde) `update.json` von GitHub Pages. Darin stehen die Version,
der Stand der Android-Brücke (`nativ`) und eine SHA-256-Prüfsumme je App-Datei. Geänderte Dateien landen im App-Speicher
und gelten ab dem nächsten ruhigen Moment (Übersichtsseite oder App im Hintergrund). `update.json` erzeugt
`werkzeuge/update-liste.py`; `baue-apk.sh` ruft es auf. Vor jedem Hochladen ausführen, damit die Liste zu den Dateien passt.

`NATIV` in `MainActivity.java` nur erhöhen, wenn sich der Java-Teil so ändert, dass neue Web-Dateien ihn brauchen.
Dann meldet die App „kurzes App-Update“ und lädt die neue APK; Android fragt dabei immer selbst nach.
