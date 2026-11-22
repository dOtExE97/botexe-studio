// CrewCard — Steuerung der Crew-Eidechsen (Twitch, Live-Seite): an/aus, Kapitäns-Boss,
// Test-Crew, Statuszeile (OBS-Szene), Figuren-Liste mit Löschen, Befehlsnamen.
// Die Figuren selbst zeigt das Overlay-Widget; hier steht nur, was die App weiß.
import { useEffect, useState } from 'react';
import { Anchor, Trash2 } from 'lucide-react';
import { toast } from './ToastHost';
import ConfirmButton from './ConfirmButton';
import { crewBossGrundText, crewStatusText, crewTestGrundText, STANDARD_SZENEN_WOERTER, type CrewStatus } from '../../shared/crew-texte';

type Befehle = { crew: string; farbe: string; hut: string; kampf: string; ja: string; nein: string; perk: string; stats: string; boss: string };
interface Konfig { enabled: boolean; befehle: Befehle; szenenWoerter: string[] }
interface Figur { id: string; name: string; level: number; titel: string; xp: number; siege: number }

/** Reihenfolge und Beschriftung der Befehlsfelder. */
const BEFEHL_FELDER: [keyof Befehle, string][] = [
  ['crew', 'Vorstellen'], ['farbe', 'Farbe'], ['hut', 'Hut'], ['kampf', 'Duell fordern'], ['ja', 'Annehmen'],
  ['nein', 'Ablehnen'], ['perk', 'Perk wählen'], ['stats', 'Werte zeigen'], ['boss', 'Boss (nur du/Mods)'],
];

