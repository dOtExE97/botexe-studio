// LivePage — verbinden, zuschauen, testen. Test-Werkzeuge sind bewusst
// immer sichtbar (Single-User-Tool, keine versteckten Dev-Gates).
import { useEffect, useState, type ComponentType } from 'react';
import GiveawayCard from '../components/GiveawayCard';
import GamesCard from '../components/GamesCard';
import CrewCard from '../components/CrewCard';
import TriggerLogCard from '../components/TriggerLogCard';
import { Radio, Gift, UserPlus, MessageSquare, Heart, Wifi, WifiOff, CircleDot, Square, Play, Star, Share2, RotateCcw, ChevronDown, ChevronUp, Trophy } from 'lucide-react';
import SetupChecklist from '../components/SetupChecklist';
import type { useStudio } from '../hooks/useStudio';
import ConfirmButton from '../components/ConfirmButton';
import Sparkline from '../components/Sparkline';
import SystemAmpel from '../components/SystemAmpel';
import { toast } from '../components/ToastHost';
import type { StudioEvent } from '@botexe/trigger-engine';

const BADGE_FALLBACK = { label: 'EREIGNIS', cls: 'bg-studio-raised text-studio-muted' };

const EVENT_BADGE: Record<string, { label: string; cls: string }> = {
  chat: { label: 'CHAT', cls: 'bg-studio-raised text-studio-muted' },
  gift: { label: 'GESCHENK', cls: 'bg-studio-accent/20 text-studio-accent' },
  follow: { label: 'FOLLOW', cls: 'bg-studio-teal/20 text-studio-teal' },
  sub: { label: 'TEAMHERZ', cls: 'bg-studio-gold/20 text-studio-gold' },
  like: { label: 'LIKE', cls: 'bg-pink-500/20 text-pink-400' },
  share: { label: 'GETEILT', cls: 'bg-sky-500/20 text-sky-400' },
  viewer_count: { label: 'ZUSCHAUER', cls: 'bg-studio-raised text-studio-muted' },
};

function describeEvent(e: StudioEvent): string {
  const who = e.user?.nickname ?? '';
  switch (e.type) {
    case 'chat':
      return `${who}: ${e.text}`;
    case 'gift':
      return `${who} schickt ${e.gift?.count && e.gift.count > 1 ? `${e.gift.count}× ` : ''}${e.gift?.slug} (+${e.gift?.totalCoins} Coins)`;
    case 'follow':
      return `${who} folgt jetzt`;
    case 'sub':
      return `${who} ist jetzt Superfan`;
    case 'like':
      return `${who} liked (+${e.likeCount}) — gesamt ${e.totalLikes}`;
    case 'share':
      return `${who} hat den Stream geteilt`;
    case 'viewer_count':
      return `${e.viewerCount} Zuschauer`;
    default:
      return e.type;
  }
}

// Avatar-/Gift-Bilder für Test-Events als Data-URLs — kein Netz nötig,
// aber die Widgets zeigen echte Bilder wie im Live-Betrieb.
function svgAvatar(initial: string, bg: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="${bg}"/><text x="32" y="42" font-family="Arial Black" font-size="30" fill="#fff" text-anchor="middle">${initial}</text></svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}
function svgEmoji(emoji: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><text x="48" y="68" font-size="56" text-anchor="middle">${emoji}</text></svg>`;
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`;
}

const AVATARS = {
  test: svgAvatar('T', '#e8543f'),
  spender: svgAvatar('B', '#7c3aed'),
  fan: svgAvatar('F', '#21a179'),
  chatter: svgAvatar('C', '#2563eb'),
  liker: svgAvatar('L', '#db2777'),
};

/** Rohe (meist englische) Verbindungsfehler → deutscher Klartext mit nächstem
 *  Schritt. Unbekannte Fehler laufen unverändert durch. */
