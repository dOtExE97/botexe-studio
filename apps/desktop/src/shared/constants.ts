export const OVERLAY_HOST = '127.0.0.1';
export const OVERLAY_PORT = 27415;

export const APP_NAME = 'bOtExE Studio';

/** Dreh-/Ziehungsdauer-Defaults (ms) für Rad (wheel) und Automat
 *  (slot-machine) — WAR 3–4× als nackte Zahl unabhängig kopiert
 *  (widget-types.ts, wheel-gift.ts/slot-gift.ts, widget-sounds.ts). Diese
 *  Werte sind die EINZIGE Quelle für die TS-Seite; alle vier Stellen müssen
 *  denselben Wert nutzen, da Client-Animation (wann Rad/Walzen optisch
 *  stoppen) und Server-Timing (wann die Gewinn-Aktion feuert) exakt
 *  zusammenpassen müssen — sonst feuert der Preis vor/nach dem sichtbaren
 *  Stopp.
 *
 *  packages/widget-kit/wheel.js + slot-machine.js sind reines Browser-JS
 *  (kein TS-Import ohne Bundler-Kopplung) und behalten daher lokale, per
 *  Kommentar EXPLIZIT auf diese Konstanten verweisende Defaults — die Zahl
 *  muss bei Änderung hier UND dort synchron bleiben. */
export const WIDGET_TIMING_DEFAULTS = {
  WHEEL_SPIN_MS: 5000,
  SLOT_SPIN_MS: 2000,
} as const;

