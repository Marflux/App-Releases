# Prüft die neue APK einer App, die in Stücken in <app>/neu/ liegt, und setzt sie zusammen.
#   sh .github/pruefen.sh retag /ziel/ordner
# Nennt am Ende Version und Versionsnummer. Bricht ab, sobald etwas nicht passt.
set -eu
app=$1
ziel=$2
cd "$(dirname "$0")/.."
fail() { echo "::error::$1" >&2; exit 1; }
[ -s "$app/app.conf" ] || fail "Die App $app ist hier nicht bekannt."
. "./$app/app.conf"
cd "$app/neu"
[ "$(ls ./*.apk.sha256 2>/dev/null | wc -l)" -eq 1 ] || fail "In $app/neu/ muss genau eine APK liegen."
apk=$(basename ./*.apk.sha256 .sha256)
version=$(echo "$apk" | sed -nE "s/^$DATEI-([0-9]+(\.[0-9]+)+)\.apk$/\1/p")
[ -n "$version" ] || fail "Falscher Dateiname: $apk"
[ -s Neuerungen.md ] || fail "Neuerungen.md fehlt."
mkdir -p "$ziel"
cat "$apk".teil-* > "$ziel/$apk"
[ "$(sha256sum < "$ziel/$apk" | cut -d' ' -f1)" = "$(cut -d' ' -f1 "$apk.sha256")" ] || fail "Die Prüfsumme stimmt nicht."
tools=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
# Der Schlüssel muss immer derselbe sein, sonst lässt sich das Update nicht installieren.
signer=$("$tools/apksigner" verify --print-certs "$ziel/$apk" 2>/dev/null | grep -m1 'SHA-256 digest' | awk '{print $NF}')
[ "$signer" = "$SCHLUESSEL" ] || fail "Mit einem anderen Schlüssel signiert."
badging=$("$tools/aapt2" dump badging "$ziel/$apk" | sed -n 1p)
code=$(echo "$badging" | sed -nE "s/^package: name='$PAKET' versionCode='([0-9]+)' versionName='$version'.*/\1/p")
[ -n "$code" ] || fail "In der APK steht eine andere Version oder ein anderer Paketname."
# Android nimmt nur eine höhere Nummer als Update an.
alt=$(sed -nE 's/.*"version_code": *([0-9]+).*/\1/p' ../update.json 2>/dev/null || true)
[ "$code" -gt "${alt:-0}" ] || fail "Der versionCode $code ist nicht höher als $alt."
echo "$version $code"
