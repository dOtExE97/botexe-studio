import test from 'node:test';
import assert from 'node:assert/strict';
import { REGELN, PERKS, type PerkId } from './crew-regeln';
import { berechneDuell, type Kaempfer, type KampfSchritt } from './crew-kampf';

const ALLE_PERKS = Object.keys(PERKS) as PerkId[];

function seed(start: number): () => number {
  let s = start >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function kaempfer(id: string, level: number, perks: PerkId[] = []): Kaempfer {
  return { id, level, perks };
}

/** Schritt `i` (bzw. von hinten bei negativem i); wirft, wenn es ihn nicht gibt. */
function schritt(s: KampfSchritt[], i: number): KampfSchritt {
  const x = s.at(i);
  assert.ok(x, `Schritt ${i} fehlt`);
  return x;
}

const anzahl = (s: KampfSchritt[], art: KampfSchritt['art']) =>
  s.filter((x) => x.art === art).length;

test('gleiche Level, zufall 0.5: genau ein ko, Sieger lebt, lebenAn nie negativ', () => {
  const r = berechneDuell(kaempfer('a', 5), kaempfer('b', 5), () => 0.5);
  assert.equal(anzahl(r.schritte, 'ko'), 1);
  assert.equal(schritt(r.schritte, -1).art, 'ko');
  assert.equal(r.underdog, undefined);
  assert.equal(r.lebenStart.a, REGELN.duell.lebenBasis + REGELN.duell.lebenProLevel * 5);
  for (const s of r.schritte) {
    if (s.art === 'treffer' || s.art === 'krit') assert.ok(s.lebenAn >= 0);
  }
  const ko = schritt(r.schritte, -1);
  assert.ok(ko.art === 'ko' && ko.wer === r.verlierer);
  assert.notEqual(r.sieger, r.verlierer);
});

test('A beginnt und es wird abwechselnd geschlagen', () => {
  const r = berechneDuell(kaempfer('a', 5), kaempfer('b', 5), () => 0.5);
  const treffer = r.schritte.filter((s) => s.art === 'treffer');
  const erster = treffer.at(0);
  const zweiter = treffer.at(1);
  assert.ok(erster?.art === 'treffer' && zweiter?.art === 'treffer');
  assert.equal(erster.von, 'a');
  assert.equal(zweiter.von, 'b');
});

test('Underdog: Level 5 vs 12 gedeckelt, 10 vs 12 = 0.12', () => {
  const r1 = berechneDuell(kaempfer('a', 5), kaempfer('b', 12), () => 0.5);
  assert.deepEqual(r1.underdog, { id: 'a', bonus: REGELN.duell.underdogMax });
  const r2 = berechneDuell(kaempfer('a', 10), kaempfer('b', 12), () => 0.5);
  assert.equal(r2.underdog?.id, 'a');
  assert.ok(Math.abs((r2.underdog?.bonus ?? 0) - 0.12) < 1e-9);
  const r3 = berechneDuell(kaempfer('a', 12), kaempfer('b', 10), () => 0.5);
  assert.equal(r3.underdog?.id, 'b');
});

test('Underdog erhoeht den Schaden des Niedrigeren', () => {
  // zufall 0.5 -> Basis 13; Underdog +30 % -> 17 (gerundet)
  const r = berechneDuell(kaempfer('a', 5), kaempfer('b', 12), () => 0.5);
  const a = r.schritte.find((s) => s.art === 'treffer' && s.von === 'a');
  const b = r.schritte.find((s) => s.art === 'treffer' && s.von === 'b');
  assert.ok(a && a.art === 'treffer' && b && b.art === 'treffer');
  assert.equal(b.wert, 13);
  assert.equal(a.wert, Math.round(13 * (1 + REGELN.duell.underdogMax)));
});

test('tarnung beim Ziel, zufall 0: erster Angriff = perk + ausweichen', () => {
  const r = berechneDuell(kaempfer('a', 5), kaempfer('b', 5, ['tarnung']), () => 0);
  assert.deepEqual(schritt(r.schritte, 0), { art: 'perk', wer: 'b', perk: 'tarnung' });
  assert.deepEqual(schritt(r.schritte, 1), { art: 'ausweichen', von: 'a', an: 'b', perk: 'tarnung' });
});

test('panzer reduziert abgerundet, Schaden nie < 1', () => {
  const r = berechneDuell(kaempfer('a', 5), kaempfer('b', 5, ['panzer']), () => 0.5);
  const t = r.schritte.find((s) => s.art === 'treffer' && s.an === 'b');
  assert.ok(t && t.art === 'treffer');
  assert.equal(t.wert, Math.floor(13 * (1 - PERKS.panzer.wert)));
  for (let i = 0; i < 200; i++) {
    const rng = seed(i);
    const d = berechneDuell(kaempfer('a', 1, ['panzer']), kaempfer('b', 1, ['panzer']), rng);
    for (const s of d.schritte) {
      if (s.art === 'treffer' || s.art === 'krit') assert.ok(s.wert >= 1);
    }
  }
});

test('sonnenbad: heilt einmal nach dem Treffer unter der Schwelle', () => {
  const r = berechneDuell(kaempfer('a', 1), kaempfer('b', 1, ['sonnenbad']), () => 0.5);
  const start = r.lebenStart.b ?? 0;
  const heil = r.schritte.filter((s) => s.art === 'heilung' && s.wer === 'b');
  assert.equal(heil.length, 1);
  const h = heil.at(0);
  assert.ok(h?.art === 'heilung');
  assert.equal(h.wert, Math.round(PERKS.sonnenbad.wert * start));
  const i = r.schritte.indexOf(h);
  assert.deepEqual(schritt(r.schritte, i - 1), { art: 'perk', wer: 'b', perk: 'sonnenbad' });
  const davor = schritt(r.schritte, i - 2);
  assert.ok(davor.art === 'treffer' && davor.an === 'b');
  assert.ok(davor.lebenAn < (PERKS.sonnenbad.schwelle ?? 0) * start && davor.lebenAn > 0);
});

test('sonnenbad loest hoechstens einmal pro Kaempfer aus', () => {
  for (let i = 0; i < 300; i++) {
    const r = berechneDuell(
      kaempfer('a', 20, ['sonnenbad', 'zunge']),
      kaempfer('b', 20, ['sonnenbad', 'panzer']),
      seed(i),
    );
    for (const id of ['a', 'b']) {
      const n = r.schritte.filter(
        (s) => s.art === 'perk' && s.wer === id && s.perk === 'sonnenbad',
      ).length;
      assert.ok(n <= 1);
    }
  }
});

test('peitsche: zufall 0 -> zweiter Treffer im selben Zug nach perk-Schritt', () => {
  const r = berechneDuell(kaempfer('a', 5, ['peitsche']), kaempfer('b', 5), () => 0);
  const s0 = schritt(r.schritte, 0);
  const s2 = schritt(r.schritte, 2);
  assert.ok(s0.art === 'krit' && s0.von === 'a');
  assert.deepEqual(schritt(r.schritte, 1), { art: 'perk', wer: 'a', perk: 'peitsche' });
  assert.ok(s2.art === 'krit' && s2.von === 'a');
});

test('zunge: perk-Schritt, dann Heilung = Anteil des Schadens', () => {
  const r = berechneDuell(kaempfer('a', 5, ['zunge']), kaempfer('b', 5), () => 0);
  const t = schritt(r.schritte, 0);
  const p = schritt(r.schritte, 1);
  const h = schritt(r.schritte, 2);
  assert.ok(t.art === 'krit');
  assert.deepEqual(p, { art: 'perk', wer: 'a', perk: 'zunge' });
  assert.ok(h.art === 'heilung' && h.wer === 'a');
  assert.ok(h.leben <= (r.lebenStart.a ?? 0));
});

test('deterministisch bei gleichem Seed', () => {
  const x = berechneDuell(kaempfer('a', 9, ALLE_PERKS), kaempfer('b', 14, ALLE_PERKS), seed(42));
  const y = berechneDuell(kaempfer('a', 9, ALLE_PERKS), kaempfer('b', 14, ALLE_PERKS), seed(42));
  assert.deepEqual(x, y);
});

test('1000 Zufallsduelle enden, <= 60 Schritte, ein ko oder Deckel', () => {
  for (let i = 0; i < 1000; i++) {
    const la = 1 + Math.floor(Math.random() * 30);
    const lb = 1 + Math.floor(Math.random() * 30);
    const pick = () => ALLE_PERKS.filter(() => Math.random() < 0.5);
    const r = berechneDuell(kaempfer('a', la, pick()), kaempfer('b', lb, pick()), Math.random);
    assert.ok(r.schritte.length <= 60);
    const kos = anzahl(r.schritte, 'ko');
    assert.ok(kos <= 1);
    if (kos === 0) assert.ok(r.schritte.length > 0);
    assert.ok(r.sieger === 'a' || r.sieger === 'b');
    assert.notEqual(r.sieger, r.verlierer);
  }
});

test('Deckel: endlose Ausweicher -> Entscheid nach Leben in Prozent', () => {
  const r = berechneDuell(
    kaempfer('a', 5, ['tarnung']),
    kaempfer('b', 5, ['tarnung']),
    () => 0,
  );
  assert.ok(r.schritte.length <= 60);
  assert.equal(anzahl(r.schritte, 'ko'), 0);
  assert.ok(r.sieger === 'a' || r.sieger === 'b');
});
