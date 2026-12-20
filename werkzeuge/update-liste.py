"""Schreibt update.json: Version, Stand der Android-Brücke und eine Prüfsumme je App-Datei.
Die Android-App lädt damit nur geänderte Dateien nach, ohne neue APK. Bei jeder neuen Fassung ausführen
(baue-apk.sh macht das von selbst)."""
import hashlib, json, os, re, sys
ROOT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..'))
kern = open(os.path.join(ROOT, 'js/kern.js'), encoding='utf-8').read()
version = re.search(r"LL\.VERSION = '([^']+)'", kern).group(1)
java = open(os.path.join(ROOT, 'android/src/io/github/opena25/openlab/MainActivity.java'), encoding='utf-8').read()
nativ = int(re.search(r'static final int NATIV = (\d+);', java).group(1))
dateien = {}
for start in ['index.html', 'manifest.webmanifest', 'css', 'js', 'icons', 'vendor']:
    p = os.path.join(ROOT, start)
    liste = [p] if os.path.isfile(p) else [os.path.join(d, f) for d, _, fs in os.walk(p) for f in fs]
    for f in sorted(liste):
        name = os.path.relpath(f, ROOT).replace(os.sep, '/')
        if os.path.basename(f).startswith('.'): continue
        if name.startswith('vendor/stimme/'): continue  # natürliche Stimme: lädt die App nur auf Wunsch, nie beim Update
        dateien[name] = hashlib.sha256(open(f, 'rb').read()).hexdigest()
json.dump({'version': version, 'nativ': nativ, 'dateien': dateien}, open(os.path.join(ROOT, 'update.json'), 'w'), indent=0, sort_keys=True)
print('update.json:', version, 'nativ', nativ, len(dateien), 'Dateien')