function friendlyConnectError(raw: string): string {
  const r = raw.toLowerCase();
  if (r.includes('business plan') || r.includes('sign') && r.includes('key')) {
    return 'Der TikTok-Sign-Server verlangt einen Key. Hol dir den GRATIS Community-Key: Einstellungen → TikTok-Verbindung → „Gratis-Key holen".';
  }
  if (r.includes('unauthorized') || r.includes('invalid') && r.includes('key') || r.includes('api key')) {
    return 'Dein eulerstream-Key wird nicht akzeptiert — prüfe unter Einstellungen → TikTok-Verbindung, ob er vollständig eingefügt ist (beginnt mit „euler_").';
  }
  if (r.includes("isn't live") || r.includes('not currently live') || r.includes('nicht live')) {
    return 'Du bist gerade nicht live — kein Fehler: die App verbindet automatisch, sobald du live gehst.';
  }
  if (r.includes('user') && (r.includes('not found') || r.includes('not exist')) || r.includes('room not found')) {
    return 'TikTok-Name nicht gefunden — prüfe die Schreibweise (der Nutzername ohne @, nicht der Anzeigename).';
  }
  if (r.includes('fetch failed') || r.includes('enotfound') || r.includes('network') || r.includes('timeout') || r.includes('eai_again')) {
    return 'Keine Verbindung zum Server — prüfe deine Internet-Verbindung und versuch es nochmal.';
  }
  return raw;
}

