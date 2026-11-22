import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { StudioEvent } from '@botexe/trigger-engine';
import { CrewStore } from './crew-store';
import { CrewService, DEFAULT_CREW_CONFIG, crewAbgeschirmt, SCHRITT_MS, NACHLAUF_MS, type CrewZustand } from './crew-service';
import {
  SCHRITT_MS as WIDGET_SCHRITT_MS, NACHLAUF_MS as WIDGET_NACHLAUF_MS,
} from '../../../../../../packages/widget-kit/crew-eidechsen.js';
import { REGELN, VERBOTENE_WOERTER, xpFuerNaechstes } from './crew-regeln';
import type { DuellErgebnis } from './crew-kampf';
import type { BossEreignis } from './crew-boss';
import { TWITCH_ANONYM_ID } from '../points-store';

/** Alle Antworten aus allen Tests – der Wächter am Ende prüft sie auf verbotene Wörter. */
const alleAntworten: string[] = [];

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- Tests lesen die Payloads frei aus
interface Ev { event: string; payload: any }

function aufbau(t: TestContext, opts: { zufall?: number; szene?: string | null } = {}) {
  let jetzt = 1_000_000_000;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'crew-service-'));
  const store = new CrewStore(dir, { now: () => jetzt });
  const events: Ev[] = [];
  const states: CrewZustand[] = [];
  const antworten: string[] = [];
  const antwortZeiten: number[] = [];
  const cfg = structuredClone(DEFAULT_CREW_CONFIG);
  const svc = new CrewService({
    store,
    broadcast: (m) => {
      if (m.kind === 'game-event') events.push({ event: m.event, payload: m.payload });
      else states.push(m.state);
    },
    antworten: (s) => { antworten.push(s); antwortZeiten.push(jetzt); alleAntworten.push(s); },
    getConfig: () => cfg,
    now: () => jetzt,
    zufall: () => opts.zufall ?? 0.5,
  });
  if (opts.szene !== undefined) svc.szeneGewechselt(opts.szene);
  t.after(() => {
    svc.dispose();
    store.dispose();
    fs.rmSync(dir, { recursive: true, force: true });
  });
  const id = (nick: string) => `id-${nick.toLowerCase()}`;
  const chat = (nick: string, text: string, extra: Partial<StudioEvent> = {}, user: Partial<StudioEvent['user']> = {}) =>
    svc.handleChat({
      type: 'chat', ts: jetzt, text, plattform: 'twitch',
      user: { id: id(nick), nickname: nick, ...user },
      ...extra,
    } as StudioEvent);
  const vor = (ms: number) => { jetzt += ms; };
  /** Zeit in 250-ms-Schritten vorspulen und jedes Mal tick() rufen (wie studio.ts). */
  const lauf = (ms: number) => {
    const ziel = jetzt + ms;
    while (jetzt < ziel) { jetzt = Math.min(ziel, jetzt + 250); svc.tick(); }
  };
  const arten = () => events.map((e) => e.event);
  const von = (art: string) => events.filter((e) => e.event === art);
  const leeren = () => { events.length = 0; antworten.length = 0; states.length = 0; };
  return { svc, store, cfg, events, states, antworten, antwortZeiten, chat, vor, lauf, arten, von, leeren, id, jetzt: () => jetzt };
}

/** XP-Summe, um genau `level` zu erreichen. */
function xpFuerLevel(level: number): number {
  let s = 0;
  for (let l = 1; l < level; l++) s += xpFuerNaechstes(l);
  return s;
}

test('TikTok, synthetic und Alex mit normalem Text werden ignoriert', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.leeren();
  c.chat('Tik', 'hallo', { plattform: 'tiktok' });
  c.chat('Syn', 'hallo', { synthetic: true });
  c.chat('Alex', 'hallo', {}, { isBroadcaster: true, isMod: true });
  c.chat('Ohne', 'hallo', { plattform: undefined });
  assert.equal(c.events.length, 0);
  assert.equal(c.states.length, 0);
  assert.equal(c.store.alle().length, 0);
  assert.equal(c.svc.zustand().figuren.length, 0);
});

test('Chat-Bot (Nightbot, Gross/klein, per Login) bekommt keine Figur und kein Event', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.leeren();
  c.chat('Nightbot', 'Folgt uns auf Discord');
  c.chat('Irgendwer', '!hut', {}, { userId: 'StreamElements' });
  assert.equal(c.events.length, 0);
  assert.equal(c.states.length, 0);
  assert.equal(c.store.alle().length, 0);
});

test('Platzhalter-Nutzer bekommt keine Figur', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.leeren();
  c.svc.handleChat({ type: 'chat', ts: 0, text: 'hi', plattform: 'twitch', user: { id: TWITCH_ANONYM_ID, nickname: 'x' } } as StudioEvent);
  assert.equal(c.store.alle().length, 0);
  assert.equal(c.events.length, 0);
});

