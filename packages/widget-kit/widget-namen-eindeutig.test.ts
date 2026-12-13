// widget-namen-eindeutig.test.ts — Zwei Widgets dürfen sich nie Style-ID oder CSS-Klasse teilen.
//
// Warum (13.12.2026): follow-wert und gift-fireworks hatten beide STYLE_ID 'bx-fw-style'
// und Klasse 'bx-fw'. Lag das Feuerwerk mit im Layout, hängte es seinen Style zuerst
// ein, follow-wert sah „schon da“ und hängte seinen NIE ein → ungestaltetes SVG,
// ein riesiges schwarzes ∞ quer über die Facecam. Allein getestet sah alles gut aus.
// Gleicher Fehler seit Wochen bei piraten-banner ↔ points-board ('bx-pb').
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const DIR = new URL('./', import.meta.url);
const DATEIEN = readdirSync(DIR).filter((f) => f.endsWith('.js') && !f.endsWith('.test.js'));
const quelle = (f: string) => readFileSync(new URL(f, DIR), 'utf8');

/** Klassen, die ABSICHTLICH in mehreren Widgets mit CSS stehen — mit Grund. */
const GETEILT = new Map<string, string>([
  ['bx-premium', 'gemeinsamer Premium-Stil, jede Datei stylt ihn nur unter ihrer eigenen Wurzel'],
  ['bx-hit', 'gemeinsamer „Treffer“-Puls, gleiche Bedeutung überall'],
  ['bx-off', 'gemeinsamer Aus-Zustand'],
  ['bx-av', 'gemeinsame Profilbild-Klasse'],
  ['bx-frameless', 'setzt die Runtime auf die Box (Rahmen ausblenden)'],
  ['bx-outline', 'setzt die Runtime auf die Box (Kontur-Schalter)'],
  ['bx-perf', 'setzt die Runtime auf <html> (Sparmodus)'],
  ['bx-st-glas', 'Stil-Varianten-Name mehrerer Text-Widgets (Altbestand, je Widget eigene Wurzel)'],
  ['bx-st-neon', 'Stil-Varianten-Name mehrerer Text-Widgets (Altbestand, je Widget eigene Wurzel)'],
  ['bx-hz-user', 'ereignis-alarm blendet das eingebettete Herz-Alarm-Element nur aus'],
]);

test('jedes Widget hat seine eigene Style-ID', () => {
  const wer = new Map<string, string[]>();
  for (const f of DATEIEN) for (const m of quelle(f).matchAll(/STYLE_ID\s*=\s*['"]([^'"]+)['"]/g)) {
    wer.set(m[1]!, [...(wer.get(m[1]!) ?? []), f]);
  }
  const doppelt = [...wer].filter(([, fs]) => fs.length > 1).map(([id, fs]) => `${id}: ${fs.join(' + ')}`);
  assert.deepEqual(doppelt, [], 'Doppelte STYLE_ID → das zweite Widget bekommt KEIN CSS, sobald beide im selben Overlay liegen');
});

test('keine CSS-Klasse wird von zwei Widgets definiert (außer begründet geteilt)', () => {
  const wer = new Map<string, Set<string>>();
  for (const f of DATEIEN) {
    for (const css of quelle(f).matchAll(/const CSS[A-Z_]*\s*=\s*`([\s\S]*?)`;/g)) {
      for (const k of css[1]!.matchAll(/\.(bx-[a-z0-9-]+)/g)) {
        if (!wer.has(k[1]!)) wer.set(k[1]!, new Set());
        wer.get(k[1]!)!.add(f);
      }
    }
  }
  const doppelt = [...wer].filter(([k, fs]) => fs.size > 1 && !GETEILT.has(k)).map(([k, fs]) => `${k}: ${[...fs].join(' + ')}`);
  assert.deepEqual(doppelt, [], 'Gleiche Klasse in zwei Widgets → deren CSS stylt sich gegenseitig um. Eigenes Präfix nehmen.');
});

test('die Ausnahmeliste enthält nur Klassen, die wirklich geteilt sind', () => {
  const alle = DATEIEN.map(quelle).join('\n');
  for (const k of GETEILT.keys()) assert.ok(alle.includes('.' + k), `${k} kommt gar nicht mehr vor – aus GETEILT streichen`);
});
