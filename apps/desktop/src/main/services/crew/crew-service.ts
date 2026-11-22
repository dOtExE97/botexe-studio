// Crew-Eidechsen: Ablauf-Steuerung. Nimmt Twitch-Chat, OBS-Szene und Zeit-Ticks entgegen,
// treibt Speicher, Duell und Boss und schickt Overlay-Nachrichten + Chat-Antworten.
// Keine eigenen Timer: alles läuft über `now()` + `tick()` (studio.ts tickt alle 250 ms).
// Alle Balance-Zahlen kommen aus crew-regeln.ts.
import type { StudioEvent, StudioSticker, StudioUser } from '@botexe/trigger-engine';
import { log } from '../../core/logger';
import { istPlatzhalterNutzer } from '../points-store';
import { befehlLesen, type CrewBefehl } from './crew-befehle';
import { berechneDuell, type DuellErgebnis } from './crew-kampf';
import { CrewBoss, type BossEreignis } from './crew-boss';
import type { CrewStore, Matrose } from './crew-store';
import {
  REGELN, CHAT_BOTS, PERKS, FREISCHALTUNG, levelAusXp, titel, freigeschaltet, xpFuerNaechstes,
  type Farbe, type Hut, type PerkId,
} from './crew-regeln';
import { STANDARD_SZENEN_WOERTER } from '../../../shared/crew-texte';

export interface CrewConfig {
  enabled: boolean;
  befehle: {
    crew: string; farbe: string; hut: string; kampf: string; ja: string;
    nein: string; perk: string; stats: string; boss: string;
  };
  szenenWoerter: string[];
}

export const DEFAULT_CREW_CONFIG: CrewConfig = {
  enabled: true,
  befehle: {
    crew: 'crew', farbe: 'farbe', hut: 'hut', kampf: 'kampf', ja: 'ja',
    nein: 'nein', perk: 'perk', stats: 'stats', boss: 'boss',
  },
  szenenWoerter: [...STANDARD_SZENEN_WOERTER],
};

export type CrewEventArt =
  | 'sag' | 'emote' | 'herausforderung' | 'herausforderung-ende' | 'kampf' | 'kampf-ende' | 'xp' | 'levelup'
  | 'boss' | 'weg';

export interface FigurInfo { id: string; name: string; level: number; titel: string; farbe: Farbe; hut: Hut }

export interface CrewZustand {
  aktiv: boolean;
  figuren: FigurInfo[];
  boss: (NonNullable<ReturnType<CrewBoss['zustand']>> & { teilnehmerInfo: FigurInfo[] }) | null;
  kampf: { a: string; b: string } | null;
}

export type CrewBroadcast = (
  msg:
    | { kind: 'game-state'; gameKind: 'crew'; state: CrewZustand }
    | { kind: 'game-event'; gameKind: 'crew'; event: CrewEventArt; payload: unknown },
) => void;

export interface CrewServiceDeps {
  store: CrewStore;
  broadcast: CrewBroadcast;
  antworten: (text: string) => void;
  getConfig: () => CrewConfig;
  now?: () => number;
  zufall?: () => number;
}

/** Log-Bereich aller Crew-Zeilen — auch studio.ts nutzt ihn. */
export const CREW_LOG_SCOPE = 'Crew';
const SCOPE = CREW_LOG_SCOPE;

/** Crew-Aufruf aus einer fremden Kette (Chat, Spiel-Sieg): ein Fehler in der Crew
 *  wird geloggt und geschluckt, damit Giveaway, Befehle, TTS & Co. weiterlaufen. */
export function crewAbgeschirmt(wo: string, f: () => void): void {
  try {
    f();
  } catch (err) {
    log.gedrosselt(`crew:${wo.toLowerCase()}-fehler`, 60_000, 'error', SCOPE,
      `Fehler in den Crew-Eidechsen (${wo}) — der Rest läuft weiter`, (err as Error).stack ?? String(err));
  }
}
/** Abspielzeit je Kampfschritt im Overlay + Nachlauf (Animations-Takt, keine Balance).
 *  Das Widget (crew-eidechsen.js) hat dieselben Werte — ein Test prüft die Gleichheit. */
export const SCHRITT_MS = 1100;
export const NACHLAUF_MS = 3000;
const TEST_PREFIX = 'test:';
const PAUSE_TEXT = "⚓ Kämpfe gibt's in der Pause!";
const graphemes = new Intl.Segmenter('de', { granularity: 'grapheme' });
const istEmoji = (g: string) => /\p{Extended_Pictographic}/u.test(g);

const istTest = (id: string) => id.startsWith(TEST_PREFIX);
const anzeige = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Sichtbare Farbnamen; eingegeben werden darf beides („grün" wie „gruen"). */
const FARBE_NAME: Record<Farbe, string> = { gruen: 'grün', blau: 'blau', gold: 'gold', rosa: 'rosa', lila: 'lila' };
/** Erstes Wort eines Arguments, ohne @ vorn und Satzzeichen hinten. */
const erstesWort = (arg: string) => (arg.trim().split(/\s+/)[0] ?? '').replace(/^@/, '').replace(/[,.!?:;]+$/u, '');
const normal = (s: string) =>
  s.trim().toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
/** Gesamt-XP, mit denen man genau `level` erreicht. */
const xpBisLevel = (level: number) => {
  let s = 0;
  for (let l = 1; l < level; l++) s += xpFuerNaechstes(l);
  return s;
};

interface Paarung { a: string; b: string }

