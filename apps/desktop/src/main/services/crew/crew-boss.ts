// Crew-Eidechsen: Boss-Kampf (alle Zuschauer gegen "Käpt'n ExE") als reine Zustandsmaschine.
// Der CrewService ruft angriff()/tick() auf, das Widget spielt die Ereignisse nur ab.
// Alle Zahlen kommen aus crew-regeln.ts.

import { REGELN, PERKS, type PerkId } from './crew-regeln';

export type BossAngriff = 'kanonensalve' | 'flutwelle' | 'schwanzfeger';

export type BossEreignis =
  | { art: 'start'; endeUm: number; lebenMax: number }
  | {
      art: 'treffer';
      von: string;
      wert: number;
      krit: boolean;
      perk?: PerkId;
      lebenProzent: number;
    }
  | { art: 'schlag'; angriff: BossAngriff; ziele: string[] }
  | { art: 'ko'; wer: string; bisUm: number }
  | {
      art: 'ende';
      besiegt: boolean;
      teilnehmer: string[];
      meisterSchaden?: { id: string; schaden: number };
    };

export interface BossAngreifer {
  id: string;
  level: number;
  perks: PerkId[];
}

interface Teilnehmer {
  schaden: number;
  letzterAngriffUm: number;
  /** Laufende Nummer des letzten Angriffs (Reihenfolge bei gleicher Zeit). */
  zuletzt: number;
}

const ROTATION: readonly BossAngriff[] = ['kanonensalve', 'flutwelle', 'schwanzfeger'];

export class CrewBoss {
  private aktiv = false;
  private endeUm = 0;
  private lebenMax = 0;
  private leben = 0;
  private naechsterSchlagUm = 0;
  private schlagNr = 0;
  private angriffNr = 0;
  private teilnehmer = new Map<string, Teilnehmer>();
  private ko = new Map<string, number>();

  constructor(
    private readonly now: () => number,
    private readonly zufall: () => number,
  ) {}

  laeuft(): boolean {
    return this.aktiv;
  }

  start(): BossEreignis[] {
    if (this.aktiv) return [];
    const R = REGELN.boss;
    const jetzt = this.now();
    this.aktiv = true;
    this.endeUm = jetzt + R.dauerMs;
    this.lebenMax = R.lebenBasis;
    this.leben = R.lebenBasis;
    this.naechsterSchlagUm = jetzt + R.schlagTaktMs;
    this.schlagNr = 0;
    this.angriffNr = 0;
    this.teilnehmer = new Map();
    this.ko = new Map();
    return [{ art: 'start', endeUm: this.endeUm, lebenMax: this.lebenMax }];
  }

  angriff(t: BossAngreifer): BossEreignis[] {
    if (!this.aktiv) return [];
    const jetzt = this.now();
    if (jetzt >= this.endeUm) return this.beenden(false);
    const koBis = this.ko.get(t.id);
    if (koBis !== undefined) {
      if (koBis > jetzt) return [];
      this.ko.delete(t.id);
    }
    const bisher = this.teilnehmer.get(t.id);
    if (bisher && jetzt - bisher.letzterAngriffUm < REGELN.boss.angriffSperreMs) return [];

    let eintrag = bisher;
    if (!eintrag) {
      // Neuer Teilnehmer: Leben wächst mit, damit die Prozentanzeige nie springt.
      // Restleben wird proportional mitskaliert (abgerundet, nie höher als vorher).
      const lebenMaxAlt = this.lebenMax;
      this.lebenMax += REGELN.boss.lebenProTeilnehmer;
      if (this.leben > 0) {
        this.leben = Math.max(1, Math.floor((this.leben * this.lebenMax) / lebenMaxAlt));
      }
      eintrag = { schaden: 0, letzterAngriffUm: jetzt, zuletzt: 0 };
      this.teilnehmer.set(t.id, eintrag);
    }
    eintrag.letzterAngriffUm = jetzt;
    eintrag.zuletzt = ++this.angriffNr;

    const ereignisse: BossEreignis[] = [this.treffer(t.id, eintrag)];
    if (this.leben > 0 && t.perks.includes('peitsche') && this.zufall() < PERKS.peitsche.wert) {
      ereignisse.push(this.treffer(t.id, eintrag, 'peitsche'));
    }
    if (this.leben <= 0) ereignisse.push(...this.beenden(true));
    return ereignisse;
  }

