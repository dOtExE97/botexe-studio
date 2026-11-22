// Crew-Eidechsen: Regeltabellen und Level-Mathe (rein, ohne Seiteneffekte).
// Alle Balance-Zahlen stehen NUR hier – andere Module importieren sie.

export type Farbe = 'gruen' | 'blau' | 'gold' | 'rosa' | 'lila';
export type Hut = 'keiner' | 'kopftuch' | 'augenklappe' | 'dreispitz' | 'krone';
export type PerkId = 'tarnung' | 'peitsche' | 'zunge' | 'sonnenbad' | 'panzer';

export const REGELN = {
  xp: {
    chat: 2,
    chatSperreMs: 60_000,
    dabei: 1,
    dabeiTaktMs: 300_000,
    dabeiFensterMs: 600_000,
    duellSieg: 40,
    duellNiederlage: 15,
    bossSieg: 60,
    bossNiederlage: 20,
    spielSieg: 25,
  },
  duell: {
    lebenBasis: 60,
    lebenProLevel: 5,
    schadenMin: 10,
    schadenMax: 16,
    kritAnteil: 0.1,
    kritFaktor: 2,
    underdogProLevel: 0.06,
    underdogMax: 0.3,
    abklingMs: 120_000,
    annehmenMs: 30_000,
    schlangeMax: 3,
    maxSchritte: 60,
  },
  boss: {
    dauerMs: 90_000,
    lebenBasis: 250,
    lebenProTeilnehmer: 120,
    angriffSperreMs: 3_000,
    schlagTaktMs: 6_000,
    koMs: 10_000,
    /** Wahrscheinlichkeit, bei einem Boss-Schlag k.o. zu gehen. */
    koAnteil: { kanonensalve: 0.25, flutwelle: 0.1, schwanzfeger: 0.2 },
    salveZiele: 3,
    fegerZiele: 2,
  },
  chat: {
    botAbstandMs: 5_000,
    gleicheAblehnungMs: 60_000,
    deckVerlassenMs: 900_000,
    textMax: 120,
    /** Wichtige Antworten (Anfrage, Perk-Angebot, Boss-Ende), die auf die 5-s-Lücke warten. */
    wichtigeSchlangeMax: 3,
  },
  perkLevel: [5, 10, 15, 20, 25],
  /** So viele Perks stehen bei einem Perk-Level zur Wahl. */
  perkAuswahl: 3,
} as const;

export interface PerkInfo {
  name: string;
  text: string;
  wert: number;
  /** Zunge: Anteil des Schadens, der als Leben zurückkommt. */
  heilAnteil?: number;
  /** Sonnenbad: Lebensanteil, unter dem der Perk (einmalig) auslöst. */
  schwelle?: number;
}

export const PERKS: Record<PerkId, PerkInfo> = {
  tarnung: {
    name: '🦎 Chamäleon-Tarnung',
    text: 'Verschwindet manchmal im Hintergrund und weicht Treffern aus.',
    wert: 0.15,
  },
  peitsche: {
    name: '🌀 Schwanzpeitsche',
    text: 'Schlägt manchmal doppelt zu.',
    wert: 0.15,
  },
  zunge: {
    name: '👅 Zungenschnapper',
    text: 'Schnappt sich bei einem Treffer einen Teil des Schadens als Leben zurück.',
    wert: 0.25,
    heilAnteil: 0.5,
  },
  sonnenbad: {
    name: '☀️ Sonnenbad',
    text: 'Tankt einmal pro Kampf Leben, wenn es knapp wird.',
    wert: 0.25,
    schwelle: 0.3,
  },
  panzer: {
    name: '🛡️ Panzerschuppen',
    text: 'Steckt jeden Treffer etwas besser weg.',
    wert: 0.15,
  },
};

export const FREISCHALTUNG: { hut: Record<Hut, number>; farbe: Record<Farbe, number> } = {
  hut: { keiner: 1, kopftuch: 3, augenklappe: 7, dreispitz: 12, krone: 25 },
  farbe: { gruen: 1, blau: 1, rosa: 1, gold: 10, lila: 15 },
};

/** Wörter, die in sichtbaren Texten nie vorkommen dürfen ("los" nur als ganzes Wort prüfen). */
/** Bekannte Chat-Bots (klein geschrieben): bekommen nie eine Figur. Oberhalb von neuer-pirat.js' Liste. */
export const CHAT_BOTS = ['streamelements', 'nightbot', 'moobot', 'fossabot', 'streamlabs', 'wizebot', 'botrixoficial', 'sery_bot', 'soundalerts'];

export const VERBOTENE_WOERTER = [
  'gewinn',
  'chance',
  'preis',
  'verlosung',
  'los',
  'einsatz',
  'glückspilz',
] as const;

/** XP, die man in `level` braucht, um Level+1 zu erreichen. */
export function xpFuerNaechstes(level: number): number {
  return Math.round(50 * level ** 1.4);
}

export function levelAusXp(xpGesamt: number): {
  level: number;
  xpImLevel: number;
  xpBisNaechstes: number;
} {
  let rest = Number.isFinite(xpGesamt) && xpGesamt > 0 ? Math.floor(xpGesamt) : 0;
  let level = 1;
  for (;;) {
    const bedarf = xpFuerNaechstes(level);
    if (rest < bedarf) return { level, xpImLevel: rest, xpBisNaechstes: bedarf - rest };
    rest -= bedarf;
    level++;
  }
}

export function titel(level: number): string {
  if (level >= 30) return "Käpt'n";
  if (level >= 20) return 'Steuermann';
  if (level >= 10) return 'Bootsmann';
  if (level >= 5) return 'Matrose';
  return 'Leichtmatrose';
}

export function freigeschaltet(level: number): { huete: Hut[]; farben: Farbe[] } {
  const huete = (Object.keys(FREISCHALTUNG.hut) as Hut[]).filter(
    (h) => FREISCHALTUNG.hut[h] <= level,
  );
  const farben = (Object.keys(FREISCHALTUNG.farbe) as Farbe[]).filter(
    (f) => FREISCHALTUNG.farbe[f] <= level,
  );
  return { huete, farben };
}
