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

const gross = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);

/** Statuszeile der App-Karte, z. B. „Aktiv in: Start/Pause/Ende – gerade: ☕ Pause". */
export function crewStatusText(s: CrewStatus, szenenWoerter: string[]): string {
  if (!s.enabled) return 'Die Crew-Eidechsen sind ausgeschaltet – im Overlay bleibt das Deck leer.';
  if (!s.obsVerbunden) return 'OBS nicht verbunden – Eidechsen laufen immer.';
  if (s.szene === null) return 'OBS ist verbunden, die Szene ist noch unbekannt – Eidechsen laufen.';
  const woerter = szenenWoerter.filter((w) => w.trim() !== '').map((w) => gross(w.trim()));
  const wo = woerter.length ? `Aktiv in: ${woerter.join('/')}` : 'Keine Szenen-Wörter eingetragen';
  return `${wo} – gerade: ${s.szene}${s.aktiv ? '' : ' (hier ruhen die Eidechsen)'}`;
}