test('enabled:false → nichts', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.cfg.enabled = false;
  c.leeren();
  c.chat('Anna', 'hallo');
  assert.equal(c.events.length, 0);
  assert.equal(c.store.alle().length, 0);
  assert.deepEqual(c.svc.bossStarten('app').ok, false);
});

test('erste Nachricht legt Figur an, sag-Event, XP +2 mit 60-s-Sperre', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.leeren();
  c.chat('Anna', 'Moin zusammen');
  const m = c.store.holen(c.id('Anna'));
  assert.ok(m);
  assert.equal(m.xp, REGELN.xp.chat);
  const sag = c.von('sag');
  assert.equal(sag.length, 1);
  assert.equal(sag[0]!.payload.text, 'Moin zusammen');
  assert.equal(sag[0]!.payload.art, 'normal');
  assert.equal(sag[0]!.payload.id, c.id('Anna'));
  assert.equal(c.svc.zustand().figuren.length, 1);
  assert.equal(c.svc.zustand().figuren[0]!.name, 'Anna');

  c.vor(10_000);
  c.chat('Anna', 'noch was');
  assert.equal(c.store.holen(c.id('Anna'))!.xp, REGELN.xp.chat);
  c.vor(51_000);
  c.chat('Anna', 'und noch was');
  assert.equal(c.store.holen(c.id('Anna'))!.xp, 2 * REGELN.xp.chat);
  assert.ok(c.von('xp').length >= 2);
});

test('Blasen-Arten: Schrei, Frage, @name, Kürzung, Emote, leer', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.chat('Bert', 'hi');
  c.leeren();
  c.chat('Anna', 'HALLO LEUTE');
  c.chat('Anna', 'wie geht es dir?');
  c.chat('Anna', '@bert schau mal');
  c.chat('Anna', 'x'.repeat(500));
  const sag = c.von('sag').map((e) => e.payload);
  assert.equal(sag[0].art, 'schrei');
  assert.equal(sag[1].art, 'frage');
  assert.equal(sag[2].an, c.id('Bert'));
  assert.ok(sag[3].text.length <= 121);
  assert.ok(sag[3].text.endsWith('…'));

  c.leeren();
  c.chat('Anna', '', { sticker: [{ id: 'twitch-1', bild: 'https://x/1.png', index: 0, animiert: false }] });
  assert.deepEqual(c.arten(), ['emote']);
  assert.deepEqual(c.events[0]!.payload.bilder, ['https://x/1.png']);
  c.leeren();
  c.chat('Anna', '😂 🔥');
  assert.deepEqual(c.arten(), ['emote']);
  assert.deepEqual(c.events[0]!.payload.zeichen, ['😂', '🔥']);
  c.leeren();
  c.chat('Anna', '   ');
  assert.equal(c.events.length, 0);
  c.chat('Anna', '!crew');
  assert.equal(c.von('sag').length, 0, 'Befehle erscheinen nicht als Blase');
});

test('Fortnite-Szene: !kampf → „in der Pause", keine Herausforderung; Pause-Szene → Herausforderung', (t) => {
  const c = aufbau(t, { szene: '🎮 Fortnite' });
  c.chat('Bert', 'hi');
  c.chat('Anna', '!kampf @Bert');
  assert.equal(c.von('herausforderung').length, 0);
  assert.equal(c.von('sag').length, 0, 'keine Blasen ausserhalb der Pause');
  assert.ok(c.antworten.some((a) => a.includes('in der Pause')));
  assert.equal(c.svc.zustand().aktiv, false);

  c.svc.szeneGewechselt('☕ Pause');
  assert.equal(c.svc.zustand().aktiv, true);
  c.vor(6_000);
  c.chat('Anna', '!kampf @Bert');
  assert.equal(c.von('herausforderung').length, 1);
  assert.ok(c.antworten.at(-1)!.includes('@Bert, @Anna fordert dich heraus'));
});

test('OBS-Szene unbekannt (null) → aktiv', (t) => {
  const c = aufbau(t, { szene: '🎮 Fortnite' });
  c.svc.szeneGewechselt(null);
  assert.equal(c.svc.zustand().aktiv, true);
});

