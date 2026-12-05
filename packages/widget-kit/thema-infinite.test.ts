// thema-infinite.test.ts — die Thema-Weiche: Mit ?thema=infinite an der
// Overlay-URL bauen die Twitch-Widgets den Infinite-Look (Klassen, Texte),
// ohne den Parameter exakt das bisherige DOM. Dazu die Alarm-Texte (kein
// Glücksspiel-Vokabular) und dass der Alarm-Renderer bei jedem t zeichnet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installiereFakeDom, stummerKontext, type FakeElement } from './fake-dom.test-helfer.ts';

/* eslint-disable @typescript-eslint/no-explicit-any */
const g = globalThis as any;
installiereFakeDom();
g.ResizeObserver ??= class { observe() {} disconnect() {} };
g.Image ??= class { onload: (() => void) | null = null; src = ''; };
g.requestAnimationFrame ??= (f: () => void) => setTimeout(f, 0);

const { themaAusQuery, istInfinite } = await import('./thema-infinite.js');
const { default: ChatBox } = await import('./chat-box.js');
const { default: NeuerPirat, CREW_TITEL } = await import('./neuer-pirat.js');
const { default: PiratenBanner, CREW_BANNER_TITEL, CREW_BANNER_UNTER, PIRATEN_BANNER_TITEL, PIRATEN_BANNER_UNTER } = await import('./piraten-banner.js');
const { default: Leaderboard } = await import('./leaderboard.js');
const { default: PiratenZaehler } = await import('./piraten-zaehler.js');
const { default: PiratenInfoleiste, ohnePiraten } = await import('./piraten-infoleiste.js');
const { default: GoalBar } = await import('./goal-bar.js');
const { ANIMATIONEN } = await import('./alarm-anim.js');
const { INFINITE_ALARME, infiniteInhalt, erzeugeInfiniteRenderer } = await import('./infinite-alarm.js');

/** Alle Nachkommen (Tiefensuche). */
function alle(el: FakeElement): FakeElement[] {
  return el.children.flatMap((k) => [k, ...alle(k)]);
}
const hat = (el: FakeElement, k: string) => alle(el).some((x) => x.classList.contains(k));
const texte = (el: FakeElement) => alle(el).map((x) => x.textContent).join(' | ');

/** Widget einmal ohne und einmal mit ?thema=infinite bauen. */
function beide<T>(bau: (root: FakeElement) => T): { ohne: FakeElement; mit: FakeElement; wOhne: T; wMit: T } {
  g.location = { search: '?token=x&profile=layout-twitch-lobby' };
  const ohne = g.document.createElement('div');
  const wOhne = bau(ohne);
  g.location = { search: '?token=x&profile=layout-twitch-lobby&neu=1&thema=infinite' };
  const mit = g.document.createElement('div');
  const wMit = bau(mit);
  delete g.location;
  return { ohne, mit, wOhne, wMit };
}

test('themaAusQuery / istInfinite: nur „thema=infinite" schaltet um', () => {
  assert.equal(themaAusQuery('?thema=infinite'), 'infinite');
  assert.equal(themaAusQuery('?a=1&thema=INFINITE'), 'infinite');
  assert.equal(themaAusQuery('?thema=piraten'), '');
  assert.equal(themaAusQuery(''), '');
  assert.equal(themaAusQuery(undefined), '');
  delete g.location;
  assert.equal(istInfinite(), false, 'ohne location (Test, Node) nie an');
  g.location = { search: '?token=x&thema=infinite' };
  assert.equal(istInfinite(), true);
  g.location = { search: '?token=x' };
  assert.equal(istInfinite(), false);
  delete g.location;
});

test('Chat-Box: piraten/schatzkiste → Panel „CREW-FUNK"; ohne Thema wie vorher', () => {
  for (const style of ['piraten', 'schatzkiste']) {
    const { ohne, mit, wOhne, wMit } = beide((r) => new ChatBox(r, { style }, {}) as any);
    assert.ok(!hat(ohne, 'ifx-ck') && !hat(ohne, 'ifx-cb'), `${style}: ohne Thema kein Infinite-DOM`);
    assert.ok(hat(ohne, 'bx-cb-piraten'), `${style}: ohne Thema Piraten-Karten`);
    assert.equal(style === 'schatzkiste', hat(ohne, 'bx-ck'), `${style}: Schatzkiste nur beim Stil schatzkiste`);
    assert.ok(hat(mit, 'ifx-ck') && hat(mit, 'ifx-cb'), `${style}: mit Thema Panel + Liste`);
    assert.ok(!hat(mit, 'bx-cb-piraten') && !hat(mit, 'bx-ck'), `${style}: mit Thema keine Piraten-Klassen`);
    assert.match(texte(mit), /CREW-FUNK/);
    assert.doesNotMatch(texte(mit), /CHAT AN DECK/);
    wMit.onEvent({ type: 'chat', ts: 1, user: { id: 'a', nickname: 'NovaFox' }, text: 'moin' });
    assert.equal(mitKlasse(mit, 'bx-cb-msg').length, 1, 'Nachricht landet in der Infinite-Liste');
    wOhne.destroy(); wMit.destroy();
  }
  // Glas-Stil bleibt im Thema unangetastet
  const { mit } = beide((r) => new ChatBox(r, { style: 'glas' }, {}));
  assert.ok(!hat(mit, 'ifx-ck'));
});
const mitKlasse = (el: FakeElement, k: string) => alle(el).filter((x) => x.classList.contains(k));