export default function CrewCard() {
  const [cfg, setCfg] = useState<Konfig | null>(null);
  const [status, setStatus] = useState<CrewStatus | null>(null);
  const [liste, setListe] = useState<Figur[]>([]);
  const [szenenText, setSzenenText] = useState('');

  useEffect(() => {
    void window.studio.getSettings().then((s: { crew?: Konfig }) => {
      if (s.crew) { setCfg(s.crew); setSzenenText(s.crew.szenenWoerter.join(', ')); }
    });
    const sync = () => {
      void window.studio.crewStatus().then(setStatus).catch(() => { /* Status optional */ });
      void window.studio.crewListe().then(setListe).catch(() => { /* Liste optional */ });
    };
    sync();
    const t = setInterval(sync, 4000);
    return () => clearInterval(t);
  }, []);

  /** Speichern und den geprüften Stand aus dem Main übernehmen (kaputte Eingaben fallen zurück). */
  const speichern = async (next: Konfig) => {
    setCfg(next);
    const r = await window.studio.updateSettings({ crew: next }) as { ok: boolean; settings?: { crew?: Konfig } };
    const gespeichert = r.settings?.crew;
    if (gespeichert) { setCfg(gespeichert); setSzenenText(gespeichert.szenenWoerter.join(', ')); }
  };

  const bossStarten = async () => {
    const r = await window.studio.crewBossStart();
    if (r.ok) toast('success', '☠️ Käpt\'n ExE entert das Deck!');
    else toast(r.grund === 'kampf-laeuft' ? 'info' : 'warn', crewBossGrundText(r.grund));
  };
  const testCrew = async () => {
    const r = await window.studio.crewTest();
    if (r.ok) toast('info', '🦎 Fünf Test-Eidechsen gehen an Deck – nur im Overlay, nichts wird gespeichert.');
    else toast('warn', crewTestGrundText(r.grund));
  };
  const loeschen = async (f: Figur) => {
    const weg = await window.studio.crewLoeschen(f.id);
    if (weg) { setListe((l) => l.filter((x) => x.id !== f.id)); toast('info', `${f.name} hat die Crew verlassen.`); }
    else toast('warn', `${f.name} steckt gerade in einem Kampf – danach nochmal versuchen.`);
  };

  if (!cfg) return null;

  return (
    <div className="bx-card p-4">
      <div className="mb-3 flex items-center gap-2 text-sm font-bold text-studio-gold"><Anchor size={16} className="text-studio-accent" /> Crew-Eidechsen (Twitch)
        <label className="ml-auto flex cursor-pointer items-center gap-2 text-xs font-normal text-studio-text">
          <input type="checkbox" checked={cfg.enabled} onChange={(e) => void speichern({ ...cfg, enabled: e.target.checked })} className="accent-[#21e6c1]" />
          an
        </label>
      </div>
      <p className="mb-2 text-[11px] text-studio-muted">
        Wer im Twitch-Chat schreibt, steht als kleine Eidechse an Deck, sammelt XP und kann andere zum Duell fordern.
      </p>
      {status && <p className="mb-3 rounded-lg border border-studio-border px-2.5 py-1.5 text-xs text-studio-teal">
        {crewStatusText(status, cfg.szenenWoerter)}{status.enabled ? ` · ${status.anDeck} an Deck` : ''}{status.bossLaeuft ? ' · Boss-Kampf läuft' : ''}
      </p>}

      <div className="mb-3 flex gap-2">
        <button onClick={() => void bossStarten()} disabled={!cfg.enabled} className="flex-1 rounded-lg border border-studio-border py-2 text-xs hover:border-studio-accent/50 disabled:opacity-50">☠️ Boss starten</button>
        <button onClick={() => void testCrew()} disabled={!cfg.enabled} className="flex-1 rounded-lg border border-studio-border py-2 text-xs hover:border-studio-accent/50 disabled:opacity-50">🦎 Test-Crew</button>
      </div>

      {/* Figuren */}
      <div className="mb-3 rounded-lg border border-studio-border p-2.5">
        <div className="mb-1.5 text-xs font-bold text-studio-muted">Die Crew ({liste.length})</div>
        {liste.length === 0
          ? <p className="text-[11px] text-studio-muted">Noch niemand an Bord – die erste Twitch-Nachricht bringt die erste Eidechse.</p>
          : <div className="max-h-48 overflow-y-auto">
            <table className="w-full text-[11px]">
              <thead><tr className="text-left text-studio-muted"><th className="font-normal">Name</th><th className="font-normal">Level</th><th className="font-normal">XP</th><th className="font-normal">Siege</th><th /></tr></thead>
              <tbody>
                {liste.map((f) => (
                  <tr key={f.id} className="border-t border-studio-border/50">
                    <td className="py-1">{f.name}</td>
                    <td title={f.titel}>{f.level}</td>
                    <td className="font-mono">{f.xp.toLocaleString('de-DE')}</td>
                    <td className="font-mono">{f.siege}</td>
                    <td className="text-right">
                      <ConfirmButton onConfirm={() => void loeschen(f)} confirmLabel={`${f.name} samt XP entfernen?`} title="Figur aus der Crew entfernen" className="rounded px-1 hover:text-studio-accent">
                        <Trash2 size={12} />
                      </ConfirmButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>}
      </div>

      {/* Befehle + Szenen */}
      <details className="rounded-lg border border-studio-border p-2.5">
        <summary className="cursor-pointer text-xs font-bold text-studio-muted">Befehle &amp; Szenen</summary>
        <p className="mt-2 text-[11px] text-studio-muted">So heißen die Befehle im Chat (ohne „!“). Groß- und Kleinschreibung zählt nicht.</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {BEFEHL_FELDER.map(([k, label]) => (
            <label key={k} className="text-[11px] text-studio-muted">{label}
              <input value={cfg.befehle[k]}
                onChange={(e) => setCfg({ ...cfg, befehle: { ...cfg.befehle, [k]: e.target.value } })}
                onBlur={() => void speichern(cfg)}
                className="bx-input mt-1 w-full font-mono text-xs" />
            </label>
          ))}
        </div>
        <label className="mt-2 block text-[11px] text-studio-muted">Szenen, in denen die Crew an Deck ist (Teil des OBS-Szenennamens, mit Komma getrennt)
          <input value={szenenText} onChange={(e) => setSzenenText(e.target.value)}
            onBlur={() => {
              const woerter = szenenText.split(',').map((w) => w.trim()).filter((w) => w !== '');
              if (!woerter.length) toast('info', `Ohne Szenen-Wörter gelten die Standard-Wörter: ${STANDARD_SZENEN_WOERTER.join(', ')}.`);
              void speichern({ ...cfg, szenenWoerter: woerter.length ? woerter : [...STANDARD_SZENEN_WOERTER] });
            }}
            className="bx-input mt-1 w-full text-xs" />
        </label>
      </details>
    </div>
  );
}