test('Duell komplett: Herausforderung, !ja, Kampf, Ende mit XP, Abklingzeit', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.chat('Bert', 'hi');
  c.chat('Anna', 'hi');
  c.leeren();
  c.chat('Anna', '!kampf @bert');
  assert.equal(c.von('herausforderung').length, 1);
  c.vor(1_000);
  c.chat('Bert', '!ja');
  const kampf = c.von('kampf');
  assert.equal(kampf.length, 1);
  const erg = kampf[0]!.payload.ergebnis as DuellErgebnis;
  assert.equal(kampf[0]!.payload.figuren.length, 2);
  assert.deepEqual(c.svc.zustand().kampf, { a: c.id('Anna'), b: c.id('Bert') });

  const xpVorher = { a: c.store.holen(c.id('Anna'))!.xp, b: c.store.holen(c.id('Bert'))!.xp };
  c.lauf(erg.schritte.length * 1100 + 2_000);
  assert.equal(c.von('kampf-ende').length, 0, 'noch nicht vorbei');
  c.lauf(1_500);
  const ende = c.von('kampf-ende');
  assert.equal(ende.length, 1);
  assert.equal(ende[0]!.payload.sieger, erg.sieger);
  assert.equal(c.svc.zustand().kampf, null);
  const sieger = c.store.holen(erg.sieger)!;
  const verlierer = c.store.holen(erg.verlierer)!;
  const vorS = erg.sieger === c.id('Anna') ? xpVorher.a : xpVorher.b;
  const vorV = erg.verlierer === c.id('Anna') ? xpVorher.a : xpVorher.b;
  assert.equal(sieger.xp, vorS + REGELN.xp.duellSieg);
  assert.equal(verlierer.xp, vorV + REGELN.xp.duellNiederlage);
  assert.equal(sieger.siege, 1);
  assert.equal(verlierer.niederlagen, 1);
  assert.deepEqual(ende[0]!.payload.xp, { [erg.sieger]: REGELN.xp.duellSieg, [erg.verlierer]: REGELN.xp.duellNiederlage });

  c.vor(6_000);
  c.leeren();
  c.chat('Anna', '!kampf @Bert');
  assert.equal(c.von('herausforderung').length, 0);
  assert.ok(c.antworten.some((a) => a.includes('Abklingzeit')));
});

test('Herausforderung verfällt nach 30 s; !nein lehnt ab', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.chat('Bert', 'hi');
  c.chat('Anna', 'hi');
  c.chat('Anna', '!kampf @Bert');
  c.leeren();
  c.lauf(REGELN.duell.annehmenMs + 500);
  assert.equal(c.antworten.length, 1);
  c.chat('Bert', '!ja');
  assert.equal(c.von('kampf').length, 0);

  c.vor(6_000);
  c.chat('Anna', '!kampf @Bert');
  c.vor(6_000);
  c.leeren();
  c.chat('Bert', '!nein');
  assert.equal(c.antworten.length, 1);
  c.lauf(1_000);
  c.chat('Bert', '!ja');
  assert.equal(c.von('kampf').length, 0);
});

test('Ablehnungen: selbst, Alex, unbekannter Name, ohne Namen – kein Wurf', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.chat('dotexe_97', 'hi', {}, { isBroadcaster: true, isMod: true });
  c.chat('Anna', 'hi');
  c.leeren();
  for (const arg of ['@Anna', '@dotexe_97', '@Niemand', '@']) {
    c.chat('Anna', `!kampf ${arg}`);
    c.vor(6_000);
  }
  assert.equal(c.von('herausforderung').length, 0);
  assert.equal(c.von('kampf').length, 0);
  assert.equal(c.antworten.length, 4);
  assert.notEqual(c.antworten[0], c.antworten[1]);
  assert.ok(c.antworten[1]!.includes('Boss'));
});

test('Schlange: während laufendem Kampf max. 3 Wartende, die 4. wird abgelehnt', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  for (const n of ['Anna', 'Bert', 'Cora', 'Dora', 'Emil', 'Fritz', 'Gabi']) c.chat(n, 'hi');
  // Hohe Level = langer Kampf, damit alle 4 Anfragen waehrend des Kampfs eintreffen.
  for (const n of ['Anna', 'Bert']) c.store.aendern(c.id(n), (m) => { m.xp = xpFuerLevel(30); });
  c.chat('Anna', '!kampf @Bert');
  c.vor(1_000);
  c.chat('Bert', '!ja');
  assert.equal(c.von('kampf').length, 1);
  c.leeren();
  for (const n of ['Cora', 'Dora', 'Emil', 'Fritz']) {
    c.vor(6_000);
    c.chat(n, '!kampf @Gabi');
  }
  assert.equal(c.antworten.length, 4);
  assert.ok(c.antworten[0]!.includes('Platz 1'));
  assert.ok(c.antworten[2]!.includes('Platz 3'));
  assert.ok(c.antworten[3]!.includes('Schlange voll'));
  // Nach Kampfende kommt die erste aus der Schlange dran.
  c.lauf(80_000);
  const h = c.von('herausforderung');
  assert.ok(h.length >= 1);
  assert.equal(h[0]!.payload.a, c.id('Cora'));
});