test('Neu in der Crew: nur der Piraten-Standardtitel wird ersetzt', () => {
  const chat = { type: 'chat', plattform: 'twitch', firstOfUser: true, text: 'moin', user: { id: 'twitch:Mia', nickname: 'Mia' } };
  const { ohne, mit, wOhne, wMit } = beide((r) => new NeuerPirat(r, { titel: 'NEUER PIRAT AN BORD!' }, {}) as any);
  assert.equal(wOhne.titel, 'NEUER PIRAT AN BORD!');
  assert.equal(wMit.titel, CREW_TITEL);
  wOhne.onEvent(chat); wMit.onEvent(chat);
  assert.ok(hat(ohne, 'bx-np-schild') && !hat(ohne, 'ifx-np-karte'));
  assert.ok(hat(mit, 'ifx-np-karte') && !hat(mit, 'bx-np-schild'));
  assert.match(texte(mit), /NEU IN DER CREW!/);
  wOhne.destroy(); wMit.destroy();
  const eigen = beide((r) => new NeuerPirat(r, { titel: 'Willkommen!' }, {}) as any);
  assert.equal(eigen.wMit.titel, 'Willkommen!', 'eigener Titel bleibt');
  eigen.wOhne.destroy(); eigen.wMit.destroy();
});

test('Follow-Banner: Kapseln/Splitter statt Kisten/Token, nie eine Quote im Thema', () => {
  const props = { titel: PIRATEN_BANNER_TITEL, unterzeile: PIRATEN_BANNER_UNTER, zeigeChance: true, tokenId: 'piraten-token.png', kisteId: 'piraten-kiste.png' };
  const { ohne, mit, wOhne, wMit } = beide((r) => new PiratenBanner(r, props, { baseUrl: 'http://x', token: 't' }) as any);
  assert.ok(hat(ohne, 'bx-pb') && !hat(ohne, 'ifx-pb'));
  assert.match(texte(ohne), /KISTEN BIS ZUM TOKEN/);
  assert.ok(hat(mit, 'ifx-pb') && !hat(mit, 'bx-pb'));
  const t = texte(mit);
  assert.match(t, /KAPSELN BIS ZUM SPLITTER/);
  assert.ok(t.includes(CREW_BANNER_UNTER));
  assert.ok(CREW_BANNER_TITEL.startsWith('FOLLOW'));
  assert.doesNotMatch(t, /Kiste|Token|Pirat|Chance/i);
  wOhne.destroy(); wMit.destroy();
});

test('Bestenliste „schatz": TOP CREW im Thema, sonst Schatz-Podest', () => {
  const { ohne, mit, wOhne, wMit } = beide((r) => new Leaderboard(r, { style: 'schatz', source: 'twitch', title: '' }, {}) as any);
  const lbOhne = ohne.children[0]!, lbMit = mit.children[0]!;
  assert.ok(lbOhne.classList.contains('bx-st-schatz') && !lbOhne.classList.contains('ifx-lb'));
  assert.ok(lbMit.classList.contains('ifx-lb') && !lbMit.classList.contains('bx-st-schatz'));
  assert.match(texte(ohne), /Top Piraten/);
  assert.match(texte(mit), /Top Crew/);
  wOhne.destroy(); wMit.destroy();
  const glas = beide((r) => new Leaderboard(r, { style: 'glas' }, {}) as any);
  assert.ok(!glas.mit.children[0]!.classList.contains('ifx-lb'), 'andere Stile bleiben');
});

