// crew-eidechsen.test.ts — Platzrechnung, Blasen-Text und Ablauf des
// Crew-Widgets im Ersatz-DOM (Muster wie chat-box.test.ts).
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { installiereFakeDom, type FakeElement } from './fake-dom.test-helfer.ts';

/* eslint-disable @typescript-eslint/no-explicit-any */
const g = globalThis as any;
g.ResizeObserver ??= class { observe() {} disconnect() {} };

const { default: Crew, deckPlaetze, blasenText, eidechseSvg, blasenPlatz, kampfZeitplan } = await import('./crew-eidechsen.js');

function alle(el: FakeElement): FakeElement[] {
  return el.children.flatMap((k) => [k, ...alle(k)]);
}
const mitKlasse = (el: FakeElement, k: string) => alle(el).filter((x) => x.classList.contains(k));

const figuren = [
  { id: 'twitch:1', name: 'Kalle', level: 3, titel: 'Leichtmatrose', farbe: 'gruen', hut: 'dreispitz' },
  { id: 'twitch:2', name: 'Mia', level: 1, titel: 'Leichtmatrose', farbe: 'blau', hut: 'kopftuch' },
  { id: 'twitch:3', name: 'Goldi', level: 12, titel: 'Bootsmann', farbe: 'gold', hut: 'krone' },
];
const zustand = (f = figuren, aktiv = true) => ({ gameKind: 'crew', state: { aktiv, figuren: f, boss: null, kampf: null } });

test('deckPlaetze: genug Platz → Wunschgröße, alle sichtbar', () => {
  assert.deepEqual(deckPlaetze(1260, 5, 150), { groesse: 150, sichtbar: 5 });
});

test('deckPlaetze: sehr viele Figuren → schrumpft bis 100 px, Rest unter Deck', () => {
  const p = deckPlaetze(1260, 30, 150);
  assert.equal(p.groesse, 100);
  assert.ok(p.sichtbar < 30 && p.sichtbar > 0, `sichtbar=${p.sichtbar}`);
  // Zwischenstufe: schrumpft, aber alle passen noch.
  const m = deckPlaetze(1260, 10, 150);
  assert.ok(m.groesse < 150 && m.groesse >= 100);
  assert.equal(m.sichtbar, 10);
  // Leeres Deck / kaputte Breite werfen nicht.
  assert.deepEqual(deckPlaetze(1260, 0, 150), { groesse: 150, sichtbar: 0 });
  assert.equal(deckPlaetze(0, 3, 150).sichtbar, 0);
});

test('blasenText: Schrei, Frage, normal und Kürzung', () => {
  assert.equal(blasenText('HALLO LEUTE').art, 'schrei');
  assert.equal(blasenText('wann?').art, 'frage');
  assert.equal(blasenText('moin').art, 'normal');
  assert.equal(blasenText('OK').art, 'normal', 'zu kurz für einen Schrei');
  assert.equal(blasenText('123 456').art, 'normal', 'Zahlen ohne Buchstaben sind kein Schrei');
  const lang = blasenText('x'.repeat(500));
  assert.ok(lang.text.length <= 121, `Länge ${lang.text.length}`);
  assert.ok(lang.text.endsWith('…'));
  assert.equal(blasenText('').text, '');
});

test('blasenPlatz: frei → Wunsch; Nachbar im Weg → seitlich ausweichen; kein Platz → Nachbar im Weg melden', () => {
  // Nichts belegt: bleibt am Wunsch.
  assert.deepEqual(blasenPlatz(100, 200, 40, 0, 1000, []), { x: 100, imWeg: [] });
  // Nachbar rechts überlappt: weicht nach links aus (näher am Wunsch als rechts).
  const nachbar = { l: 250, r: 450, u: 0, o: 40 };
  const links = blasenPlatz(100, 200, 40, 0, 1000, [nachbar]);
  assert.deepEqual(links, { x: 250 - 6 - 200, imWeg: [] });
  // Links ist kein Platz (minX): dann rechts daneben.
  const rechts = blasenPlatz(100, 200, 40, 80, 1000, [nachbar]);
  assert.deepEqual(rechts, { x: 450 + 6, imWeg: [] });
  // Erlaubter Bereich zu eng (Schwanz muss auf den Kopf zeigen): bleibt, Nachbar ist im Weg.
  assert.deepEqual(blasenPlatz(100, 200, 40, 90, 120, [nachbar]), { x: 100, imWeg: [0] });
  // Hochgeschobene Blase (liegt über der neuen) stört nicht.
  assert.deepEqual(blasenPlatz(100, 200, 40, 0, 1000, [{ l: 150, r: 350, u: 50, o: 90 }]), { x: 100, imWeg: [] });
  // Zwei Nachbarn links und rechts mit genau passender Lücke dazwischen.
  const eng = blasenPlatz(200, 100, 40, 0, 1000, [{ l: 0, r: 150, u: 0, o: 40 }, { l: 262, r: 500, u: 0, o: 40 }]);
  assert.deepEqual(eng, { x: 156, imWeg: [] });
});