export class CrewService {
  private readonly store: CrewStore;
  private readonly now: () => number;
  private readonly zufall: () => number;
  private readonly boss: CrewBoss;
  private aktiv = true;
  /** An Deck: ID → Zeitpunkt der letzten Nachricht. */
  private deck = new Map<string, number>();
  private xpZuletzt = new Map<string, number>();
  private abklingBis = new Map<string, number>();
  private ablehnungZuletzt = new Map<string, number>();
  private letzteAntwortUm = Number.NEGATIVE_INFINITY;
  private naechsteDabeiUm: number;
  private offen: (Paarung & { bisUm: number }) | null = null;
  private kampf: (Paarung & { ergebnis: DuellErgebnis; endeUm: number }) | null = null;
  private schlange: Paarung[] = [];
  private bossVorgemerkt = false;
  private alex: { id?: string; namen: string[] } = { namen: [] };
  /** Wichtige Antworten, die auf die 5-s-Lücke warten (FIFO, gesendet aus tick()). */
  private wichtige: string[] = [];
  /** Test-Crew: nur im Speicher, nie in crew.json. */
  private testMatrosen = new Map<string, Matrose>();
  private testSkript: { um: number; f: () => void }[] = [];

  constructor(private readonly deps: CrewServiceDeps) {
    this.store = deps.store;
    this.now = deps.now ?? Date.now;
    this.zufall = deps.zufall ?? Math.random;
    this.boss = new CrewBoss(this.now, this.zufall);
    this.naechsteDabeiUm = this.now() + REGELN.xp.dabeiTaktMs;
    log.einmal('crew:obs-unbekannt', 'info', SCOPE, 'OBS-Szene (noch) unbekannt – Crew-Eidechsen gelten als aktiv');
  }

  private get cfg(): CrewConfig { return this.deps.getConfig(); }

  // ── Eingänge ────────────────────────────────────────────────────────────

  handleChat(e: StudioEvent): void {
    if (!this.cfg.enabled) return;
    if (e.type !== 'chat' || e.plattform !== 'twitch' || e.synthetic || !e.user) return;
    const u = e.user;
    if (!u.id || istPlatzhalterNutzer(u.id)) return;
    if ([u.userId, u.nickname].some((n) => n && CHAT_BOTS.includes(n.toLowerCase()))) {
      log.gedrosselt('crew:bot', 60_000, 'info', SCOPE, 'Chat-Bot ignoriert (keine Figur)');
      return;
    }
    const roh = e.text ?? '';
    const text = roh.trim();
    // Sticker-Positionen beziehen sich auf den Originaltext: um die vorn abgeschnittenen Zeichen verschieben.
    const vorn = roh.length - roh.trimStart().length;
    const sticker = vorn ? (e.sticker ?? []).map((s) => ({ ...s, index: Math.max(0, s.index - vorn) })) : (e.sticker ?? []);
    const befehl = befehlLesen(text, this.cfg.befehle);
    if (u.isBroadcaster) {
      this.alex = { id: u.id, namen: [u.nickname, u.userId].filter((n): n is string => !!n).map((n) => n.toLowerCase()) };
      if (befehl?.befehl === 'boss') this.bossBefehl(u);
      return;
    }
    if (!text && sticker.length === 0) {
      log.gedrosselt('crew:leer', 60_000, 'info', SCOPE, 'Leere Chat-Nachricht ohne Sticker verworfen');
      return;
    }
    const jetzt = this.now();
    const { m } = this.store.holenOderAnlegen(u.id, u.nickname, this.zufall);
    this.store.aendern(m.id, (x) => {
      x.zuletztGesehen = jetzt;
      if (u.userId && x.login !== u.userId) x.login = u.userId;
    });
    const warDa = this.deck.has(m.id);
    this.deck.set(m.id, jetzt);
    if (!warDa) this.sendeZustand();
    if (jetzt - (this.xpZuletzt.get(m.id) ?? Number.NEGATIVE_INFINITY) >= REGELN.xp.chatSperreMs) {
      this.xpZuletzt.set(m.id, jetzt);
      this.xpGeben(m.id, REGELN.xp.chat);
    }
    if (this.aktiv && this.boss.laeuft()) this.bossAngriff(m);
    if (befehl) return this.befehl(befehl.befehl, befehl.arg, m, u);
    if (text.startsWith('!')) return; // fremder Befehl: keine Blase
    if (this.aktiv) this.blase(m.id, text, sticker);
  }

  szeneGewechselt(name: string | null): void {
    let aktiv: boolean;
    if (name === null) {
      aktiv = true;
      log.einmal('crew:obs-unbekannt', 'info', SCOPE, 'OBS-Szene (noch) unbekannt – Crew-Eidechsen gelten als aktiv');
    } else {
      const n = name.toLowerCase();
      aktiv = this.cfg.szenenWoerter.some((w) => w.trim() !== '' && n.includes(w.trim().toLowerCase()));
    }
    if (aktiv === this.aktiv) return;
    this.aktiv = aktiv;
    log.info(SCOPE, `Crew ${aktiv ? 'aktiv' : 'pausiert'} (Szene: ${name ?? 'unbekannt'})`);
    if (!aktiv) this.pausieren();
    this.sendeZustand();
  }

  /** Wechsel ins Spiel: Boss still abbrechen (Trost-XP, kein Chat-Text), offene Anfrage und
   *  Schlange still verwerfen. Ein laufendes Duell darf zu Ende spielen. */
  private pausieren(): void {
    const bz = this.boss.zustand();
    if (bz) {
      this.boss.abbrechen();
      for (const id of bz.teilnehmer) this.xpGeben(id, REGELN.xp.bossNiederlage);
      log.info(SCOPE, `Boss-Kampf abgebrochen – Szene nicht mehr aktiv (${bz.teilnehmer.length} Teilnehmer bekommen Trost-XP)`);
    }
    if (this.offen) {
      const { a, b } = this.offen;
      this.offen = null;
      log.info(SCOPE, `Kampf-Anfrage ${this.name(a)} → ${this.name(b)} verworfen – Szene nicht mehr aktiv`);
      this.event('herausforderung-ende', { a, b });
    }
    if (this.schlange.length) {
      log.info(SCOPE, `${this.schlange.length} Anfrage(n) aus der Kampf-Schlange verworfen – Szene nicht mehr aktiv`);
      this.schlange = [];
    }
  }

