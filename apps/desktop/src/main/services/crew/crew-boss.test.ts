import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CrewBoss, type BossEreignis } from './crew-boss';
import { REGELN } from './crew-regeln';

function aufbau(z = 0.5) {
  let t = 1_000_000;
  const uhr = { jetzt: () => t, vor: (ms: number) => (t += ms) };
  let zufall = z;
  const boss = new CrewBoss(
    () => t,
    () => zufall,
  );
  return {
    boss,
    uhr,
    setzeZufall: (w: number) => (zufall = w),
  };
}
const spieler = (id: string, perks: ('peitsche' | 'zunge')[] = []) => ({ id, level: 1, perks });
const arten = (e: BossEreignis[]) => e.map((x) => x.art);

test('start liefert start mit endeUm = now + Dauer', () => {
  const { boss, uhr } = aufbau();
  const e = boss.start();
  assert.deepEqual(e, [
    { art: 'start', endeUm: uhr.jetzt() + REGELN.boss.dauerMs, lebenMax: REGELN.boss.lebenBasis },
  ]);
  assert.equal(boss.laeuft(), true);
  assert.deepEqual(boss.start(), [], 'zweiter Start waehrend des Kampfes ist wirkungslos');
});

test('zustand ist null, wenn nichts laeuft', () => {
  const { boss } = aufbau();
  assert.equal(boss.zustand(), null);
  assert.deepEqual(boss.angriff(spieler('a')), []);
  assert.deepEqual(boss.tick(), []);
  boss.start();
  assert.notEqual(boss.zustand(), null);
  boss.abbrechen();
  assert.equal(boss.zustand(), null);
  assert.equal(boss.laeuft(), false);
});

test('Angriff liefert Treffer; zweiter derselben Person innerhalb der Sperre liefert []', () => {
  const { boss, uhr } = aufbau();
  boss.start();
  const e1 = boss.angriff(spieler('a'));
  assert.equal(e1.length, 1);
  assert.equal(e1[0]!.art, 'treffer');
  uhr.vor(REGELN.boss.angriffSperreMs - 1);
  assert.deepEqual(boss.angriff(spieler('a')), []);
  uhr.vor(1);
  assert.equal(boss.angriff(spieler('a')).length, 1);
});

test('neuer Teilnehmer erhoeht das Leben, Prozentanzeige steigt nie', () => {
  const { boss, uhr } = aufbau();
  boss.start();
  const prozente: number[] = [];
  for (const id of ['a', 'b', 'c', 'd']) {
    for (const x of boss.angriff(spieler(id))) {
      if (x.art === 'treffer') prozente.push(x.lebenProzent);
    }
    uhr.vor(10);
  }
  assert.equal(prozente.length, 4);
  for (let i = 1; i < prozente.length; i++) {
    assert.ok(prozente[i]! <= prozente[i - 1]!, `${prozente.join(',')}`);
  }
});

test('Beitritt eines Neuen bei angeschlagenem Boss laesst die Prozentanzeige gleich', () => {
  const { boss, uhr } = aufbau();
  boss.start();
  // a schlaegt 10x (mit Pausen), Boss ist deutlich angeschlagen
  for (let i = 0; i < 10; i++) {
    boss.angriff(spieler('a'));
    uhr.vor(REGELN.boss.angriffSperreMs);
  }
  const vorher = boss.zustand()!.lebenProzent;
  assert.ok(vorher < 100 && vorher > 0);
  // b tritt bei; sein eigener Treffer wird nicht mitgezaehlt: nur Beitritt pruefen
  const e = boss.angriff(spieler('b'))[0] as Extract<BossEreignis, { art: 'treffer' }>;
  // Treffer von b (13 von ~370) nachrechnen: Beitritt allein darf nicht erhoehen
  const nachher = e.lebenProzent;
  assert.ok(nachher <= vorher, `vorher ${vorher}, nachher ${nachher}`);
  // b's Treffer (13 von 370 = 3,5 %) erklaert den ganzen Rueckgang; ein Beitritts-Sprung nach oben wuerde ihn schlucken
  assert.ok(vorher - nachher >= 2, `Beitritt hat die Anzeige angehoben: ${vorher} -> ${nachher}`);
  assert.ok(vorher - nachher <= 5, `Sprung zu gross: ${vorher} -> ${nachher}`);
});