test('eidechseSvg: animierbare Gruppen, Hut, eindeutige Verlaufs-IDs, unbekannte Werte fallen zurück', () => {
  const s = eidechseSvg('gold', 'krone', 'twitch:3');
  for (const k of ['schwanz', 'augen', 'xaugen', 'fv', 'fh', 'zunge']) assert.match(s, new RegExp(`class="${k}"`), k);
  assert.match(s, /#ffd166/, 'Gold-Palette');
  assert.doesNotMatch(s, /id="[^"]*:/, 'keine Doppelpunkte in SVG-IDs');
  assert.notEqual(eidechseSvg('gold', 'krone', 'a'), eidechseSvg('gold', 'krone', 'b'));
  const kaputt = eidechseSvg('pink-glitzer', 'zylinder', 'x');
  assert.match(kaputt, /#7bd389/, 'unbekannte Farbe → grün');
  assert.match(eidechseSvg('rosa', 'augenklappe', 'r'), /ellipse cx="140" cy="86"/, 'Augenklappe über dem rechten Auge');
});

test('onGameState mit 3 Figuren → 3 Figuren an Deck; fremdes Spiel wird ignoriert', () => {
  const root = installiereFakeDom();
  const w: any = new Crew(root, {}, {});
  w.onGameState({ gameKind: 'connect-four', state: { board: [] } });
  assert.equal(mitKlasse(root, 'crew-fig').length, 0);
  w.onGameState(zustand());
  assert.equal(mitKlasse(root, 'crew-fig').length, 3);
  // Gleicher Stand noch einmal: keine Doppelten.
  w.onGameState(zustand());
  assert.equal(mitKlasse(root, 'crew-fig').length, 3);
  // Namensschild zeigt Name + Level.
  assert.deepEqual(mitKlasse(root, 'crew-name').map((n) => n.textContent), ['Kalle', 'Mia', 'Goldi']);
  w.destroy();
});

test('Figur fehlt im neuen Stand → sie verlässt das Deck', () => {
  const root = installiereFakeDom();
  const w: any = new Crew(root, {}, {});
  w.onGameState(zustand());
  w.onGameState(zustand(figuren.slice(0, 2)));
  assert.equal(mitKlasse(root, 'crew-fig').filter((f) => !f.classList.contains('crew-geht-weg')).length, 2);
  w.onGameEvent({ gameKind: 'crew', event: 'weg', payload: { id: 'twitch:2' } });
  assert.equal(mitKlasse(root, 'crew-fig').filter((f) => !f.classList.contains('crew-geht-weg')).length, 1);
  w.destroy();
});

test('sag: Blase an der richtigen Figur, Text sicher als Text, @ hervorgehoben, Sticker als Bild', () => {
  const root = installiereFakeDom();
  const w: any = new Crew(root, {}, {});
  w.onGameState(zustand());
  w.onGameEvent({ gameKind: 'crew', event: 'sag', type: 'sag', payload: { id: 'twitch:1', text: '<b>hi</b> @Mia schau', art: 'normal', an: 'twitch:2' } });
  const blasen = mitKlasse(root, 'crew-blase');
  assert.equal(blasen.length, 1);
  // Erst Tipp-Pünktchen, Text kommt per Timer — direkt rendern zum Prüfen.
  w.figuren.get('twitch:1').blaseFuellen(blasen[0], { text: '<b>hi</b> @Mia schau', art: 'normal' });
  const teile = mitKlasse(blasen[0]!, 'crew-bt')[0]!.children;
  assert.deepEqual(teile.map((k) => k.textContent), ['<b>hi</b> ', '@Mia', ' schau']);
  assert.ok(teile[1]!.classList.contains('crew-an'));
  // Hindrehen: Mia steht rechts von Kalle? Blickrichtung zeigt zu ihr.
  const kalle = w.figuren.get('twitch:1');
  const mia = w.figuren.get('twitch:2');
  assert.equal(kalle.blick, mia.x >= kalle.x ? 1 : -1);
  // Sticker an ihrer index-Position als <img>.
  w.onGameEvent({ gameKind: 'crew', event: 'sag', payload: { id: 'twitch:3', text: 'ja  klar', art: 'normal', sticker: [{ bild: 'https://x/e.png', index: 3 }] } });
  const b3 = mitKlasse(root, 'crew-blase').at(-1)!;
  w.figuren.get('twitch:3').blaseFuellen(b3, { text: 'ja  klar', art: 'normal', sticker: [{ bild: 'https://x/e.png', index: 3 }] });
  const t3 = mitKlasse(b3, 'crew-bt')[0]!.children;
  assert.deepEqual(t3.map((k) => (k.tagName === 'IMG' ? `[${k.src}]` : k.textContent)), ['ja ', '[https://x/e.png]', ' klar']);
  // Schrei-Variante als Klasse.
  w.onGameEvent({ gameKind: 'crew', event: 'sag', payload: { id: 'twitch:2', text: 'MACH IHN PLATT', art: 'schrei' } });
  const miaEl = w.figuren.get('twitch:2').el;
  assert.ok(mitKlasse(miaEl, 'crew-blase').at(-1)!.classList.contains('crew-schrei'));
  // Ohne art: Widget bestimmt sie selbst.
  w.onGameEvent({ gameKind: 'crew', event: 'sag', payload: { id: 'twitch:2', text: 'wann geht es weiter?' } });
  assert.ok(mitKlasse(miaEl, 'crew-blase').at(-1)!.classList.contains('crew-frage'));
  w.destroy();
});

test('sag für unbekannte ID, kaputte Payloads und Kampf-Ereignisse werfen nicht', () => {
  const root = installiereFakeDom();
  const w: any = new Crew(root, {}, {});
  w.onGameState(zustand());
  w.onGameEvent({ gameKind: 'crew', event: 'sag', payload: { id: 'twitch:999', text: 'hallo' } });
  assert.equal(mitKlasse(root, 'crew-blase').length, 0);
  for (const event of ['sag', 'emote', 'xp', 'levelup', 'weg', 'herausforderung', 'kampf', 'kampf-ende', 'boss', 'quatsch']) {
    w.onGameEvent({ gameKind: 'crew', event });
    w.onGameEvent({ gameKind: 'crew', event, payload: null });
    w.onGameEvent({ gameKind: 'crew', event, payload: { id: 'twitch:1' } });
  }
  w.onGameEvent(null);
  w.onGameState(null);
  w.onGameState({ gameKind: 'crew' });
  w.onGameState({ gameKind: 'crew', state: { aktiv: true, figuren: [null, { id: 5 }] } });
  w.destroy();
});

test('emote lässt Zeichen hüpfen, xp zeigt die Leiste, levelup setzt das Level', () => {
  const root = installiereFakeDom();
  const w: any = new Crew(root, {}, {});
  w.onGameState(zustand());
  w.onGameEvent({ gameKind: 'crew', event: 'emote', payload: { id: 'twitch:2', zeichen: ['😂', '🔥'], bilder: ['https://x/k.png'] } });
  assert.equal(mitKlasse(root, 'crew-emote').length, 3);
  // xpBisNaechstes = XP, die noch FEHLEN (levelAusXp): 30 von 90 → ein Drittel.
  w.onGameEvent({ gameKind: 'crew', event: 'xp', payload: { id: 'twitch:1', plus: 2, xp: 30, xpBisNaechstes: 60 } });
  const kalle = w.figuren.get('twitch:1');
  assert.ok(kalle.el.classList.contains('crew-zeigexp'));
  assert.equal(mitKlasse(kalle.el, 'crew-xp-i')[0]!.style.transform, 'scaleX(0.333)');
  w.onGameEvent({ gameKind: 'crew', event: 'xp', payload: { id: 'twitch:1', plus: 2, xp: 45, xpBisNaechstes: 45 } });
  assert.equal(mitKlasse(kalle.el, 'crew-xp-i')[0]!.style.transform, 'scaleX(0.5)');
  w.onGameEvent({ gameKind: 'crew', event: 'levelup', payload: { id: 'twitch:1', level: 4, titel: 'Leichtmatrose' } });
  assert.equal(mitKlasse(kalle.el, 'crew-lvl')[0]!.textContent, '4');
  w.destroy();
});

test('aktiv:false blendet die Crew aus und hält die Laufschleife an', () => {
  const root = installiereFakeDom();
  const w: any = new Crew(root, {}, {});
  w.onGameState(zustand());
  assert.ok(w.laufTimer, 'Schleife läuft');
  w.onGameState(zustand(figuren, false));
  assert.ok(mitKlasse(root, 'crew')[0]!.classList.contains('crew-aus'));
  assert.equal(w.laufTimer, null);
  w.onGameState(zustand());
  assert.ok(!mitKlasse(root, 'crew')[0]!.classList.contains('crew-aus'));
  assert.ok(w.laufTimer);
  w.destroy();
});

test('ohne vermessene Box wird nichts gespawnt', () => {
  const root = installiereFakeDom();
  root.rect = { width: 0, height: 0 };
  const w: any = new Crew(root, {}, {});
  w.onGameState(zustand());
  assert.equal(mitKlasse(root, 'crew-fig').length, 0);
  // Box bekommt Maße → nächster Stand zeichnet.
  root.rect = { width: 1260, height: 290 };
  w.onGameState(zustand());
  assert.equal(mitKlasse(root, 'crew-fig').length, 3);
  w.destroy();
});

test('Box bekommt erst später Maße (ausgeblendete Ebene): Resize holt Figuren bzw. Demo nach', () => {
  const root = installiereFakeDom();
  root.rect = { width: 0, height: 0 };
  const w: any = new Crew(root, {}, {});
  w.onGameState(zustand());
  assert.equal(mitKlasse(root, 'crew-fig').length, 0);
  root.rect = { width: 1260, height: 290 };
  w.boxGeaendert();
  assert.equal(mitKlasse(root, 'crew-fig').length, 3);
  assert.ok(w.laufTimer);
  w.destroy();
  const vorschau = installiereFakeDom();
  vorschau.rect = { width: 0, height: 0 };
  const v: any = new Crew(vorschau, {}, { preview: true });
  assert.equal(mitKlasse(vorschau, 'crew-fig').length, 0);
  vorschau.rect = { width: 1260, height: 290 };
  v.boxGeaendert();
  assert.ok(mitKlasse(vorschau, 'crew-fig').length >= 3);
  v.destroy();
});

test('Ebene unsichtbar, neuer Stand kommt, Ebene wird sichtbar → neuer Stand wird abgeglichen', () => {
  const root = installiereFakeDom();
  root.rect = { width: 1260, height: 290 };
  const w: any = new Crew(root, {}, {});
  w.onGameState(zustand());
  root.rect = { width: 0, height: 0 };
  const neu = { id: 'twitch:4', name: 'Rocco', level: 5, titel: 'Matrose', farbe: 'rosa', hut: 'augenklappe' };
  w.onGameState(zustand([figuren[0]!, neu]));
  assert.ok(!w.figuren.has('twitch:4'), 'ohne Fläche noch nicht gespawnt');
  root.rect = { width: 1260, height: 290 };
  w.boxGeaendert();
  assert.deepEqual([...w.figuren.keys()].sort(), ['twitch:1', 'twitch:4']);
  w.destroy();
});

test('nach destroy() laufen keine Timer mehr (auch nicht die XP-Leiste)', () => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  try {
    const root = installiereFakeDom();
    const w: any = new Crew(root, {}, { preview: true });
    w.onGameState(zustand());
    w.onGameEvent({ gameKind: 'crew', event: 'xp', payload: { id: 'twitch:1', plus: 2, xp: 10, xpBisNaechstes: 60 } });
    const ersterXpTimer = w.figuren.get('twitch:1').xpTimer;
    w.onGameEvent({ gameKind: 'crew', event: 'xp', payload: { id: 'twitch:1', plus: 2, xp: 20, xpBisNaechstes: 60 } });
    assert.ok(!w.timers.has(ersterXpTimer), 'ersetzter XP-Zeitgeber ist aus der Liste');
    w.onGameEvent({ gameKind: 'crew', event: 'sag', payload: { id: 'twitch:2', text: 'hallo' } });
    w.onGameEvent({ gameKind: 'crew', event: 'weg', payload: { id: 'twitch:3' } });
    // Ersetzte XP-Zeitgeber bleiben nicht in der Liste liegen.
    mock.timers.tick(3000);
    const kalle = w.figuren.get('twitch:1');
    assert.ok(!kalle.el.classList.contains('crew-zeigexp'));
    w.onGameEvent({ gameKind: 'crew', event: 'xp', payload: { id: 'twitch:1', plus: 2, xp: 30, xpBisNaechstes: 60 } });
    w.destroy();
    assert.equal(w.timers.size, 0);
    assert.equal(w.laufTimer, null);
    // Nichts läuft mehr: die XP-Leiste bleibt im letzten Zustand, kein Wurf.
    mock.timers.tick(60_000);
    assert.ok(kalle.el.classList.contains('crew-zeigexp'));
    assert.equal(w.timers.size, 0);
  } finally {
    mock.timers.reset();
  }
});