  spielSieg(userId: string): void {
    if (!this.cfg.enabled) return;
    if (!this.matrose(userId)) {
      log.gedrosselt('crew:spielsieg-unbekannt', 60_000, 'info', SCOPE, 'Spiel-Sieg ohne Crew-Figur – keine XP');
      return;
    }
    this.xpGeben(userId, REGELN.xp.spielSieg);
  }

  bossStarten(quelle: 'chat' | 'app' | 'api'): { ok: boolean; grund?: string } {
    if (!this.cfg.enabled) return { ok: false, grund: 'aus' };
    if (!this.aktiv) {
      log.gedrosselt('crew:boss-nicht-aktiv', 30_000, 'info', SCOPE, `Boss-Start (${quelle}) abgelehnt – nur in Start/Pause/Ende`);
      return { ok: false, grund: 'nicht-aktiv' };
    }
    if (this.boss.laeuft()) {
      log.gedrosselt('crew:boss-laeuft', 30_000, 'info', SCOPE, `Boss-Start (${quelle}) ignoriert – Boss läuft schon`);
      return { ok: false, grund: 'boss-laeuft' };
    }
    if (this.offen || this.kampf) {
      this.bossVorgemerkt = true;
      log.info(SCOPE, `Boss-Start (${quelle}) vorgemerkt – erst endet das laufende Duell`);
      return { ok: false, grund: 'kampf-laeuft' };
    }
    log.info(SCOPE, `Boss-Kampf gestartet (${quelle})`);
    this.bossBeginnen();
    return { ok: true };
  }

  testCrew(): { ok: boolean; grund?: string } {
    if (!this.cfg.enabled) {
      log.gedrosselt('crew:test-aus', 30_000, 'info', SCOPE, 'Test-Crew abgelehnt – Crew-Eidechsen sind aus');
      return { ok: false, grund: 'aus' };
    }
    if (!this.aktiv) {
      log.gedrosselt('crew:test-nicht-aktiv', 30_000, 'info', SCOPE, 'Test-Crew nur in Start/Pause/Ende-Szene – nichts gestartet');
      return { ok: false, grund: 'nicht-aktiv' };
    }
    if (this.testSkript.length) {
      log.gedrosselt('crew:test-laeuft', 30_000, 'info', SCOPE, 'Test-Crew läuft schon');
      return { ok: false, grund: 'test-laeuft' };
    }
    const t0 = this.now();
    const vorlagen: [string, Farbe, Hut, number, PerkId[]][] = [
      ['Rocco', 'gruen', 'dreispitz', 13, ['peitsche', 'panzer']],
      // Knapp vor Level 5: das Testduell zeigt eine Häutung samt Perk-Angebot.
      ['Smaragd', 'blau', 'kopftuch', 4, []],
      ['Kiki', 'lila', 'krone', 26, ['tarnung', 'zunge', 'sonnenbad']],
      ['Bolle', 'gold', 'augenklappe', 11, ['panzer']],
      ['Nemo', 'rosa', 'kopftuch', 4, []],
    ];
    vorlagen.forEach(([nickname, farbe, hut, level, perks], i) => {
      const id = `${TEST_PREFIX}${i + 1}`;
      this.testMatrosen.set(id, {
        id, nickname, farbe, hut, perks: [...perks],
        xp: nickname === 'Smaragd' ? xpBisLevel(level + 1) - 1 : xpBisLevel(level),
        siege: 0, niederlagen: 0, bossSiege: 0, abzeichen: [], zuletztGesehen: t0,
      });
      this.deck.set(id, t0);
    });
    this.sendeZustand();
    const sag = (ms: number, nr: number, text: string) =>
      this.testSkript.push({ um: t0 + ms, f: () => this.testNachricht(`${TEST_PREFIX}${nr}`, text) });
    sag(500, 1, 'Ahoi Crew! 🏴‍☠️');
    sag(2_000, 2, 'Moin moin');
    sag(3_500, 3, 'WER HAT DEN KÄSE GEKLAUT');
    sag(5_000, 4, 'Ist das hier die Pause?');
    sag(6_500, 5, '😂 🔥');
    sag(8_000, 2, '@Rocco du schon wieder');
    this.testSkript.push({ um: t0 + 10_000, f: () => this.testHerausforderung() });
    sag(14_000, 3, 'Hau rein, Rocco!');
    sag(17_000, 4, 'Wie viel XP gibt das?');
    sag(20_000, 5, 'gg');
    this.testSkript.push({ um: t0 + 90_000, f: () => this.testCrewWeg() });
    log.info(SCOPE, 'Test-Crew gestartet (5 Figuren, nur im Speicher)');
    return { ok: true };
  }

  /** Alle gespeicherten Figuren (für die App-Karte), ohne Test-Crew. */
  liste(): Array<FigurInfo & { xp: number; siege: number }> {
    return this.store.alle()
      .map((m) => {
        const f = this.info(m.id);
        return f ? { ...f, xp: m.xp, siege: m.siege } : null;
      })
      .filter((f): f is FigurInfo & { xp: number; siege: number } => f !== null)
      .sort((x, y) => y.xp - x.xp);
  }

