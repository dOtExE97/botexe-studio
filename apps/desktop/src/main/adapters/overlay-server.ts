// overlay-server.ts — hostet den EINEN Overlay-Link für TikTok Live Studio:
//   http://127.0.0.1:<port>/overlay?token=…  (transparenter Canvas, 1920×1080)
// plus WebSocket (/ws) für Live-Events/Layout/Actions und statische Files
// (Overlay-Runtime + Widget-Kit).
//
// Übernommen aus botexe-app, mit Fixes:
// • H8: Ping/Pong-Heartbeat — tote TTLS-Verbindungen werden terminiert.
// • H8-Leak: EIN persistenter Bus-Subscribe, der über das Client-Set iteriert
//   (statt einer Subscribe-Closure pro Client gegen MaxListeners).
// • H6: Backpressure — Clients mit vollem Send-Buffer bekommen Event-
//   Nachrichten gedroppt statt unbegrenzt gepuffert.
// • Kein Electron-Import — Pfade kommen rein, dadurch ohne Electron testbar.
import express, { type Express, type Request, type Response, type NextFunction } from 'express';
import { createServer, type Server } from 'node:http';
import { WebSocketServer, type WebSocket } from 'ws';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { passtZuPlattform, type OverlayLayout, type OverlayPlattform, type MomentPayload } from '@botexe/overlay-engine';
import type { Plattform, StudioEvent, TriggerAction } from '@botexe/trigger-engine';
import type { EventBus } from '../core/event-bus';
import { log, darfMelden } from '../core/logger';
import { TTLS_HOST } from '../services/ttls-link';
import { isAllowedMyInstantsMp3, MAX_DOWNLOAD_BYTES } from '../services/myinstants';
import {
  istWerbeLaenge, istChatModus, WERBE_LAENGEN, CHAT_MODI,
  type TwitchAktionAnfrage, type TwitchAktionErgebnis,
} from '../services/twitch-aktionen';
import { zaehlerAnfrage } from '../services/zaehler-anfrage';

export type OverlayMessage =
  | { kind: 'hello'; version: string; seed: string } // App-Version (Reload-Handshake) + Session-Seed für deterministische Spiele
  | { kind: 'layout'; layout: OverlayLayout }
  | { kind: 'event'; event: StudioEvent }
  // plattform = die des auslösenden Ereignisses; fehlt = an alle Overlays.
  | { kind: 'action'; ruleId: string; action: TriggerAction; plattform?: Plattform }
  | { kind: 'stats'; stats: unknown }
  | { kind: 'spotify'; state: unknown } // Now-Playing fürs Spotify-Widget
  | { kind: 'reset'; seed: string } // neuer Stream → Overlay-Zähler/Top-Listen zurücksetzen + neuer Session-Seed
  // Premium-Einblender fürs action-screen. plattform wie bei `action`: die des
  // auslösenden Ereignisses/Zuschauers; fehlt = an alle Overlays.
  | { kind: 'moment'; moment: MomentPayload; plattform?: Plattform }
  | { kind: 'game-state'; gameKind: string; state: unknown } // Spielzustand fürs Spiel-Widget
  | { kind: 'game-event'; gameKind: string; event: string; payload?: unknown }; // Spiel-Effekt (win/reveal …)

/** WS-Origin-Whitelist (CSWSH-Schutz): nur lokale Overlay-Hosts. Origin-lose
 *  Verbindungen werden separat (vor dem Aufruf) erlaubt. */
export function isAllowedWsOrigin(origin: string): boolean {
  try {
    const h = new URL(origin).hostname.toLowerCase();
    // TTLS_HOST aus ttls-link.ts importiert statt als zweites Literal geführt
    // (war vorher 'localtest.me' fest verdrahtet — bei einer künftigen
    // Änderung von TTLS_HOST wäre diese Origin-Prüfung sonst NICHT
    // mitgezogen worden und hätte TTLS-Overlays ausgesperrt).
    return h === '127.0.0.1' || h === 'localhost' || h === TTLS_HOST || h.endsWith(`.${TTLS_HOST}`);
  } catch {
    return false;
  }
}

export interface OverlayServerOptions {
  /** 0 = freier Port (Tests); sonst Wunsch-Port mit Fallback +1…+10. */
  port: number;
  host?: string;
  /** Fester Auth-Token (persistent über Neustarts). Leer = zufällig generiert. */
  token?: string;
  /** Verzeichnis mit overlay.html + runtime.js (overlay-engine/runtime). */
  runtimeDir: string;
  /** Verzeichnis mit Widget-JS/CSS (widget-kit). */
  widgetDir: string;
  /** 0 = Heartbeat aus (Tests); Default 30s. */
  heartbeatMs?: number;
  /** App-Version — beim Connect an die Runtime gesendet; wechselt sie (Update),
   *  lädt die Browser-Quelle automatisch neu und holt den frischen Overlay-Code. */
  appVersion?: string;
  /** Layout zu einer Profil-ID (undefined = Default-Profil). */
  getLayout: (id?: string) => OverlayLayout | null;
  /** ID des Default-Profils (für den Link ohne profile-Param). */
  getDefaultLayoutId: () => string | null;
  /** Initial-Stats für Late-Joiner (Leaderboard/Goal nicht leer nach Overlay-Reload). */
  getStats?: () => unknown;
  /** Sound-Files (mp3/wav/ogg/m4a) — NUR ausgeliefert, abgespielt wird im App-Renderer. */
  soundsDir?: string;
  /** TTS-Cache (mp3) — gleiche Schiene wie Sounds, Wiedergabe im App-Renderer. */
  ttsDir?: string;
  /** Eigene Medien (Bilder/Videos) — fürs Media-Widget im Overlay. */
  mediaDir?: string;
  /** Lokal gespeicherte Gift-Bilder — überleben ablaufende TikTok-CDN-URLs. */
  giftImagesDir?: string;
  /** Lokal gespeicherte Sticker-Bilder — gleiche Begründung wie oben. */
  stickerImagesDir?: string;
  /** Herz-Animationen (.webm mit Alpha): mehrere Ordner — gebündelt (assets,
   *  read-only) UND nachgeladen (userData). Die Route sucht der Reihe nach. */
  herzAnimDirs?: string[];
  /** Spotify-OAuth-Redirect-Callback (ohne Token-Auth — Spotify redirectet pur). */
  onSpotifyCallback?: (code: string, state: string) => Promise<{ ok: boolean; error?: string }>;
  /** Letzter Now-Playing-Stand für Late-Joiner (Spotify-Widget startet nicht leer). */
  getSpotifyState?: () => unknown;
  /** P3c-Audit: laufendes Chat-Spiel (Quiz/Bingo/Hangman/…) für Late-Joiner —
   *  ohne diesen Pull verschwindet ein laufendes Spiel aus dem Overlay, sobald
   *  die Browser-Quelle neu lädt (siehe Kommentar an der Rehydrierungsstelle). */
  getGameState?: () => { kind: string; state: unknown } | null;
  /** P3c-Audit: gleicher Zweck für den Boss-Kampf (eigener Zustand in studio.ts,
   *  nicht Teil von GameService). */
  getBossState?: () => unknown;
  /** Crew-Eidechsen (Twitch): Figuren an Deck + laufender Kapitäns-Boss inkl. Restzeit
   *  — eine später gestartete Browser-Quelle zeigt sofort den aktuellen Stand. */
  getCrewState?: () => unknown;
  /** Anzahl verbundener Overlay-Clients hat sich geändert (connect/disconnect)
   *  — z.B. um bedarfsabhängiges Polling (Spotify) an/aus zu schalten. */
  onClientCountChange?: (count: number) => void;
  /** Spiel-Widgets (Bingo/Zahlenraten) lösen Sounds über die App aus. */
  /** plattform = die des Overlays (Layout), das den Ton auslöst — für „Ton nach Plattform trennen“. */
  onWidgetSound?: (soundId: string, plattform?: OverlayPlattform) => void;
  /** Spiel-Sieg (z.B. Zahlen-Raten) — winId dedupliziert über OBS+TTLS+Vorschau. */
  onGameWin?: (winId: string, user: { id: string; nickname: string; profilePic?: string }) => void;
  /** Gift-Katalog (slug → Bild/Coins) — fürs Bingo & die Galerie. */
  getGiftCatalog?: () => Record<string, unknown>;
  /** Geschenk-Regeln für das Geschenk-Menü — BEWUSST ohne Aktions-Parameter. */
  getTriggerRules?: () => unknown[];
  /** Sport-Liveticker: Spiele eines Wettbewerbs (gecacht im Main). */
  getSportMatches?: (provider: string, competition: string) => Promise<unknown>;
  getSportStandings?: (provider: string, competition: string) => Promise<unknown>;
  /** Stream-Deck/Fernsteuerung: Panel-Knöpfe auflisten + per ID auslösen. */
  listPanelButtons?: () => Array<{ id: string; label: string }>;
  firePanelButton?: (id: string) => boolean;
  /** KI-/Steuer-API: aggregierter Zustand lesen + validierte Aktion ausführen. */
  getApiStatus?: () => Record<string, unknown>;
  runApiAction?: (action: unknown) => { ok: boolean; error?: string };
  /** Twitch-Streamer-Aktionen (Clip, Marker, Werbung, Shoutout, Chat-Modi)
   *  für Stream Deck & Co. — Werte sind schon geprüft (twitch-aktionen.ts). */
  twitchAktion?: (a: TwitchAktionAnfrage) => Promise<TwitchAktionErgebnis>;
}

const FILE_NAME_RE = /^[a-zA-Z0-9_.-]+\.(js|css|html|woff2?)$/;
/** Ab diesem Send-Buffer-Stand werden Event-Messages gedroppt (H6). */
const BACKPRESSURE_BYTES = 512 * 1024;