test('Prozent: 0 nur bei Niederlage, 100 nur unversehrt', () => {
  const { boss } = aufbau();
  boss.start();
  assert.equal(boss.zustand()!.lebenProzent, 100);
  const e = boss.angriff(spieler('a'))[0] as Extract<BossEreignis, { art: 'treffer' }>;
  assert.ok(e.lebenProzent < 100 && e.lebenProzent > 0);
});

test('Krit verdoppelt, Peitsche schlaegt ein zweites Mal mit perk-Markierung', () => {
  const { boss, setzeZufall } = aufbau();
  boss.start();
  setzeZufall(0); // Schaden min, Krit, Perk loest aus
  const e = boss.angriff(spieler('a', ['peitsche']));
  assert.equal(e.length, 2);
  const [h1, h2] = e as Extract<BossEreignis, { art: 'treffer' }>[];
  assert.equal(h1!.krit, true);
  assert.equal(h1!.wert, REGELN.duell.schadenMin * REGELN.duell.kritFaktor);
  assert.equal(h1!.perk, undefined);
  assert.equal(h2!.perk, 'peitsche');
});

test('alle 6 s genau ein Schlag, rotierend Salve -> Flut -> Feger', () => {
  const { boss, uhr } = aufbau();
  boss.start();
  boss.angriff(spieler('a'));
  uhr.vor(REGELN.boss.schlagTaktMs - 1);
  assert.deepEqual(boss.tick(), []);
  const folge: string[] = [];
  uhr.vor(1);
  for (let i = 0; i < 4; i++) {
    const e = boss.tick().filter((x) => x.art === 'schlag');
    assert.equal(e.length, 1);
    folge.push((e[0] as Extract<BossEreignis, { art: 'schlag' }>).angriff);
    assert.deepEqual(boss.tick(), [], 'im selben Takt kein zweiter Schlag');
    uhr.vor(REGELN.boss.schlagTaktMs);
  }
  assert.deepEqual(folge, ['kanonensalve', 'flutwelle', 'schwanzfeger', 'kanonensalve']);
});

test('Zielwahl: Salve max 3, Flut alle, Feger die 2 zuletzt aktiven', () => {
  const { boss, uhr } = aufbau();
  boss.start();
  for (const id of ['a', 'b', 'c', 'd', 'e']) {
    boss.angriff(spieler(id));
    uhr.vor(10);
  }
  uhr.vor(REGELN.boss.schlagTaktMs);
  const salve = boss.tick()[0] as Extract<BossEreignis, { art: 'schlag' }>;
  assert.equal(salve.angriff, 'kanonensalve');
  assert.equal(salve.ziele.length, REGELN.boss.salveZiele);
  assert.equal(new Set(salve.ziele).size, salve.ziele.length);

  uhr.vor(REGELN.boss.schlagTaktMs);
  const flut = boss.tick()[0] as Extract<BossEreignis, { art: 'schlag' }>;
  assert.equal(flut.angriff, 'flutwelle');
  assert.deepEqual([...flut.ziele].sort(), ['a', 'b', 'c', 'd', 'e']);

  // c greift nochmal an => zuletzt aktiv sind e und c (nach Sperre)
  uhr.vor(10);
  boss.angriff(spieler('c'));
  uhr.vor(REGELN.boss.schlagTaktMs);
  const feger = boss.tick()[0] as Extract<BossEreignis, { art: 'schlag' }>;
  assert.equal(feger.angriff, 'schwanzfeger');
  assert.deepEqual([...feger.ziele].sort(), ['c', 'e']);
});