  /** Figur endgültig löschen (App-Karte). Nicht, solange sie in Duell, Anfrage,
   *  Warteschlange oder Boss-Kampf steckt — sonst liefe der Ablauf ins Leere. */
  loeschen(id: string): boolean {
    if (!this.store.holen(id)) {
      log.gedrosselt('crew:loeschen-unbekannt', 60_000, 'info', SCOPE, 'Löschen: Figur gibt es nicht (mehr)');
      return false;
    }
    const beteiligt = (p: Paarung | null) => !!p && (p.a === id || p.b === id);
    if (beteiligt(this.offen) || beteiligt(this.kampf) || this.schlange.some(beteiligt)
      || this.boss.zustand()?.teilnehmer.includes(id)) {
      log.gedrosselt('crew:loeschen-im-kampf', 30_000, 'info', SCOPE, `Löschen von ${this.name(id)} abgelehnt – steckt gerade in einem Kampf`);
      return false;
    }
    const name = this.name(id);
    this.store.loeschen(id);
    this.xpZuletzt.delete(id);
    this.abklingBis.delete(id);
    if (this.deck.delete(id)) {
      this.event('weg', { id });
      this.sendeZustand();
    }
    log.info(SCOPE, `Figur ${name} gelöscht`);
    return true;
  }

  zustand(): CrewZustand {
    const figuren = [...this.deck.entries()]
      .sort((x, y) => y[1] - x[1])
      .map(([id]) => this.info(id))
      .filter((f): f is FigurInfo => f !== null);
    const bz = this.boss.zustand();
    return {
      aktiv: this.aktiv,
      figuren,
      boss: bz
        ? { ...bz, teilnehmerInfo: bz.teilnehmer.map((id) => this.info(id)).filter((f): f is FigurInfo => f !== null) }
        : null,
      kampf: this.kampf ? { a: this.kampf.a, b: this.kampf.b } : null,
    };
  }

  tick(): void {
    if (!this.cfg.enabled) return;
    const jetzt = this.now();
    if (this.wichtige.length && jetzt - this.letzteAntwortUm >= REGELN.chat.botAbstandMs) {
      this.senden(this.wichtige.shift() as string);
    }
    while (this.testSkript.length && (this.testSkript[0]?.um ?? Infinity) <= jetzt) this.testSkript.shift()?.f();

    if (jetzt >= this.naechsteDabeiUm) {
      this.naechsteDabeiUm = jetzt + REGELN.xp.dabeiTaktMs;
      for (const [id, zuletzt] of this.deck) {
        if (jetzt - zuletzt <= REGELN.xp.dabeiFensterMs) this.xpGeben(id, REGELN.xp.dabei);
      }
    }

    let weg = false;
    for (const [id, zuletzt] of this.deck) {
      if (jetzt - zuletzt < REGELN.chat.deckVerlassenMs) continue;
      this.deck.delete(id);
      if (istTest(id)) this.testMatrosen.delete(id);
      this.event('weg', { id });
      weg = true;
    }
    if (weg) this.sendeZustand();

    if (this.offen && jetzt >= this.offen.bisUm) {
      const { a, b } = this.offen;
      this.offen = null;
      log.info(SCOPE, `Kampf-Anfrage ${this.name(a)} → ${this.name(b)} verfallen (keine Antwort)`);
      this.event('herausforderung-ende', { a, b });
      this.antworte(`⌛ @${this.name(b)} hat nicht geantwortet – die Kampf-Anfrage ist verfallen.`, [a, b]);
    }
    if (this.kampf && jetzt >= this.kampf.endeUm) this.kampfEnde();
    if (this.boss.laeuft()) {
      const ev = this.boss.tick();
      if (ev.length) this.bossEreignisse(ev);
    }
    this.naechster();
  }

  dispose(): void {
    this.boss.abbrechen();
    this.offen = null;
    this.kampf = null;
    this.schlange = [];
    this.wichtige = [];
    this.bossVorgemerkt = false;
    this.testSkript = [];
    this.testMatrosen.clear();
    this.deck.clear();
  }

  // ── Befehle ─────────────────────────────────────────────────────────────

  private befehl(befehl: CrewBefehl, arg: string, m: Matrose, u: StudioUser): void {
    switch (befehl) {
      case 'crew': return; // an Deck ist sie schon durch die Nachricht
      case 'kampf': return this.aktiv ? this.kampfBefehl(m, arg) : this.ablehnen(m.id, 'pause', PAUSE_TEXT);
      case 'ja': return this.aktiv ? this.jaBefehl(m) : this.ablehnen(m.id, 'pause', PAUSE_TEXT);
      case 'nein': return this.neinBefehl(m);
      case 'boss': return this.bossBefehl(u);
      case 'perk': return this.perkBefehl(m, arg);
      case 'farbe': return this.aussehenBefehl(m, 'farbe', arg);
      case 'hut': return this.aussehenBefehl(m, 'hut', arg);
      case 'stats': return this.statsBefehl(m);
    }
  }

  private bossBefehl(u: StudioUser): void {
    if (!u.isBroadcaster && !u.isMod) {
      log.gedrosselt('crew:boss-kein-mod', 60_000, 'info', SCOPE, `!boss von ${u.nickname} ignoriert – nur Alex/Mods`);
      return;
    }
    const r = this.bossStarten('chat');
    if (r.grund === 'nicht-aktiv') this.ablehnen(u.id, 'pause', PAUSE_TEXT);
    else if (r.grund === 'kampf-laeuft') {
      this.ablehnen(u.id, 'boss-wartet', "⚔️ Erst endet das laufende Duell – dann kommt Käpt'n ExE!");
    }
  }

