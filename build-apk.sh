#!/usr/bin/env bash
# docs/ (website) theke docs/islam.apk banay. Git Bash-e: ./build-apk.sh
# Android tools Bangla path-e atke jay, tai build hoy $T/work-e.
set -euo pipefail
cd "$(dirname "$0")"
T=D:/Android-tools; W=$T/work
export JAVA_HOME="$(echo $T/jdk/jdk-17*)"
BT=$T/sdk/build-tools/36.0.0; AJ=$T/sdk/platforms/android-36/android.jar
# iPhone (docs/sw.js): file bodlale notun V, tobei phone notun version ane
V=$(cat docs/{index.html,style.css,data.js,store.js,app.js,icon.svg,icon-180.png} | sha1sum | cut -c1-10)
sed -i "s/^const V = .*/const V = \"$V\";/" docs/sw.js
rm -rf "$W"; mkdir -p "$W"/{assets,gen,classes,dex}
cp -r android/. "$W/"
cp docs/{index.html,style.css,app.js,store.js,data.js,icon.svg} "$W/assets/"
sed -i '/^@import/d' "$W/assets/style.css"   # app offline: phone-er nijer Bangla font
mkdir -p keystore
if [ ! -f keystore/islam.jks ]; then
  (umask 077; "$JAVA_HOME/bin/java" -version 2>/dev/null; head -c 24 /dev/urandom | base64 | tr -d '/+=\n' > keystore/password.txt)
  "$JAVA_HOME/bin/keytool" -genkeypair -keystore "$W/k.jks" -alias islam -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Islam App" -storepass "$(cat keystore/password.txt)" 2>/dev/null
  cp "$W/k.jks" keystore/islam.jks
fi
cp keystore/islam.jks "$W/k.jks"; cp keystore/password.txt "$W/p.txt"
trap 'rm -f "$W/k.jks" "$W/p.txt"' EXIT
cd "$W"
"$BT/aapt2" compile --dir res -o res.zip
"$BT/aapt2" link -o base.apk -I "$AJ" --manifest AndroidManifest.xml --java gen -A assets res.zip
"$JAVA_HOME/bin/javac" -encoding UTF-8 -Xlint:-options -source 8 -target 8 -classpath "$AJ" -d classes $(find src gen -name '*.java')
"$JAVA_HOME/bin/java" -cp "$BT/lib/d8.jar" com.android.tools.r8.D8 --release --min-api 26 --lib "$AJ" --output dex $(find classes -name '*.class')
(cd dex && "$JAVA_HOME/bin/jar" uf ../base.apk classes.dex)
"$BT/zipalign" -f -P 16 4 base.apk aligned.apk
"$JAVA_HOME/bin/java" -jar "$BT/lib/apksigner.jar" sign --ks k.jks --ks-pass file:p.txt --out islam.apk aligned.apk
cd - >/dev/null
cp "$W/islam.apk" docs/islam.apk
ls -l docs/islam.apk