test('Level 4 → 5: levelup mit 3 Perks, !perk 2 speichert, Angebot weg', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.chat('Anna', 'hi');
  c.store.aendern(c.id('Anna'), (m) => { m.xp = xpFuerLevel(5) - 1; });
  c.vor(61_000);
  c.leeren();
  c.chat('Anna', 'level?');
  const up = c.von('levelup');
  assert.equal(up.length, 1);
  assert.equal(up[0]!.payload.level, 5);
  assert.equal(up[0]!.payload.titel, 'Matrose');
  assert.equal(up[0]!.payload.perkAngebot.length, 3);
  assert.ok(c.antworten.some((a) => a.includes('Level 5') && a.includes('!perk 1')));
  const angebot = c.store.holen(c.id('Anna'))!.perkAngebot!;
  assert.equal(angebot.length, 3);

  assert.equal(up[0]!.payload.perkBefehl, '!perk', 'Overlay-Hinweis nennt den Befehl');

  c.vor(6_000);
  c.chat('Anna', '!perk 2');
  const m = c.store.holen(c.id('Anna'))!;
  assert.deepEqual(m.perks, [angebot[1]]);
  assert.equal(m.perkAngebot, undefined);
  c.vor(6_000);
  c.leeren();
  c.chat('Anna', '!perk');
  assert.ok(c.antworten[0]!.includes('Level 10'));
});

test('levelup nennt den umbenannten Perk-Befehl (Overlay-Hinweis)', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.cfg.befehle.perk = 'faehigkeit';
  c.chat('Anna', 'hi');
  c.store.aendern(c.id('Anna'), (m) => { m.xp = xpFuerLevel(5) - 1; });
  c.vor(61_000);
  c.leeren();
  c.chat('Anna', 'level?');
  const up = c.von('levelup');
  assert.equal(up.length, 1);
  assert.equal(up[0]!.payload.perkBefehl, '!faehigkeit');
});

test('Hut: gesperrt → „Level 25", freigeschaltet → Zustand', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.chat('Anna', 'hi');
  c.store.aendern(c.id('Anna'), (m) => { m.xp = xpFuerLevel(3); });
  c.vor(6_000);
  c.leeren();
  c.chat('Anna', '!hut krone');
  assert.ok(c.antworten[0]!.includes('Level 25'));
  c.vor(6_000);
  c.chat('Anna', '!hut kopftuch');
  assert.equal(c.store.holen(c.id('Anna'))!.hut, 'kopftuch');
  assert.equal(c.states.at(-1)!.figuren.find((f) => f.id === c.id('Anna'))!.hut, 'kopftuch');
  c.vor(6_000);
  c.chat('Anna', '!farbe');
  assert.ok(c.antworten.at(-1)!.includes('blau'));
  c.vor(6_000);
  c.chat('Anna', '!stats');
  assert.ok(c.antworten.at(-1)!.startsWith('🦎 @Anna: Level 3 (Leichtmatrose)'));
});

test('Boss: Start in der Pause, Treffer per Chat, Ende nach 90 s mit XP', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.chat('Anna', 'hi');
  c.vor(61_000);
  c.leeren();
  assert.deepEqual(c.svc.bossStarten('app'), { ok: true });
  const start = c.von('boss')[0]!.payload.ereignisse as BossEreignis[];
  assert.equal(start[0]!.art, 'start');
  assert.ok(c.svc.zustand().boss);
  c.chat('Anna', 'haut ihn!');
  const treffer = c.von('boss').flatMap((e) => e.payload.ereignisse as BossEreignis[]);
  assert.ok(treffer.some((e) => e.art === 'treffer'));
  assert.deepEqual(c.svc.zustand().boss!.teilnehmerInfo.map((f) => f.name), ['Anna']);
  const xpVorher = c.store.holen(c.id('Anna'))!.xp;
  c.lauf(REGELN.boss.dauerMs);
  const alle = c.von('boss').flatMap((e) => e.payload.ereignisse as BossEreignis[]);
  assert.ok(alle.some((e) => e.art === 'ende'));
  assert.equal(c.store.holen(c.id('Anna'))!.xp, xpVorher + REGELN.xp.bossNiederlage);
  assert.equal(c.svc.zustand().boss, null);
  assert.ok(c.antworten.some((a) => a.includes('Landratten')));
});

test('Boss: in Fortnite-Szene nicht startbar; !boss nur fuer Mods', (t) => {
  const c = aufbau(t, { szene: '🎮 Fortnite' });
  assert.equal(c.svc.bossStarten('app').ok, false);
  c.svc.szeneGewechselt('👋 Ende');
  c.chat('Anna', '!boss');
  assert.equal(c.von('boss').length, 0);
  assert.equal(c.antworten.length, 0);
  c.chat('dotexe_97', '!boss', {}, { isBroadcaster: true, isMod: true });
  assert.equal(c.von('boss').length, 1);
});

test('Boss wartet auf laufendes Duell und startet danach automatisch', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.chat('Bert', 'hi');
  c.chat('Anna', '!kampf @Bert');
  c.chat('Bert', '!ja');
  assert.deepEqual(c.svc.bossStarten('app'), { ok: false, grund: 'kampf-laeuft' });
  c.lauf(80_000);
  assert.equal(c.von('kampf-ende').length, 1);
  assert.ok(c.von('boss').length >= 1);
});