  private kampfBefehl(m: Matrose, arg: string): void {
    const A = `@${m.nickname}`;
    const name = erstesWort(arg);
    if (!name) return this.ablehnen(m.id, 'kampf-ohne-name', `🤔 ${A}, gegen wen? !${this.cfg.befehle.kampf} @name`);
    if (this.alex.namen.includes(name.toLowerCase())) {
      return this.ablehnen(m.id, 'kampf-alex', `😈 ${A}, Käpt'n ExE kämpft nur im Boss-Kampf!`);
    }
    const b = this.figurNachName(name);
    if (!b) return this.ablehnen(m.id, 'kampf-unbekannt', `🔍 ${A}, @${name} ist gerade nicht an Deck.`);
    if (b.id === m.id) return this.ablehnen(m.id, 'kampf-selbst', `🤨 ${A}, gegen dich selbst geht das nicht!`);
    const abkling = this.abklingText(m.id, b.id);
    if (abkling) return this.ablehnen(m.id, 'kampf-abklingzeit', abkling);
    const beteiligt = this.offen?.a === m.id || this.offen?.b === m.id || this.kampf?.a === m.id
      || this.kampf?.b === m.id || this.schlange.some((p) => p.a === m.id);
    if (beteiligt) return this.ablehnen(m.id, 'kampf-doppelt', `⏳ ${A}, du bist schon in einem Kampf oder in der Schlange.`);
    if (this.slotBelegt()) {
      if (this.schlange.length >= REGELN.duell.schlangeMax) {
        return this.ablehnen(m.id, 'schlange-voll', `🚫 ${A}, Schlange voll – versuch's gleich nochmal!`);
      }
      this.schlange.push({ a: m.id, b: b.id });
      log.info(SCOPE, `${m.nickname} → ${b.nickname} wartet auf Platz ${this.schlange.length} der Kampf-Schlange`);
      this.antworte(`⏳ ${A}, du bist auf Platz ${this.schlange.length} der Kampf-Schlange.`, [m.id]);
      return;
    }
    this.herausfordern(m.id, b.id);
  }

  private jaBefehl(m: Matrose): void {
    if (!this.offen || this.offen.b !== m.id) {
      return this.ablehnen(m.id, 'ja-ohne-anfrage', `🤔 @${m.nickname}, an dich ist keine Kampf-Anfrage offen.`);
    }
    const { a, b } = this.offen;
    this.offen = null;
    this.kampfStarten(a, b);
  }

  private neinBefehl(m: Matrose): void {
    const o = this.offen;
    if (!o || (o.a !== m.id && o.b !== m.id)) {
      return this.ablehnen(m.id, 'nein-ohne-anfrage', `🤔 @${m.nickname}, da ist keine Kampf-Anfrage offen.`);
    }
    this.offen = null;
    log.info(SCOPE, `Kampf-Anfrage ${this.name(o.a)} → ${this.name(o.b)} abgelehnt/zurückgezogen`);
    this.event('herausforderung-ende', { a: o.a, b: o.b });
    this.antworte(o.b === m.id
      ? `🏳️ @${this.name(o.b)} lehnt ab – kein Kampf gegen @${this.name(o.a)}.`
      : `🏳️ @${this.name(o.a)} zieht die Anfrage zurück.`, [o.a, o.b]);
    this.naechster();
  }

  private perkBefehl(m: Matrose, arg: string): void {
    const A = `@${m.nickname}`;
    const level = levelAusXp(m.xp).level;
    if (!m.perkAngebot?.length) {
      const angebot = this.perkAngebotFaellig(m, level);
      if (!angebot) {
        const naechstes = REGELN.perkLevel.find((l) => l > level);
        return this.ablehnen(m.id, 'perk-keiner', naechstes
          ? `🦎 ${A}, kein Perk offen – nächster bei Level ${naechstes}.`
          : `🦎 ${A}, du hast schon alle Perks.`);
      }
    }
    const angebot = m.perkAngebot ?? [];
    const nr = Number.parseInt(arg, 10);
    const perk = Number.isInteger(nr) ? angebot[nr - 1] : undefined;
    if (!perk) return this.ablehnen(m.id, 'perk-angebot', `✨ ${A}, wähle deinen Perk: ${this.perkListe(angebot)}`);
    this.aendern(m.id, (x) => { x.perks.push(perk); delete x.perkAngebot; });
    log.info(SCOPE, `${m.nickname} wählt Perk ${perk}`);
    this.antworte(`✅ ${A} hat jetzt ${PERKS[perk].name}!`, [m.id]);
  }

  private aussehenBefehl(m: Matrose, art: 'farbe' | 'hut', arg: string): void {
    const A = `@${m.nickname}`;
    const level = levelAusXp(m.xp).level;
    const frei = freigeschaltet(level);
    const liste = (art === 'hut' ? frei.huete : frei.farben.map((f) => FARBE_NAME[f])).join(', ');
    const tabelle: Record<string, number> = FREISCHALTUNG[art];
    if (!arg) {
      return this.ablehnen(m.id, `${art}-liste`, art === 'hut' ? `🎩 ${A}, deine Hüte: ${liste}` : `🎨 ${A}, deine Farben: ${liste}`);
    }
    const eingabe = erstesWort(arg);
    const wert = normal(eingabe);
    const ab = Object.prototype.hasOwnProperty.call(tabelle, wert) ? tabelle[wert] : undefined;
    if (ab === undefined) return this.ablehnen(m.id, `${art}-unbekannt`, `🤔 ${A}, „${eingabe}" kenne ich nicht. Zur Wahl: ${liste}`);
    if (ab > level) return this.ablehnen(m.id, `${art}-gesperrt`, `🔒 ${A}: ${anzeige(art === 'farbe' ? FARBE_NAME[wert as Farbe] : wert)} gibt's ab Level ${ab}`);
    if ((art === 'hut' ? m.hut : m.farbe) === wert) {
      log.gedrosselt('crew:aussehen-gleich', 60_000, 'info', SCOPE, `!${art}: ${m.nickname} hat schon ${wert} – nichts geändert`);
      return;
    }
    this.aendern(m.id, (x) => {
      if (art === 'hut') x.hut = wert as Hut;
      else x.farbe = wert as Farbe;
    });
    log.gedrosselt('crew:aussehen', 60_000, 'info', SCOPE, `${m.nickname}: ${art} → ${wert}`);
    this.sendeZustand();
  }