test('sehr viele Figuren: Deck läuft nicht über, Rest unter Deck', () => {
  const root = installiereFakeDom();
  root.rect = { width: 1260, height: 290 };
  const w: any = new Crew(root, {}, {});
  const viele = Array.from({ length: 30 }, (_, i) => ({ id: `t:${i}`, name: `N${i}`, level: 1, titel: '', farbe: 'blau', hut: 'keiner' }));
  w.onGameState(zustand(viele));
  const figs = mitKlasse(root, 'crew-fig');
  assert.equal(figs.length, 30);
  const unter = figs.filter((f) => f.classList.contains('crew-unterdeck')).length;
  assert.ok(unter > 0 && unter < 30, `unter Deck: ${unter}`);
  // Wer spricht, kommt hoch.
  const versteckt = figs.find((f) => f.classList.contains('crew-unterdeck'))!;
  const id = [...w.figuren.values()].find((f: any) => f.el === versteckt).id;
  w.onGameEvent({ gameKind: 'crew', event: 'sag', payload: { id, text: 'bin da' } });
  assert.ok(!versteckt.classList.contains('crew-unterdeck'));
  w.destroy();
});

test('nach destroy() wirft nichts mehr und das DOM ist weg', () => {
  const root = installiereFakeDom();
  const w: any = new Crew(root, {}, {});
  w.onGameState(zustand());
  w.destroy();
  assert.equal(root.children.length, 0);
  w.onGameEvent({ gameKind: 'crew', event: 'sag', payload: { id: 'twitch:1', text: 'hallo' } });
  w.onGameState(zustand());
  w.destroy();
});

