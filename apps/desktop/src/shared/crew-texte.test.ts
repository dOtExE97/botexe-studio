// Wächter: kein verbotenes Wort in den sichtbaren Crew-Texten der App (Karte + API-Sätze).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { crewBossGrundText, crewStatusText, crewTestGrundText, STANDARD_SZENEN_WOERTER, type CrewStatus } from './crew-texte';
import { VERBOTENE_WOERTER } from '../main/services/crew/crew-regeln';

const SRC = existsSync(join(process.cwd(), 'src', 'main.ts'))
  ? join(process.cwd(), 'src')
  : join(process.cwd(), 'apps', 'desktop', 'src');

function verboten(text: string): string[] {
  const t = text.toLowerCase();
  return VERBOTENE_WOERTER.filter((w) => (w === 'los' ? /(^|[^\p{L}])los([^\p{L}]|$)/u.test(t) : t.includes(w)));
}

const basis: CrewStatus = { enabled: true, aktiv: true, szene: '☕ Pause', obsVerbunden: true, anDeck: 3, bossLaeuft: false };

test('crewStatusText: alle Fälle wie in der Karte beschrieben', () => {
  assert.equal(crewStatusText(basis, ['start', 'pause', 'ende']), 'Aktiv in: Start/Pause/Ende – gerade: ☕ Pause');
  assert.equal(crewStatusText({ ...basis, obsVerbunden: false, szene: null }, ['pause']), 'OBS nicht verbunden – Eidechsen laufen immer.');
  assert.match(crewStatusText({ ...basis, szene: null }, ['pause']), /unbekannt/);
  // OBS getrennt, aber letzte Szene bekannt (ObsService behält sie): Status nennt Szene + Crew-Zustand
  assert.equal(crewStatusText({ ...basis, obsVerbunden: false, aktiv: false, szene: '🎮 Fortnite' }, ['pause']), 'OBS getrennt – letzte Szene: 🎮 Fortnite (hier ruhen die Eidechsen)');
  assert.equal(crewStatusText({ ...basis, obsVerbunden: false, aktiv: true, szene: '☕ Pause' }, ['pause']), 'OBS getrennt – letzte Szene: ☕ Pause (Eidechsen an Deck)');
  assert.match(crewStatusText({ ...basis, aktiv: false, szene: '🎮 Fortnite' }, ['pause']), /gerade: 🎮 Fortnite \(hier ruhen/);
  assert.match(crewStatusText({ ...basis, enabled: false }, ['pause']), /ausgeschaltet/);
  assert.equal(crewStatusText(basis, []), 'Aktiv in: Start/Gleich geht/Pause/Ende (Standard) – gerade: ☕ Pause');
  assert.equal(crewStatusText(basis, [...STANDARD_SZENEN_WOERTER]), 'Aktiv in: Start/Gleich geht/Pause/Ende (Standard) – gerade: ☕ Pause');
});

test('crewTestGrundText: jeder Grund hat einen Satz', () => {
  for (const g of ['aus', 'nicht-aktiv', 'test-laeuft']) assert.ok(crewTestGrundText(g).length > 10);
});

test('Wächter: keine verbotenen Wörter in Crew-Texten und in CrewCard.tsx', () => {
  const texte = [
    ...['aus', 'nicht-aktiv', 'boss-laeuft', 'kampf-laeuft', undefined].map(crewBossGrundText),
    ...['aus', 'nicht-aktiv', 'test-laeuft', undefined].map(crewTestGrundText),
    crewStatusText(basis, ['start', 'gleich geht', 'pause', 'ende']),
    crewStatusText({ ...basis, enabled: false }, []),
    crewStatusText({ ...basis, obsVerbunden: false }, []),
    crewStatusText({ ...basis, obsVerbunden: false, szene: null }, []),
    crewStatusText({ ...basis, obsVerbunden: false, aktiv: false, szene: '🎮 Fortnite' }, []),
    crewStatusText({ ...basis, szene: null }, []),
    crewStatusText({ ...basis, aktiv: false }, []),
    readFileSync(join(SRC, 'renderer', 'components', 'CrewCard.tsx'), 'utf-8'),
  ];
  for (const t of texte) assert.deepEqual(verboten(t), [], `verbotenes Wort in: ${t.slice(0, 120)}`);
});
