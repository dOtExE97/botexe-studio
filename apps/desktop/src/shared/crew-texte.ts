// Crew-Eidechsen: sichtbare Sätze, die App-Karte (Renderer) UND Steuer-API (Main)
// brauchen. Ein Ort, damit beide dasselbe sagen. Verbotene Wörter prüft crew-texte.test.ts.

export interface CrewStatus {
  enabled: boolean;
  aktiv: boolean;
  szene: string | null;
  obsVerbunden: boolean;
  anDeck: number;
  bossLaeuft: boolean;
}

/** Warum der Kapitäns-Boss nicht startet (Gründe aus CrewService.bossStarten). */
export function crewBossGrundText(grund: string | undefined): string {
  switch (grund) {
    case 'aus': return 'Die Crew-Eidechsen sind ausgeschaltet.';
    case 'nicht-aktiv': return 'Der Kapitäns-Boss kommt nur in Start-, Pause- oder End-Szenen.';
    case 'boss-laeuft': return 'Der Kapitäns-Boss läuft schon.';
    case 'kampf-laeuft': return 'Erst endet das laufende Duell – danach startet der Boss von selbst.';
    default: return 'Der Boss-Start wurde abgelehnt.';
  }
}

/** Standard-Szenen-Wörter (Teil des OBS-Szenennamens). Liegt hier, damit auch die
 *  App-Karte sie kennt; DEFAULT_CREW_CONFIG übernimmt sie. Ein leeres Feld fällt hierauf zurück. */
export const STANDARD_SZENEN_WOERTER = ['start', 'gleich geht', 'pause', 'ende'] as const;

/** Warum die Test-Crew nicht startet (Gründe aus CrewService.testCrew). */
export function crewTestGrundText(grund: string | undefined): string {
  switch (grund) {
    case 'aus': return 'Die Crew-Eidechsen sind ausgeschaltet.';
    case 'nicht-aktiv': return 'Die Test-Crew kommt nur in Start-, Pause- oder End-Szenen an Deck.';
    case 'test-laeuft': return 'Die Test-Crew ist schon an Deck.';
    default: return 'Die Test-Crew wurde abgelehnt.';
  }
}

const gross = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);

/** Statuszeile der App-Karte, z. B. „Aktiv in: Start/Pause/Ende – gerade: ☕ Pause". */
export function crewStatusText(s: CrewStatus, szenenWoerter: string[]): string {
  if (!s.enabled) return 'Die Crew-Eidechsen sind ausgeschaltet – im Overlay bleibt das Deck leer.';
  if (!s.obsVerbunden) {
    // Ohne je bekannte Szene (OBS aus/nie verbunden) laufen die Eidechsen immer; ObsService behält aber
    // nach einem Abbruch die letzte Szene – dann gilt weiter deren Zustand.
    if (s.szene === null) return 'OBS nicht verbunden – Eidechsen laufen immer.';
    return `OBS getrennt – letzte Szene: ${s.szene} (${s.aktiv ? 'Eidechsen an Deck' : 'hier ruhen die Eidechsen'})`;
  }
  if (s.szene === null) return 'OBS ist verbunden, die Szene ist noch unbekannt – Eidechsen laufen.';
  const eigene = szenenWoerter.map((w) => w.trim().toLowerCase()).filter((w) => w !== '');
  const standard = eigene.length === 0 || eigene.join('\n') === STANDARD_SZENEN_WOERTER.join('\n');
  const woerter = (eigene.length ? eigene : [...STANDARD_SZENEN_WOERTER]).map(gross);
  const wo = `Aktiv in: ${woerter.join('/')}${standard ? ' (Standard)' : ''}`;
  return `${wo} – gerade: ${s.szene}${s.aktiv ? '' : ' (hier ruhen die Eidechsen)'}`;
}
