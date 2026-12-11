#!/bin/bash
# Pachetul pentru laptop (Windows) al unei versiuni: ELECTRIC-laptop-<ver>.zip
#   program/node/node.exe        Node.js 24 (Windows x64, semnat OpenJS Foundation; pachetul npm node-win-x64)
#   program/runtime/             serverul local (server.mjs) + PHP 8.2 WebAssembly (@php-wasm/node, doar 8.2)
#   program/app/htdocs, server   platforma, exact ca în arhiva serverului ELECTRIC-comercial-<ver>
#   program/windows/             lansatorul (electric.ps1) și iconița
#   INSTALEAZA.bat, DEZINSTALEAZA.bat, CITESTE-LAPTOP.txt
# Folosire: bash make-laptop.sh 2.25.0   (după make.sh <ver> <prev>, care face ELECTRIC-comercial-<ver>)
set -e
V=$1; P=/home/claude/pkg; L=/home/claude/electric-server/laptop; S=$P/ELECTRIC-comercial-$V
NODE_EXE=/home/claude/tools/nodewin/package/bin/node.exe
NODE_SHA=ba93f9a70bd86fce3ebbb39ec758501458453467aa92a34a0a3602d1e3fc2b9c   # node-win-x64@24.22.0
# DEV=1: din sursele curente (electric-src/dist + electric-server/server), pentru teste.
HT=$S/htdocs; SV=$S/electric-private/server
if [ "$DEV" = 1 ]; then HT=/home/claude/electric-src/dist; SV=/home/claude/electric-server/server; else
  [ -d "$S" ] || { echo "Lipsește $S (rulează întâi make.sh)"; exit 1; }
  grep -q "APP_VERSION = '$V'" $SV/lib/core.php || { echo "versiunea din core.php nu este $V"; exit 1; }
fi
echo "$NODE_SHA  $NODE_EXE" | sha256sum -c --quiet
O=$P/stage-laptop/ELECTRIC-laptop-$V; G=$O/program
rm -rf $P/stage-laptop $P/ELECTRIC-laptop-$V.zip && mkdir -p $G/node $G/runtime $G/app $G/windows
cp $NODE_EXE $G/node/node.exe
cp $L/runtime/server.mjs $L/runtime/package.json $L/runtime/package-lock.json $G/runtime/
(cd $G/runtime && npm ci --omit=optional --no-audit --no-fund --engine-strict=false --loglevel=error >/dev/null)
# doar PHP 8.2 (celelalte versiuni nu se folosesc), fără xdebug
for d in $G/runtime/node_modules/@php-wasm/node-*; do [ "$(basename $d)" = node-8-2 ] || rm -rf "$d"; done
rm -rf $G/runtime/node_modules/@php-wasm/node-8-2/*/extensions/xdebug $G/runtime/node_modules/@php-wasm/node/test
python3 - "$G/runtime/node_modules/@php-wasm/node/package.json" <<'PY'
import json,sys
p=sys.argv[1]; d=json.load(open(p))
for k in ['dependencies','optionalDependencies']:
    for n in list(d.get(k,{})):
        if n.startswith('@php-wasm/node-') and n!='@php-wasm/node-8-2': d[k].pop(n)
json.dump(d,open(p,'w'),indent=2)
PY
cp -a $HT $G/app/htdocs
[ -f $G/app/htdocs/api.php ] || cp /home/claude/electric-src/public/api.php $G/app/htdocs/api.php
cp -a $SV $G/app/server && rm -rf $G/app/server/surse
cp $L/windows/electric.ps1 $L/windows/electric.ico $G/windows/
sed -i -E "s/\\\$Version = '[0-9.]+'/\$Version = '$V'/" $G/windows/electric.ps1
cp $L/INSTALEAZA.bat $L/DEZINSTALEAZA.bat $O/
sed -e "s/{{VERSIUNE}}/$V/g" -e 's/$/\r/' $L/CITESTE-LAPTOP.txt > $O/CITESTE-LAPTOP.txt
printf 'ELECTRIC %s pe laptop\r\n' "$V" > $G/VERSIUNE.txt
(cd $P/stage-laptop && zip -qr -X -9 $P/ELECTRIC-laptop-$V.zip ELECTRIC-laptop-$V)
echo "gata: $P/ELECTRIC-laptop-$V.zip ($(du -h $P/ELECTRIC-laptop-$V.zip | cut -f1))"