test('spielSieg gibt +25 XP nur fuer bekannte Figuren', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.chat('Anna', 'hi');
  c.svc.spielSieg(c.id('Anna'));
  assert.equal(c.store.holen(c.id('Anna'))!.xp, REGELN.xp.chat + REGELN.xp.spielSieg);
  c.svc.spielSieg('unbekannt');
  assert.equal(c.store.holen('unbekannt'), undefined);
});

test('Dabei-XP alle 5 Min und Deck verlassen nach 15 Min', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.chat('Anna', 'hi');
  c.lauf(REGELN.xp.dabeiTaktMs);
  assert.equal(c.store.holen(c.id('Anna'))!.xp, REGELN.xp.chat + REGELN.xp.dabei);
  c.lauf(REGELN.chat.deckVerlassenMs);
  assert.equal(c.von('weg').length, 1);
  assert.equal(c.svc.zustand().figuren.length, 0);
  // Takt bei 5 und 10 Min (Fenster inklusive), bei 15 Min nicht mehr.
  assert.equal(c.store.holen(c.id('Anna'))!.xp, REGELN.xp.chat + 2 * REGELN.xp.dabei);
});

test('Antwort-Drossel: 3 Ablehnungen in 1 s → nur 1 Antwort', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.chat('Anna', 'hi');
  c.chat('Bert', 'hi');
  c.chat('Cora', 'hi');
  c.leeren();
  c.chat('Anna', '!kampf @Anna');
  c.vor(300);
  c.chat('Bert', '!kampf @Bert');
  c.vor(300);
  c.chat('Cora', '!kampf @Niemand');
  assert.equal(c.antworten.length, 1);
});

test('gleiche Ablehnung je Person nur 1x pro Minute', (t) => {
  const c = aufbau(t, { szene: '🎮 Fortnite' });
  c.chat('Anna', '!kampf @x');
  c.vor(10_000);
  c.chat('Anna', '!kampf @x');
  assert.equal(c.antworten.length, 1);
  c.vor(61_000);
  c.chat('Anna', '!kampf @x');
  assert.equal(c.antworten.length, 2);
});

test('testCrew: 5 Fake-Figuren, Beispiel-Chat und Testduell, ohne crew.json', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.leeren();
  assert.deepEqual(c.svc.testCrew(), { ok: true });
  assert.deepEqual(c.svc.testCrew(), { ok: false, grund: 'test-laeuft' }, 'zweiter Klick: läuft schon');
  assert.equal(c.svc.zustand().figuren.filter((f) => f.id.startsWith('test:')).length, 5);
  c.lauf(25_000);
  assert.ok(c.von('sag').length >= 5);
  assert.equal(c.von('kampf').length, 1);
  c.lauf(60_000);
  assert.ok(c.von('levelup').some((e) => e.payload.id === 'test:2' && e.payload.perkAngebot), 'Häutung im Testduell');
  assert.equal(c.store.alle().length, 0);
  assert.equal(c.antworten.length, 0, 'Test-Crew schreibt nicht in den echten Chat');
});

test('testCrew in Fortnite-Szene tut nichts', (t) => {
  const c = aufbau(t, { szene: '🎮 Fortnite' });
  assert.deepEqual(c.svc.testCrew(), { ok: false, grund: 'nicht-aktiv' });
  assert.equal(c.svc.zustand().figuren.length, 0);
  c.cfg.enabled = false;
  assert.deepEqual(c.svc.testCrew(), { ok: false, grund: 'aus' });
});

test('crewAbgeschirmt: ein Fehler in der Crew stoppt den Aufrufer nicht', () => {
  const reihenfolge: string[] = [];
  crewAbgeschirmt('Chat', () => { throw new Error('kaputt'); });
  reihenfolge.push('befehl');
  crewAbgeschirmt('Chat', () => { reihenfolge.push('crew'); });
  assert.deepEqual(reihenfolge, ['befehl', 'crew']);
});

test('Nachtext hinter dem Namen: !kampf @Bert komm her, !hut kopftuch bitte', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.chat('Bert', 'hi');
  c.chat('Anna', 'hi');
  c.store.aendern(c.id('Anna'), (m) => { m.xp = xpFuerLevel(3); });
  c.leeren();
  c.chat('Anna', '!kampf @Bert, komm her!');
  assert.equal(c.von('herausforderung').length, 1);
  assert.equal(c.von('herausforderung')[0]!.payload.b, c.id('Bert'));
  c.vor(6_000);
  c.chat('Anna', '!hut kopftuch bitte');
  assert.equal(c.store.holen(c.id('Anna'))!.hut, 'kopftuch');
});