  private statsBefehl(m: Matrose): void {
    const { level, xpImLevel } = levelAusXp(m.xp);
    const perks = m.perks.length ? m.perks.map((p) => PERKS[p].name).join(', ') : 'keine';
    this.ablehnen(m.id, 'stats', `🦎 @${m.nickname}: Level ${level} (${titel(level)}) · ${xpImLevel}/${xpFuerNaechstes(level)} XP`
      + ` · Siege ${m.siege} · Perks ${perks}`);
  }

  // ── Duell ───────────────────────────────────────────────────────────────

  private slotBelegt(): boolean {
    return !!this.offen || !!this.kampf || this.boss.laeuft() || this.bossVorgemerkt;
  }

  private abklingText(a: string, b: string): string | null {
    const jetzt = this.now();
    for (const id of [a, b]) {
      const rest = (this.abklingBis.get(id) ?? 0) - jetzt;
      if (rest > 0) {
        const s = Math.ceil(rest / 1000);
        return id === a
          ? `⏳ @${this.name(a)}, Abklingzeit – noch ${s} s.`
          : `⏳ @${this.name(a)}, @${this.name(b)} hat noch Abklingzeit (${s} s).`;
      }
    }
    return null;
  }

  private herausfordern(a: string, b: string): void {
    const bisUm = this.now() + REGELN.duell.annehmenMs;
    this.offen = { a, b, bisUm };
    log.info(SCOPE, `${this.name(a)} fordert ${this.name(b)} heraus`);
    this.event('herausforderung', { a, b, bisUm });
    const { ja, nein } = this.cfg.befehle;
    this.antworte(`⚔️ @${this.name(b)}, @${this.name(a)} fordert dich heraus! !${ja} oder !${nein} `
      + `(${Math.round(REGELN.duell.annehmenMs / 1000)} s)`, [a, b], true);
  }

  private kampfStarten(a: string, b: string): void {
    const ma = this.matrose(a);
    const mb = this.matrose(b);
    if (!ma || !mb) {
      log.warn(SCOPE, 'Kampf ohne Figur verworfen');
      return;
    }
    const kaempfer = (m: Matrose) => ({ id: m.id, level: levelAusXp(m.xp).level, perks: m.perks });
    const ergebnis = berechneDuell(kaempfer(ma), kaempfer(mb), this.zufall);
    this.kampf = { a, b, ergebnis, endeUm: this.now() + ergebnis.schritte.length * SCHRITT_MS + NACHLAUF_MS };
    log.info(SCOPE, `Duell ${ma.nickname} gegen ${mb.nickname} (${ergebnis.schritte.length} Schritte)`);
    this.event('kampf', { a, b, ergebnis, figuren: [this.info(a), this.info(b)] });
    this.sendeZustand();
  }

  private kampfEnde(): void {
    const k = this.kampf;
    if (!k) return;
    this.kampf = null;
    const { sieger, verlierer } = k.ergebnis;
    const xp = { [sieger]: REGELN.xp.duellSieg, [verlierer]: REGELN.xp.duellNiederlage };
    this.aendern(sieger, (m) => { m.siege++; });
    this.aendern(verlierer, (m) => { m.niederlagen++; });
    const bis = this.now() + REGELN.duell.abklingMs;
    this.abklingBis.set(sieger, bis);
    this.abklingBis.set(verlierer, bis);
    log.info(SCOPE, `Duell vorbei: ${this.name(sieger)} siegt gegen ${this.name(verlierer)}`);
    this.event('kampf-ende', { sieger, verlierer, xp });
    this.xpGeben(sieger, REGELN.xp.duellSieg);
    this.xpGeben(verlierer, REGELN.xp.duellNiederlage);
    this.sendeZustand();
    this.naechster();
  }

  /** Wenn nichts läuft: vorgemerkten Boss starten, sonst die nächste Anfrage aus der Schlange. */
  private naechster(): void {
    if (this.offen || this.kampf || this.boss.laeuft()) return;
    if (this.bossVorgemerkt) {
      this.bossVorgemerkt = false;
      if (this.aktiv) {
        log.info(SCOPE, 'Vorgemerkter Boss-Kampf startet');
        this.bossBeginnen();
      } else {
        log.info(SCOPE, 'Vorgemerkter Boss-Kampf verworfen – Szene nicht mehr aktiv');
      }
      return;
    }
    if (!this.aktiv) return;
    while (this.schlange.length) {
      const p = this.schlange.shift() as Paarung;
      const istDa = (id: string) => this.deck.has(id) && this.matrose(id) !== undefined;
      if (!istDa(p.a) || !istDa(p.b)) {
        log.info(SCOPE, 'Anfrage aus der Kampf-Schlange verworfen – Figur nicht mehr an Deck');
        if (istDa(p.a)) this.ablehnen(p.a, 'schlange-weg', `🔍 @${this.name(p.a)}, @${this.name(p.b)} ist nicht mehr an Deck.`);
        continue;
      }
      const abkling = this.abklingText(p.a, p.b);
      if (abkling) {
        this.ablehnen(p.a, 'kampf-abklingzeit', abkling);
        continue;
      }
      this.herausfordern(p.a, p.b);
      return;
    }
  }

  // ── Boss ────────────────────────────────────────────────────────────────

  private bossBeginnen(): void {
    const ev = this.boss.start();
    if (ev.length) this.bossEreignisse(ev);
    this.sendeZustand();
  }