test('Vorschau ohne Daten zeigt eine Demo-Crew (mind. 3 Figuren)', () => {
  const root = installiereFakeDom();
  root.rect = { width: 1260, height: 290 };
  const w: any = new Crew(root, {}, { preview: true });
  assert.ok(mitKlasse(root, 'crew-fig').length >= 3);
  assert.ok(mitKlasse(root, 'crew-blase').length >= 1, 'Demo zeigt auch Blasen');
  w.destroy();
});

// ── Task 8: Duell und Boss ────────────────────────────────────────────────

/** Alle Texte im Baum (für FX, die aus mehreren Knoten bestehen). */
const texte = (el: FakeElement) => alle(el).map((x) => x.textContent).filter(Boolean);
/** Vorspulen in 50-ms-Schritten: ein großer mock-tick legt verschachtelte Timer ans Ende. */
function tick(ms: number) { for (let t = 0; t < ms; t += 50) mock.timers.tick(Math.min(50, ms - t)); }

const kampfPayload = (schritte: unknown[], extra: Record<string, unknown> = {}) => ({
  a: 'twitch:1', b: 'twitch:2',
  ergebnis: { lebenStart: { 'twitch:1': 75, 'twitch:2': 65 }, schritte, sieger: 'twitch:1', verlierer: 'twitch:2', ...extra },
  figuren: [figuren[0], figuren[1]],
});