test('@-Erwähnung per Twitch-Login (Autovervollständigung) trifft die Figur', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.chat('Bärbel', 'hi', {}, { userId: 'baerbel_42' });
  assert.equal(c.store.holen(c.id('Bärbel'))!.login, 'baerbel_42');
  c.chat('Anna', '@BAERBEL_42 na du');
  assert.equal(c.von('sag').at(-1)!.payload.an, c.id('Bärbel'));
  c.chat('Anna', '!kampf @baerbel_42');
  assert.equal(c.von('herausforderung').length, 1);
});

test('Alex auch per Login abgelehnt', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.chat('DotExe', 'hi', {}, { isBroadcaster: true, isMod: true, userId: 'dotexe_97' });
  c.chat('Anna', '!kampf @dotexe_97');
  assert.equal(c.von('herausforderung').length, 0);
  assert.ok(c.antworten.at(-1)!.includes('Boss'));
});

test('Farben mit deutschen Namen, Eingabe „grün" und „gruen"', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.chat('Anna', 'hi');
  c.leeren();
  c.chat('Anna', '!farbe');
  assert.ok(c.antworten[0]!.includes('grün'));
  assert.ok(!c.antworten[0]!.includes('gruen'));
  c.chat('Anna', '!farbe grün');
  assert.equal(c.store.holen(c.id('Anna'))!.farbe, 'gruen');
  c.chat('Anna', '!farbe rosa');
  c.chat('Anna', '!farbe gruen');
  assert.equal(c.store.holen(c.id('Anna'))!.farbe, 'gruen');
  c.vor(6_000);
  c.chat('Anna', '!farbe gold');
  assert.ok(c.antworten.at(-1)!.includes('Gold gibt'));
});

test('wichtige Antworten im selben Tick (Perk-Angebot + Anfrage) kommen beide, 5 s versetzt', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  for (const n of ['Anna', 'Bert', 'Cora', 'Dora']) c.chat(n, 'hi');
  // Bert steigt durch jede Duell-XP auf Level 5 → Perk-Angebot genau beim Kampfende.
  c.store.aendern(c.id('Bert'), (m) => { m.xp = xpFuerLevel(5) - 1; });
  c.chat('Anna', '!kampf @Bert');
  c.vor(1_000);
  c.chat('Bert', '!ja');
  c.vor(6_000);
  c.chat('Cora', '!kampf @Dora');
  assert.ok(c.antworten.at(-1)!.includes('Platz 1'));
  c.leeren();
  c.antwortZeiten.length = 0;
  c.lauf(60_000);
  const perk = c.antworten.findIndex((a) => a.includes('Wähle deinen Perk'));
  const anfrage = c.antworten.findIndex((a) => a.includes('@Dora, @Cora fordert dich heraus'));
  assert.ok(perk >= 0, 'Perk-Angebot angekommen');
  assert.ok(anfrage > perk, 'Anfrage danach angekommen');
  assert.ok(c.antwortZeiten[anfrage]! - c.antwortZeiten[perk]! >= REGELN.chat.botAbstandMs);
});

test('Antwort-Schlange: höchstens 3 wichtige warten, älteste fallen raus, Takt 5 s', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  const namen = ['Anna', 'Bert', 'Cora', 'Dora', 'Emil'];
  for (const n of namen) {
    c.chat(n, 'hi');
    c.store.aendern(c.id(n), (m) => { m.xp = xpFuerLevel(5) - 1; });
  }
  c.vor(6_000);
  c.leeren();
  // 5 Perk-Angebote im selben Augenblick → 1 sofort, 3 warten, das älteste Wartende fällt raus.
  for (const n of namen) c.svc.spielSieg(c.id(n));
  c.lauf(30_000);
  assert.equal(c.antworten.length, 4);
  assert.ok(c.antworten[0]!.includes('@Anna'));
  assert.ok(!c.antworten.some((a) => a.includes('@Bert')), 'ältestes Wartendes verworfen');
  for (let i = 1; i < c.antwortZeiten.length; i++) {
    assert.ok(c.antwortZeiten[i]! - c.antwortZeiten[i - 1]! >= REGELN.chat.botAbstandMs);
  }
});

test('liste: alle gespeicherten Figuren mit Level, XP, Siegen — ohne Test-Crew', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.chat('Anna', 'hi');
  c.svc.testCrew();
  const l = c.svc.liste();
  assert.equal(l.length, 1);
  assert.equal(l[0]!.id, c.id('Anna'));
  assert.equal(l[0]!.name, 'Anna');
  assert.equal(l[0]!.level, 1);
  assert.equal(l[0]!.xp, REGELN.xp.chat);
  assert.equal(l[0]!.siege, 0);
});