  private bossAngriff(m: Matrose): void {
    const vorher = this.boss.zustand()?.teilnehmer.length ?? 0;
    const ev = this.boss.angriff({ id: m.id, level: levelAusXp(m.xp).level, perks: m.perks });
    if (!ev.length) {
      log.gedrosselt('crew:boss-angriff-verworfen', 30_000, 'info', SCOPE,
        'Boss-Angriff verworfen (3-s-Sperre oder k.o.)');
      return;
    }
    this.bossEreignisse(ev);
    if (this.boss.laeuft() && (this.boss.zustand()?.teilnehmer.length ?? 0) !== vorher) this.sendeZustand();
  }

  private bossEreignisse(ereignisse: BossEreignis[]): void {
    this.event('boss', { ereignisse });
    for (const e of ereignisse) if (e.art === 'ende') this.bossEnde(e);
  }

  private bossEnde(e: Extract<BossEreignis, { art: 'ende' }>): void {
    const plus = e.besiegt ? REGELN.xp.bossSieg : REGELN.xp.bossNiederlage;
    for (const id of e.teilnehmer) {
      if (e.besiegt) {
        this.aendern(id, (m) => {
          m.bossSiege++;
          if (!m.abzeichen.includes('bossbezwinger')) m.abzeichen.push('bossbezwinger');
        });
      }
      this.xpGeben(id, plus);
    }
    const n = e.teilnehmer.length;
    log.info(SCOPE, `Boss-Kampf vorbei: ${e.besiegt ? 'besiegt' : 'Zeit um'} (${n} Teilnehmer)`);
    const meister = e.meisterSchaden ? `, meister Schaden: @${this.name(e.meisterSchaden.id)}` : '';
    this.antworte(e.besiegt
      ? `🏴‍☠️ Käpt'n ExE ist besiegt! ${n} ${n === 1 ? 'Pirat' : 'Piraten'}${meister}`
      : "😈 Käpt'n ExE lacht – nächstes Mal, Landratten!", [], true);
    this.sendeZustand();
    this.naechster();
  }

  // ── XP / Level ──────────────────────────────────────────────────────────

  private xpGeben(id: string, plus: number): void {
    const m = this.matrose(id);
    if (!m) return;
    const vorher = levelAusXp(m.xp).level;
    this.aendern(id, (x) => { x.xp += plus; });
    const nach = levelAusXp(m.xp);
    this.event('xp', { id, plus, xp: nach.xpImLevel, xpBisNaechstes: nach.xpBisNaechstes });
    if (nach.level > vorher) this.levelAufstieg(m, vorher, nach.level);
  }

  private levelAufstieg(m: Matrose, alt: number, neu: number): void {
    const neuIn = (ab: number) => ab > alt && ab <= neu;
    const neueSachen = [
      ...(Object.keys(FREISCHALTUNG.hut) as Hut[]).filter((h) => neuIn(FREISCHALTUNG.hut[h])),
      ...(Object.keys(FREISCHALTUNG.farbe) as Farbe[]).filter((f) => neuIn(FREISCHALTUNG.farbe[f])).map((f) => FARBE_NAME[f]),
    ].map(anzeige);
    const angebot = m.perkAngebot?.length ? undefined : this.perkAngebotFaellig(m, neu);
    log.info(SCOPE, `${m.nickname} steigt auf Level ${neu}`);
    // perkBefehl: der eingestellte Befehlsname, damit das Overlay den richtigen Hinweis zeigt.
    this.event('levelup', {
      id: m.id, level: neu, titel: titel(neu),
      ...(angebot ? { perkAngebot: angebot, perkBefehl: `!${this.cfg.befehle.perk}` } : {}),
      neueSachen,
    });
    if (angebot) {
      this.antworte(`✨ @${m.nickname} ist jetzt Level ${neu} (${titel(neu)})! Wähle deinen Perk: ${this.perkListe(angebot)}`, [m.id], true);
    }
    this.sendeZustand();
  }