test('kampfZeitplan: Anlauf 1500 ms, dann 1100 ms je Schritt (passt zum Kampf-Ende im Service)', () => {
  const s = [{ art: 'treffer' }, { art: 'perk' }, { art: 'krit' }, { art: 'ko' }];
  const plan = kampfZeitplan(s);
  assert.equal(plan.length, 4);
  assert.equal(plan[0].beiMs, 1500);
  assert.equal(plan.at(-1).beiMs, 1500 + 3 * 1100);
  assert.equal(plan[2].schritt, s[2]);
  // Letzter Schritt samt Animation (< 1100 ms) endet vor dem Kampf-Ende des Service.
  assert.ok(plan.at(-1).beiMs + 1100 <= s.length * 1100 + 3000);
  assert.deepEqual(kampfZeitplan(null), []);
});

test('kampf mit unbekanntem Ziel: kein Wurf, Sperre fällt danach (Notbremse ohne kampf-ende)', () => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  try {
    const root = installiereFakeDom();
    root.rect = { width: 1260, height: 290 };
    const w: any = new Crew(root, {}, {});
    w.onGameState(zustand());
    w.onGameEvent({ gameKind: 'crew', event: 'kampf', payload: kampfPayload([
      { art: 'treffer', von: 'twitch:1', an: 'twitch:999', wert: 12, lebenAn: 50 },
      { art: 'ko', wer: 'twitch:999' },
    ]) });
    assert.equal(w.kampfLaeuft, true);
    assert.equal(w.figuren.get('twitch:1').gesperrt, true);
    tick(1500 + 2 * 1100 + 3000 + 5000);
    assert.equal(w.kampfLaeuft, false, 'Sperre gefallen');
    assert.ok(!w.figuren.get('twitch:1').gesperrt);
    assert.ok(!w.figuren.get('twitch:2').gesperrt);
    w.destroy();
  } finally { mock.timers.reset(); }
});

test('Wurf in einem Kampfschritt: Sperre fällt sofort, nichts plant weiter', () => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  try {
    const root = installiereFakeDom();
    root.rect = { width: 1260, height: 290 };
    const w: any = new Crew(root, {}, {});
    w.onGameState(zustand());
    w.kampfSchritt = () => { throw new Error('kaputt'); };
    const warn = console.warn; console.warn = () => {};
    try {
      w.onGameEvent({ gameKind: 'crew', event: 'kampf', payload: kampfPayload([
        { art: 'treffer', von: 'twitch:1', an: 'twitch:2', wert: 12, lebenAn: 53 },
        { art: 'treffer', von: 'twitch:2', an: 'twitch:1', wert: 12, lebenAn: 63 },
      ]) });
      tick(1600);
    } finally { console.warn = warn; }
    assert.equal(w.kampfLaeuft, false);
    assert.ok(!w.figuren.get('twitch:2').gesperrt);
    w.destroy();
  } finally { mock.timers.reset(); }
});

