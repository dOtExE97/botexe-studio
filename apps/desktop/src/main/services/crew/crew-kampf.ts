// Crew-Eidechsen: Duell komplett vorausberechnen (rein, deterministisch bei gleichem `zufall`).
// Das Overlay spielt die Schritte nur noch ab. Alle Zahlen kommen aus crew-regeln.ts.

import { REGELN, PERKS, type PerkId } from './crew-regeln';

export interface Kaempfer {
  id: string;
  level: number;
  perks: PerkId[];
}

export type KampfSchritt =
  | { art: 'treffer' | 'krit'; von: string; an: string; wert: number; lebenAn: number }
  | { art: 'ausweichen'; von: string; an: string; perk: 'tarnung' }
  | { art: 'perk'; wer: string; perk: PerkId }
  | { art: 'heilung'; wer: string; wert: number; leben: number }
  | { art: 'ko'; wer: string };

export interface DuellErgebnis {
  lebenStart: Record<string, number>;
  underdog?: { id: string; bonus: number };
  schritte: KampfSchritt[];
  sieger: string;
  verlierer: string;
}

/** Sicherheitsdeckel: nach so vielen Schritten entscheidet der Lebensanteil. */
const MAX_SCHRITTE = 60;

interface Zustand {
  leben: Record<string, number>;
  sonnenbadGenutzt: Set<string>;
}

export function berechneDuell(a: Kaempfer, b: Kaempfer, zufall: () => number): DuellErgebnis {
  const R = REGELN.duell;
  const kaempfer = new Map<string, Kaempfer>([
    [a.id, a],
    [b.id, b],
  ]);
  const lebenStart: Record<string, number> = {};
  for (const k of [a, b]) lebenStart[k.id] = R.lebenBasis + R.lebenProLevel * k.level;

  let underdog: DuellErgebnis['underdog'];
  if (a.level !== b.level) {
    const schwaecher = a.level < b.level ? a : b;
    const diff = Math.abs(a.level - b.level);
    underdog = { id: schwaecher.id, bonus: Math.min(R.underdogMax, R.underdogProLevel * diff) };
  }

  const z: Zustand = { leben: { ...lebenStart }, sonnenbadGenutzt: new Set() };
  const schritte: KampfSchritt[] = [];
  const hat = (id: string, perk: PerkId) => kaempfer.get(id)?.perks.includes(perk) ?? false;
  const start = (id: string) => lebenStart[id] ?? 0;
  const leben = (id: string) => z.leben[id] ?? 0;
  const loest = (p: number) => zufall() < p;

  /** Ein Treffer von `von` auf `an`; Rückgabe: Ziel ausgeschaltet? Schritte landen in `aus`. */
  function schlag(von: string, an: string, aus: KampfSchritt[]): boolean {
    if (hat(an, 'tarnung') && loest(PERKS.tarnung.wert)) {
      aus.push({ art: 'perk', wer: an, perk: 'tarnung' });
      aus.push({ art: 'ausweichen', von, an, perk: 'tarnung' });
      return false;
    }
    let wert = R.schadenMin + Math.floor(zufall() * (R.schadenMax - R.schadenMin + 1));
    const krit = loest(R.kritAnteil);
    if (krit) wert *= R.kritFaktor;
    if (underdog?.id === von) wert = Math.round(wert * (1 + underdog.bonus));
    if (hat(an, 'panzer')) wert = Math.max(1, Math.floor(wert * (1 - PERKS.panzer.wert)));
    z.leben[an] = Math.max(0, leben(an) - wert);
    aus.push({ art: krit ? 'krit' : 'treffer', von, an, wert, lebenAn: leben(an) });

    if (leben(an) <= 0) {
      aus.push({ art: 'ko', wer: an });
      return true;
    }
    if (hat(von, 'zunge') && loest(PERKS.zunge.wert)) {
      aus.push({ art: 'perk', wer: von, perk: 'zunge' });
      const heil = Math.round(wert * (PERKS.zunge.heilAnteil ?? 0));
      z.leben[von] = Math.min(start(von), leben(von) + heil);
      aus.push({ art: 'heilung', wer: von, wert: heil, leben: leben(von) });
    }
    if (
      hat(an, 'sonnenbad') &&
      !z.sonnenbadGenutzt.has(an) &&
      leben(an) < (PERKS.sonnenbad.schwelle ?? 0) * start(an)
    ) {
      z.sonnenbadGenutzt.add(an);
      aus.push({ art: 'perk', wer: an, perk: 'sonnenbad' });
      const heil = Math.round(PERKS.sonnenbad.wert * start(an));
      z.leben[an] = Math.min(start(an), leben(an) + heil);
      aus.push({ art: 'heilung', wer: an, wert: heil, leben: leben(an) });
    }
    return false;
  }

  /** Ein kompletter Zug (ggf. mit Peitsche-Doppelschlag); `true` = Ziel ausgeschaltet. */
  function zug(von: string, an: string, aus: KampfSchritt[]): boolean {
    if (schlag(von, an, aus)) return true;
    if (hat(von, 'peitsche') && loest(PERKS.peitsche.wert)) {
      aus.push({ art: 'perk', wer: von, perk: 'peitsche' });
      return schlag(von, an, aus);
    }
    return false;
  }

  let sieger: string | undefined;
  let verlierer: string | undefined;
  let am = a.id;
  let gegner = b.id;
  for (;;) {
    // Zug atomar: passt er nicht mehr unter den Deckel, wird er verworfen.
    const sicherung = { leben: { ...z.leben }, genutzt: new Set(z.sonnenbadGenutzt) };
    const zugSchritte: KampfSchritt[] = [];
    const ko = zug(am, gegner, zugSchritte);
    if (schritte.length + zugSchritte.length > MAX_SCHRITTE) {
      z.leben = sicherung.leben;
      z.sonnenbadGenutzt = sicherung.genutzt;
      break;
    }
    schritte.push(...zugSchritte);
    if (ko) {
      sieger = am;
      verlierer = gegner;
      break;
    }
    if (schritte.length >= MAX_SCHRITTE) break;
    [am, gegner] = [gegner, am];
  }

  if (sieger === undefined || verlierer === undefined) {
    const anteil = (id: string) => leben(id) / (start(id) || 1);
    // Gleichstand: A siegt (A hat den Kampf eröffnet).
    [sieger, verlierer] = anteil(b.id) > anteil(a.id) ? [b.id, a.id] : [a.id, b.id];
  }
  return { lebenStart, underdog, schritte, sieger, verlierer };
}