interface TrackedClient {
  ws: WebSocket;
  isAlive: boolean;
  /** Welches Profil dieser Client anzeigt — Layout-Broadcasts sind profil-gefiltert. */
  profileId: string;
  /** „Vorschau in der App" | „TikTok Live Studio" | „OBS/Browser-Quelle" —
   *  siehe herkunftAus(). Steht in jeder Zeile, die diesen Client betrifft. */
  herkunft: string;
  /** Verworfene Live-Ereignisse seit der letzten Meldung (siehe sendTo). */
  verworfen?: number;
  /** Plattform des angezeigten Layouts (undefined = alle). Zwischengespeichert,
   *  weil getLayout() die Layout-Datei von der Platte liest und validiert — je
   *  Ereignis × Quelle wäre das bei einer Geschenke-Flut hunderte Lesungen pro
   *  Sekunde. Aktualisiert bei jedem Layout-Versand an diesen Client
   *  (Verbinden, broadcastLayout nach Save/Default-Wechsel, rebroadcastLayouts). */
  plattform?: OverlayPlattform;
  /** true = mindestens eine Ebene dieses Layouts will Ereignisse ALLER
   *  Plattformen (Ebenen-Eigenschaft `allePlattformen`, z.B. die gemeinsame
   *  Chat-Box im Twitch-Overlay). Dann bekommt die Quelle auch Fremdes — aber
   *  markiert mit `fremd: true`, und die Runtime reicht es NUR an diese Ebenen
   *  weiter. Alle anderen Widgets sehen weiter nur ihre eigene Plattform. */
  mischt?: boolean;
}

/** Merkt sich am Client, was für die Ereignis-Filterung zählt. */
function merkeLayout(client: TrackedClient, layout: OverlayLayout | null | undefined): void {
  client.plattform = layout?.plattform;
  client.mischt = !!layout?.layers?.some((l) => l.visible !== false && (l.props as Record<string, unknown> | undefined)?.allePlattformen === true);
}

/** Woher kommt diese Browser-Quelle? Die Unterscheidung ist im Alltag zentral:
 *  Solange die Overlay-SEITE in der App offen ist, zählt sie als Client — die
 *  Warnung „kein Overlay verbunden" bleibt dann aus, obwohl im Stream gar
 *  nichts hängt. Origin verrät den Unterschied: Die Vorschau läuft im
 *  App-Fenster, TikTok Live Studio über localtest.me, OBS schickt gar keinen. */
