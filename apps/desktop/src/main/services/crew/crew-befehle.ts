// Crew-Eidechsen: Chat-Befehle lesen (rein). Befehlsnamen kommen aus der Einstellung.
import type { CrewConfig } from './crew-service';

export type CrewBefehl = keyof CrewConfig['befehle'];

/** `!name rest` → Befehl + Argument. Groß/klein egal, `@` am Argument-Anfang fällt weg. */
export function befehlLesen(
  text: string,
  cfg: CrewConfig['befehle'],
): { befehl: CrewBefehl; arg: string } | null {
  const m = /^!(\S+)(?:\s+([\s\S]*))?$/u.exec(text.trim());
  if (!m) return null;
  const name = (m[1] ?? '').toLowerCase();
  for (const befehl of Object.keys(cfg) as CrewBefehl[]) {
    const eingestellt = cfg[befehl].trim().replace(/^!/, '').toLowerCase();
    if (eingestellt && eingestellt === name) {
      return { befehl, arg: (m[2] ?? '').trim().replace(/^@/, '').trim() };
    }
  }
  return null;
}
