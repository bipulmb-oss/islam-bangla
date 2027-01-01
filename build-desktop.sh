#!/usr/bin/env bash
# কম্পিউটারের অ্যাপ Islam.exe বানায়, এই ফোল্ডারেই:  bash build-desktop.sh
# Islam.exe সরাসরি docs/ দেখায়, তাই docs/ বদলালে এটা চালাতে হয় না; শুধু desktop/ বদলালে।
# data/ ফোল্ডারে ইউজারের লেখা, ওটায় হাত দেয় না।
set -euo pipefail
cd "$(dirname "$0")"
W=D:/Android-tools/work-desktop
mkdir -p "$W"
cp desktop/* "$W/"
# Windows-এর যন্ত্র বাংলা ফোল্ডারে আটকে যায়, তাই $W-তে গিয়ে
(cd "$W" && powershell -NoProfile -ExecutionPolicy Bypass -File icon.ps1 "$W/islam.ico"
 MSYS_NO_PATHCONV=1 /c/Windows/Microsoft.NET/Framework64/v4.0.30319/csc.exe /nologo /codepage:65001 /target:winexe /optimize \
  /win32icon:islam.ico /r:System.Windows.Forms.dll /out:Islam.exe Islam.cs)
cp "$W/Islam.exe" .
ls -l Islam.exe