  /** Legt ein Perk-Angebot an, wenn eines zusteht (erreichte Perk-Level > gewählte Perks). */
  private perkAngebotFaellig(m: Matrose, level: number): PerkId[] | undefined {
    const erreicht = REGELN.perkLevel.filter((l) => l <= level).length;
    if (erreicht <= m.perks.length) return undefined;
    const pool = (Object.keys(PERKS) as PerkId[]).filter((p) => !m.perks.includes(p));
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(this.zufall() * (i + 1));
      [pool[i], pool[j]] = [pool[j] as PerkId, pool[i] as PerkId];
    }
    const angebot = pool.slice(0, REGELN.perkAuswahl);
    if (!angebot.length) return undefined;
    this.aendern(m.id, (x) => { x.perkAngebot = angebot; });
    return angebot;
  }

  private perkListe(angebot: PerkId[]): string {
    return angebot.map((p, i) => `!${this.cfg.befehle.perk} ${i + 1} ${PERKS[p].name}`).join(' · ');
  }

  // ── Blasen ──────────────────────────────────────────────────────────────

  private blase(id: string, text: string, sticker: StudioSticker[]): void {
    const teile = [...graphemes.segment(text)].map((s) => s.segment);
    const zeichen = teile.filter(istEmoji);
    if (teile.every((g) => istEmoji(g) || /^\s+$/u.test(g)) && (zeichen.length || sticker.length)) {
      this.event('emote', { id, bilder: sticker.map((s) => s.bild), zeichen });
      return;
    }
    const gekuerzt = teile.length > REGELN.chat.textMax ? teile.slice(0, REGELN.chat.textMax).join('') : text;
    const sichtbar = gekuerzt === text ? text : `${gekuerzt}…`;
    const art = text.length >= 5 && text === text.toUpperCase() && text !== text.toLowerCase()
      ? 'schrei'
      : text.endsWith('?') ? 'frage' : 'normal';
    const name = /@([\p{L}\p{N}_]+)/u.exec(text)?.[1];
    const ziel = name ? this.figurNachName(name) : undefined;
    const st = sticker.filter((s) => s.index <= gekuerzt.length).map((s) => ({ bild: s.bild, index: s.index }));
    this.event('sag', {
      id, text: sichtbar, art,
      ...(st.length ? { sticker: st } : {}),
      ...(ziel && ziel.id !== id ? { an: ziel.id } : {}),
    });
  }

  // ── Test-Crew ───────────────────────────────────────────────────────────

  private testNachricht(id: string, text: string): void {
    if (!this.testMatrosen.has(id)) return;
    this.deck.set(id, this.now());
    if (this.aktiv) this.blase(id, text, []);
  }

  private testHerausforderung(): void {
    const [a, b] = [`${TEST_PREFIX}1`, `${TEST_PREFIX}2`];
    if (!this.testMatrosen.has(a) || !this.testMatrosen.has(b)) {
      log.info(SCOPE, 'Test-Duell übersprungen – Test-Figuren nicht mehr da');
      return;
    }
    if (this.slotBelegt()) {
      log.info(SCOPE, 'Test-Duell übersprungen – es läuft schon ein Kampf');
      return;
    }
    // Ohne echte Anfrage (kein !ja nötig, keine Chat-Antwort): Ansage, kurz danach Kampf.
    this.event('herausforderung', { a, b, bisUm: this.now() + 2_000 });
    this.testSkript.unshift({ um: this.now() + 2_000, f: () => {
      if (!this.slotBelegt()) return this.kampfStarten(a, b);
      log.gedrosselt('crew:testduell-belegt', 60_000, 'info', SCOPE, 'Test-Duell verworfen – inzwischen läuft ein anderer Kampf');
    } });
    this.testSkript.sort((x, y) => x.um - y.um);
  }

  private testCrewWeg(): void {
    for (const id of [...this.testMatrosen.keys()]) {
      if (this.kampf?.a === id || this.kampf?.b === id) continue; // läuft noch: geht später über deckVerlassen
      this.testMatrosen.delete(id);
      if (this.deck.delete(id)) this.event('weg', { id });
    }
    this.sendeZustand();
  }

  // ── Hilfen ──────────────────────────────────────────────────────────────

  private matrose(id: string): Matrose | undefined {
    return istTest(id) ? this.testMatrosen.get(id) : this.store.holen(id);
  }

  private aendern(id: string, f: (m: Matrose) => void): void {
    if (!istTest(id)) return this.store.aendern(id, f);
    const m = this.testMatrosen.get(id);
    if (m) f(m);
  }

  private name(id: string): string {
    return this.matrose(id)?.nickname ?? id;
  }

  private info(id: string): FigurInfo | null {
    const m = this.matrose(id);
    if (!m) return null;
    const level = levelAusXp(m.xp).level;
    return { id, name: m.nickname, level, titel: titel(level), farbe: m.farbe, hut: m.hut };
  }

  /** Figur an Deck (in den letzten 15 Min aktiv), Name groß/klein egal. */
  private figurNachName(name: string): Matrose | undefined {
    const gesucht = name.toLowerCase();
    const jetzt = this.now();
    for (const [id, zuletzt] of this.deck) {
      if (jetzt - zuletzt >= REGELN.chat.deckVerlassenMs) continue;
      const m = this.matrose(id);
      if (m && (m.nickname.toLowerCase() === gesucht || m.login?.toLowerCase() === gesucht)) return m;
    }
    return undefined;
  }

  private event(event: CrewEventArt, payload: unknown): void {
    this.deps.broadcast({ kind: 'game-event', gameKind: 'crew', event, payload });
  }

  private sendeZustand(): void {
    this.deps.broadcast({ kind: 'game-state', gameKind: 'crew', state: this.zustand() });
  }

  /** Ablehnung/Info an eine Person: dieselbe höchstens 1× pro Minute je Person. */
  private ablehnen(userId: string, grund: string, text: string): void {
    log.gedrosselt(`crew:ablehnung:${grund}`, 60_000, 'info', SCOPE, `Abgelehnt (${grund}): ${text}`);
    const key = `${userId}:${grund}`;
    const zuletzt = this.ablehnungZuletzt.get(key);
    if (zuletzt !== undefined && this.now() - zuletzt < REGELN.chat.gleicheAblehnungMs) {
      log.gedrosselt('crew:ablehnung-wiederholt', 60_000, 'info', SCOPE, `Gleiche Antwort (${grund}) innerhalb 1 Min – nicht erneut gesendet`);
      return;
    }
    if (this.antworte(text, [userId])) this.ablehnungZuletzt.set(key, this.now());
  }

  /** Chat-Antwort, höchstens 1 je 5 s. Nichts für die Test-Crew.
   *  `wichtig` (Anfrage, Perk-Angebot, Boss-Ende) wartet in einer kleinen Schlange auf die
   *  nächste Lücke; alles andere wird in der Sperrzeit verworfen. */
  private antworte(text: string, betrifft: string[] = [], wichtig = false): boolean {
    if (betrifft.some(istTest)) return false;
    const frei = this.now() - this.letzteAntwortUm >= REGELN.chat.botAbstandMs && this.wichtige.length === 0;
    if (frei) {
      this.senden(text);
      return true;
    }
    if (!wichtig) {
      log.gedrosselt('crew:antwort-gedrosselt', 30_000, 'info', SCOPE, `Chat-Antwort verworfen (max. 1 je 5 s): ${text}`);
      return false;
    }
    this.wichtige.push(text);
    if (this.wichtige.length > REGELN.chat.wichtigeSchlangeMax) {
      const alt = this.wichtige.shift();
      log.gedrosselt('crew:wichtige-voll', 30_000, 'warn', SCOPE, `Antwort-Schlange voll – älteste verworfen: ${alt ?? ''}`);
    }
    return true;
  }

  private senden(text: string): void {
    this.letzteAntwortUm = this.now();
    this.deps.antworten(text);
  }
}