function herkunftAus(origin: string, userAgent: string, preview: boolean): string {
  if (preview) return 'Vorschau in der App';
  if (/localtest\.me/i.test(origin)) return 'TikTok Live Studio';
  if (/^file:\/\//i.test(origin) || /Electron/i.test(userAgent)) return 'Vorschau in der App';
  if (!origin) return 'OBS/Browser-Quelle';
  return origin;
}

export class OverlayServer {
  /** Merker gegen Log-Flut: Warnung „kein Overlay verbunden" nur einmal je
   *  Phase ohne Clients (s. broadcast). Fällt beim nächsten Client zurück. */
  private ohneClientsGemeldet = false;
  private readonly bus: EventBus;
  private readonly options: OverlayServerOptions;
  private readonly expressApp: Express;
  private readonly server: Server;
  private readonly wss: WebSocketServer;
  private readonly token: string;
  private readonly host: string;
  private port: number;
  private clients = new Set<TrackedClient>();
  private lastBroadcastAt = 0;
  /** Zufalls-Seed pro Session — fließt in deterministische Spiele (Zahlen-Raten,
   *  Bingo), damit alle Overlay-Quellen dieselbe Zahl haben, aber JEDER Stream
   *  eine andere. Neu gewürfelt bei jedem Stream-Start (broadcastReset). */
  private sessionSeed = crypto.randomBytes(8).toString('hex');
  private codeAbdruck: string | null = null;

  /** App-Version + Fingerabdruck des Overlay-Codes (Runtime + Widgets).
   *  Warum nicht nur die Version: Testbauten tragen dieselbe Nummer — dann lud
   *  TTLS/OBS nach einem Einspielen NICHT neu und zeigte stundenlang den alten
   *  Widget-Code (13.12.2026: Follow-Sticker winzig, obwohl längst repariert).
   *  Nur echte Code-Änderung löst den Reload aus, ein bloßer App-Neustart nicht. */
  private helloVersion(): string {
    if (this.codeAbdruck === null) {
      const h = crypto.createHash('sha1');
      for (const dir of [this.options.runtimeDir, this.options.widgetDir]) {
        try {
          for (const f of fs.readdirSync(dir).sort()) {
            const voll = path.join(dir, f);
            try {
              if (!fs.statSync(voll).isFile()) continue;
              h.update(f); h.update(fs.readFileSync(voll));
            } catch { /* Datei weg/gesperrt → nicht im Abdruck */ }
          }
        } catch { /* Ordner fehlt (Tests) */ }
      }
      this.codeAbdruck = h.digest('hex').slice(0, 10);
    }
    return `${this.options.appVersion ?? ''}+${this.codeAbdruck}`;
  }
  private readonly recentClientIssues: { at: number; text: string }[] = [];
  /** soundId → letzter Abspiel-Zeitpunkt (Dedup über mehrere Overlay-Clients). */
  private soundDedup = new Map<string, number>();
  private gameWinDedup = new Map<string, number>();
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private unsubBus: (() => void) | null = null;
  private droppedMessages = 0;

  constructor(bus: EventBus, options: OverlayServerOptions) {
    this.bus = bus;
    this.options = options;
    this.host = options.host ?? '127.0.0.1';
    this.port = options.port;
    // Persistenter Token (über Neustarts stabil → OBS-Links/Stream-Deck bleiben
    // gültig). Fällt auf einen zufälligen zurück, wenn keiner übergeben wurde.
    this.token = options.token || crypto.randomBytes(32).toString('hex');
    this.expressApp = express();
    this.expressApp.use(express.json({ limit: '256kb' }));
    this.server = createServer(this.expressApp);
    // maxPayload deckelt eingehende WS-Frames (Default 100 MB → Memory-DoS).
    this.wss = new WebSocketServer({ server: this.server, path: '/ws', maxPayload: 64 * 1024 });
    // WICHTIG: Der WebSocket-Server hängt am HTTP-Server und reicht dessen Fehler
    // weiter. Ohne diesen Listener wirft Node bei einem belegten Port
    // (EADDRINUSE) eine unbehandelte Ausnahme — die App stirbt beim Start, BEVOR
    // listenWithFallback() auf den nächsten Port ausweichen kann. Für den Nutzer:
    // „App startet einfach nicht", kein Fenster, keine Meldung. Realistisch nach
    // einem Absturz (Geisterprozess hält den Port) oder wenn andere Software ihn
    // belegt. Hier nur protokollieren — das Ausweichen erledigt listenWithFallback.
    this.wss.on('error', (err) => {
      log.warn('Overlay', `WebSocket-Server meldet: ${(err as Error).message}`);
    });
    this.setupRoutes();
    this.setupWebSocket();
  }

  // ── HTTP ────────────────────────────────────────────────────────────────

  private setupRoutes(): void {
    const auth = (req: Request, res: Response, next: NextFunction): void => {
      if ((req.query.token as string) !== this.token) {
        // Das war komplett stumm — und es ist die Erklärung für den
        // hartnäckigsten Fall überhaupt: In OBS steckt noch ein ALTER
        // Overlay-Link (der Schlüssel wechselt bei Neuinstallation). Die
        // Browser-Quelle bleibt dann für immer durchsichtig, die App zeigt
        // „keine Quelle verbunden", und niemand kann sagen warum.
        log.gedrosselt('overlay:falscher-schluessel', 60_000, 'warn', 'Overlay',
          `Eine Anfrage wurde mit falschem Schlüssel abgewiesen (${req.path}). `
          + 'Sehr wahrscheinlich steckt in OBS oder TikTok Live Studio noch ein ALTER Overlay-Link — '
          + 'oben „OBS-LINK" neu kopieren und die Browser-Quelle damit überschreiben.');
        res.status(403).json({ error: 'Invalid token' });
        return;
      }
      next();
    };

    this.expressApp.get('/health', (_req, res) => {
      res.json({ status: 'ok' });
    });

    this.expressApp.get('/overlay', auth, (req, res) => {
      const htmlPath = path.join(this.options.runtimeDir, 'overlay.html');
      if (!fs.existsSync(htmlPath)) {
        // Ohne diese Zeile bekommt jede Browser-Quelle nur eine nackte
        // Fehlerseite, und in der App steht nichts — es sieht nach einem
        // kaputten Widget aus, dabei fehlt die halbe Installation.
        log.einmal('overlay:html-fehlt', 'error', 'Overlay',
          `Die Overlay-Seite fehlt auf der Festplatte (${htmlPath}) — jede Browser-Quelle bekommt nur eine Fehlerseite. `
          + 'Die App-Installation ist unvollständig; bitte die App neu installieren.');
        res.status(500).send('overlay.html nicht gefunden');
        return;
      }
      const profileRaw = req.query.profile;
      const profileId = typeof profileRaw === 'string' ? profileRaw : '';
      // Vorschau-Modus (Editor-iframe): Runtime erzeugt lokal Demo-Daten.
      const preview = req.query.preview === '1';
      // Schnell-Modus (TTLS-Browser ohne GPU): Blur/Effekte reduziert.
      const perf = req.query.perf === '1';
      // Einzel-Widget-Vorschau (Palette-Schaufenster): KEIN WS, das Layout kommt
      // per postMessage vom Editor, Widget führt sich mit Demo-Daten selbst vor.
      const single = req.query.single === '1';
      let html = fs.readFileSync(htmlPath, 'utf-8');
      // WS-/Asset-URLs über DENSELBEN Host ausliefern, über den die Seite
      // geladen wurde (z.B. localtest.me für TikTok Live Studio) — sonst lädt
      // die Seite, aber WS/Widgets zeigen auf 127.0.0.1 und werden vom
      // TTLS-Browser geblockt → unsichtbares Overlay. Whitelist gegen
      // Host-Header-Spoofing.
      const reqHost = String(req.headers.host ?? '');
      const hostOk = /^(127\.0\.0\.1|localhost|localtest\.me)(:\d+)?$/.test(reqHost);
      if (!hostOk && reqHost) {
        // Typisch: Der Streamer hat den Link auf einem zweiten PC oder über die
        // Netzwerk-IP geöffnet. Die Seite LÄDT dann — sie holt Widgets und
        // Live-Daten aber von 127.0.0.1 und bleibt deshalb leer. Ohne diese
        // Zeile sucht man den Fehler garantiert bei den Widgets.
        log.gedrosselt(`overlay:fremder-host:${reqHost}`, 60_000, 'warn', 'Overlay',
          `Das Overlay wurde über die Adresse „${reqHost}" geöffnet — die ist nicht vorgesehen. `
          + 'Die Seite lädt, holt Widgets und Live-Daten aber von 127.0.0.1 und bleibt dadurch leer. '
          + 'Das Overlay muss auf DEMSELBEN Rechner laufen wie die App; für einen zweiten PC den TikTok-Live-Studio-Link benutzen.');
      }
      const origin = hostOk ? reqHost : `${this.host}:${this.port}`;
      const wsBase = `ws://${origin}/ws?token=${this.token}`;
      // Runtime-Config injizieren: WS-URL inkl. Token + Profil, damit die
      // Runtime ohne Hardcoding genau dieses Profil-Layout zieht.
      const cfg = `<script>window.BOTEXE_OVERLAY = ${JSON.stringify({
        wsUrl: profileId ? `${wsBase}&profile=${encodeURIComponent(profileId)}` : wsBase,
        baseUrl: `http://${origin}`,
        token: this.token,
        preview,
        perf,
        single,
      })};</script>`;
      html = html.includes('</head>') ? html.replace('</head>', `${cfg}\n</head>`) : cfg + html;
      // Relativer script-src würde auf /runtime.js zeigen (404, kein Token) —
      // auf die tokenisierte Runtime-Route umschreiben.
      html = html.replace('src="runtime.js"', `src="/runtime/runtime.js?token=${this.token}"`);
      html = html.replace('href="widget-base.css"', `href="/widgets/widget-base.css?token=${this.token}"`);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.send(html);
    });

    this.expressApp.get('/runtime/:filename', auth, (req, res) => {
      this.serveStatic(this.options.runtimeDir, req, res);
    });

    this.expressApp.get('/widgets/:filename', auth, (req, res) => {
      this.serveStatic(this.options.widgetDir, req, res);
    });

    // Gift-Katalog: echte Gift-Bilder für Bingo-Zellen & Galerie.
    this.expressApp.get('/gift-catalog', auth, (_req, res) => {
      res.json(this.options.getGiftCatalog?.() ?? {});
    });

    // Geschenk-Regeln für das Geschenk-Menü-Widget: damit die Tafel „welches
    // Geschenk löst was aus" sich aus den echten Triggern speist und nicht
    // doppelt gepflegt werden muss. Der Aufrufer liefert bereits eine
    // abgespeckte Form (siehe studio.ts) — hier landen NIE Aktions-Parameter,
    // weil darin Sound-Pfade, OBS-Szenen oder Streamer.bot-IDs stecken können.
    this.expressApp.get('/trigger-rules', auth, (_req, res) => {
      res.json({ rules: this.options.getTriggerRules?.() ?? [] });
    });

    // Spotify-OAuth-Redirect: KEIN Token-Auth (Spotify ruft die URI direkt auf).
    // Schutz: nur localhost erreichbar + state-Prüfung im Service.
    this.expressApp.get('/spotify/callback', (req, res) => {
      const code = String(req.query.code ?? '');
      const state = String(req.query.state ?? '');
      const esc = (s: string) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] ?? c));
      const done = (ok: boolean, msg: string) => res.status(ok ? 200 : 400).send(
        `<!doctype html><html><head><meta charset="utf-8"><title>Spotify</title></head><body style="font-family:system-ui;background:#0c0c12;color:#eee;display:grid;place-items:center;height:100vh;margin:0;text-align:center"><div><h2>${ok ? '✅ Spotify verbunden!' : '❌ Spotify-Login fehlgeschlagen'}</h2><p>${esc(msg)}</p><p style="opacity:.6">Dieses Fenster kannst du schließen.</p></div></body></html>`);
      if (!code || !this.options.onSpotifyCallback) { done(false, 'Kein Code erhalten.'); return; }
      void this.options.onSpotifyCallback(code, state).then((r) => done(r.ok, r.ok ? 'Zurück zur App.' : (r.error ?? 'Fehler')));
    });

    // Lokal gespeicherte Bilder ausliefern — Gift-Bilder und Sticker.
    // EINE Umsetzung für beide: die Pfad-Prüfung unten ist der sicherheits-
    // relevante Teil, und den darf es nicht zweimal in leicht verschiedenen
    // Fassungen geben.
    const bildAusOrdner = (dir: string | undefined, was: string) => (req: Request, res: Response) => {
      if (!dir) { res.status(404).send(`${was} nicht konfiguriert`); return; }
      const raw = req.params.filename;
      const filename = path.basename(Array.isArray(raw) ? (raw[0] ?? '') : (raw ?? ''));
      // Bis v0.40.0 waren NUR die selbst geladenen `gift-<id>.<ext>` erlaubt.
      // Seit eigene Bilder erlaubt sind (beliebige Namen wie „Hat and
      // Mustache.png"), reicht das Muster nicht mehr — sonst kommt das Bild nie
      // an. Statt den Namen zu raten wird der aufgelöste PFAD geprüft: er muss
      // direkt im Bilder-Ordner liegen (kein Unterordner, kein „..").
      if (!/\.(png|webp|jpe?g|gif)$/i.test(filename)) { res.status(400).send('Invalid filename'); return; }
      const basis = path.resolve(dir);
      const target = path.resolve(basis, filename);
      const rel = path.relative(basis, target);
      // Zweite Verteidigungslinie. Das `path.basename()` oben schneidet bereits
      // jeden Pfadanteil ab, weshalb ein Ausbruchsversuch hier gar nicht mehr
      // ankommt — ein Test kann diese Zeile deshalb nicht isoliert scharf
      // stellen (per Mutation geprüft: Entfernen ändert kein Testergebnis).
      // Sie bleibt trotzdem: fällt basename je weg oder ändert sich, hält sie.
      // `startsWith(dir)` wäre hier zu schwach gewesen — ein Nachbarordner mit
      // gleichem Präfix (…/gift-imagesX) hätte den Test bestanden.
      if (rel === '' || rel.startsWith('..') || rel.includes(path.sep) || path.isAbsolute(rel)) {
        res.status(400).send('Invalid filename'); return;
      }
      if (!fs.existsSync(target)) { res.status(404).send('Not found'); return; }
      const ext = path.extname(filename).slice(1).toLowerCase();
      const mime: Record<string, string> = { png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif' };
      res.setHeader('Content-Type', mime[ext] ?? 'image/png');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      fs.createReadStream(target).pipe(res);
    };

    this.expressApp.get('/gift-img/:filename', auth, bildAusOrdner(this.options.giftImagesDir, 'Gift-Bilder'));
    // Sticker sind Bilder aus dem Chat. Sie liegen lokal, weil TikToks Adressen
    // ablaufen — ohne Kopie wären die Kacheln nach ein paar Tagen leer.
    this.expressApp.get('/sticker-img/:filename', auth, bildAusOrdner(this.options.stickerImagesDir, 'Sticker-Bilder'));

    // Herz-Animationen: transparente .webm (VP9+Alpha) für das Herz-Alarm-Widget.
    // Eigene Route statt bildAusOrdner, weil dort nur Bild-Endungen erlaubt sind
    // und hier Video ausgeliefert wird. Sonst dieselbe Absicherung: basename +
    // aufgelösten Pfad prüfen, damit kein Ausbruch aus dem Ordner möglich ist.
    // Einen .webm-Dateinamen im ersten Ordner finden, der ihn hat. Gibt den
    // vollen Pfad zurück oder null. Dieselbe Absicherung wie bei den Bildern:
    // basename + aufgelösten Pfad prüfen (kein Ausbruch).
    const herzDateiFinden = (rawName: unknown): string | null => {
      const dirs = this.options.herzAnimDirs ?? [];
      const filename = path.basename(Array.isArray(rawName) ? (rawName[0] ?? '') : String(rawName ?? ''));
      if (!/\.webm$/i.test(filename)) return null;
      for (const dir of dirs) {
        const basis = path.resolve(dir);
        const target = path.resolve(basis, filename);
        const rel = path.relative(basis, target);
        if (rel === '' || rel.startsWith('..') || rel.includes(path.sep) || path.isAbsolute(rel)) continue;
        if (fs.existsSync(target)) return target;
      }
      return null;
    };

    this.expressApp.get('/herz-anim/:filename', auth, (req, res) => {
      const target = herzDateiFinden(req.params.filename);
      if (!target) { res.status(404).send('Not found'); return; }
      res.setHeader('Content-Type', 'video/webm');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      fs.createReadStream(target).pipe(res);
    });

    // Welche Motive sind da? Liste aller .webm über alle Ordner (Dateiname ohne
    // Endung = Motiv-id). Das Widget fragt das ab, um die Rotation nur über
    // vorhandene Motive laufen zu lassen und geladene Pack-Motive zu erkennen.
    this.expressApp.get('/herz-anim-index', auth, (_req, res) => {
      const gefunden = new Set<string>();
      for (const dir of this.options.herzAnimDirs ?? []) {
        try {
          for (const f of fs.readdirSync(dir)) if (/\.webm$/i.test(f)) gefunden.add(f);
        } catch { /* Ordner existiert (noch) nicht — ok */ }
      }
      res.setHeader('Cache-Control', 'no-store');
      res.json([...gefunden].map((datei) => ({ id: datei.replace(/\.webm$/i, ''), datei })));
    });

    // Sport-Liveticker: das Widget pollt hier, der Main holt+cacht von der API.
    this.expressApp.get('/sport', auth, (req, res) => {
      const provider = String(req.query.provider ?? 'football-data');
      const competition = String(req.query.competition ?? '');
      if (!this.options.getSportMatches || !competition) {
        res.json({ matches: [] });
        return;
      }
      this.options
        .getSportMatches(provider, competition)
        .then((matches) => res.json({ matches: matches ?? [] }))
        .catch((err: Error) => {
          // Vorher: leeres Array, kein Wort. Der Ticker bleibt leer und sieht
          // aus wie ein kaputtes Widget — dabei ist meist der Schlüssel
          // abgelaufen oder das Tageslimit erreicht.
          log.gedrosselt(`sport:matches:${competition}`, 5 * 60_000, 'warn', 'Sport',
            `Der Liveticker konnte die Spiele für „${competition}" nicht laden — der Ticker bleibt leer. `
            + `Grund: ${err?.message?.slice(0, 120) ?? 'unbekannt'}. `
            + 'Meist ist der API-Schlüssel abgelaufen oder das Tageslimit erreicht (Einstellungen → Sport).');
          res.json({ matches: [] });
        });
    });

    // Tabelle/Standings desselben Wettbewerbs (für die Tabellen-Ansicht des Tickers).
    this.expressApp.get('/sport/standings', auth, (req, res) => {
      const provider = String(req.query.provider ?? 'football-data');
      const competition = String(req.query.competition ?? '');
      if (!this.options.getSportStandings || !competition) {
        res.json({ standings: [] });
        return;
      }
      this.options
        .getSportStandings(provider, competition)
        .then((standings) => res.json({ standings: standings ?? [] }))
        .catch((err: Error) => {
          log.gedrosselt(`sport:tabelle:${competition}`, 5 * 60_000, 'warn', 'Sport',
            `Die Tabelle für „${competition}" ließ sich nicht laden — die Tabellen-Ansicht bleibt leer. `
            + `Grund: ${err?.message?.slice(0, 120) ?? 'unbekannt'}.`);
          res.json({ standings: [] });
        });
    });

    // Fernsteuerung (Stream-Deck-Plugin & Web-Requests): Panel-Knöpfe auflisten
    // + per ID auslösen. Token-geschützt wie alles andere.
    this.expressApp.get('/api/panel', auth, (_req, res) => {
      res.json({ buttons: this.options.listPanelButtons?.() ?? [] });
    });
    this.expressApp.post('/api/panel/fire', auth, (req, res) => {
      const id = String((req.body as { id?: unknown })?.id ?? '');
      const ok = id ? (this.options.firePanelButton?.(id) ?? false) : false;
      // Ein Stream-Deck-Knopf, den es nicht mehr gibt, drückt sich lautlos ins
      // Leere: Der Streamer drückt im Stream, nichts passiert, und in der App
      // steht kein Wort dazu. Nur die ID loggen, nichts aus dem Body.
      if (!ok) {
        log.gedrosselt(`overlay:panel-unbekannt:${id}`, 60_000, 'warn', 'Overlay',
          `Fernsteuerung: Knopf „${id || '(ohne ID)'}" wurde ausgelöst, gibt es in der App aber nicht (mehr) — es passiert nichts. `
          + 'Knopf-Liste im Stream-Deck-Plugin neu einlesen.');
      }
      res.status(ok ? 200 : 404).json({ ok });
    });

    // KI-/Steuer-API: aggregierten Zustand lesen (secret-frei) …
    this.expressApp.get('/api/status', auth, (_req, res) => {
      res.json(this.options.getApiStatus?.() ?? {});
    });
    // … und eine validierte Aktion ausführen (Whitelist in api-actions.ts).
    this.expressApp.post('/api/action', auth, (req, res) => {
      if (!this.options.runApiAction) { res.status(501).json({ ok: false, error: 'Nicht verfügbar' }); return; }
      const result = this.options.runApiAction(req.body);
      // NUR result.error loggen — niemals req.body: dort kann alles Mögliche
      // stehen, inklusive Dinge, die nicht in eine teilbare Logdatei gehören.
      if (!result.ok) {
        log.gedrosselt('overlay:api-abgelehnt', 30_000, 'warn', 'Overlay',
          `Fernsteuerung: Aktion abgelehnt — ${result.error ?? 'ohne Angabe eines Grundes'}`);
      }
      res.status(result.ok ? 200 : 400).json(result);
    });

    this.setupTestEventRoute(auth);
    this.setupTwitchAktionRoutes(auth);
    this.setupZaehlerRoute(auth);
    this.setupOutroRoute(auth);

    this.expressApp.get('/tts/:filename', auth, (req, res) => {
      const dir = this.options.ttsDir;
      if (!dir) {
        res.status(404).send('TTS nicht konfiguriert');
        return;
      }
      const raw = req.params.filename;
      const filename = path.basename(Array.isArray(raw) ? (raw[0] ?? '') : (raw ?? ''));
      if (!/^tts-[a-f0-9]+\.(mp3|wav)$/.test(filename)) {
        res.status(400).send('Invalid filename');
        return;
      }
      const target = path.join(dir, filename);
      if (!target.startsWith(dir) || !fs.existsSync(target)) {
        res.status(404).send('Not found');
        return;
      }
      res.setHeader('Content-Type', filename.endsWith('.wav') ? 'audio/wav' : 'audio/mpeg');
      // Länge MITSCHICKEN: Ohne sie kann Chromium bei manchen Formaten (ogg,
      // mp3 ohne Xing-Kopf) die Spieldauer nicht bestimmen und meldet dem
      // Renderer `duration = Infinity`. Alles, was daran hängt — Fortschritt,
      // Restzeit, Seeken — arbeitet dann blind.
      res.setHeader('Content-Length', fs.statSync(target).size);
      res.setHeader('Accept-Ranges', 'bytes');
      fs.createReadStream(target).pipe(res);
    });

    // Vorhör-Proxy: holt eine MyInstants-mp3 server-seitig und reicht sie über
    // 127.0.0.1 durch — so kann der Renderer sie CSP-konform abspielen (media-src
    // erlaubt nur 'self'/127.0.0.1), OHNE sie in die Bibliothek herunterzuladen.
    this.expressApp.get('/preview', auth, (req, res) => {
      void this.streamPreview(String(req.query.url ?? ''), res);
    });

    // Sound-Streaming für den App-Renderer (<audio src>). Bewusst NICHT vom
    // Overlay genutzt — TTLS-Browser-Audio ist unzuverlässig (Spec §5).
    this.expressApp.get('/sounds/:filename', auth, (req, res) => {
      const dir = this.options.soundsDir;
      if (!dir) {
        res.status(404).send('Sounds nicht konfiguriert');
        return;
      }
      const raw = req.params.filename;
      const filename = path.basename(Array.isArray(raw) ? (raw[0] ?? '') : (raw ?? ''));
      const ext = path.extname(filename).toLowerCase();
      const mime: Record<string, string> = {
        '.mp3': 'audio/mpeg',
        '.wav': 'audio/wav',
        '.ogg': 'audio/ogg',
        '.m4a': 'audio/mp4',
      };
      if (!mime[ext]) {
        res.status(400).send('Invalid extension');
        return;
      }
      const target = path.join(dir, filename);
      if (!target.startsWith(dir) || !fs.existsSync(target)) {
        res.status(404).send('Not found');
        return;
      }
      res.setHeader('Content-Type', mime[ext]);
      res.setHeader('Cache-Control', 'public, max-age=300');
      // Länge mitschicken (siehe /sounds) — sonst kennt der Renderer die Dauer
      // einer Ansage nicht.
      res.setHeader('Content-Length', fs.statSync(target).size);
      res.setHeader('Accept-Ranges', 'bytes');
      fs.createReadStream(target).pipe(res);
    });

    // Eigene Medien (Bilder/Videos) fürs Media-Widget. Videos brauchen
    // HTTP-Range, damit der <video>-Tag seeken/streamen kann.
    this.expressApp.get('/media/:filename', auth, (req, res) => {
      const dir = this.options.mediaDir;
      if (!dir) {
        res.status(404).send('Medien nicht konfiguriert');
        return;
      }
      const raw = req.params.filename;
      const filename = path.basename(Array.isArray(raw) ? (raw[0] ?? '') : (raw ?? ''));
      const ext = path.extname(filename).toLowerCase();
      const mime: Record<string, string> = {
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.gif': 'image/gif',
        '.webp': 'image/webp',
        '.mp4': 'video/mp4',
        '.webm': 'video/webm',
        '.mov': 'video/quicktime',
      };
      if (!mime[ext]) {
        res.status(400).send('Invalid extension');
        return;
      }
      const target = path.join(dir, filename);
      if (!target.startsWith(dir) || !fs.existsSync(target)) {
        res.status(404).send('Not found');
        return;
      }
      const size = fs.statSync(target).size;
      res.setHeader('Content-Type', mime[ext]);
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.setHeader('Accept-Ranges', 'bytes');
      const range = req.headers.range;
      if (range) {
        const m = /bytes=(\d*)-(\d*)/.exec(range);
        const start = m && m[1] ? parseInt(m[1], 10) : 0;
        const end = m && m[2] ? parseInt(m[2], 10) : size - 1;
        if (start >= size || end >= size || start > end) {
          res.status(416).setHeader('Content-Range', `bytes */${size}`).end();
          return;
        }
        res.status(206);
        res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
        res.setHeader('Content-Length', end - start + 1);
        fs.createReadStream(target, { start, end }).pipe(res);
        return;
      }
      res.setHeader('Content-Length', size);
      fs.createReadStream(target).pipe(res);
    });
  }

  /** POST /api/outro?aktion=start|stop[&demo=1] — Abspann starten/abbrechen,
   *  z.B. per Stream Deck. Geht wie /api/zaehler an jedes Outro-Widget der
   *  verbundenen Overlays; 409, wenn keins da ist. */
  private setupOutroRoute(auth: (req: Request, res: Response, next: NextFunction) => void): void {
    this.expressApp.post('/api/outro', auth, (req, res) => {
      const aktion = typeof req.query.aktion === 'string' ? req.query.aktion : 'start';
      if (aktion !== 'start' && aktion !== 'stop') { res.status(400).json({ ok: false, fehler: 'Parameter „aktion" muss start oder stop sein.' }); return; }
      const params = { aktion, ...(aktion === 'start' && req.query.demo === '1' ? { demo: true } : {}) };
      let ziele = 0;
      for (const client of this.clients) {
        for (const layer of this.options.getLayout(client.profileId || undefined)?.layers ?? []) {
          if (layer.widgetType !== 'outro' || !layer.visible) continue;
          this.sendTo(client, { kind: 'action', ruleId: 'api-outro', action: { kind: 'fire_alert', targetId: layer.id, params } });
          ziele++;
        }
      }
      if (ziele === 0) {
        res.status(409).json({ ok: false, fehler: this.clients.size === 0 ? 'Kein Overlay verbunden.' : 'Im angezeigten Overlay liegt kein Outro-Widget.' });
        return;
      }
      log.info('Overlay', `Outro ${aktion === 'start' ? 'gestartet' : 'gestoppt'} (${ziele} Ziel${ziele === 1 ? '' : 'e'})`);
      res.json({ ok: true, ziele });
    });
  }

  /** POST /api/zaehler — Piraten-Zähler (Victory Royales / Kills) fernsteuern,
   *  z.B. per Stream Deck: ?zaehler=siege|kills&aktion=plus|minus|reset|setzen
   *  [&anzahl=1][&auf=N]. Jede verbundene Quelle bekommt je Widget
   *  „piraten-zaehler" IHRES Layouts eine fire_alert-Aktion mit params — ein
   *  festes Ziel braucht der Aufrufer also nicht zu kennen. Antwort: wie viele
   *  Zähler erreicht wurden; 409, wenn keiner im Overlay liegt (sonst drückt
   *  der Streamer und es passiert lautlos nichts). */
  private setupZaehlerRoute(auth: (req: Request, res: Response, next: NextFunction) => void): void {
    this.expressApp.post('/api/zaehler', auth, (req, res) => {
      const lies = (name: string): string | undefined => {
        const q = req.query[name];
        if (typeof q === 'string') return q;
        const b = (req.body as Record<string, unknown> | undefined)?.[name];
        if (typeof b === 'string') return b;
        if (typeof b === 'number' && Number.isFinite(b)) return String(b);
        return undefined;
      };
      const a = zaehlerAnfrage(lies);
      if ('fehler' in a) {
        log.gedrosselt('overlay:zaehler-param', 30_000, 'warn', 'Overlay', `Fernsteuerung Zähler: ${a.fehler}`);
        res.status(400).json({ ok: false, fehler: a.fehler });
        return;
      }
      let ziele = 0;
      for (const client of this.clients) {
        const layout = this.options.getLayout(client.profileId || undefined);
        for (const layer of layout?.layers ?? []) {
          if (layer.widgetType !== 'piraten-zaehler') continue;
          this.sendTo(client, { kind: 'action', ruleId: 'api-zaehler', action: { kind: 'fire_alert', targetId: layer.id, params: { ...a } } });
          ziele++;
        }
      }
      if (ziele === 0) {
        const fehler = this.clients.size === 0
          ? 'Kein Overlay verbunden — Browserquelle in OBS prüfen.'
          : 'Im angezeigten Overlay liegt kein Piraten-Zähler — Widget „Piraten-Zähler (Fortnite)" hinzufügen.';
        log.gedrosselt('overlay:zaehler-ohne-ziel', 60_000, 'warn', 'Overlay', `Fernsteuerung Zähler: ${fehler}`);
        res.status(409).json({ ok: false, fehler });
        return;
      }
      res.json({ ok: true, ziele });
    });
  }

  /** Twitch-Streamer-Aktionen für Stream Deck & Co. (POST, token-geschützt):
   *  /api/twitch/clip, /marker[?beschreibung=], /werbung?sekunden=30…180,
   *  /shoutout[?login=], /chat-modus?modus=emote|langsam|follower,
   *  /raid?login=<name>, /raid-abbrechen.
   *  Werte kommen aus der Query (Stream-Deck-tauglich) oder dem JSON-Body.
   *  Antwort: das Ergebnis als JSON — 200 bei Erfolg, 409 wenn Twitch/der
   *  Zustand nicht mitspielt (nicht live, Abklingzeit, Rechte fehlen), 400 bei
   *  falschen Parametern. Geloggt wird das Ergebnis im Dienst (einmal). */
  private setupTwitchAktionRoutes(auth: (req: Request, res: Response, next: NextFunction) => void): void {
    const wert = (req: Request, name: string): string | undefined => {
      const q = req.query[name];
      if (typeof q === 'string') return q;
      const b = (req.body as Record<string, unknown> | undefined)?.[name];
      if (typeof b === 'string') return b;
      if (typeof b === 'number' && Number.isFinite(b)) return String(b);
      return undefined;
    };
    const route = (pfad: string, anfrage: (req: Request) => TwitchAktionAnfrage | { fehler: string }): void => {
      this.expressApp.post(`/api/twitch/${pfad}`, auth, (req, res) => {
        const ausfuehren = this.options.twitchAktion;
        if (!ausfuehren) { res.status(501).json({ ok: false, fehler: 'Twitch-Aktionen sind nicht verfügbar.' }); return; }
        const a = anfrage(req);
        if ('fehler' in a) {
          log.gedrosselt(`overlay:twitch-param:${pfad}`, 30_000, 'warn', 'Twitch', `Fernsteuerung ${pfad}: ${a.fehler}`);
          res.status(400).json({ ok: false, fehler: a.fehler });
          return;
        }
        ausfuehren(a).then(
          (e) => { res.status(e.ok ? 200 : 409).json(e); },
          (err: unknown) => {
            const fehler = `Twitch-Aktion fehlgeschlagen: ${(err as Error)?.message ?? String(err)}`;
            log.warn('Twitch', fehler);
            res.status(500).json({ ok: false, fehler });
          },
        );
      });
    };
    route('clip', () => ({ art: 'clip' }));
    route('marker', (req) => {
      const beschreibung = wert(req, 'beschreibung');
      return beschreibung ? { art: 'marker', beschreibung } : { art: 'marker' };
    });
    route('werbung', (req) => {
      const roh = wert(req, 'sekunden') ?? '';
      const n = /^\d{1,4}$/.test(roh) ? Number(roh) : NaN;
      return istWerbeLaenge(n)
        ? { art: 'werbung', sekunden: n }
        : { fehler: `Parameter „sekunden" fehlt oder ist ungültig — erlaubt: ${WERBE_LAENGEN.join(', ')}.` };
    });
    route('shoutout', (req) => {
      const login = wert(req, 'login')?.trim();
      return login ? { art: 'shoutout', login } : { art: 'shoutout' };
    });
    route('chat-modus', (req) => {
      const modus = wert(req, 'modus') ?? '';
      return istChatModus(modus)
        ? { art: 'chat-modus', modus }
        : { fehler: `Parameter „modus" fehlt oder ist ungültig — erlaubt: ${CHAT_MODI.join(', ')}.` };
    });
    route('raid', (req) => {
      const login = wert(req, 'login')?.trim();
      return login ? { art: 'raid', login } : { fehler: 'Parameter „login" fehlt — an welchen Kanal soll der Raid gehen?' };
    });
    route('raid-abbrechen', () => ({ art: 'raid-abbrechen' }));
  }

  /** Test-Event von außen einspeisen (curl/Tools) — gleiche Token-Auth,
   *  läuft durch die komplette Kette (Trigger, Stats, Overlay, Sounds). */
  private setupTestEventRoute(auth: (req: Request, res: Response, next: NextFunction) => void): void {
    this.expressApp.post('/api/test-event', auth, (req, res) => {
      const e = req.body as Partial<StudioEvent> | undefined;
      if (!e || typeof e.type !== 'string') {
        res.status(400).json({ ok: false, error: 'StudioEvent erwartet ({type, …})' });
        return;
      }
      // Nur bekannte StudioEvent-Felder übernehmen — keine beliebigen Fremdfelder
      // in den Bus spreizen (Defense-in-Depth, auch wenn token-auth davorsteht).
      const clean: StudioEvent = {
        type: e.type as StudioEvent['type'],
        ts: Date.now(),
        // Wie der Test-Knopf in der App: simuliert, nicht echt. Trigger, Stats,
        // Overlay und Sounds laufen unverändert — aber Punkte-Konto,
        // Gift-Katalog („Erstsender"!), Erst-Follow-Gedächtnis und eine
        // laufende Aufnahme bleiben sauber. Das Feld steht bewusst HIER und
        // nicht als Durchreiche aus dem Request: sonst könnte ein Aufrufer
        // `synthetic:false` schicken und die Absicherung aushebeln.
        synthetic: true,
        ...(e.user ? { user: e.user } : {}),
        ...(typeof e.text === 'string' ? { text: e.text } : {}),
        ...(e.gift ? { gift: e.gift } : {}),
        ...(typeof e.likeCount === 'number' ? { likeCount: e.likeCount } : {}),
        ...(typeof e.totalLikes === 'number' ? { totalLikes: e.totalLikes } : {}),
        ...(typeof e.viewerCount === 'number' ? { viewerCount: e.viewerCount } : {}),
        ...(typeof e.firstOfUser === 'boolean' ? { firstOfUser: e.firstOfUser } : {}),
        // Sticker und die Beziehungs-Angaben gehoeren dazu, sonst laesst sich
        // ein Sticker-Overlay ohne echten Stream gar nicht ausprobieren. Diese
        // Liste ist die dritte ihrer Art im Projekt, und alle drei sind schon
        // einmal vergessen worden — deshalb haelt sie ein Waechter-Test
        // (test-event-allowlist.test.ts) vollstaendig.
        ...(Array.isArray(e.sticker) ? { sticker: e.sticker } : {}),
        ...(e.beziehung ? { beziehung: e.beziehung } : {}),
        ...(typeof e.herkunft === 'string' ? { herkunft: e.herkunft } : {}),
        ...(typeof e.subMonths === 'number' ? { subMonths: e.subMonths } : {}),
        ...(e.envelope ? { envelope: e.envelope } : {}),
        // Banner-Ereignisse: damit sich Level-Up, LIVE-Ziel und VIP-Auftritt
        // ohne echten Stream ausprobieren lassen (Overlay + Trigger-Regeln).
        ...(e.levelUp ? { levelUp: e.levelUp } : {}),
        ...(e.superfanArt ? { superfanArt: e.superfanArt } : {}),
        // geradeErreicht bestimmt sonst der TikTok-Adapter (Sprung falsch → wahr).
        // Ein Test-Ereignis hat keine Vorgeschichte: fehlt das Feld, gilt ein
        // erreichtes Ziel als gerade erreicht — sonst ließe sich der Alarm nicht testen.
        ...(e.ziel ? { ziel: { ...e.ziel, geradeErreicht: typeof e.ziel.geradeErreicht === 'boolean' ? e.ziel.geradeErreicht : e.ziel.erreicht === true } } : {}),
        ...(e.vip ? { vip: e.vip } : {}),
        // Twitch-Anbindung: Plattform nur mit bekanntem Wert (sonst gilt das
        // Test-Ereignis für alle Overlays), dazu Raid/Bits/Geschenk-Abos.
        ...(e.plattform === 'tiktok' || e.plattform === 'twitch' ? { plattform: e.plattform } : {}),
        // Nur mit Zahl übernehmen — ein `{viewers:"x"}` käme sonst bis in die Widgets.
        ...(typeof e.raid?.viewers === 'number' ? { raid: { viewers: e.raid.viewers } } : {}),
        ...(typeof e.cheer?.bits === 'number' ? { cheer: { bits: e.cheer.bits } } : {}),
        ...(typeof e.subGeschenk?.anzahl === 'number'
          ? { subGeschenk: {
            anzahl: e.subGeschenk.anzahl,
            ...(typeof e.subGeschenk.tier === 'string' ? { tier: e.subGeschenk.tier } : {}),
            ...(typeof e.subGeschenk.anonym === 'boolean' ? { anonym: e.subGeschenk.anonym } : {}),
          } }
          : {}),
        // Follower-Ziel ohne echten Stream ausprobieren (nur mit Zahl).
        ...(typeof e.followerStand?.anzahl === 'number' && Number.isFinite(e.followerStand.anzahl)
          ? { followerStand: { anzahl: e.followerStand.anzahl } } : {}),
        // Kanalpunkte-Regeln ohne Affiliate-Kanal ausprobieren.
        ...(typeof e.kanalpunkte?.titel === 'string' && e.kanalpunkte.titel.trim()
          ? { kanalpunkte: {
            titel: e.kanalpunkte.titel.trim().slice(0, 100),
            kosten: typeof e.kanalpunkte.kosten === 'number' && Number.isFinite(e.kanalpunkte.kosten) ? e.kanalpunkte.kosten : 0,
            ...(typeof e.kanalpunkte.eingabe === 'string' && e.kanalpunkte.eingabe ? { eingabe: e.kanalpunkte.eingabe.slice(0, 500) } : {}),
          } }
          : {}),
      };
      this.bus.publish(clean);
      res.json({ ok: true });
    });
  }

  private serveStatic(dir: string, req: Request, res: Response): void {
    const raw = req.params.filename;
    const filename = path.basename(Array.isArray(raw) ? (raw[0] ?? '') : (raw ?? ''));
    if (!FILE_NAME_RE.test(filename)) {
      res.status(400).send('Invalid filename');
      return;
    }
    const target = path.join(dir, filename);
    if (!target.startsWith(dir) || !fs.existsSync(target)) {
      res.status(404).send('Not found');
      return;
    }
    const types: Record<string, string> = {
      '.js': 'application/javascript',
      '.css': 'text/css',
      '.html': 'text/html',
      '.woff': 'font/woff',
      '.woff2': 'font/woff2',
    };
    const ext = path.extname(filename);
    res.setHeader('Content-Type', `${types[ext] ?? 'application/octet-stream'}; charset=utf-8`);
    // Overlay-Code (runtime.js/widget-base.css/Widget-Module) NICHT lange cachen —
    // nach einem Update muss die Browser-Quelle den frischen Code holen (zusammen
    // mit dem Auto-Reload via hello-Version). ETag-Revalidierung bleibt aktiv.
    if (ext === '.js' || ext === '.css' || ext === '.html') {
      res.setHeader('Cache-Control', 'no-cache');
    }
    if (ext === '.css') {
      // Relative Font-URLs (url('x.woff2')) brauchen den Token — sonst 403.
      let css = fs.readFileSync(target, 'utf-8');
      css = css.replace(/url\((['"]?)([\w.-]+\.woff2?)\1\)/g, (_m, q, name) => `url(${q}${name}?token=${this.token}${q})`);
      res.send(css);
      return;
    }
    if (ext === '.js') {
      // Relative ES-Modul-Imports (import … from './combo.js') verlieren den
      // Token bei der Browser-Auflösung → sonst 403. Token anhängen (wie bei CSS).
      let js = fs.readFileSync(target, 'utf-8');
      js = js.replace(
        /(\bfrom\s*['"]|\bimport\s*\(\s*['"])(\.\/[\w.-]+\.js)(['"])/g,
        (_m, pre, spec, q) => `${pre}${spec}?token=${this.token}${q}`,
      );
      res.send(js);
      return;
    }
    res.send(fs.readFileSync(target));
  }

  /** MyInstants-mp3 server-seitig holen und durchreichen (Vorhören ohne Import).
   *  Allowlist gegen SSRF, Größen-Cap, kein Caching. */
  private async streamPreview(url: string, res: Response): Promise<void> {
    // isAllowedMyInstantsMp3 aus myinstants.ts importiert statt hier erneut
    // (Host/Protokoll/Extension) inline geprüft — der Kommentar dort behauptete
    // "identische Allowlist", ohne dass Code das erzwang; eine SSRF-Härtung an
    // nur einer Stelle hätte die andere angreifbar gelassen.
    if (!isAllowedMyInstantsMp3(url)) {
      res.status(400).send('bad url');
      return;
    }
    const MAX = MAX_DOWNLOAD_BYTES;
    try {
      // redirect:'manual' → KEIN Folgen auf interne IPs (SSRF). Timeout gegen Hänger.
      const upstream = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(8000) });
      if (upstream.status >= 300 && upstream.status < 400) { res.status(502).send('redirect blocked'); return; }
      if (!upstream.ok || !upstream.body) { res.status(502).send('upstream'); return; }
      if (Number(upstream.headers.get('content-length') || 0) > MAX) { res.status(413).send('too large'); return; }
      // Gestreamt mitzählen → Abbruch bei >5MB, auch ohne content-length-Header.
      const reader = (upstream.body as ReadableStream<Uint8Array>).getReader();
      const chunks: Uint8Array[] = [];
      let total = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.length;
        if (total > MAX) { try { await reader.cancel(); } catch { /* egal */ } res.status(413).end(); return; }
        chunks.push(value);
      }
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'no-store');
      res.send(Buffer.concat(chunks));
    } catch {
      res.status(502).send('fetch failed');
    }
  }

  // ── WebSocket ───────────────────────────────────────────────────────────

  private setupWebSocket(): void {
    this.wss.on('connection', (ws, req) => {
      const url = new URL(req.url ?? '', `http://${this.host}`);
      if (url.searchParams.get('token') !== this.token) {
        log.gedrosselt('overlay:ws-falscher-schluessel', 60_000, 'warn', 'Overlay',
          'Eine Browser-Quelle wollte sich mit falschem Schlüssel verbinden und wurde abgewiesen — '
          + 'das Overlay bleibt dort durchsichtig. Meist ein alter Link in OBS/TikTok Live Studio: neu kopieren.');
        ws.close(4003, 'Invalid token');
        return;
      }
      // CSWSH-Schutz (defense-in-depth): Verbindungen MIT fremdem Web-Origin
      // ablehnen. Origin-lose Verbindungen (OBS-Browser-Source, native Clients)
      // bleiben erlaubt — der Token ist dort der Schutz. Eine bösartige Webseite
      // im Browser des Streamers könnte sonst (ohne Token zu kennen) zumindest
      // versuchen zu verbinden; mit Origin-Whitelist scheitert das sofort.
      const origin = String(req.headers.origin ?? '');
      if (origin && !isAllowedWsOrigin(origin)) {
        log.gedrosselt(`overlay:fremde-herkunft:${origin}`, 60_000, 'warn', 'Overlay',
          `Eine Verbindung von „${origin}" wurde abgelehnt (nur lokale Overlay-Adressen sind erlaubt). `
          + 'Wenn das deine eigene Browser-Quelle war: den Link über „OBS-LINK" kopieren, nicht von Hand tippen.');
        ws.close(4003, 'Origin nicht erlaubt');
        return;
      }

      // '' = "folgt dem Default-Profil" (KEIN fest aufgelöster Wert!) — sonst
      // bleibt ein Client, der ohne ?profile= verbunden ist, für immer an das
      // Profil gebunden, das beim Connect zufällig aktiv war. Wechselt der
      // Streamer später das Default-Profil (makeDefault()), würde broadcastLayout()
      // diesen Client sonst nie mehr treffen → Overlay zeigt still das alte Layout,
      // bis die Browser-Quelle neu verbindet.
      const profileId = url.searchParams.get('profile') || '';
      const herkunft = herkunftAus(origin, String(req.headers['user-agent'] ?? ''), url.searchParams.get('preview') === '1');
      const client: TrackedClient = { ws, isAlive: true, profileId, herkunft };
      this.clients.add(client);
      this.ohneClientsGemeldet = false; // wieder wer da → Warnung darf erneut kommen
      const echte = [...this.clients].filter((c) => c.herkunft !== 'Vorschau in der App').length;
      log.info('Overlay', `Browser-Quelle verbunden — Profil „${profileId || 'Standard'}", Herkunft: ${herkunft} `
        + `(${this.clients.size} aktiv, davon ${echte} echte). Vorschau-Fenster in der App zählen NICHT als Overlay im Stream.`);
      this.notifyClientCount();

      ws.on('pong', () => {
        client.isAlive = true;
      });
      // Rückkanal: Widget-/Runtime-Fehler aus dem TTLS-Browser ins zentrale Log.
      // Gehärtet: Längen-Cap, Newline-Strip (Log-Injection), simples Rate-Limit.
      let logWindowStart = 0;
      let logCount = 0;
      const clean = (s: unknown, max: number) => String(s ?? '').replace(/[\r\n\t]+/g, ' ').slice(0, max);
      ws.on('message', (raw) => {
        const str = String(raw);
        if (str.length > 4096) return;
        try {
          const msg = JSON.parse(str) as {
            kind?: string; scope?: string; message?: string; soundId?: string; level?: string;
            winId?: string; user?: { id?: string; nickname?: string; profilePic?: string };
          };
          const now = Date.now();
          // Spiel-Sieg: winId (layerId+Runde) ist auf allen Clients gleich →
          // genau EINMAL zählen, egal wie viele Overlays offen sind.
          if (msg.kind === 'gamewin' && typeof msg.winId === 'string' && msg.winId.length < 120 && msg.user?.id) {
            const last = this.gameWinDedup.get(msg.winId) ?? 0;
            if (now - last > 30_000) {
              this.gameWinDedup.set(msg.winId, now);
              if (this.gameWinDedup.size > 200) {
                for (const [k, t] of this.gameWinDedup) if (now - t > 60_000) this.gameWinDedup.delete(k);
              }
              this.options.onGameWin?.(msg.winId, {
                id: String(msg.user.id),
                nickname: String(msg.user.nickname ?? '?'),
                profilePic: msg.user.profilePic ? String(msg.user.profilePic) : undefined,
              });
            }
            return;
          }
          // Spiel-Widget-Sound (Bingo-Treffer, Zahlenraten-Gewinn): über die
          // App abspielen — Dedup, weil OBS+TTLS dasselbe Widget zeigen können.
          if (msg.kind === 'sound' && typeof msg.soundId === 'string' && msg.soundId.length < 120) {
            // Sperre je Plattform: Dasselbe Widget im Twitch- UND im TikTok-Overlay
            // sind zwei verschiedene Ereignisse auf zwei Streams — beide müssen klingen.
            const schluessel = `${client.plattform ?? ''}|${msg.soundId}`;
            const last = this.soundDedup.get(schluessel) ?? 0;
            if (now - last > 600) {
              this.soundDedup.set(schluessel, now);
              if (this.soundDedup.size > 200) {
                for (const [k, t] of this.soundDedup) if (now - t > 5_000) this.soundDedup.delete(k);
              }
              this.options.onWidgetSound?.(msg.soundId, client.plattform);
            }
            return;
          }
          if (msg.kind !== 'clientlog' || !msg.message) return;
          if (now - logWindowStart > 1000) { logWindowStart = now; logCount = 0; }
          if (++logCount > 5) return; // max 5 Client-Logs/s pro Client → kein Flooding
          const line = `[${profileId || 'default'}] ${clean(msg.scope, 60)} ${clean(msg.message, 300)}`.trim();
          // Reine Diagnose (z.B. gesunde fps) als INFO, nur echte Probleme als WARN.
          if (msg.level === 'info') log.info('Overlay-Widget', line);
          else {
            log.warn('Overlay-Widget', line);
            // Für die Diagnose-Seite: die letzten echten Overlay-Probleme merken.
            this.recentClientIssues.push({ at: now, text: line });
            if (this.recentClientIssues.length > 30) this.recentClientIssues.shift();
          }
        } catch {
          /* nicht-JSON ignorieren */
        }
      });
      ws.on('close', () => {
        this.clients.delete(client);
        log.info('Overlay', `Browser-Quelle getrennt — Profil „${client.profileId || 'Standard'}", `
          + `Herkunft: ${client.herkunft} (${this.clients.size} noch aktiv).`);
        this.notifyClientCount();
      });
      ws.on('error', (err) => {
        log.warn('Overlay', 'WS-Client-Fehler', err.message);
      });

      // Allererste Nachricht: App-Version. Hat die Runtime schon eine ANDERE
      // Version gesehen (= App wurde aktualisiert, Server neu gestartet), lädt
      // sie die Seite neu und holt den frischen Overlay-/Widget-Code.
      this.sendTo(client, { kind: 'hello', version: this.helloVersion(), seed: this.sessionSeed }, true);

      // Initial-Zustand: aktives Layout + sticky last-values, damit der
      // Overlay-Canvas nicht leer startet (Late-Joiner).
      const layout = this.options.getLayout(profileId || undefined);
      merkeLayout(client, layout);
      if (layout) this.sendTo(client, { kind: 'layout', layout }, true);
      else {
        // Die Quelle bekommt KEIN Layout und bleibt für immer leer. Bisher
        // passierte das schweigend — in der Diagnose stand sogar „1 Quelle
        // verbunden", also alles in Ordnung. Der häufigste Auslöser: ein
        // gelöschtes oder umbenanntes Profil, dessen Link noch in OBS steckt.
        log.warn('Overlay', profileId
          ? `Eine Browser-Quelle hängt an Profil „${profileId}", das es nicht mehr gibt — sie bleibt leer. `
            + 'Im Overlay-Editor den Link des gewünschten Profils neu kopieren und in OBS einsetzen.'
          : 'Eine Browser-Quelle hat verbunden, aber es ist gar kein Standard-Overlay gesetzt — sie bleibt leer. '
            + 'Im Overlay-Editor ein Profil mit dem Stern als Standard markieren.');
      }
      const stats = this.options.getStats?.();
      if (stats) this.sendTo(client, { kind: 'stats', stats }, true);
      const spotify = this.options.getSpotifyState?.();
      if (spotify) this.sendTo(client, { kind: 'spotify', state: spotify }, true);
      // P3c-Audit: laufenden Spiel-/Boss-Zustand mitschicken — GameService/Boss
      // senden `game-state` bisher NUR bei tatsächlicher Änderung (Chat-Antwort,
      // Reveal, Start/Stop). Ohne diesen Pull verschwindet ein laufendes Quiz/
      // Bingo/Boss aus dem Overlay, sobald die Browser-Quelle neu lädt — was
      // AUTOMATISCH bei jedem App-Update passiert (Zeile ~661, `hello`-Version-
      // Mismatch löst location.reload() aus), also potenziell MITTEN im Stream.
      const game = this.options.getGameState?.();
      if (game) this.sendTo(client, { kind: 'game-state', gameKind: game.kind, state: game.state }, true);
      const boss = this.options.getBossState?.();
      if (boss) this.sendTo(client, { kind: 'game-state', gameKind: 'boss', state: boss }, true);
      const crew = this.options.getCrewState?.();
      if (crew) this.sendTo(client, { kind: 'game-state', gameKind: 'crew', state: crew }, true);
      for (const e of this.bus.getAllLastValues()) {
        // Nur Passendes nachliefern: ein Twitch-Overlay bekommt keinen
        // TikTok-Stand (und umgekehrt); alte Overlays ohne Plattform alles.
        const passt = this.passtZuClient(client, e.plattform);
        if (!passt && !client.mischt) continue;
        // sticky markieren: Rehydrierungs-Replay, KEIN neues Live-Event.
        // Effekt-/Zähler-Widgets überspringen sticky (sonst Geister-Alerts /
        // Doppelzählung bei jedem Reconnect); Top-Gift & Co. rehydrieren damit.
        this.sendTo(client, { kind: 'event', event: { ...e, sticky: true, ...(passt ? {} : { fremd: true }) } }, true);
      }
    });
  }

  /** Session-Reset: jedem Client sein Layout neu senden — die Runtime baut
   *  alle Widgets neu auf (Feeds/Alerts/Glas starten leer). */
  rebroadcastLayouts(): void {
    for (const client of this.clients) {
      const layout = this.options.getLayout(client.profileId || undefined);
      merkeLayout(client, layout);
      if (layout) this.sendTo(client, { kind: 'layout', layout }, true);
    }
  }

  // ── Lifecycle ───────────────────────────────────────────────────────────

  async start(): Promise<void> {
    // ZUERST den Server binden — schlägt das fehl (alle Ports belegt), darf
    // KEIN Timer/Sub zurückbleiben (sonst laufen Heartbeat + Bus-Subscription
    // ewig ohne HTTP-Server weiter → Leak). Erst nach erfolgreichem listen die
    // Subscription + den Heartbeat starten.
    await this.listenWithFallback(this.port);

    // H8-Leak-Fix: genau EINE Bus-Subscription für alle Clients.
    this.unsubBus = this.bus.subscribeAll((e) => {
      this.broadcast({ kind: 'event', event: e });
    });

    const heartbeatMs = this.options.heartbeatMs ?? 30_000;
    if (heartbeatMs > 0) {
      this.heartbeatTimer = setInterval(() => this.heartbeat(), heartbeatMs);
    }

    log.info('Overlay', `Server läuft: http://${this.host}:${this.port}`);
  }

  private listenWithFallback(startPort: number): Promise<void> {
    return new Promise((resolve, reject) => {
      let attempts = 0;
      const tryListen = (port: number) => {
        const onError = (err: NodeJS.ErrnoException) => {
          if (err.code === 'EADDRINUSE' && startPort !== 0 && attempts < 10) {
            attempts++;
            log.warn('Overlay', `Port ${port} belegt, versuche ${port + 1}…`);
            tryListen(port + 1);
          } else {
            reject(err);
          }
        };
        this.server.once('error', onError);
        this.server.listen(port, this.host, () => {
          this.server.removeListener('error', onError);
          const addr = this.server.address();
          if (addr && typeof addr === 'object') this.port = addr.port;
          resolve();
        });
      };
      tryListen(startPort);
    });
  }

  /** H8: Clients, die auf den letzten Ping nicht geantwortet haben, fliegen raus. */
  private heartbeat(): void {
    const before = this.clients.size;
    for (const client of this.clients) {
      if (!client.isAlive) {
        // „Eingefroren im Stream" ist der Zustand, den man von außen NICHT
        // sieht: Das Bild steht, aber es kommt nichts Neues mehr an.
        log.warn('Overlay', `Browser-Quelle „${client.herkunft}" (Profil „${client.profileId || 'Standard'}") `
          + 'antwortet seit 30 Sekunden nicht mehr und wurde getrennt — im Stream ist dieses Overlay eingefroren. '
          + 'Sie verbindet sich meist von selbst neu; sonst die Quelle in OBS einmal aktualisieren.');
        client.ws.terminate();
        this.clients.delete(client);
        continue;
      }
      client.isAlive = false;
      try {
        client.ws.ping();
      } catch {
        client.ws.terminate();
        this.clients.delete(client);
      }
    }
    if (this.clients.size !== before) this.notifyClientCount();
  }

  private notifyClientCount(): void {
    this.options.onClientCountChange?.(this.clients.size);
  }

  async stop(): Promise<void> {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    this.unsubBus?.();
    this.unsubBus = null;
    for (const client of this.clients) client.ws.terminate();
    this.clients.clear();
    await new Promise<void>((resolve) => this.wss.close(() => resolve()));
    // Keep-Alive-Sockets (z.B. von fetch) würden close() ewig blockieren.
    this.server.closeAllConnections();
    await new Promise<void>((resolve) => this.server.close(() => resolve()));
  }

  // ── Senden ──────────────────────────────────────────────────────────────

  /** Diagnose-Schnappschuss für die „Warum sehe ich mein Overlay nicht?"-Seite. */
  getDiagnostics(): {
    host: string; port: number; overlayUrl: string; clientCount: number;
    clients: { profileId: string; alive: boolean }[]; lastBroadcastAt: number;
    recentClientIssues: { at: number; text: string }[];
  } {
    return {
      host: this.host,
      port: this.port,
      overlayUrl: this.getOverlayUrl(),
      clientCount: this.clients.size,
      clients: [...this.clients].map((c) => ({ profileId: c.profileId, alive: c.isAlive })),
      lastBroadcastAt: this.lastBroadcastAt,
      recentClientIssues: [...this.recentClientIssues],
    };
  }

  /** Neuer Stream: Overlay-Zähler/Listen zurücksetzen UND einen frischen
   *  Session-Seed würfeln (deterministische Spiele → jede Session neue Zahlen). */
  broadcastReset(): void {
    this.sessionSeed = crypto.randomBytes(8).toString('hex');
    this.broadcast({ kind: 'reset', seed: this.sessionSeed });
  }

  broadcast(message: OverlayMessage): void {
    this.lastBroadcastAt = Date.now();
    if (this.clients.size === 0) {
      // Ohne Overlay ist eine Aktion schlicht verloren — der Hauptprozess hat
      // sie vorher aber schon als ausgeführt geloggt. Bei laufenden Daten
      // (stats/event) ist „niemand hört zu" der Normalfall und nicht der Rede
      // wert; bei einer ausgelösten Aktion ist es ein echter Ausfall.
      // Einmal pro „niemand da"-Phase, nicht pro Aktion: Eine Timer-Regel
      // feuert sonst im Sekundentakt dieselbe Warnung und macht das Log
      // unlesbar. Der Merker fällt beim nächsten verbundenen Client zurück.
      if (message.kind === 'action' && !this.ohneClientsGemeldet) {
        this.ohneClientsGemeldet = true;
        log.warn('Overlay', 'Aktion ausgelöst, aber KEIN Overlay verbunden — im Stream passiert nichts. '
          + 'Browser-Quelle in OBS prüfen. (Weitere Meldungen unterdrückt, bis wieder ein Overlay da ist.)');
      }
      return;
    }
    // Einmal serialisieren statt pro Client: bei mehreren offenen Overlays
    // (OBS + TTLS + Editor-Vorschau) wäre dasselbe Event sonst N-mal stringified.
    const payload = JSON.stringify(message);
    // Nur Ereignisse, Aktionen und Momente tragen eine Plattform; alles andere
    // (stats, layout, reset, spotify …) geht wie bisher an jede Quelle.
    // `game-state`/`game-event` bleiben BEWUSST global: ein Spiel (Quiz, Boss,
    // Zahlenraten) ist EIN gemeinsamer Zustand für beide Chats — bekäme ein
    // Overlay nur die Züge seiner Plattform, zeigte es ein halbes Spiel mit
    // falschem Stand. Dass dort auch Namen von der anderen Plattform stehen,
    // ist der Preis eines gemeinsamen Spiels.
    const plattform = message.kind === 'event' ? message.event.plattform
      : message.kind === 'action' || message.kind === 'moment' ? message.plattform
        : undefined;
    for (const client of this.clients) {
      if (plattform !== undefined && !this.passtZuClient(client, plattform)) {
        // Fremde Plattform: nur Ereignisse, und nur an Quellen mit einer
        // „alle Plattformen"-Ebene — markiert, damit die Runtime sie gezielt
        // nur dorthin verteilt (Aktionen/Momente bleiben plattformrein).
        if (client.mischt && message.kind === 'event') {
          this.sendTo(client, { kind: 'event', event: { ...message.event, fremd: true } });
        }
        continue;
      }
      this.sendTo(client, message, false, payload);
    }
  }

  /** Gehört ein Ereignis dieser Plattform in die Browser-Quelle? Liest die
   *  zwischengespeicherte Layout-Plattform des Clients (kein Plattenzugriff im
   *  heißen Pfad). Stellt der Streamer die Plattform im Editor um, kommt das
   *  über broadcastLayout() hier an — dieselbe Stelle, die das Layout selbst
   *  live aktualisiert. */
  private passtZuClient(client: TrackedClient, plattform: Plattform | undefined): boolean {
    if (plattform === undefined) return true;
    return passtZuPlattform(client.plattform, plattform);
  }

  /** Aktuelles Layout eines Profils an genau dessen Clients pushen (nach Save
   *  ODER nach Default-Wechsel). Default-Clients (profileId '') zählen mit,
   *  wenn profileId gerade das aktive Default-Profil ist — sonst würde ein
   *  Wechsel des Default-Profils sie nie erreichen (siehe Kommentar oben bei
   *  profileId-Vergabe). */
  broadcastLayout(profileId: string): void {
    const layout = this.options.getLayout(profileId);
    if (!layout) return;
    const defaultId = this.options.getDefaultLayoutId() ?? '';
    for (const client of this.clients) {
      const effectiveProfileId = client.profileId || defaultId;
      if (effectiveProfileId === profileId) {
        merkeLayout(client, layout);
        this.sendTo(client, { kind: 'layout', layout }, true);
      }
    }
  }

  private sendTo(client: TrackedClient, message: OverlayMessage, critical = false, payload?: string): void {
    if (client.ws.readyState !== 1) return;
    // H6: Event-Spam (gift-bombing) darf den Buffer toter/langsamer Clients
    // nicht unbegrenzt füllen. Layout/Initial-Messages gelten als kritisch.
    if (!critical && message.kind === 'event' && client.ws.bufferedAmount > BACKPRESSURE_BYTES) {
      this.droppedMessages++;
      client.verworfen = (client.verworfen ?? 0) + 1;
      // Vorher: `droppedMessages % 100 === 1`. Der Zähler wurde nie
      // zurückgesetzt — nach einem Geschenke-Sturm blieben spätere Verluste bis
      // zur nächsten Hunderter-Marke unsichtbar. Jetzt: pro Client höchstens
      // eine Zeile pro Minute, mit der Anzahl SEIT der letzten Meldung, und der
      // Text sagt auch, was das für den Streamer bedeutet.
      if (darfMelden(`overlay:backpressure:${client.profileId}:${client.herkunft}`, 60_000)) {
        log.warn('Overlay', `Overlay „${client.profileId || 'Standard'}" (${client.herkunft}) kommt nicht hinterher — `
          + `seit dem letzten Hinweis wurden ${client.verworfen} Live-Ereignisse verworfen. `
          + 'Zähler und Listen in diesem Overlay können deshalb zu niedrig sein. Meist ist der Browser überlastet: '
          + 'weniger Widgets, kleinere Auflösung, oder in TikTok Live Studio den Schnell-Modus nutzen.');
        client.verworfen = 0;
      }
      return;
    }
    // payload vorberechnet (Broadcast an mehrere Clients) → nicht neu serialisieren.
    client.ws.send(payload ?? JSON.stringify(message));
  }

  // ── Info ────────────────────────────────────────────────────────────────

  getPort(): number {
    return this.port;
  }

  getToken(): string {
    return this.token;
  }

  getClientCount(): number {
    return this.clients.size;
  }

  getOverlayUrl(profileId?: string): string {
    const base = `http://${this.host}:${this.port}/overlay?token=${this.token}`;
    return profileId ? `${base}&profile=${encodeURIComponent(profileId)}` : base;
  }

  getWsUrl(): string {
    return `ws://${this.host}:${this.port}/ws?token=${this.token}`;
  }
}
