import test from 'node:test';
import assert from 'node:assert/strict';
import {
  REGELN,
  PERKS,
  FREISCHALTUNG,
  VERBOTENE_WOERTER,
  xpFuerNaechstes,
  levelAusXp,
  titel,
  freigeschaltet,
} from './crew-regeln';

test('xpFuerNaechstes: feste Stützwerte', () => {
  assert.equal(xpFuerNaechstes(1), 50);
  assert.equal(xpFuerNaechstes(5), 476);
  assert.equal(xpFuerNaechstes(10), 1256);
});

test('levelAusXp: Grenzen und Rest', () => {
  assert.equal(levelAusXp(0).level, 1);
  assert.equal(levelAusXp(50).level, 2);
  assert.equal(levelAusXp(49).level, 1);
  assert.equal(levelAusXp(49).xpBisNaechstes, 1);
  assert.equal(levelAusXp(49).xpImLevel, 49);
  const l2 = levelAusXp(50);
  assert.equal(l2.xpImLevel, 0);
  assert.equal(l2.xpBisNaechstes, xpFuerNaechstes(2));
});

test('levelAusXp: unsinnige Eingaben werfen nicht', () => {
  assert.equal(levelAusXp(-5).level, 1);
  assert.equal(levelAusXp(Number.NaN).level, 1);
});

test('titel: Stufen', () => {
  assert.equal(titel(1), 'Leichtmatrose');
  assert.equal(titel(4), 'Leichtmatrose');
  assert.equal(titel(5), 'Matrose');
  assert.equal(titel(9), 'Matrose');
  assert.equal(titel(10), 'Bootsmann');
  assert.equal(titel(20), 'Steuermann');
  assert.equal(titel(30), "Käpt'n");
  assert.equal(titel(99), "Käpt'n");
});

test('freigeschaltet: Hüte und Farben nach Level', () => {
  const l3 = freigeschaltet(3);
  assert.ok(l3.huete.includes('kopftuch'));
  assert.ok(!l3.huete.includes('augenklappe'));
  assert.ok(freigeschaltet(10).farben.includes('gold'));
  assert.ok(!freigeschaltet(9).farben.includes('gold'));
  assert.equal(FREISCHALTUNG.hut.krone, 25);
});

test('REGELN: Eckwerte aus der Spec', () => {
  assert.equal(REGELN.xp.chat, 2);
  assert.equal(REGELN.duell.lebenBasis, 60);
  assert.equal(REGELN.boss.dauerMs, 90_000);
  assert.deepEqual([...REGELN.perkLevel], [5, 10, 15, 20, 25]);
});

test('Wächter: keine verbotenen Wörter in Perk-Texten', () => {
  for (const [id, p] of Object.entries(PERKS)) {
    for (const wort of VERBOTENE_WOERTER) {
      const re = new RegExp(`\\b${wort}\\b`, 'i');
      assert.ok(!re.test(p.name), `${id}.name enthält "${wort}"`);
      assert.ok(!re.test(p.text), `${id}.text enthält "${wort}"`);
    }
    // Wortteile (außer dem kurzen "los") ebenfalls verboten
    for (const wort of VERBOTENE_WOERTER.filter((w) => w !== 'los')) {
      assert.ok(!(p.name + p.text).toLowerCase().includes(wort), `${id} enthält Teil "${wort}"`);
    }
  }
});