test('loeschen: Figur verschwindet aus Speicher und Deck; im laufenden Kampf abgelehnt', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.chat('Anna', 'hi');
  c.chat('Bert', 'hi');
  c.chat('Cleo', 'hi');
  c.leeren();
  assert.equal(c.svc.loeschen(c.id('Cleo')), true);
  assert.equal(c.store.holen(c.id('Cleo')), undefined);
  assert.ok(c.von('weg').some((e) => e.payload.id === c.id('Cleo')));
  assert.ok(!c.svc.zustand().figuren.some((f) => f.id === c.id('Cleo')));
  assert.equal(c.svc.loeschen('gibt-es-nicht'), false);

  c.chat('Anna', '!kampf @bert');
  c.chat('Bert', '!ja');
  assert.ok(c.svc.zustand().kampf);
  assert.equal(c.svc.loeschen(c.id('Bert')), false, 'mitten im Duell nicht löschbar');
  assert.ok(c.store.holen(c.id('Bert')));
});

test('xp-Event: xp + xpBisNaechstes ergibt den Bedarf des Levels (Widget-Leiste rechnet xp/(xp+bis))', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.chat('Anna', 'hi');
  c.store.aendern(c.id('Anna'), (m) => { m.xp = xpFuerLevel(4) + 17; });
  c.vor(61_000);
  c.leeren();
  c.chat('Anna', 'noch da');
  const xp = c.von('xp');
  assert.equal(xp.length, 1);
  const p = xp[0]!.payload;
  assert.equal(p.xp, 17 + REGELN.xp.chat);
  assert.equal(p.xp + p.xpBisNaechstes, xpFuerNaechstes(4));
});

test('Kampf-Takt: SCHRITT_MS/NACHLAUF_MS im Service = Konstanten im Widget', () => {
  assert.equal(SCHRITT_MS, WIDGET_SCHRITT_MS);
  assert.equal(NACHLAUF_MS, WIDGET_NACHLAUF_MS);
});

test('Szenenwechsel ins Spiel bricht den Boss still ab: keine Treffer, kein Chat-Text, Trost-XP, boss null', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.chat('Anna', 'hi');
  c.chat('Bert', 'hi');
  c.vor(61_000);
  assert.deepEqual(c.svc.bossStarten('app'), { ok: true });
  c.chat('Anna', 'hau drauf');
  c.chat('Bert', 'ich auch');
  assert.equal(c.svc.zustand().boss!.teilnehmer.length, 2);
  const xpVorher = { a: c.store.holen(c.id('Anna'))!.xp, b: c.store.holen(c.id('Bert'))!.xp };
  c.leeren();
  c.svc.szeneGewechselt('🎮 Fortnite');
  assert.equal(c.svc.zustand().boss, null);
  assert.equal(c.states.at(-1)!.boss, null, 'Overlay bekommt den Stand ohne Boss');
  assert.equal(c.states.at(-1)!.aktiv, false);
  assert.equal(c.store.holen(c.id('Anna'))!.xp, xpVorher.a + REGELN.xp.bossNiederlage);
  assert.equal(c.store.holen(c.id('Bert'))!.xp, xpVorher.b + REGELN.xp.bossNiederlage);
  c.vor(61_000);
  c.chat('Anna', 'noch ein Schlag');
  c.lauf(REGELN.boss.dauerMs + 6_000);
  const bossEv = c.von('boss').flatMap((e) => e.payload.ereignisse as BossEreignis[]);
  assert.equal(bossEv.filter((e) => e.art === 'treffer' || e.art === 'ende').length, 0, 'keine Treffer, kein Ende mehr');
  assert.equal(c.antworten.length, 0, 'keine Boss-Zusammenfassung im Chat');
});

test('Szenenwechsel ins Spiel: offene Anfrage still verworfen (Marker weg), Schlange geleert, laufendes Duell endet', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  for (const n of ['Anna', 'Bert', 'Cora', 'Dora', 'Emil']) c.chat(n, 'hi');
  c.chat('Anna', '!kampf @Bert');
  c.chat('Bert', '!ja');
  assert.ok(c.svc.zustand().kampf);
  c.vor(6_000);
  c.chat('Cora', '!kampf @Dora');
  c.leeren();
  c.svc.szeneGewechselt('🎮 Fortnite');
  assert.ok(c.svc.zustand().kampf, 'laufendes Duell darf zu Ende laufen');
  c.lauf(80_000);
  assert.equal(c.von('kampf-ende').length, 1);
  assert.equal(c.von('herausforderung').length, 0, 'Schlange startet nichts im Spiel');
  c.svc.szeneGewechselt('☕ Pause');
  c.lauf(6_000);
  assert.equal(c.von('herausforderung').length, 0, 'Schlange ist verworfen, nicht nur pausiert');

  // Offene Anfrage beim Wechsel: still weg, Overlay bekommt das Ende.
  c.vor(130_000);
  c.chat('Cora', '!kampf @Emil');
  assert.equal(c.von('herausforderung').length, 1);
  c.leeren();
  c.svc.szeneGewechselt('🎮 Fortnite');
  assert.deepEqual(c.von('herausforderung-ende').map((e) => e.payload), [{ a: c.id('Cora'), b: c.id('Emil') }]);
  c.lauf(REGELN.duell.annehmenMs + 1_000);
  assert.equal(c.antworten.length, 0, 'kein „verfallen"-Text');
  c.svc.szeneGewechselt('☕ Pause');
  c.vor(6_000);
  c.chat('Emil', '!ja');
  assert.equal(c.von('kampf').length, 0);
});