test('Duell spielt ab: Banner, Lebensleiste, Heilung aus der Leben-Differenz, K.o., kampf-ende löst die Sperre', () => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  try {
    const root = installiereFakeDom();
    root.rect = { width: 1260, height: 290 };
    const w: any = new Crew(root, {}, {});
    w.onGameState(zustand());
    w.onGameEvent({ gameKind: 'crew', event: 'herausforderung', payload: { a: 'twitch:1', b: 'twitch:2', bisUm: Date.now() + 30_000 } });
    assert.equal(mitKlasse(root, 'crew-ruf').length, 1, 'Herausforderung sichtbar');
    w.onGameEvent({ gameKind: 'crew', event: 'kampf', payload: kampfPayload([
      { art: 'treffer', von: 'twitch:2', an: 'twitch:1', wert: 14, lebenAn: 61 },
      { art: 'perk', wer: 'twitch:1', perk: 'sonnenbad' },
      // Nominal 18, aber nur 14 fehlten bis voll → angezeigt wird +14.
      { art: 'heilung', wer: 'twitch:1', wert: 18, leben: 75 },
      { art: 'krit', von: 'twitch:1', an: 'twitch:2', wert: 65, lebenAn: 0 },
      { art: 'ko', wer: 'twitch:2' },
    ], { underdog: { id: 'twitch:2', bonus: 0.3 } }) });
    assert.equal(mitKlasse(root, 'crew-ruf').length, 0, 'Herausforderung weg, sobald der Kampf beginnt');
    const banner = mitKlasse(root, 'crew-kbanner')[0]!;
    assert.ok(banner, 'Kampf-Banner');
    assert.ok(texte(banner).some((t) => t.includes('Underdog-Bonus +30 %')), texte(banner).join('|'));
    tick(1500);
    const kalle = w.figuren.get('twitch:1');
    assert.ok(kalle.el.classList.contains('crew-kampf'), 'Lebensleiste an');
    tick(400);
    assert.equal(mitKlasse(kalle.el, 'crew-hp-i')[0]!.style.transform, `scaleX(${Math.round((61 / 75) * 1000) / 1000})`);
    tick(1100 * 2);
    assert.ok(texte(root).includes('+14'), `Heilzahl: ${texte(root).join('|')}`);
    // Krit (Schritt 4) bei 1500 + 3·1100 = 4800 ms, Einschlag +220 ms.
    tick(5100 - 4100);
    assert.ok(texte(root).includes('KRITISCH!'), texte(root).join('|'));
    assert.ok(texte(root).includes('-65'));
    tick(6000 - 5100);
    const mia = w.figuren.get('twitch:2');
    assert.ok(mia.el.classList.contains('crew-ko'), 'Mia liegt k.o.');
    w.onGameEvent({ gameKind: 'crew', event: 'kampf-ende', payload: { sieger: 'twitch:1', verlierer: 'twitch:2', xp: { 'twitch:1': 40, 'twitch:2': 15 } } });
    assert.equal(w.kampfLaeuft, false);
    assert.ok(!kalle.gesperrt && !mia.gesperrt);
    assert.ok(kalle.el.classList.contains('crew-jubel'));
    assert.ok(texte(root).includes('+40 XP'));
    assert.ok(texte(root).includes('+15 XP fürs Mitkämpfen'));
    tick(3000);
    assert.ok(!mia.el.classList.contains('crew-ko'), 'steht wieder auf');
    w.destroy();
  } finally { mock.timers.reset(); }
});

test('herausforderung-ende (!nein, verfallen, Szenenwechsel) nimmt den Marker sofort weg; fremdes Paar nicht', () => {
  const root = installiereFakeDom();
  root.rect = { width: 1260, height: 290 };
  const w: any = new Crew(root, {}, {});
  w.onGameState(zustand());
  w.onGameEvent({ gameKind: 'crew', event: 'herausforderung', payload: { a: 'twitch:1', b: 'twitch:2', bisUm: Date.now() + 30_000 } });
  assert.equal(mitKlasse(root, 'crew-ruf').length, 1);
  w.onGameEvent({ gameKind: 'crew', event: 'herausforderung-ende', payload: { a: 'twitch:1', b: 'twitch:3' } });
  assert.equal(mitKlasse(root, 'crew-ruf').length, 1, 'anderes Paar: Marker bleibt');
  w.onGameEvent({ gameKind: 'crew', event: 'herausforderung-ende', payload: { a: 'twitch:1', b: 'twitch:2' } });
  assert.equal(mitKlasse(root, 'crew-ruf').length, 0);
  assert.equal(w.herausf, null);
  w.destroy();
});

test('levelup: Häutung mit Banner und Perk-Hinweis', () => {
  const root = installiereFakeDom();
  root.rect = { width: 1260, height: 290 };
  const w: any = new Crew(root, {}, {});
  w.onGameState(zustand());
  w.onGameEvent({ gameKind: 'crew', event: 'levelup', payload: { id: 'twitch:3', level: 5, titel: 'Matrose', perkAngebot: ['zunge', 'tarnung'], neueSachen: [] } });
  const goldi = w.figuren.get('twitch:3');
  assert.ok(goldi.el.classList.contains('crew-haeutung'));
  const t = texte(root);
  assert.ok(t.some((x) => x.includes('LEVEL 5') && x.includes('Häutung')), t.join('|'));
  assert.ok(t.includes('Neuer Perk frei: !perk'));
  assert.ok(mitKlasse(root, 'crew-splitter').length >= 10);
  w.destroy();
});