export default function LivePage({ studio }: { studio: ReturnType<typeof useStudio> }) {
  const [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [testChat, setTestChat] = useState('');
  const [chatText, setChatText] = useState('');
  const [tiktokIn, setTiktokIn] = useState(false);
  const [keySet, setKeySet] = useState(true); // default true → keine Warnung vor dem Laden
  const [range, setRange] = useState<'week' | 'month' | 'year'>('week');
  const [history, setHistory] = useState<{ coins: number; gifts: number; likes: number; chats: number; follows: number; sessions: number } | null>(null);
  // Vor dem Verbinden sind Statistiken/Spiele/Giveaway nutzlos → offline
  // eingeklappt, damit der Erst-Bildschirm auf „was tun" fokussiert. Aufklappbar.
  const [liveToolsOpen, setLiveToolsOpen] = useState(false);

  // Zeitraum-Zusammenfassung laden (auch bei laufenden Stats aktualisieren).
  useEffect(() => {
    let alive = true;
    const load = () => void window.studio.getStatsHistory(range).then((h) => { if (alive) setHistory(h as typeof history); });
    load();
    const iv = setInterval(load, 15000);
    return () => { alive = false; clearInterval(iv); };
  }, [range, studio.stats]);

  useEffect(() => {
    void window.studio.getSettings().then((s: { lastUsername: string; tiktokLoggedIn?: boolean; tiktokSignKeySet?: boolean }) => {
      if (s.lastUsername) setUsername(s.lastUsername);
      setTiktokIn(!!s.tiktokLoggedIn);
      setKeySet(!!s.tiktokSignKeySet);
    });
    // Key-Assistent hat gespeichert → Gate sofort freigeben (ohne Seitenwechsel).
    const onKeySaved = () => setKeySet(true);
    window.addEventListener('bx-key-saved', onKeySaved);
    return () => window.removeEventListener('bx-key-saved', onKeySaved);
  }, []);

  const connected = studio.status.status === 'connected';
  // „Warte auf Live" = die App verbindet von selbst — Button muss dieselbe
  // Sprache sprechen wie die Status-Pille oben (sonst wirkt er wie „nochmal klicken").
  const waitingForLive = studio.status.status === 'reconnecting' && studio.status.detail === 'warte auf Live';

  const toggleConnect = async () => {
    setBusy(true);
    setError('');
    try {
      if (connected || waitingForLive) {
        await window.studio.platformDisconnect();
      } else {
        const result = await window.studio.platformConnect(username.trim());
        if (!result.ok) {
          const msg = friendlyConnectError(result.error ?? 'Verbindung fehlgeschlagen');
          setError(msg);
          toast('error', msg);
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const t = studio.stats?.totals;

  return (
    <div className="flex h-full flex-col gap-5 p-6">
      {/* Startklar-Check: die 4 Schritte prüfen sich selbst ab + Live-Alarm bei unsichtbarem Overlay */}
      <SetupChecklist connected={connected} />

      {/* Kopfzeile + Connect */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 font-display text-xl uppercase">
          <Radio size={20} className="text-studio-accent" /> Live-Cockpit
          <button
            onClick={() => window.dispatchEvent(new CustomEvent('bx-setup-show'))}
            title="Startklar-Check wieder einblenden"
            className="grid h-5 w-5 place-items-center rounded-full border border-studio-border text-[11px] text-studio-muted hover:border-studio-accent hover:text-studio-accent"
          >
            ?
          </button>
        </h1>
        <div className="flex flex-wrap items-center gap-3">
          {error && <span className="text-xs text-studio-accent">{error}</span>}
          <div className="bx-input flex w-auto items-center gap-1 !py-0 !pr-0">
            <span className="pl-1 font-display text-studio-muted">@</span>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !busy && username && void toggleConnect()}
              placeholder="dein TikTok-Name"
              disabled={connected}
              className="w-52 bg-transparent py-2.5 pr-3 text-sm outline-none placeholder:text-studio-muted/50 disabled:opacity-60"
            />
          </div>
          {!keySet && !connected && !waitingForLive ? (
            // Ohne Key führt „Verbinden" garantiert in einen Fehler → stattdessen
            // der EINE richtige nächste Schritt: der geführte Key-Assistent.
            <button
              onClick={() => window.dispatchEvent(new CustomEvent('bx-key-wizard'))}
              className="bx-btn-accent px-5 py-2.5 font-display text-sm tracking-wide"
            >
              🔑 ZUERST GRATIS-KEY HOLEN →
            </button>
          ) : (
            <button
              onClick={() => void toggleConnect()}
              disabled={busy || (!connected && !waitingForLive && !username.trim())}
              className={
                connected || waitingForLive
                  ? 'bx-pill border-studio-border px-5 py-2.5 font-display text-sm tracking-wide hover:text-studio-text disabled:opacity-40'
                  : 'bx-btn-accent px-5 py-2.5 font-display text-sm tracking-wide disabled:opacity-40'
              }
            >
              {connected || waitingForLive ? <WifiOff size={15} /> : <Wifi size={15} />}
              {busy ? '…' : connected ? 'TRENNEN' : waitingForLive ? 'WARTE AUF LIVE — ABBRECHEN' : 'MIT TIKTOK VERBINDEN'}
            </button>
          )}
        </div>
      </div>

      {/* Live-Werkzeuge (Statistiken, Spiele, Giveaway, Chat-Senden): offline
          eingeklappt — vor dem Verbinden ohnehin ohne Funktion. Verbunden: immer offen. */}
      {!connected && !liveToolsOpen ? (
        <button
          onClick={() => setLiveToolsOpen(true)}
          className="flex items-center gap-2 rounded-lg border border-dashed border-studio-border bg-studio-raised/20 px-4 py-2.5 text-left text-xs text-studio-muted hover:border-studio-accent/40 hover:text-studio-text"
        >
          <ChevronDown size={14} className="flex-none" />
          <span><b className="text-studio-text/80">Live-Werkzeuge</b> — Statistiken, Chat-Spiele, Giveaway &amp; Chat-Senden. Werden aktiv, sobald du verbunden bist. <span className="text-studio-muted/70">(zum Ansehen aufklappen)</span></span>
        </button>
      ) : (
        <>
          {!connected && (
            <button
              onClick={() => setLiveToolsOpen(false)}
              className="flex items-center gap-2 self-start rounded-lg px-2 py-1 text-[11px] text-studio-muted hover:text-studio-text"
            >
              <ChevronUp size={13} /> Live-Werkzeuge einklappen <span className="text-studio-muted/80">(erst live nützlich)</span>
            </button>
          )}

      {/* Ranglisten-Platz + System-Ampel — beides auf einen Blick, ohne suchen. */}
      <div className="flex flex-wrap items-stretch gap-3">
        {/* ALLE Ranglisten nebeneinander. TikTok führt mehrere gleichzeitig, und
            erst das Nebeneinander sagt etwas: „Platz 3 in der Stunde, aber 47
            am Tag" heißt, es läuft gerade außergewöhnlich gut. */}
        {studio.rangListe.filter((r) => r.artNr !== studio.rang?.artNr).slice(0, 3).map((r) => (
          <div key={r.artNr} className="bx-card flex items-center gap-2.5 px-3 py-3">
            <div>
              <div className="text-[10px] uppercase tracking-[0.28em] text-studio-muted">{r.art}</div>
              <div className="flex items-baseline gap-2">
                <span className="text-xl leading-none text-studio-text" style={{ fontFamily: 'var(--font-chunky)' }}>
                  #{r.platz}
                </span>
                {r.restSek > 0 && (
                  <span className="font-mono text-[10px] text-studio-muted">
                    noch {r.restSek >= 3600
                      ? `${Math.floor(r.restSek / 3600)} h`
                      : `${Math.max(1, Math.round(r.restSek / 60))} min`}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
        {studio.rang && (
          <div className="bx-card flex items-center gap-3 px-4 py-3">
            <Trophy size={20} className="flex-none text-studio-gold" />
            <div>
              <div className="text-[10px] uppercase tracking-[0.28em] text-studio-muted">{studio.rang.art}</div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl leading-none text-studio-gold" style={{ fontFamily: 'var(--font-chunky)' }}>
                  #{studio.rang.platz}
                </span>
                {studio.rang.restSek > 0 && (
                  <span className="font-mono text-[10px] text-studio-muted">
                    noch {studio.rang.restSek >= 3600
                      ? `${Math.floor(studio.rang.restSek / 3600)} h ${Math.round((studio.rang.restSek % 3600) / 60)} min`
                      : `${Math.max(1, Math.round(studio.rang.restSek / 60))} min`}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
        <SystemAmpel verbunden={studio.status.status === 'connected'} />
      </div>

      {/* Stats-Karten */}
      <div className="grid grid-cols-7 gap-3">
        {[
          { label: 'Zuschauer', value: t?.viewers ?? 0, peak: t?.peakViewers, kurve: null },
          { label: 'Gesamt dabei', value: t?.uniqueViewers ?? 0, kurve: null },
          { label: 'Coins', value: t?.coins ?? 0, kurve: studio.verlauf.map((v) => v.coins) },
          { label: 'Gifts', value: t?.gifts ?? 0, kurve: null },
          { label: 'Follower', value: t?.follows ?? 0, kurve: null },
          { label: 'Likes', value: t?.likes ?? 0, kurve: studio.verlauf.map((v) => v.likes) },
          { label: 'Kommentare', value: t?.chats ?? 0, kurve: null },
        ].map((card) => (
          <div key={card.label} className="bx-card overflow-hidden p-4">
            <div
              className="pointer-events-none absolute -right-6 -top-8 h-20 w-20 rounded-full bg-studio-accent/15 blur-2xl"
              aria-hidden
            />
            <div className="text-[10px] uppercase tracking-[0.3em] text-studio-muted">{card.label}</div>
            <div
              className="mt-1 text-3xl leading-none text-studio-text"
              style={{ fontFamily: 'var(--font-chunky)' }}
            >
              {card.value.toLocaleString('de-DE')}
            </div>
            {card.peak !== undefined && card.peak > 0 && (
              <div className="mt-1 font-mono text-[10px] text-studio-muted">Peak {card.peak}</div>
            )}
            {/* Zuwachs der letzten halben Stunde — zeigt, ob gerade etwas
                passiert. Der reine Gesamtstand steigt immer und sieht auch bei
                totem Stream nach Erfolg aus. */}
            {card.kurve && card.kurve.length > 2 && (
              <div className="mt-1.5 text-studio-accent" title="Zuwachs der letzten ~30 Minuten">
                <Sparkline werte={card.kurve} />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Zeitraum-Übersicht (Woche/Monat/Jahr) — summiert vergangene Streams + laufende Session */}
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-studio-border bg-studio-raised/30 px-4 py-2.5">
        <span className="text-[10px] uppercase tracking-[0.3em] text-studio-muted">Zeitraum</span>
        <div className="flex overflow-hidden rounded-md border border-studio-border">
          {([['week', 'Woche'], ['month', 'Monat'], ['year', 'Jahr']] as const).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setRange(id)}
              className={`px-3 py-1 text-[11px] font-semibold transition-colors ${range === id ? 'bg-studio-accent/20 text-studio-accent' : 'text-studio-muted hover:bg-studio-raised'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-1 flex-wrap items-center gap-x-5 gap-y-1 font-mono text-xs text-studio-muted">
          {history ? (
            <>
              <span><b className="text-studio-gold">{history.coins.toLocaleString('de-DE')}</b> Coins</span>
              <span><b className="text-studio-text">{history.gifts.toLocaleString('de-DE')}</b> Gifts</span>
              <span><b className="text-studio-text">{history.likes.toLocaleString('de-DE')}</b> Likes</span>
              <span><b className="text-studio-text">{history.follows.toLocaleString('de-DE')}</b> Follower</span>
              <span><b className="text-studio-text">{history.chats.toLocaleString('de-DE')}</b> Kommentare</span>
              <span className="text-studio-muted/80">· {history.sessions} Stream{history.sessions === 1 ? '' : 's'}</span>
            </>
          ) : (
            <span>Lade…</span>
          )}
        </div>
        <button
          onClick={() => void window.studio.exportStatsCsv()}
          className="bx-pill ml-auto text-[11px] hover:text-studio-teal"
          title="Komplette Stream-Historie als CSV exportieren (Excel/Tabelle)"
        >
          CSV
        </button>
      </div>

      {/* Chat-Spiele — Quiz/Hangman/TicTacToe/4-Gewinnt starten */}
      <GamesCard />

      {/* Crew-Eidechsen (Twitch) — Figuren an Deck, Duelle, Kapitäns-Boss */}
      <CrewCard />

      {/* Giveaway / Verlosung — Teilnehmer sammeln + Gewinner ziehen */}
      <GiveawayCard />

      {/* Chat-Nachricht senden (braucht TikTok-Login in den Einstellungen) */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const text = chatText.trim();
          if (!text) return;
          void window.studio.sendChat(text).then((r: { ok: boolean; error?: string }) => {
            if (r.ok) { setChatText(''); toast('success', 'Nachricht gesendet.'); }
            else toast('error', r.error ?? 'Senden fehlgeschlagen.');
          });
        }}
        className="flex items-center gap-2"
      >
        <MessageSquare size={15} className="flex-none text-studio-muted" />
        <input
          value={chatText}
          onChange={(e) => setChatText(e.target.value)}
          maxLength={150}
          disabled={!tiktokIn}
          placeholder={tiktokIn ? 'Nachricht in deinen TikTok-Chat schreiben…' : 'Zum Chat-Senden erst anmelden: Einstellungen → mit TikTok anmelden'}
          className="bx-input flex-1 disabled:cursor-not-allowed disabled:opacity-50"
        />
        <button type="submit" disabled={!tiktokIn} className="bx-pill px-4 hover:text-studio-teal disabled:opacity-40">Senden</button>
      </form>
        </>
      )}

      {/* Event-Feed + Trigger-Protokoll + Test-Panel — auch offline nützlich
          (Test-Events laufen durch die ganze Kette, Overlay reagiert ohne Live). */}
      <div className="grid min-h-0 flex-1 grid-cols-[1fr_1fr_280px] gap-4">
        <section className="bx-card flex min-h-0 flex-col overflow-hidden">
          <h2 className="border-b border-studio-border px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.3em] text-studio-gold">
            Live-Feed
          </h2>
          <div className="flex flex-1 flex-col-reverse overflow-y-auto p-3">
            <div className="flex flex-col gap-1">
              {studio.feed.length === 0 && (
                <p className="py-8 text-center text-xs text-studio-muted">
                  Noch keine Events — verbinde dich oder schick ein Test-Event.
                </p>
              )}
              {studio.feed.map(({ key, event }) => {
                const badge = EVENT_BADGE[event.type] ?? BADGE_FALLBACK;
                return (
                  <div key={key} className="flex items-baseline gap-2 px-1 py-0.5 text-[13px]">
                    <span className={`clip-slant flex-none px-1.5 py-0.5 text-[9px] font-bold tracking-wider ${badge.cls}`}>
                      {badge.label}
                    </span>
                    <span className="min-w-0 truncate text-studio-text/90">{describeEvent(event)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Trigger-Live-Protokoll: was hat warum gefeuert */}
        <TriggerLogCard />

        {/* Test-Werkzeuge */}
        <section className="bx-card flex flex-col gap-2 p-4">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.3em] text-studio-gold">Testen ohne Live</h2>
          <p className="mb-1 text-[11px] leading-relaxed text-studio-muted">
            Schickt echte Events durch die komplette Kette — Trigger, Overlay und Sounds reagieren wie im Stream.
          </p>
          {[
            { label: 'Test-Gift (1 Coin)', icon: Gift, event: { type: 'gift', ts: 0, user: { id: 'test', nickname: 'TestUser', profilePic: AVATARS.test }, gift: { slug: 'Rose', count: 1, coinsPerUnit: 1, totalCoins: 1, icon: svgEmoji('🌹') } } },
            { label: 'Test-Gift (500 Coins)', icon: Gift, event: { type: 'gift', ts: 0, user: { id: 'spender', nickname: 'BigSpender', profilePic: AVATARS.spender }, gift: { slug: 'Lion', count: 1, coinsPerUnit: 500, totalCoins: 500, icon: svgEmoji('🦁') } } },
            { label: 'Test-Follow', icon: UserPlus, event: { type: 'follow', ts: 0, user: { id: 'fan', nickname: 'NeuerFan', profilePic: AVATARS.fan } } },
            { label: 'Test-Chat', icon: MessageSquare, event: { type: 'chat', ts: 0, user: { id: 'chatter', nickname: 'Chatter', profilePic: AVATARS.chatter }, text: 'Das Overlay sieht stark aus! 🔥' } },
            { label: 'Test-Likes (+50)', icon: Heart, event: { type: 'like', ts: 0, user: { id: 'liker', nickname: 'Liker', profilePic: AVATARS.liker }, likeCount: 50, totalLikes: 0 } },
            { label: 'Test-Sub', icon: Star, event: { type: 'sub', ts: 0, user: { id: 'subber', nickname: 'SuperSub', profilePic: AVATARS.fan } } },
            { label: 'Test-Share', icon: Share2, event: { type: 'share', ts: 0, user: { id: 'sharer', nickname: 'Teiler', profilePic: AVATARS.chatter } } },
          ].map((btn) => {
            const BtnIcon = btn.icon as ComponentType<{ size?: number; className?: string }>;
            return (
              <button
                key={btn.label}
                onClick={() => void window.studio.sendTestEvent(btn.event as unknown as Record<string, unknown>)}
                className="flex items-center gap-2 rounded-lg border border-studio-border bg-studio-raised px-3 py-2 text-left text-xs text-studio-text transition-colors hover:border-studio-accent/50 hover:text-studio-accent"
              >
                <BtnIcon size={14} className="flex-none text-studio-accent" />
                {btn.label}
              </button>
            );
          })}
          {/* Freitext-Chat: damit lassen sich !Befehle (Trigger & Einlösungen) testen */}
          <form
            className="flex gap-1.5"
            onSubmit={(e) => {
              e.preventDefault();
              const text = testChat.trim();
              if (!text) return;
              void window.studio.sendTestEvent({
                type: 'chat', ts: 0,
                user: { id: 'chatter', nickname: 'Chatter', profilePic: AVATARS.chatter },
                text,
              } as unknown as Record<string, unknown>);
              setTestChat('');
            }}
          >
            <input
              value={testChat}
              onChange={(e) => setTestChat(e.target.value)}
              placeholder="Eigene Test-Nachricht, z.B. !spin"
              className="bx-input flex-1"
            />
            <button type="submit" className="bx-pill text-[11px] hover:text-studio-teal">
              <MessageSquare size={13} /> Senden
            </button>
          </form>
          <div className="mt-2 border-t border-studio-border pt-3">
            <ConfirmButton
              onConfirm={() => { void window.studio.resetSession(); toast('success', 'Session zurückgesetzt — Zähler, Overlay & laufende Spiele sind wieder leer.'); }}
              confirmLabel="Zähler & Overlay leeren?"
              className="bx-pill mb-3 w-full justify-center text-[11px] hover:text-studio-accent"
              title="Session-Stats, Bestenlisten und Overlay-Inhalte auf null (z.B. nach Test-Events). Loyalty-Punkte bleiben."
            >
              <RotateCcw size={13} /> Session zurücksetzen
            </ConfirmButton>
            <h3 className="mb-2 text-[10px] uppercase tracking-[0.3em] text-studio-muted">Replay</h3>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => void window.studio.replayRecordStart()} className="bx-pill text-[11px] hover:text-studio-accent">
                <CircleDot size={13} /> Aufnahme
              </button>
              <button onClick={() => void window.studio.replayRecordStop()} className="bx-pill text-[11px] hover:text-studio-accent">
                <Square size={13} /> Stop+Save
              </button>
              <button onClick={() => void window.studio.replayPlay(1)} className="bx-pill text-[11px] hover:text-studio-teal">
                <Play size={13} /> Abspielen
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
