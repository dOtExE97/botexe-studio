import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { CrewStore } from './crew-store';

function tmp(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'crew-store-'));
}

test('anlegen, speichern, neu laden liefert gleiche Daten', () => {
  const dir = tmp();
  const a = new CrewStore(dir);
  const { m, neu } = a.holenOderAnlegen('1', 'Anna', () => 0);
  assert.equal(neu, true);
  assert.equal(m.hut, 'keiner');
  assert.equal(m.farbe, 'gruen');
  a.aendern('1', (x) => { x.xp = 42; x.perks.push('tarnung'); });
  a.jetztSpeichern();
  a.dispose();
  const b = new CrewStore(dir);
  assert.deepEqual(b.holen('1'), a.holen('1'));
  assert.equal(b.holen('1')?.xp, 42);
  assert.equal(b.alle().length, 1);
  b.dispose();
});

test('zufall waehlt die Startfarbe per Index', () => {
  const s = new CrewStore(tmp());
  assert.equal(s.holenOderAnlegen('1', 'A', () => 0.999).m.farbe, 'rosa');
  assert.equal(s.holenOderAnlegen('2', 'B', () => 0.4).m.farbe, 'blau');
  s.dispose();
});

test('aendern speichert verzoegert und gebuendelt', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const dir = tmp();
    const file = path.join(dir, 'crew.json');
    const s = new CrewStore(dir, { speicherVerzoegerungMs: 3000 });
    s.holenOderAnlegen('1', 'Anna', () => 0);
    s.aendern('1', (m) => { m.xp += 1; });
    s.aendern('1', (m) => { m.xp += 1; });
    assert.equal(fs.existsSync(file), false);
    mock.timers.tick(2999);
    assert.equal(fs.existsSync(file), false);
    mock.timers.tick(1);
    assert.equal(JSON.parse(fs.readFileSync(file, 'utf-8')).matrosen['1'].xp, 2);
    const mtime = fs.statSync(file).mtimeMs;
    mock.timers.tick(10_000); // nichts Neues geplant -> kein weiteres Schreiben
    assert.equal(fs.statSync(file).mtimeMs, mtime);
    s.dispose();
  } finally {
    mock.timers.reset();
  }
});

test('kaputte Datei wird beiseitegelegt, Store startet leer', () => {
  const dir = tmp();
  fs.writeFileSync(path.join(dir, 'crew.json'), '{kaputt');
  const s = new CrewStore(dir, { now: () => 12345 });
  assert.equal(s.alle().length, 0);
  assert.equal(fs.readFileSync(path.join(dir, 'crew.json.kaputt-12345'), 'utf-8'), '{kaputt');
  assert.equal(fs.existsSync(path.join(dir, 'crew.json')), false);
  s.holenOderAnlegen('1', 'A', () => 0);
  s.jetztSpeichern();
  assert.equal(fs.existsSync(path.join(dir, 'crew.json')), true);
  s.dispose();
});

test('kaputte Datei, die sich nicht beiseitelegen laesst, wird nie ueberschrieben (nur Speicher)', () => {
  const dir = tmp();
  const file = path.join(dir, 'crew.json');
  fs.writeFileSync(file, '{kaputt');
  const echt = fs.renameSync.bind(fs);
  // Nur das Beiseitelegen von crew.json schlägt fehl; atomares Schreiben (tmp → crew.json) ginge.
  const rename = mock.method(fs, 'renameSync', (von: fs.PathLike, nach: fs.PathLike) => {
    if (String(von) === file) throw new Error('EBUSY');
    echt(von, nach);
  });
  try {
    const s = new CrewStore(dir, { now: () => 12345 });
    assert.equal(s.alle().length, 0);
    s.holenOderAnlegen('1', 'A', () => 0);
    s.jetztSpeichern();
    s.dispose();
  } finally {
    rename.mock.restore();
  }
  assert.equal(fs.readFileSync(file, 'utf-8'), '{kaputt');
  assert.deepEqual(fs.readdirSync(dir), ['crew.json']);
});

test('unbekannte schemaVersion wird nie ueberschrieben, Store arbeitet im Speicher', () => {
  const dir = tmp();
  const file = path.join(dir, 'crew.json');
  const original = JSON.stringify({ schemaVersion: 99, matrosen: { x: { id: 'x' } } });
  fs.writeFileSync(file, original);
  const s = new CrewStore(dir);
  assert.equal(s.alle().length, 0);
  s.holenOderAnlegen('1', 'A', () => 0);
  s.jetztSpeichern();
  s.dispose();
  assert.equal(fs.readFileSync(file, 'utf-8'), original);
  assert.deepEqual(fs.readdirSync(dir), ['crew.json']);
});

test('holenOderAnlegen aktualisiert nickname bei Namenswechsel', () => {
  const s = new CrewStore(tmp());
  s.holenOderAnlegen('1', 'Alt', () => 0);
  const r = s.holenOderAnlegen('1', 'Neu', () => 0.9);
  assert.equal(r.neu, false);
  assert.equal(r.m.nickname, 'Neu');
  assert.equal(r.m.farbe, 'gruen');
  assert.equal(s.holen('1')?.nickname, 'Neu');
  s.dispose();
});

test('loeschen', () => {
  const s = new CrewStore(tmp());
  s.holenOderAnlegen('1', 'A', () => 0);
  assert.equal(s.loeschen('1'), true);
  assert.equal(s.loeschen('1'), false);
  s.dispose();
});
