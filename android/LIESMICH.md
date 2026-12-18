# OpenLab für Android

Eine schlanke Android-App, die die Web-App aus diesem Ordner enthält und offline ausliefert
(eigene `https`-Adresse in der App, Speichern über den Android-Speichern-Dialog, Drucken, Zurück-Taste).

Bauen: `android/baue-apk.sh` (braucht Java 21 und Android-Build-Tools 35 in `~/android-werkzeuge`).
Der Signierschlüssel liegt nur lokal (`~/android-werkzeuge/openlab.keystore`) und gehört nicht ins Repository.
Neue Fassungen müssen mit demselben Schlüssel signiert werden, sonst lässt Android das Update nicht zu.
