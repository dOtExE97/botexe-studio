import { TTFLoader } from 'three/addons/loaders/TTFLoader.js'; import { readFileSync, writeFileSync } from 'node:fs';
const b = readFileSync(process.argv[2]); const j = new TTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
const w = new Set("ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜabcdefghijklmnopqrstuvwxyzäöüß0123456789.,!?@_-+×&:/ "); const g = {}; for (const c of w) if (j.glyphs[c]) g[c] = j.glyphs[c];
console.log('fehlt:', [...w].filter((c) => !g[c]).join('')); g['?'] ??= Object.values(g)[0];
writeFileSync(process.argv[3], '// ERZEUGT (tools/outro/README.md): Lilita One (SIL OFL 1.1) als Umrisse für 3D-Text.\nexport default ' + JSON.stringify({ ...j, glyphs: g, original_font_information: undefined }) + ';\n');
