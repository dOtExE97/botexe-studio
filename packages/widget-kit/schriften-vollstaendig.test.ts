// Wächter: jede gebündelte Schrift kann wirklich Deutsch schreiben.
//
// Im Juni 2026 kamen zehn Schriften dazu. Bei neun davon wurde aus der
// Google-Fonts-CSS jeweils die ERSTE Teildatei genommen — das ist der Satz
// „latin-ext" (Ā, Ł, Ž …), nicht der lateinische Grundsatz. Ergebnis: kein
// einziges A–Z in der Datei. Der Browser fiel still auf eine Ersatzschrift
// zurück; wer „Luckiest Guy" wählte, sah ein halbes Jahr lang etwas anderes,
// und kein Test und kein Fehler im Log hat das gezeigt.
//
// Dieser Test öffnet jede .woff2 im Paket, entpackt sie (Brotli steckt in
// Node), liest die cmap-Tabelle und prüft, ob die Zeichen da sind, die ein
// deutscher Stream-Text braucht.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliDecompressSync } from 'node:zlib';

const HIER = dirname(fileURLToPath(import.meta.url));

/** Liest die Unicode-Zeichen, für die eine WOFF2-Schrift eine Glyphe hat. */
export function woff2Zeichen(datei: Buffer): Set<number> {
  assert.equal(datei.toString('latin1', 0, 4), 'wOF2', 'keine WOFF2-Datei');
  const anzahl = datei.readUInt16BE(12);
  const gepackt = datei.readUInt32BE(20);
  let pos = 48;
  const base128 = (): number => {
    let wert = 0;
    for (let i = 0; i < 5; i++) {
      const b = datei[pos++];
      wert = wert * 128 + (b & 0x7f);
      if (!(b & 0x80)) return wert;
    }
    throw new Error('UIntBase128 zu lang');
  };
  // Tabellenverzeichnis: Lage jeder Tabelle im entpackten Strom.
  let versatz = 0;
  let cmap: { start: number; laenge: number } | undefined;
  for (let i = 0; i < anzahl; i++) {
    const flags = datei[pos++];
    const index = flags & 0x3f;
    const umform = flags >> 6;
    if (index === 63) pos += 4; // freier Tabellenname folgt
    const laenge = base128();
    // glyf/loca (10/11) sind bei Version 0 umgeformt, alle anderen bei ≠ 0.
    const umgeformt = index === 10 || index === 11 ? umform === 0 : umform !== 0;
    const gespeichert = umgeformt ? base128() : laenge;
    if (index === 0) cmap = { start: versatz, laenge };
    versatz += gespeichert;
  }
  assert.ok(cmap, 'keine cmap-Tabelle');
  const roh = brotliDecompressSync(datei.subarray(pos, pos + gepackt));
  const t = roh.subarray(cmap.start, cmap.start + cmap.laenge);
  const zeichen = new Set<number>();
  const n = t.readUInt16BE(2);
  for (let i = 0; i < n; i++) {
    const s = t.readUInt32BE(4 + i * 8 + 4);
    const format = t.readUInt16BE(s);
    if (format === 4) {
      const seg = t.readUInt16BE(s + 6) / 2;
      const ende = s + 14;
      const anfang = ende + seg * 2 + 2;
      const delta = anfang + seg * 2;
      const bereich = delta + seg * 2;
      for (let k = 0; k < seg; k++) {
        const e = t.readUInt16BE(ende + k * 2);
        const a = t.readUInt16BE(anfang + k * 2);
        const d = t.readUInt16BE(delta + k * 2);
        const r = t.readUInt16BE(bereich + k * 2);
        for (let c = a; c <= e && c !== 0xffff; c++) {
          let g: number;
          if (r === 0) g = (c + d) & 0xffff;
          else {
            g = t.readUInt16BE(bereich + k * 2 + r + (c - a) * 2);
            if (g) g = (g + d) & 0xffff;
          }
          if (g) zeichen.add(c);
        }
      }
    } else if (format === 12) {
      const gruppen = t.readUInt32BE(s + 12);
      for (let k = 0; k < gruppen; k++) {
        const a = t.readUInt32BE(s + 16 + k * 12);
        const e = t.readUInt32BE(s + 20 + k * 12);
        for (let c = a; c <= e; c++) zeichen.add(c);
      }
    }
  }
  return zeichen;
}

const PFLICHT = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789ÄÖÜäöüß!?.,:-+=%&€';

test('jede gebündelte Schrift hat A–Z, Ziffern und Umlaute', () => {
  const dateien = readdirSync(HIER).filter((f) => f.endsWith('.woff2'));
  assert.ok(dateien.length >= 10, 'Schriften nicht gefunden');
  const fehlt: string[] = [];
  for (const f of dateien) {
    const da = woff2Zeichen(readFileSync(join(HIER, f)));
    const weg = [...PFLICHT].filter((c) => !da.has(c.codePointAt(0)!));
    if (weg.length) fehlt.push(`${f}: fehlt ${weg.join('')}`);
  }
  assert.deepEqual(fehlt, [], 'Schrift zeigt still eine Ersatzschrift:\n' + fehlt.join('\n'));
});

test('Leser liefert plausible Zeichen (A und ä in Luckiest)', () => {
  // Minimaler Nachbau der alten, kaputten Dateien: nur Ā (U+0100) belegt.
  // Erkennt der Leser das nicht als „A–Z fehlt", wäre der Wächter immer grün.
  const echt = woff2Zeichen(readFileSync(join(HIER, 'luckiest.woff2')));
  assert.ok(echt.has(0x41) && echt.has(0xe4), 'Leser findet in der reparierten Datei kein A/ä');
  assert.ok(echt.size < 1000, 'Leser liefert unplausibel viele Zeichen');
});
