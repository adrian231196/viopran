#!/bin/bash
# Build aplikasi NVP Operasional: app-src/app.jsx -> app/app.js + app/styles.css + versi di app/sw.js
# Sekali saja: cd app-src && npm install   — lalu: bash app-src/build.sh
set -e
cd "$(dirname "$0")"
H=$(cat app.jsx tw.in.css | sha256sum | cut -c1-8)
VERSI="$(date +%Y%m%d)-$H"
mkdir -p .build
sed -E "s/APP_VERSI = \"[^\"]+\"/APP_VERSI = \"$VERSI\"/" app.jsx > .build/app.jsx
node -e "const b=require('@babel/core'),fs=require('fs');fs.writeFileSync('.build/app.cjs',b.transformSync(fs.readFileSync('.build/app.jsx','utf8'),{babelrc:false,configFile:false,presets:[['@babel/preset-react',{runtime:'classic'}]]}).code)"
npx terser .build/app.cjs -c -m -o ../app/app.js
npx tailwindcss -c tailwind.config.js -i tw.in.css -o ../app/styles.css --minify
sed -i -E "s/const VERSI = '[^']+';/const VERSI = '$VERSI';/" ../app/sw.js
echo "versi $VERSI · app.js $(wc -c < ../app/app.js) B · styles.css $(wc -c < ../app/styles.css) B"