test('Zähler, Infoleiste, Ziel-Leiste: Thema-Klassen nur mit Parameter', () => {
  const z = beide((r) => new PiratenZaehler(r, {}, { layerId: 'z' }) as any);
  assert.ok(!hat(z.ohne, 'ifx-pz') && hat(z.ohne, 'bx-pz-brett'));
  assert.ok(hat(z.mit, 'ifx-pz') && hat(z.mit, 'ifx-pz-pn') && !hat(z.mit, 'bx-pz-brett'));
  z.wMit.onAction({ kind: 'counter_add', delta: 1 });
  assert.equal(z.wMit.stand.kills, 1, 'Logik läuft im Thema unverändert');
  z.wOhne.destroy(); z.wMit.destroy();

  const i = beide((r) => new PiratenInfoleiste(r, { slots: ['follow', 'sub', 'cheer'] }, {}) as any);
  assert.ok(!hat(i.ohne, 'ifx-pi') && hat(i.ohne, 'bx-pi-brett'));
  assert.ok(hat(i.mit, 'ifx-pi') && !hat(i.mit, 'bx-pi-brett'));
  assert.equal(mitKlasse(i.mit, 'ifx-pi-pn').length, 3);
  i.wOhne.destroy(); i.wMit.destroy();
  assert.equal(ohnePiraten('42 Piraten'), '42 Leute');
  assert.equal(ohnePiraten('1 Pirat'), '1 Person');

  const b = beide((r) => new GoalBar(r, { style: 'schatzkarte', metric: 'twitch_follower', target: 50, label: 'Auf dem Weg zum Affiliate' }, {}) as any);
  assert.ok(hat(b.ohne, 'bx-sk') && !hat(b.ohne, 'ifx-zl'));
  assert.ok(hat(b.mit, 'ifx-zl') && !hat(b.mit, 'bx-sk'));
  b.wOhne.destroy(); b.wMit.destroy();
});

test('Infinite-Alarm: gleiche Dauer wie die Piraten-Animation, keine Glücksspiel-Wörter', () => {
  const VERBOTEN = /gewinn|chance|preis|verlosung|\blos\b|einsatz|glückspilz|pirat|kiste|token/i;
  const faelle: [string, Record<string, unknown>][] = [
    ['piraten-orakel', { name: 'Mia', kiste: 48213, glueckBis: 1000 }],
    ['piraten-orakel', { name: 'Mia', kiste: 7, glueckBis: 1000 }],
    ['piraten-sub', { name: 'Mia', monate: 1 }], ['piraten-sub', { name: 'Mia', monate: 7 }], ['piraten-sub', { name: 'Mia', geschenk: 5 }],
    ['piraten-bits', { name: 'Mia', bits: 1 }], ['piraten-bits', { name: 'Mia', bits: 500, nachricht: 'hey' }],
    ['piraten-raid', { name: 'Mia', zuschauer: 0 }], ['piraten-raid', { name: 'Mia', zuschauer: 1 }], ['piraten-raid', { name: 'Mia', zuschauer: 42 }],
  ];
  for (const [id, d] of faelle) {
    const I = infiniteInhalt(id, d);
    assert.equal(I.dauer, (ANIMATIONEN as any)[id].dauer, `${id}: Dauer wie vorher (Sound-Takt)`);
    for (const t of [I.kopf, I.zeile, I.schluss ?? '']) assert.doesNotMatch(t, VERBOTEN, `${id}: „${t}"`);
  }
  assert.equal(infiniteInhalt('piraten-orakel', { kiste: 7, glueckBis: 1000 }).treffer, true);
  assert.equal(infiniteInhalt('piraten-orakel', { kiste: 1001, glueckBis: 1000 }).treffer, false);
  assert.deepEqual([...INFINITE_ALARME].filter((id) => !(id in ANIMATIONEN)), [], 'nur echte Animationen');
});

test('Infinite-Alarm: zeichnet bei jedem t ohne Wurf, auch bei kaputten Daten', () => {
  for (const id of INFINITE_ALARME) {
    for (const daten of [{}, null, { name: 'Mia', kiste: 'x', bits: -3, zuschauer: NaN, groesse: 500, bild: 'https://x/y.png' }]) {
      const r = erzeugeInfiniteRenderer(id, daten as any);
      for (let t = 0; t <= r.dauer + 0.5; t += 0.25) {
        r.zeichne(stummerKontext(), t, 1920, 1080);
        r.zeichne(stummerKontext(), t, 1080, 1920);
      }
      r.zeichne(stummerKontext(), 1, 0, 0);
      r.destroy();
      r.zeichne(stummerKontext(), 1, 1920, 1080);
    }
  }
  assert.throws(() => erzeugeInfiniteRenderer('lvl-neon', {}));
});