test('herausforderung-ende nach !nein und nach Ablauf', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.chat('Anna', 'hi');
  c.chat('Bert', 'hi');
  c.chat('Anna', '!kampf @Bert');
  c.leeren();
  c.chat('Bert', '!nein');
  assert.deepEqual(c.von('herausforderung-ende').map((e) => e.payload), [{ a: c.id('Anna'), b: c.id('Bert') }]);
  c.vor(6_000);
  c.chat('Anna', '!kampf @Bert');
  c.leeren();
  c.lauf(REGELN.duell.annehmenMs + 500);
  assert.deepEqual(c.von('herausforderung-ende').map((e) => e.payload), [{ a: c.id('Anna'), b: c.id('Bert') }]);
});

test('Sticker-Index rückt mit, wenn führende Leerzeichen abgeschnitten werden', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.leeren();
  // "   hi Kappa": Kappa beginnt im Original bei 6, nach dem Kürzen bei 3.
  c.chat('Anna', '   hi Kappa', { sticker: [{ id: 'twitch-25', bild: 'https://x/k.png', index: 6, animiert: false }] });
  const sag = c.von('sag');
  assert.equal(sag.length, 1);
  assert.equal(sag[0]!.payload.text, 'hi Kappa');
  assert.deepEqual(sag[0]!.payload.sticker, [{ bild: 'https://x/k.png', index: 3 }]);
});

test('!hut/!farbe mit unverändertem Wert schickt keinen neuen Stand', (t) => {
  const c = aufbau(t, { szene: '☕ Pause' });
  c.chat('Anna', 'hi');
  c.store.aendern(c.id('Anna'), (m) => { m.xp = xpFuerLevel(3); m.farbe = 'gruen'; });
  c.leeren();
  c.chat('Anna', '!hut kopftuch');
  assert.equal(c.states.length, 1);
  c.chat('Anna', '!hut kopftuch');
  c.chat('Anna', '!farbe grün');
  assert.equal(c.states.length, 1, 'gleicher Wert: kein Broadcast');
  c.chat('Anna', '!farbe blau');
  assert.equal(c.states.length, 2);
});

test('Wächter: keine Antwort enthält ein verbotenes Wort (eigenes Szenario + alle Tests davor)', (t) => {
  const c = aufbau(t, { szene: '🎮 Fortnite' });
  const schritt = (nick: string, text: string) => { c.chat(nick, text); c.lauf(6_000); };
  schritt('Anna', '!kampf @Bert');
  c.svc.szeneGewechselt('☕ Pause');
  for (const n of ['Bert', 'Cora', 'Dora']) c.chat(n, 'hi');
  c.chat('dotexe_97', 'hi', {}, { isBroadcaster: true, isMod: true });
  c.lauf(6_000);
  for (const text of ['!kampf', '!kampf @Anna', '!kampf @Niemand', '!kampf @dotexe_97', '!ja', '!nein',
    '!hut', '!farbe', '!hut krone', '!farbe gold', '!hut zylinder', '!stats', '!perk']) schritt('Anna', text);
  schritt('Anna', '!kampf @Bert');
  schritt('Cora', '!kampf @Dora');
  schritt('Bert', '!nein');
  c.lauf(REGELN.duell.annehmenMs + 1_000);
  // Boss besiegen: alle 3 s ein Angriff.
  assert.deepEqual(c.svc.bossStarten('app'), { ok: true });
  for (let i = 0; i < 40 && c.svc.zustand().boss; i++) { c.chat('Cora', 'hau drauf'); c.lauf(3_000); }
  c.lauf(6_000);
  // Boss lacht.
  c.svc.bossStarten('app');
  c.lauf(REGELN.boss.dauerMs + 6_000);
  c.store.aendern(c.id('Anna'), (m) => { m.xp = xpFuerLevel(5) - 1; });
  c.vor(61_000);
  schritt('Anna', 'level!');
  schritt('Anna', '!perk 1');

  assert.ok(c.antworten.some((a) => a.includes('besiegt')), 'Boss-Sieg-Text geprüft');
  assert.ok(c.antworten.some((a) => a.includes('Landratten')), 'Boss-lacht-Text geprüft');
  assert.ok(c.antworten.length >= 20, `Wächter hat genug zu prüfen (${c.antworten.length})`);
  for (const a of [...c.antworten, ...alleAntworten]) {
    const klein = a.toLowerCase();
    for (const w of VERBOTENE_WOERTER) {
      const treffer = w === 'los'
        ? /(^|[^\p{L}])los([^\p{L}]|$)/u.test(klein)
        : klein.includes(w);
      assert.equal(treffer, false, `„${a}" enthält „${w}"`);
    }
  }
});
