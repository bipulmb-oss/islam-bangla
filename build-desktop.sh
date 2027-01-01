#!/usr/bin/env bash
# কম্পিউটারের অ্যাপ বানায় বা আপডেট করে:  bash build-desktop.sh [ফোল্ডার]   (না দিলে D:/IslamApp)
# ফোল্ডারের data/ অংশে ইউজারের লেখা, ওটায় হাত দেয় না।
set -euo pipefail
cd "$(dirname "$0")"
A="${1:-D:/IslamApp}"; W=D:/Android-tools/work-desktop
mkdir -p "$W" "$A/web"
cp desktop/* "$W/"
# Windows-এর যন্ত্র বাংলা ফোল্ডারে আটকে যায়, তাই $W-তে গিয়ে
(cd "$W" && powershell -NoProfile -ExecutionPolicy Bypass -File icon.ps1 "$W/islam.ico"
 MSYS_NO_PATHCONV=1 /c/Windows/Microsoft.NET/Framework64/v4.0.30319/csc.exe /nologo /codepage:65001 /target:winexe /optimize \
  /win32icon:islam.ico /r:System.Windows.Forms.dll /out:Islam.exe Islam.cs)
cp "$W/Islam.exe" "$A/"
cp docs/{index.html,style.css,app.js,store.js,data.js,icon.svg} "$A/web/"
ls -l "$A"
