// crew-store.ts — persistenter Speicher der Crew-Eidechsen (eine Figur je Twitch-Zuschauer).
// Level wird NIE gespeichert, sondern immer aus `xp` berechnet (crew-regeln.ts).
// Muster wie points-store.ts: schemaVersion, atomares Schreiben, gebündelt (debounced).
import fs from 'node:fs';
import path from 'node:path';
import { log } from '../../core/logger';
import { schreibeAtomar } from '../../core/atomar-schreiben';
import { freigeschaltet, type Farbe, type Hut, type PerkId } from './crew-regeln';

export const CREW_SCHEMA_VERSION = 1;

export interface Matrose {
  id: string;
  nickname: string;
  /** Twitch-Login (für @-Erwähnungen per Autovervollständigung); fehlt in alten Dateien. */
  login?: string;
  farbe: Farbe;
  hut: Hut;
  xp: number;
  perks: PerkId[];
  perkAngebot?: PerkId[];
  siege: number;
  niederlagen: number;
  bossSiege: number;
  abzeichen: string[];
  zuletztGesehen: number;
}

interface Serialized {
  schemaVersion: number;
  matrosen: Record<string, Matrose>;
}

export interface CrewStoreOptionen {
  now?: () => number;
  speicherVerzoegerungMs?: number;
}

export class CrewStore {
  private readonly file: string;
  private readonly now: () => number;
  private readonly verzoegerungMs: number;
  private matrosen = new Map<string, Matrose>();
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  /** Unbekannte Dateifassung: Datei bleibt unangetastet, wir arbeiten nur im Speicher. */
  private nurSpeicher = false;

  constructor(dir: string, opts: CrewStoreOptionen = {}) {
    this.now = opts.now ?? Date.now;
    this.verzoegerungMs = opts.speicherVerzoegerungMs ?? 3000;
    fs.mkdirSync(dir, { recursive: true });
    this.file = path.join(dir, 'crew.json');
    this.load();
  }

  private load(): void {
    if (!fs.existsSync(this.file)) return;
    let data: Partial<Serialized>;
    try {
      data = JSON.parse(fs.readFileSync(this.file, 'utf-8')) as Partial<Serialized>;
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('keine JSON-Struktur');
    } catch (err) {
      // Kaputte Datei nicht mit leerem Stand überschreiben, sondern beiseitelegen.
      const beiseite = `${this.file}.kaputt-${this.now()}`;
      try {
        fs.renameSync(this.file, beiseite);
      } catch (renameErr) {
        // Beiseitelegen ging nicht: dann darf die Datei auch nie überschrieben werden.
        this.nurSpeicher = true;
        log.error('Crew', `crew.json nicht lesbar (${(err as Error).message}) und nicht beiseitezulegen `
          + `(${(renameErr as Error).message}) — Crew läuft nur im Speicher, die Datei bleibt unverändert.`);
        return;
      }
      log.error('Crew', `crew.json nicht lesbar (${(err as Error).message}) — Crew startet leer. `
        + `Die alte Datei liegt als ${path.basename(beiseite)} daneben.`);
      return;
    }
    if (data.schemaVersion !== CREW_SCHEMA_VERSION) {
      this.nurSpeicher = true;
      log.einmal('crew-schema', 'error', 'Crew', `crew.json hat eine unbekannte Fassung (${String(data.schemaVersion)}) — `
        + 'Crew läuft nur im Speicher, die Datei bleibt unverändert.');
      return;
    }
    if (!data.matrosen || typeof data.matrosen !== 'object') {
      log.warn('Crew', 'crew.json ohne Crew-Eintraege — leer gestartet');
      return;
    }
    for (const m of Object.values(data.matrosen)) {
      if (m && typeof m.id === 'string') this.matrosen.set(m.id, m);
    }
  }

  holen(id: string): Matrose | undefined {
    return this.matrosen.get(id);
  }

  holenOderAnlegen(id: string, nickname: string, zufall: () => number): { m: Matrose; neu: boolean } {
    const vorhanden = this.matrosen.get(id);
    if (vorhanden) {
      if (nickname && vorhanden.nickname !== nickname) {
        vorhanden.nickname = nickname;
        this.planeSpeichern();
      }
      return { m: vorhanden, neu: false };
    }
    const farben = freigeschaltet(1).farben;
    const index = Math.min(farben.length - 1, Math.max(0, Math.floor(zufall() * farben.length)));
    const m: Matrose = {
      id, nickname, farbe: farben[index]!, hut: 'keiner', xp: 0, perks: [],
      siege: 0, niederlagen: 0, bossSiege: 0, abzeichen: [], zuletztGesehen: this.now(),
    };
    this.matrosen.set(id, m);
    this.planeSpeichern();
    return { m, neu: true };
  }

  aendern(id: string, f: (m: Matrose) => void): void {
    const m = this.matrosen.get(id);
    if (!m) {
      log.gedrosselt('crew-aendern-unbekannt', 60_000, 'warn', 'Crew', 'Änderung an unbekannter Figur verworfen');
      return;
    }
    f(m);
    this.planeSpeichern();
  }

  alle(): Matrose[] {
    return [...this.matrosen.values()];
  }

  loeschen(id: string): boolean {
    const weg = this.matrosen.delete(id);
    if (weg) this.planeSpeichern();
    return weg;
  }

  jetztSpeichern(): void {
    if (this.saveTimer) { clearTimeout(this.saveTimer); this.saveTimer = null; }
    if (this.nurSpeicher) return;
    const data: Serialized = {
      schemaVersion: CREW_SCHEMA_VERSION,
      matrosen: Object.fromEntries(this.matrosen),
    };
    try {
      schreibeAtomar(this.file, JSON.stringify(data));
    } catch (err) {
      log.error('Crew', 'Speichern fehlgeschlagen', (err as Error).message);
    }
  }

  /** Beendet den Store; ein noch geplantes Speichern wird vorher nachgeholt. */
  dispose(): void {
    if (this.saveTimer) this.jetztSpeichern();
  }

  private planeSpeichern(): void {
    if (this.nurSpeicher || this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      this.jetztSpeichern();
    }, this.verzoegerungMs);
  }
}
