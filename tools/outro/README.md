# Outro: erzeugte Dateien

`packages/widget-kit/outro-three.js` und `outro-schrift.js` sind ERZEUGT, nicht von Hand ändern.
In einem leeren Ordner mit `npm i three@0.183.2` und den beiden Dateien von hier:

    esbuild three-eingang.js --bundle --format=esm --minify --legal-comments=inline --outfile=…/outro-three.js
    node schrift.mjs LilitaOne-Regular.ttf …/outro-schrift.js

Three.js: MIT · Lilita One: SIL OFL 1.1