test('K.o.: Ereignis mit bisUm, Person kann bis dahin nicht angreifen', () => {
  const { boss, uhr, setzeZufall } = aufbau();
  boss.start();
  boss.angriff(spieler('a'));
  uhr.vor(REGELN.boss.schlagTaktMs);
  setzeZufall(0); // jeder Getroffene geht k.o.
  const e = boss.tick();
  const ko = e.filter((x) => x.art === 'ko');
  assert.deepEqual(ko, [{ art: 'ko', wer: 'a', bisUm: uhr.jetzt() + REGELN.boss.koMs }]);
  assert.deepEqual(boss.zustand()!.ko, { a: uhr.jetzt() + REGELN.boss.koMs });
  uhr.vor(REGELN.boss.koMs - 1);
  assert.deepEqual(boss.angriff(spieler('a')), []);
  uhr.vor(1);
  assert.equal(boss.angriff(spieler('a')).length >= 1, true);
  assert.deepEqual(boss.zustand()!.ko, {});
});

test('K.o.-Wahrscheinlichkeit kommt aus den Regeln (knapp daneben = kein K.o.)', () => {
  const { boss, uhr, setzeZufall } = aufbau();
  boss.start();
  boss.angriff(spieler('a'));
  uhr.vor(REGELN.boss.schlagTaktMs);
  setzeZufall(REGELN.boss.koAnteil.kanonensalve);
  assert.equal(boss.tick().filter((x) => x.art === 'ko').length, 0);
});

test('Zeit abgelaufen -> ende ohne Sieg, danach laeuft() false', () => {
  const { boss, uhr } = aufbau();
  boss.start();
  boss.angriff(spieler('a'));
  uhr.vor(REGELN.boss.dauerMs);
  const e = boss.tick();
  assert.deepEqual(arten(e), ['ende']);
  const ende = e[0] as Extract<BossEreignis, { art: 'ende' }>;
  assert.equal(ende.besiegt, false);
  assert.deepEqual(ende.teilnehmer, ['a']);
  assert.equal(ende.meisterSchaden?.id, 'a');
  assert.equal(boss.laeuft(), false);
  assert.deepEqual(boss.tick(), []);
  assert.equal(boss.zustand(), null);
});

test('Zeit abgelaufen ohne Teilnehmer -> kein meisterSchaden', () => {
  const { boss, uhr } = aufbau();
  boss.start();
  uhr.vor(REGELN.boss.dauerMs);
  const ende = boss.tick()[0] as Extract<BossEreignis, { art: 'ende' }>;
  assert.equal(ende.meisterSchaden, undefined);
  assert.deepEqual(ende.teilnehmer, []);
});

test('genug Schaden -> besiegt mit meisterSchaden', () => {
  const { boss, uhr, setzeZufall } = aufbau();
  boss.start();
  setzeZufall(0.1); // Schaden 10, kein Krit, Peitsche loest aus (0.1 < 0.15), K.o. wuerde (nicht relevant)
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];
  let letzte: BossEreignis[] = [];
  for (let runde = 0; runde < 30 && boss.laeuft(); runde++) {
    for (const id of ids) {
      if (!boss.laeuft()) break;
      letzte = boss.angriff(spieler(id, id === 'a' ? ['peitsche'] : []));
    }
    uhr.vor(REGELN.boss.angriffSperreMs);
  }
  assert.equal(boss.laeuft(), false);
  const ende = letzte[letzte.length - 1] as Extract<BossEreignis, { art: 'ende' }>;
  assert.equal(ende.art, 'ende');
  assert.equal(ende.besiegt, true);
  assert.equal(ende.teilnehmer.length, ids.length);
  assert.equal(ende.meisterSchaden?.id, 'a');
  assert.ok(ende.meisterSchaden!.schaden >= 20);
  assert.equal(boss.zustand(), null);
});