test('boss: ende ohne vorheriges start wirft nicht und zeichnet nichts', () => {
  const root = installiereFakeDom();
  const w: any = new Crew(root, {}, {});
  w.onGameState(zustand());
  w.onGameEvent({ gameKind: 'crew', event: 'boss', payload: { ereignisse: [{ art: 'ende', besiegt: true, teilnehmer: ['twitch:1'] }] } });
  w.onGameEvent({ gameKind: 'crew', event: 'boss', payload: { ereignisse: [{ art: 'treffer', von: 'twitch:1', wert: 9, krit: false, lebenProzent: 90 }, null, 5] } });
  w.onGameEvent({ gameKind: 'crew', event: 'boss', payload: { ereignisse: 'quatsch' } });
  assert.equal(w.bossLaeuft, false);
  assert.equal(mitKlasse(root, 'crew-boss').length, 0);
  w.destroy();
});

test('Mount-Nachreichung: laufender Boss im Stand → Leiste mit Prozent und Restzeit sofort sichtbar', () => {
  const root = installiereFakeDom();
  root.rect = { width: 1260, height: 290 };
  const w: any = new Crew(root, {}, {});
  const boss = { lebenProzent: 73, endeUm: Date.now() + 65_000, teilnehmer: ['twitch:1'], ko: { 'twitch:2': Date.now() + 5000 }, teilnehmerInfo: [] };
  w.onGameState({ gameKind: 'crew', state: { aktiv: true, figuren, boss, kampf: null } });
  const leiste = mitKlasse(root, 'crew-bossleiste')[0];
  assert.ok(leiste, 'Boss-Leiste da');
  assert.ok(leiste!.classList.contains('crew-da'), 'sichtbar');
  assert.ok(texte(leiste!).includes('73 %'), texte(leiste!).join('|'));
  assert.ok(texte(leiste!).some((t) => /^⏳ 1:0[45]$/.test(t)), texte(leiste!).join('|'));
  assert.equal(mitKlasse(root, 'crew-boss').length, 1, 'Boss steht schon an Deck');
  assert.ok(w.figuren.get('twitch:2').el.classList.contains('crew-ko'), 'k.o. aus dem Stand');
  assert.equal(w.bossLaeuft, true);
  // Boss im nächsten Stand weg (abgebrochen) → abgebaut.
  w.onGameState(zustand());
  assert.equal(w.bossLaeuft, false);
  w.destroy();
});

test('Boss-Kampf: Einlauf, Treffer, Salve mit K.o., Sieg → Sperre fällt; ohne Ende greift die Notbremse', () => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  try {
    const root = installiereFakeDom();
    root.rect = { width: 1260, height: 290 };
    const w: any = new Crew(root, {}, {});
    w.onGameState(zustand());
    const boss = (ereignisse: unknown[]) => w.onGameEvent({ gameKind: 'crew', event: 'boss', payload: { ereignisse } });
    boss([{ art: 'start', endeUm: Date.now() + 90_000, lebenMax: 250 }]);
    assert.equal(w.bossLaeuft, true);
    assert.equal(mitKlasse(root, 'crew-boss').length, 1);
    tick(2500);
    boss([{ art: 'treffer', von: 'twitch:1', wert: 24, krit: true, lebenProzent: 88 }, { art: 'treffer', von: 'twitch:1', wert: 12, krit: false, perk: 'peitsche', lebenProzent: 83 }]);
    tick(1000);
    assert.ok(texte(root).includes('83 %'), texte(root).join('|'));
    boss([{ art: 'schlag', angriff: 'kanonensalve', ziele: ['twitch:2', 'twitch:3'] }, { art: 'ko', wer: 'twitch:2', bisUm: Date.now() + 10_000 }]);
    tick(1200);
    assert.ok(w.figuren.get('twitch:2').el.classList.contains('crew-ko'));
    boss([{ art: 'schlag', angriff: 'flutwelle', ziele: ['twitch:1', 'twitch:3'] }]);
    boss([{ art: 'schlag', angriff: 'schwanzfeger', ziele: ['twitch:1'] }]);
    tick(2000);
    boss([{ art: 'treffer', von: 'twitch:3', wert: 300, krit: false, lebenProzent: 0 }, { art: 'ende', besiegt: true, teilnehmer: ['twitch:1', 'twitch:3'], meisterSchaden: { id: 'twitch:3', schaden: 312 } }]);
    w.onGameEvent({ gameKind: 'crew', event: 'xp', payload: { id: 'twitch:3', plus: 60, xp: 10, xpBisNaechstes: 90 } });
    tick(1500);
    const t = texte(root);
    assert.ok(t.some((x) => x.includes('besiegt')), t.join('|'));
    assert.ok(t.some((x) => x.includes('Ehrenplatz') && x.includes('Goldi')), t.join('|'));
    assert.ok(t.includes('+60 XP'), 'XP-Zahl nach dem Boss');
    tick(8000);
    assert.equal(w.bossLaeuft, false);
    assert.equal(mitKlasse(root, 'crew-boss').length, 0);
    assert.equal(mitKlasse(root, 'crew-bossleiste').length, 0);
    // Notbremse: Boss ohne Ende-Ereignis wird nach Ablauf abgebaut.
    boss([{ art: 'start', endeUm: Date.now() + 5000, lebenMax: 250 }]);
    assert.equal(w.bossLaeuft, true);
    tick(5000 + 20_000);
    assert.equal(w.bossLaeuft, false);
    // Zeit um, nicht besiegt: Boss lacht.
    boss([{ art: 'start', endeUm: Date.now() + 5000, lebenMax: 250 }]);
    tick(5000);
    boss([{ art: 'ende', besiegt: false, teilnehmer: ['twitch:1'] }]);
    tick(500);
    assert.ok(texte(root).includes('Hahaha, ihr Landratten!'));
    tick(8000);
    assert.equal(w.bossLaeuft, false);
    w.destroy();
  } finally { mock.timers.reset(); }
});