  tick(): BossEreignis[] {
    if (!this.aktiv) return [];
    const jetzt = this.now();
    if (jetzt >= this.endeUm) return this.beenden(false);
    if (jetzt < this.naechsterSchlagUm) return [];

    this.naechsterSchlagUm += REGELN.boss.schlagTaktMs;
    if (this.naechsterSchlagUm <= jetzt) this.naechsterSchlagUm = jetzt + REGELN.boss.schlagTaktMs;
    const angriff = ROTATION[this.schlagNr++ % ROTATION.length] ?? 'kanonensalve';
    const ziele = this.zieleFuer(angriff, jetzt);
    const ereignisse: BossEreignis[] = [{ art: 'schlag', angriff, ziele }];
    for (const wer of ziele) {
      if (this.zufall() < REGELN.boss.koAnteil[angriff]) {
        const bisUm = jetzt + REGELN.boss.koMs;
        this.ko.set(wer, bisUm);
        ereignisse.push({ art: 'ko', wer, bisUm });
      }
    }
    return ereignisse;
  }

  zustand(): {
    lebenProzent: number;
    endeUm: number;
    teilnehmer: string[];
    ko: Record<string, number>;
  } | null {
    if (!this.aktiv) return null;
    const jetzt = this.now();
    const ko: Record<string, number> = {};
    for (const [id, bis] of this.ko) if (bis > jetzt) ko[id] = bis;
    return {
      lebenProzent: this.prozent(),
      endeUm: this.endeUm,
      teilnehmer: [...this.teilnehmer.keys()],
      ko,
    };
  }

  abbrechen(): void {
    this.aktiv = false;
    this.teilnehmer = new Map();
    this.ko = new Map();
  }

  private prozent(): number {
    if (this.leben <= 0 || this.lebenMax <= 0) return 0;
    // Ganzzahlig (Produkt vor Division): keine Gleitkomma-Reste wie 11/20*100 = 55.00000000000001 → 56.
    const p = Math.ceil((this.leben * 100) / this.lebenMax);
    // 100 % nur bei unversehrtem Boss.
    return this.leben < this.lebenMax ? Math.min(99, p) : p;
  }

  private treffer(von: string, eintrag: Teilnehmer, perk?: PerkId): BossEreignis {
    const R = REGELN.duell;
    let wert = R.schadenMin + Math.floor(this.zufall() * (R.schadenMax - R.schadenMin + 1));
    const krit = this.zufall() < R.kritAnteil;
    if (krit) wert *= R.kritFaktor;
    eintrag.schaden += wert;
    this.leben = Math.max(0, this.leben - wert);
    return perk
      ? { art: 'treffer', von, wert, krit, perk, lebenProzent: this.prozent() }
      : { art: 'treffer', von, wert, krit, lebenProzent: this.prozent() };
  }

  /** Nur Teilnehmer, die nicht schon k.o. sind. */
  private zieleFuer(angriff: BossAngriff, jetzt: number): string[] {
    const frei = [...this.teilnehmer.entries()].filter(([id]) => (this.ko.get(id) ?? 0) <= jetzt);
    if (angriff === 'flutwelle') return frei.map(([id]) => id);
    if (angriff === 'schwanzfeger') {
      return frei
        .sort((a, b) => b[1].zuletzt - a[1].zuletzt)
        .slice(0, REGELN.boss.fegerZiele)
        .map(([id]) => id);
    }
    // Kanonensalve: Fisher-Yates mit injiziertem Zufall, dann die ersten N.
    const ids = frei.map(([id]) => id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(this.zufall() * (i + 1));
      const tmp = ids[i] as string;
      ids[i] = ids[j] as string;
      ids[j] = tmp;
    }
    return ids.slice(0, REGELN.boss.salveZiele);
  }

  private beenden(besiegt: boolean): BossEreignis[] {
    let meister: { id: string; schaden: number } | undefined;
    for (const [id, t] of this.teilnehmer) {
      if (t.schaden > 0 && (!meister || t.schaden > meister.schaden)) {
        meister = { id, schaden: t.schaden };
      }
    }
    const ende: BossEreignis = {
      art: 'ende',
      besiegt,
      teilnehmer: [...this.teilnehmer.keys()],
      ...(meister ? { meisterSchaden: meister } : {}),
    };
    this.abbrechen();
    return [ende];
  }
}
