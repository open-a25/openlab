#!/bin/zsh
# Baut OpenLab.apk aus /Users/aissa/LernLab (ohne Gradle). Schlüssel: ~/android-werkzeuge/openlab.keystore
set -e
W=~/android-werkzeuge; P=$(cd "$(dirname "$0")" && pwd); B=$W/bau; BT=$W/sdk/build-tools/35.0.0; JAR=$W/sdk/platforms/android-35/android.jar
export JAVA_HOME=$W/jdk-21.0.13.1+2/Contents/Home; export PATH=$JAVA_HOME/bin:$PATH
rm -rf $B; mkdir -p $B/assets/www $B/klassen $B/gen $B/dex
cd $P/..
python3 werkzeuge/update-liste.py .
cp -R index.html manifest.webmanifest update.json css js icons vendor $B/assets/www/
rm -f $B/assets/www/sw.js
rm -rf $B/assets/www/vendor/stimme   # natürliche Stimme: lädt die App auf Wunsch von der OpenLab-Seite
$BT/aapt2 compile --dir $P/res -o $B/res.zip
$BT/aapt2 link -I $JAR --manifest $P/AndroidManifest.xml -A $B/assets -o $B/roh.apk --java $B/gen --auto-add-overlay -0 wasm -0 traineddata $B/res.zip
javac --release 11 -nowarn -classpath $JAR -d $B/klassen $(find $P/src $B/gen -name '*.java') 2>&1 | grep -v "^Note:" || true
$BT/d8 --release --lib $JAR --min-api 24 --output $B/dex $(find $B/klassen -name '*.class')
cp $B/roh.apk $B/mitdex.apk; (cd $B/dex && zip -q -j $B/mitdex.apk classes.dex)
$BT/zipalign -f -p 4 $B/mitdex.apk $B/ausgerichtet.apk
if [ ! -f $W/openlab.keystore ]; then
  PW=$(openssl rand -hex 16); echo $PW > $W/openlab.keystore.passwort; chmod 600 $W/openlab.keystore.passwort
  keytool -genkeypair -keystore $W/openlab.keystore -alias openlab -keyalg RSA -keysize 3072 -validity 18250 -storepass $PW -keypass $PW -dname "CN=OpenLab, O=open-a25" >/dev/null 2>&1
fi
PW=$(cat $W/openlab.keystore.passwort)
$BT/apksigner sign --ks $W/openlab.keystore --ks-key-alias openlab --ks-pass pass:$PW --key-pass pass:$PW --out $W/OpenLab.apk $B/ausgerichtet.apk
$BT/apksigner verify $W/OpenLab.apk && ls -la $W/OpenLab.apk