/** IPC-Kanäle Main ↔ Renderer. Nur benannte Kanäle — kein generisches invoke(). */
export const IPC = {
  // Plattform-Verbindung
  PLATFORM_CONNECT: 'platform:connect',
  PLATFORM_DISCONNECT: 'platform:disconnect',
  PLATFORM_STATUS: 'platform:status',
  /** Aktuellen Verbindungs-Status ABHOLEN (P1-3) — der Renderer bekommt
   *  Status-Änderungen sonst nur GEPUSHT (PLATFORM_STATUS); startet der
   *  Push aber schon während des App-Starts (Auto-Live-Watch läuft VOR
   *  createMainWindow()), verpasst der Renderer ihn und hängt bei
   *  "disconnected" fest, obwohl im Hintergrund längst gewartet/verbunden
   *  wird. Mit diesem Pull holt sich useStudio den Ist-Stand beim Mounten. */
  PLATFORM_GET_STATUS: 'platform:get-status',
  // Event-Bus → Renderer (Live-Feed in der App-Shell)
  BUS_EVENT: 'bus:event',
  STATS_UPDATE: 'stats:update',
  STATS_HISTORY_GET: 'stats:history-get',
  STATS_CSV_EXPORT: 'stats:csv-export',
  // Overlay
  OVERLAY_GET_INFO: 'overlay:get-info',
  // Layouts
  LAYOUT_LIST: 'layout:list',
  LAYOUT_GET: 'layout:get',
  LAYOUT_SAVE: 'layout:save',
  LAYOUT_DELETE: 'layout:delete',
  LAYOUT_SET_ACTIVE: 'layout:set-active',
  LAYOUT_PROFILE_LINK: 'layout:profile-link',
  // Trigger-Regeln
  RULES_GET: 'rules:get',
  RULES_SET: 'rules:set',
  /** Live-Protokoll: welcher Trigger wann warum gefeuert hat (Main → Renderer). */
  TRIGGER_LOG: 'trigger:log',
  // Geschenke-Galerie (kompletter Gift-Katalog mit Bildern)
  GIFT_CATALOG_GET: 'gift-catalog:get',
  GIFT_META_SET: 'gift-catalog:meta',
  // Sticker-Seite (gesehene Sticker mit lokalen Bildern)
  STICKER_CATALOG_GET: 'sticker-catalog:get',
  STICKER_NAME_SET: 'sticker-catalog:name',
  /** Treue-Verteilung ueber alle bekannten Zuschauer (fuer die Auswertung). */
  TREUE_VERTEILUNG: 'viewers:treue',
  // Punkte-Einlöse-Store
  REDEMPTIONS_GET: 'redemptions:get',
  REDEMPTIONS_SET: 'redemptions:set',
  // Chat-Befehle (Bot)
  COMMANDS_GET: 'commands:get',
  COMMANDS_SET: 'commands:set',
  // Giveaway / Verlosung
  GIVEAWAY_STATE: 'giveaway:state',
  GIVEAWAY_CONFIG: 'giveaway:config',
  GIVEAWAY_DRAW: 'giveaway:draw',
  GIVEAWAY_RESET: 'giveaway:reset',
  GREET_GET: 'greet:get',
  GREET_SET: 'greet:set',
  // Manuelles Auslöse-Panel + Hotkeys
  PANEL_GET: 'panel:get',
  PANEL_SET: 'panel:set',
  PANEL_FIRE: 'panel:fire',
  // Sounds (lokale Wiedergabe passiert im Renderer — Main schickt Play-Befehle)
  SOUND_PLAY: 'sound:play',
  SOUND_ENDED: 'sound:ended',
  SOUND_LIST: 'sound:list',
  SOUND_IMPORT: 'sound:import',
  SOUND_DELETE: 'sound:delete',
  SOUND_TEST: 'sound:test',
  SOUND_SEARCH_MYINSTANTS: 'sound:search-myinstants',
  SOUND_IMPORT_MYINSTANTS: 'sound:import-myinstants',
  SOUND_PREVIEW_MYINSTANTS: 'sound:preview-myinstants',
  // Medien (eigene Bilder/Videos fürs Overlay)
  MEDIA_LIST: 'media:list',
  MEDIA_IMPORT: 'media:import',
  MEDIA_DELETE: 'media:delete',
  /** Wo wird ein Medium benutzt? (vor dem Löschen zeigen, was betroffen ist) */
  MEDIA_USAGE: 'media:usage',
  // TTS
  TTS_VOICES: 'tts:voices',
  TTS_TEST: 'tts:test',
  TTS_PIPER_SETUP: 'tts:piper-setup',
  TTS_BYOK_PROVIDERS: 'tts:byok-providers',
  TTS_TUNING_SPECS: 'tts:tuning-specs',
  TTS_BYOK_STATUS: 'tts:byok-status',
  TTS_BYOK_SET: 'tts:byok-set',
  // App-Info / Einstellungen
  APP_INFO: 'app:info',
  /** „Was ist neu?"-Popup: gepackte CHANGELOG.md geparst + App-Version. */
  CHANGELOG_GET: 'app:changelog-get',
  APP_OPEN_DATA_DIR: 'app:open-data-dir',
  APP_OPEN_GIFT_IMAGES: 'app:open-gift-images',
  SPOTIFY_BEGIN_AUTH: 'spotify:begin-auth',
  SPOTIFY_STATUS: 'spotify:status',
  SPOTIFY_CONTROL: 'spotify:control',
  SPOTIFY_LOGOUT: 'spotify:logout',
  // Twitch (Gerätecode-Login + EventSub). TWITCH_STATUS wird GEPUSHT
  // (Main → Renderer); TWITCH_GET_STATUS ist der Pull beim Mounten — gleiches
  // Muster wie PLATFORM_STATUS/PLATFORM_GET_STATUS.
  TWITCH_BEGIN_LOGIN: 'twitch:begin-login',
  TWITCH_LOGOUT: 'twitch:logout',
  TWITCH_GET_STATUS: 'twitch:get-status',
  TWITCH_STATUS: 'twitch:status',
  TWITCH_CONNECT: 'twitch:connect',
  TWITCH_DISCONNECT: 'twitch:disconnect',
  /** Externen Link im Standardbrowser öffnen (nur http/https). */
  APP_OPEN_EXTERNAL: 'app:open-external',
  /** Text in die Zwischenablage kopieren (Electron-nativ — navigator.clipboard
   *  ist im Renderer geblockt: „Write permission denied"). */
  APP_COPY: 'app:copy',
  /** Zwischenablage LESEN — nur für den Key-Assistenten (erkennt kopierte
   *  euler_-Keys automatisch, solange der Assistent offen ist). */
  APP_CLIPBOARD_READ: 'app:clipboard-read',
  /** Zwischenablage-Text lesen (für „Einfügen"-Knöpfe an Eingabefeldern). */
  APP_CLIPBOARD_TEXT: 'app:clipboard-text',
  /** eulerstream-Key sofort gegen die API prüfen (gültig/ungültig/offline). */
  SIGNKEY_TEST: 'tiktok:signkey-test',
  /** KI-Overlay-Assistent: Wunsch → neue layers-Liste. */
  AI_WISH: 'ai:wish',
  /** KI-Trigger: Wunsch → neue Trigger-Regel(n). */
  AI_TRIGGER: 'ai:trigger',
  /** Verfügbare KI-Modelle für den hinterlegten Key auflisten (Dropdown). */
  AI_MODELS: 'ai:models',
  CONFIG_EXPORT: 'config:export',
  CONFIG_IMPORT: 'config:import',
  // Profile (umschaltbare Konfigurations-Sets) + TikFinity-Import
  PROFILE_LIST: 'profile:list',
  PROFILE_CREATE: 'profile:create',
  PROFILE_SWITCH: 'profile:switch',
  PROFILE_RENAME: 'profile:rename',
  PROFILE_DELETE: 'profile:delete',
  PROFILE_IMPORT_TIKFINITY: 'profile:import-tikfinity',
  // Chat-Spiele
  GAME_START: 'game:start',
  GAME_STOP: 'game:stop',
  GAME_REVEAL: 'game:reveal',
  GAME_STATE: 'game:state',
  GAME_QUIZ_AUTO: 'game:quiz-auto',
  GAME_QUIZ_THEMES: 'game:quiz-themes',
  DIAGNOSTICS: 'app:diagnostics',
  BOSS_START: 'boss:start',
  BOSS_STOP: 'boss:stop',
  BOSS_STATE: 'boss:state',
  // Crew-Eidechsen (Twitch) — eigener Boss, NICHT der Geschenke-Boss oben
  CREW_BOSS_START: 'crew:boss-start',
  CREW_TEST: 'crew:test',
  CREW_LISTE: 'crew:liste',
  CREW_LOESCHEN: 'crew:loeschen',
  CREW_STATUS: 'crew:status',
  // OBS-Studio-Steuerung
  OBS_SET_CONFIG: 'obs:set-config',
  OBS_GET_SCENES: 'obs:get-scenes',
  OBS_STATUS: 'obs:status',
  /** P3c-Audit: Status-Änderungen liefen bisher NUR gepusht (OBS_STATUS).
   *  Verlässt der Nutzer die Einstellungen-Seite und kommt später zurück,
   *  während OBS schon länger verbunden ist, zeigte die UI fälschlich "Aus"
   *  bis zum nächsten echten Statuswechsel — expliziter Pull beim Mount. */
  OBS_GET_STATUS: 'obs:get-status',
  // TikTok-Login (Chat-Senden) + Chat senden
  TIKTOK_LOGIN: 'tiktok:login',
  TIKTOK_LOGOUT: 'tiktok:logout',
  CHAT_SEND: 'chat:send',
  // Streamer.bot-Brücke
  SB_SET_CONFIG: 'sb:set-config',
  SB_GET_ACTIONS: 'sb:get-actions',
  SB_STATUS: 'sb:status',
  /** P3c-Audit: gleiches Muster wie OBS_GET_STATUS, für Streamer.bot. */
  SB_GET_STATUS: 'sb:get-status',
  // Auto-Update (GitHub Releases, Squirrel-Delta)
  UPDATE_CHECK: 'update:check',
  UPDATE_INSTALL: 'update:install',
  UPDATE_STATUS: 'update:status',
  UPDATE_GET_STATUS: 'update:get-status',
  // TikTok-Live-Studio-Link (Domain-Form + hosts-Setup)
  TTLS_LINK_GET: 'ttls:link-get',
  TTLS_SETUP: 'ttls:setup',
  /** Alle vergangenen Streams einzeln — Grundlage der Analyse-Seite. */
  STATS_HISTORY_ENTRIES: 'stats:history-entries',
  /** TikTok-Ranglisten-Stand: Push bei Änderung, Pull beim Seiten-Aufruf.
   *  Beides, weil reines Pushen schon zweimal dazu führte, dass eine Seite
   *  nach dem Wiederbetreten veraltete Werte zeigte (OBS-/Live-Status). */
  RANK_STATUS: 'rank:status',
  RANK_GET: 'rank:get',
  /** Persönliches Intro eines Zuschauers zum Ansehen abspielen. */
  INTRO_PREVIEW: 'intro:preview',
  /** Einmaliger Download des Geschenk-Bilder-Pakets (~25 MB, GitHub-Anhang).
   *  Schliesst die Luecke, die der kostenpflichtige Gift-Listen-Abruf laesst. */
  GIFT_IMAGES_DOWNLOAD: 'gift:images-download',
  /** Fortschritt dieses Downloads (Main -> Renderer). */
  GIFT_IMAGES_PROGRESS: 'gift:images-progress',
  /** Einmaliger Download des Herz-Animations-Zusatzpakets (~100 MB, GitHub-Anhang)
   *  — die 6 „Collection 07"-Motive für das Herz-Alarm-Widget. */
  HERZ_PACK_DOWNLOAD: 'herz:pack-download',
  /** Fortschritt dieses Downloads (Main -> Renderer). */
  HERZ_PACK_PROGRESS: 'herz:pack-progress',
  /** Ergebnis des Gift-Listen-Abrufs — erklaert der Oberflaeche, warum bei
   *  manchen Geschenken nur ein Platzhalter statt Bild steht. */
  GIFT_LIST_STATUS: 'gift:list-status',
  /** Absturzberichte: echter Laufzeit-Zustand (nicht nur der gespeicherte
   *  Schalter). Beides kann auseinanderlaufen — der Melder startet nur beim
   *  Programmstart, eine frische Zustimmung wirkt also erst danach. */
  TELEMETRY_GET_STATUS: 'telemetry:get-status',
  /** Schickt eine Testmeldung, damit man die Leitung prüfen kann, ohne auf
   *  einen echten Absturz zu warten. */
  TELEMETRY_TEST: 'telemetry:test',
  // Logs / Diagnose
  LOGS_OPEN: 'logs:open',
  /** Diagnose-Modus an/aus + Restlaufzeit (siehe logger.ts). */
  LOGS_DIAGNOSE: 'logs:diagnose',
  /** Alle Ranglisten-Stände auf einmal (Live-Cockpit). */
  RANK_LISTE: 'rank:liste',
  LOG_RENDERER: 'log:renderer',
  // Nutzer-Toasts (Fehler/Hinweise)
  TOAST_SHOW: 'toast:show',
  POINTS_RESET: 'points:reset',
  SESSION_RESET: 'session:reset',
  VIEWERS_LIST: 'viewers:list',
  VIEWER_FLAG: 'viewers:flag',
  VIEWER_GRANT: 'viewers:grant',
  VIEWER_VOICE: 'viewers:voice',
  VIEWER_WELCOME_MEDIA: 'viewers:welcome-media',
  // Settings
  SETTINGS_GET: 'settings:get',
  SETTINGS_UPDATE: 'settings:update',
  // Replay / Test-Events
  REPLAY_RECORD_START: 'replay:record-start',
  REPLAY_RECORD_STOP: 'replay:record-stop',
  REPLAY_PLAY: 'replay:play',
  REPLAY_STOP: 'replay:stop',
  TEST_EVENT: 'test:event',
} as const;