test('Boss-Start bei unsichtbarer Ebene, danach Stand mit Boss, dann bekommt die Box Maße → Boss wird gebaut', () => {
  const root = installiereFakeDom();
  root.rect = { width: 0, height: 0 };
  const w: any = new Crew(root, {}, {});
  const boss = { lebenProzent: 100, endeUm: Date.now() + 90_000, teilnehmer: [], ko: {}, teilnehmerInfo: [] };
  w.onGameState(zustand());
  w.onGameEvent({ gameKind: 'crew', event: 'boss', payload: { ereignisse: [{ art: 'start', endeUm: boss.endeUm, lebenMax: 250 }] } });
  w.onGameState({ gameKind: 'crew', state: { aktiv: true, figuren, boss, kampf: null } });
  assert.equal(w.bossLaeuft, true);
  assert.equal(mitKlasse(root, 'crew-boss').length, 0, 'ohne Fläche nichts gezeichnet');
  root.rect = { width: 1260, height: 290 };
  w.boxGeaendert();
  assert.equal(mitKlasse(root, 'crew-boss').length, 1, 'Boss sichtbar, sobald die Box Maße hat');
  assert.ok(mitKlasse(root, 'crew-bossleiste')[0]?.classList.contains('crew-da'));
  w.destroy();
});

test('Wurf beim Boss-Aufbau: Sperre fällt sofort (keine Leiche ohne Notbremse)', () => {
  const root = installiereFakeDom();
  root.rect = { width: 1260, height: 290 };
  const w: any = new Crew(root, {}, {});
  w.onGameState(zustand());
  w.bossBauen = () => { throw new Error('kaputt'); };
  const warn = console.warn; console.warn = () => {};
  try {
    w.onGameState({ gameKind: 'crew', state: { aktiv: true, figuren, boss: { lebenProzent: 50, endeUm: Date.now() + 60_000, teilnehmer: [], ko: {}, teilnehmerInfo: [] }, kampf: null } });
    assert.equal(w.bossLaeuft, false);
    w.onGameEvent({ gameKind: 'crew', event: 'boss', payload: { ereignisse: [{ art: 'start', endeUm: Date.now() + 60_000, lebenMax: 250 }] } });
    assert.equal(w.bossLaeuft, false);
  } finally { console.warn = warn; }
  w.destroy();
});

test('levelup: Perk-Hinweis nennt den eingestellten Befehl (Ersatz !perk)', () => {
  const root = installiereFakeDom();
  root.rect = { width: 1260, height: 290 };
  const w: any = new Crew(root, {}, {});
  w.onGameState(zustand());
  w.onGameEvent({ gameKind: 'crew', event: 'levelup', payload: { id: 'twitch:1', level: 5, titel: 'Matrose', perkAngebot: ['zunge'], perkBefehl: '!faehigkeit', neueSachen: [] } });
  assert.ok(texte(root).includes('Neuer Perk frei: !faehigkeit'), texte(root).join('|'));
  w.onGameEvent({ gameKind: 'crew', event: 'levelup', payload: { id: 'twitch:2', level: 5, titel: 'Matrose', perkAngebot: ['zunge'], perkBefehl: 'kaputt<b>', neueSachen: [] } });
  assert.ok(texte(root).includes('Neuer Perk frei: !perk'), 'unbrauchbarer Wert → Ersatz');
  w.destroy();
});
