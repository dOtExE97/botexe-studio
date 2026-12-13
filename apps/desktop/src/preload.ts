import { contextBridge, ipcRenderer } from 'electron';
import { IPC } from './shared/constants';
import type { TwitchUiStatus } from './main/services/twitch-steuerung';
import type { CrewStatus } from './shared/crew-texte';

// Schmale, explizit benannte API-Oberfläche — KEIN generisches invoke()
// (Audit H2 der Alt-App: generischer Kanal = voller Main-Zugriff bei Renderer-XSS).

function listen<T>(channel: string) {
  return (cb: (payload: T) => void) => {
    const listener = (_e: Electron.IpcRendererEvent, payload: T) => cb(payload);
    ipcRenderer.on(channel, listener);
    return () => {
      ipcRenderer.off(channel, listener);
    };
  };
}

const api = {
  // Plattform
  platformConnect: (username: string) => ipcRenderer.invoke(IPC.PLATFORM_CONNECT, username),
  platformDisconnect: () => ipcRenderer.invoke(IPC.PLATFORM_DISCONNECT),
  /** Ist-Status abholen (P1-3) — Ergänzung zu onPlatformStatus (Push), s.dort. */
  getPlatformStatus: () => ipcRenderer.invoke(IPC.PLATFORM_GET_STATUS),

  // Overlay
  getOverlayInfo: () => ipcRenderer.invoke(IPC.OVERLAY_GET_INFO),

  // Layouts
  listLayouts: () => ipcRenderer.invoke(IPC.LAYOUT_LIST),
  getLayout: (id: string) => ipcRenderer.invoke(IPC.LAYOUT_GET, id),
  saveLayout: (layout: unknown) => ipcRenderer.invoke(IPC.LAYOUT_SAVE, layout),
  deleteLayout: (id: string) => ipcRenderer.invoke(IPC.LAYOUT_DELETE, id),
  setActiveLayout: (id: string | null) => ipcRenderer.invoke(IPC.LAYOUT_SET_ACTIVE, id),
  getProfileLink: (id: string) => ipcRenderer.invoke(IPC.LAYOUT_PROFILE_LINK, id),

  // Trigger-Regeln
  getRules: () => ipcRenderer.invoke(IPC.RULES_GET),
  setRules: (rules: unknown[]) => ipcRenderer.invoke(IPC.RULES_SET, rules),
  // Geschenke-Galerie
  getGiftCatalog: () => ipcRenderer.invoke(IPC.GIFT_CATALOG_GET),
  getStickerCatalog: () => ipcRenderer.invoke(IPC.STICKER_CATALOG_GET),
  setStickerName: (id: string, name: string) => ipcRenderer.invoke(IPC.STICKER_NAME_SET, id, name),
  getTreueVerteilung: () => ipcRenderer.invoke(IPC.TREUE_VERTEILUNG),
  setGiftMeta: (slug: string, patch: { favorite?: boolean; customName?: string }) => ipcRenderer.invoke(IPC.GIFT_META_SET, slug, patch),
  // Stats-Zeitraum (Woche/Monat/Jahr)
  getStatsHistory: (range: 'week' | 'month' | 'year') => ipcRenderer.invoke(IPC.STATS_HISTORY_GET, range),
  exportStatsCsv: () => ipcRenderer.invoke(IPC.STATS_CSV_EXPORT),
  getRedemptions: () => ipcRenderer.invoke(IPC.REDEMPTIONS_GET),
  setRedemptions: (reds: unknown[]) => ipcRenderer.invoke(IPC.REDEMPTIONS_SET, reds),
  getCommands: () => ipcRenderer.invoke(IPC.COMMANDS_GET),
  setCommands: (cmds: unknown[]) => ipcRenderer.invoke(IPC.COMMANDS_SET, cmds),
  giveawayState: () => ipcRenderer.invoke(IPC.GIVEAWAY_STATE),
  giveawayConfig: (patch: unknown) => ipcRenderer.invoke(IPC.GIVEAWAY_CONFIG, patch),
  giveawayDraw: () => ipcRenderer.invoke(IPC.GIVEAWAY_DRAW),
  giveawayReset: () => ipcRenderer.invoke(IPC.GIVEAWAY_RESET),
  getGreet: () => ipcRenderer.invoke(IPC.GREET_GET),
  setGreet: (patch: unknown) => ipcRenderer.invoke(IPC.GREET_SET, patch),
  getPanelButtons: () => ipcRenderer.invoke(IPC.PANEL_GET),
  setPanelButtons: (buttons: unknown[]) => ipcRenderer.invoke(IPC.PANEL_SET, buttons),
  firePanel: (action: unknown) => ipcRenderer.invoke(IPC.PANEL_FIRE, action),

  // Sounds
  listSounds: () => ipcRenderer.invoke(IPC.SOUND_LIST),
  importSounds: () => ipcRenderer.invoke(IPC.SOUND_IMPORT),
  deleteSound: (id: string) => ipcRenderer.invoke(IPC.SOUND_DELETE, id),
  testSound: (id: string) => ipcRenderer.invoke(IPC.SOUND_TEST, id),
  searchMyInstants: (query: string) => ipcRenderer.invoke(IPC.SOUND_SEARCH_MYINSTANTS, query),
  importMyInstants: (mp3Url: string, title: string) =>
    ipcRenderer.invoke(IPC.SOUND_IMPORT_MYINSTANTS, mp3Url, title),
  previewMyInstants: (mp3Url: string) => ipcRenderer.invoke(IPC.SOUND_PREVIEW_MYINSTANTS, mp3Url),

  // Medien (Bilder/Videos)
  listMedia: () => ipcRenderer.invoke(IPC.MEDIA_LIST),
  importMedia: () => ipcRenderer.invoke(IPC.MEDIA_IMPORT),
  deleteMedia: (id: string) => ipcRenderer.invoke(IPC.MEDIA_DELETE, id),
  /** Wo wird dieses Medium benutzt? (Warnung vor dem Löschen) */
  getMediaUsage: (id: string): Promise<{ widgets: string[]; zuschauer: string[]; regeln: string[] }> =>
    ipcRenderer.invoke(IPC.MEDIA_USAGE, id),

  // TTS
  getTtsVoices: () => ipcRenderer.invoke(IPC.TTS_VOICES),
  testTts: (text: string, voice?: string) => ipcRenderer.invoke(IPC.TTS_TEST, text, voice),
  setupPiper: (voiceId: string) => ipcRenderer.invoke(IPC.TTS_PIPER_SETUP, voiceId),
  getByokProviders: () => ipcRenderer.invoke(IPC.TTS_BYOK_PROVIDERS),
  /** Feineinstellungs-Regler pro Anbieter (edge/piper/openai/…), siehe tts-tuning.ts. */
  getTuningSpecs: () => ipcRenderer.invoke(IPC.TTS_TUNING_SPECS),
  getByokStatus: () => ipcRenderer.invoke(IPC.TTS_BYOK_STATUS),
  setByokCredentials: (provider: string, fields: Record<string, string>) =>
    ipcRenderer.invoke(IPC.TTS_BYOK_SET, provider, fields),

  // App-Info
  getAppInfo: () => ipcRenderer.invoke(IPC.APP_INFO),
  /** „Was ist neu?"-Popup: geparste CHANGELOG.md + aktuelle App-Version. */
  getChangelog: () =>
    ipcRenderer.invoke(IPC.CHANGELOG_GET) as Promise<{
      version: string;
      entries: { version: string; date: string; body: string }[];
    }>,
  openDataDir: () => ipcRenderer.invoke(IPC.APP_OPEN_DATA_DIR),
  openGiftImages: () => ipcRenderer.invoke(IPC.APP_OPEN_GIFT_IMAGES),
  spotifyBeginAuth: () => ipcRenderer.invoke(IPC.SPOTIFY_BEGIN_AUTH),
  spotifyStatus: () => ipcRenderer.invoke(IPC.SPOTIFY_STATUS),
  spotifyControl: (action: string) => ipcRenderer.invoke(IPC.SPOTIFY_CONTROL, action),
  spotifyLogout: () => ipcRenderer.invoke(IPC.SPOTIFY_LOGOUT),
  // Twitch
  /** Gerätecode holen + Bestätigungsseite öffnen; wartet im Hintergrund weiter. */
  twitchBeginLogin: (): Promise<{ ok: true; userCode: string; verificationUri: string; expiresIn: number } | { ok: false; error: string }> =>
    ipcRenderer.invoke(IPC.TWITCH_BEGIN_LOGIN),
  twitchLogout: (): Promise<{ ok: boolean; error?: string }> => ipcRenderer.invoke(IPC.TWITCH_LOGOUT),
  twitchGetStatus: (): Promise<TwitchUiStatus> => ipcRenderer.invoke(IPC.TWITCH_GET_STATUS),
  twitchConnect: (): Promise<{ ok: boolean; error?: string }> => ipcRenderer.invoke(IPC.TWITCH_CONNECT),
  twitchDisconnect: (): Promise<{ ok: boolean }> => ipcRenderer.invoke(IPC.TWITCH_DISCONNECT),
  /** Push bei jeder Änderung (Ergänzung zu twitchGetStatus). */
  onTwitchStatus: listen<TwitchUiStatus>(IPC.TWITCH_STATUS),
  openExternal: (url: string) => ipcRenderer.invoke(IPC.APP_OPEN_EXTERNAL, url),
  copyText: (text: string) => ipcRenderer.invoke(IPC.APP_COPY, text),
  /** Key-Assistent: kopierten euler_-Key aus der Zwischenablage lesen ('' wenn keiner). */
  readClipboardKey: () => ipcRenderer.invoke(IPC.APP_CLIPBOARD_READ) as Promise<string>,
  readClipboardText: () => ipcRenderer.invoke(IPC.APP_CLIPBOARD_TEXT) as Promise<string>,
  /** eulerstream-Key sofort prüfen (gültig/ungültig/offline). */
  testSignKey: (key: string) => ipcRenderer.invoke(IPC.SIGNKEY_TEST, key) as Promise<{ ok: boolean; reason?: string; message?: string }>,
  /** KI-Overlay-Assistent: Wunsch → layers fürs aktuelle Layout. */
  aiWish: (payload: { wish: string; layout: unknown; catalog: unknown[] }) =>
    ipcRenderer.invoke(IPC.AI_WISH, payload) as Promise<{ ok: boolean; layers?: unknown[]; error?: string }>,
  /** KI-Trigger: Wunsch → neue Regel(n) (nur echte Sound-/Widget-IDs). */
  aiTrigger: (payload: { wish: string; ctx: { sounds: unknown[]; layers: unknown[] } }) =>
    ipcRenderer.invoke(IPC.AI_TRIGGER, payload) as Promise<{ ok: boolean; rules?: unknown[]; error?: string }>,
  listAiModels: () =>
    ipcRenderer.invoke(IPC.AI_MODELS) as Promise<{ ok: boolean; models?: { id: string; label: string }[]; error?: string }>,
  // Konfig-Backup
  exportConfig: () => ipcRenderer.invoke(IPC.CONFIG_EXPORT),
  importConfig: () => ipcRenderer.invoke(IPC.CONFIG_IMPORT),
  // Profile
  listProfiles: () => ipcRenderer.invoke(IPC.PROFILE_LIST),
  createProfile: (name: string) => ipcRenderer.invoke(IPC.PROFILE_CREATE, name),
  switchProfile: (id: string) => ipcRenderer.invoke(IPC.PROFILE_SWITCH, id),
  renameProfile: (id: string, name: string) => ipcRenderer.invoke(IPC.PROFILE_RENAME, id, name),
  deleteProfile: (id: string) => ipcRenderer.invoke(IPC.PROFILE_DELETE, id),
  importTikfinity: () => ipcRenderer.invoke(IPC.PROFILE_IMPORT_TIKFINITY),
  // Chat-Spiele
  startGame: (kind: string, config?: unknown) => ipcRenderer.invoke(IPC.GAME_START, kind, config),
  stopGame: () => ipcRenderer.invoke(IPC.GAME_STOP),
  revealGame: () => ipcRenderer.invoke(IPC.GAME_REVEAL),
  gameState: () => ipcRenderer.invoke(IPC.GAME_STATE),
  getDiagnostics: () => ipcRenderer.invoke(IPC.DIAGNOSTICS),
  quizThemes: () => ipcRenderer.invoke(IPC.GAME_QUIZ_THEMES),
  startQuizAuto: (themeId: string, opts?: unknown) => ipcRenderer.invoke(IPC.GAME_QUIZ_AUTO, themeId, opts),
  startBoss: () => ipcRenderer.invoke(IPC.BOSS_START),
  stopBoss: () => ipcRenderer.invoke(IPC.BOSS_STOP),
  bossState: () => ipcRenderer.invoke(IPC.BOSS_STATE),
  // Crew-Eidechsen (Twitch)
  crewBossStart: (): Promise<{ ok: boolean; grund?: string }> => ipcRenderer.invoke(IPC.CREW_BOSS_START),
  crewTest: (): Promise<{ ok: boolean; grund?: string }> => ipcRenderer.invoke(IPC.CREW_TEST),
  crewListe: (): Promise<Array<{ id: string; name: string; level: number; titel: string; xp: number; siege: number }>> =>
    ipcRenderer.invoke(IPC.CREW_LISTE),
  crewLoeschen: (id: string): Promise<boolean> => ipcRenderer.invoke(IPC.CREW_LOESCHEN, id),
  crewStatus: (): Promise<CrewStatus> => ipcRenderer.invoke(IPC.CREW_STATUS),
  // Auto-Update
  checkForUpdate: () => ipcRenderer.invoke(IPC.UPDATE_CHECK),
  installUpdate: () => ipcRenderer.invoke(IPC.UPDATE_INSTALL),
  onUpdateStatus: listen<{ state: string; version?: string; message?: string }>(IPC.UPDATE_STATUS),
  // P2-3-Audit: seitenffektfreier Pull des Ist-Stands (siehe UpdateBanner.tsx) —
  // ein bereits heruntergeladenes Update muss nach einem Renderer-/Fenster-
  // Neustart wieder sichtbar sein, auch wenn der Push davor ins Leere ging.
  getUpdateStatus: (): Promise<{ state: string; version?: string; message?: string }> =>
    ipcRenderer.invoke(IPC.UPDATE_GET_STATUS),
  // OBS-Studio
  setObsConfig: (cfg: { enabled: boolean; url: string; password: string }) => ipcRenderer.invoke(IPC.OBS_SET_CONFIG, cfg),
  getObsScenes: () => ipcRenderer.invoke(IPC.OBS_GET_SCENES),
  onObsStatus: listen<string>(IPC.OBS_STATUS),
  // P3c-Audit: Pull des Ist-Status beim Seiten-Mount (Push allein reicht nicht —
  // siehe Kommentar bei OBS_GET_STATUS in main.ts).
  getObsStatus: (): Promise<string> => ipcRenderer.invoke(IPC.OBS_GET_STATUS),
  // TikTok-Login + Chat senden
  tiktokLogin: () => ipcRenderer.invoke(IPC.TIKTOK_LOGIN),
  tiktokLogout: () => ipcRenderer.invoke(IPC.TIKTOK_LOGOUT),
  sendChat: (text: string) => ipcRenderer.invoke(IPC.CHAT_SEND, text),
  // Streamer.bot
  setStreamerbotConfig: (cfg: { enabled: boolean; url: string }) => ipcRenderer.invoke(IPC.SB_SET_CONFIG, cfg),
  getStreamerbotActions: () => ipcRenderer.invoke(IPC.SB_GET_ACTIONS),
  onStreamerbotStatus: listen<string>(IPC.SB_STATUS),
  // P3c-Audit: gleicher Pull wie getObsStatus, für Streamer.bot.
  getStreamerbotStatus: (): Promise<string> => ipcRenderer.invoke(IPC.SB_GET_STATUS),
  /** Alle vergangenen Streams einzeln (Analyse-Seite). */
  getStreamHistorie: () => ipcRenderer.invoke(IPC.STATS_HISTORY_ENTRIES),
  /** TikTok-Ranglisten-Stand (Push + Pull, siehe constants.ts). */
  onRankStatus: listen<{ art: string; artNr: number; platz: number; restSek: number; at: number }>(IPC.RANK_STATUS),
  /** Alle Ranglisten auf einmal — TikTok führt mehrere gleichzeitig. */
  onRankListe: listen<{ art: string; artNr: number; platz: number; restSek: number; at: number }[]>(IPC.RANK_LISTE),
  getRankListe: () => ipcRenderer.invoke(IPC.RANK_LISTE),
  getRank: (): Promise<{ art: string; artNr: number; platz: number; restSek: number; at: number } | null> =>
    ipcRenderer.invoke(IPC.RANK_GET),
  /** Intro eines Zuschauers zum Ansehen abspielen (Zuschauerliste). */
  previewIntro: (userId: string): Promise<{ ok: boolean; error?: string }> =>
    ipcRenderer.invoke(IPC.INTRO_PREVIEW, userId),
  // Geschenk-Bilder-Paket einmalig laden (Fortschritt per onGiftImagesProgress).
  downloadGiftImages: (): Promise<{ ok: boolean; geschrieben?: number; uebersprungen?: number; error?: string }> =>
    ipcRenderer.invoke(IPC.GIFT_IMAGES_DOWNLOAD),
  onGiftImagesProgress: listen<{ geladen: number; gesamt: number }>(IPC.GIFT_IMAGES_PROGRESS),
  downloadHerzPack: (): Promise<{ ok: boolean; geschrieben?: number; uebersprungen?: number; error?: string }> =>
    ipcRenderer.invoke(IPC.HERZ_PACK_DOWNLOAD),
  onHerzPackProgress: listen<{ geladen: number; gesamt: number }>(IPC.HERZ_PACK_PROGRESS),
  // Warum fehlen Gift-Bilder? (siehe GIFT_LIST_STATUS)
  getGiftListStatus: (): Promise<'unbekannt' | 'ok' | 'plan-noetig' | 'fehler'> =>
    ipcRenderer.invoke(IPC.GIFT_LIST_STATUS),
  // Absturzberichte: echter Laufzeit-Zustand + Testmeldung (siehe main.ts).
  getTelemetryStatus: (): Promise<{ laeuft: boolean; zustimmung: string; grund: string }> =>
    ipcRenderer.invoke(IPC.TELEMETRY_GET_STATUS),
  sendTelemetryTest: (): Promise<{ ok: boolean; error?: string }> => ipcRenderer.invoke(IPC.TELEMETRY_TEST),
  openLogs: () => ipcRenderer.invoke(IPC.LOGS_OPEN),
  /** Diagnose-Modus setzen (Minuten) bzw. ohne Argument nur den Stand abfragen. */
  setDiagnose: (dauerMinuten?: number): Promise<{ restMs: number }> =>
    ipcRenderer.invoke(IPC.LOGS_DIAGNOSE, dauerMinuten) as Promise<{ restMs: number }>,
  resetSession: () => ipcRenderer.invoke(IPC.SESSION_RESET),
  getTtlsLink: (layoutId?: string) => ipcRenderer.invoke(IPC.TTLS_LINK_GET, layoutId),
  setupTtls: () => ipcRenderer.invoke(IPC.TTLS_SETUP),
  logRenderer: (level: 'info' | 'warn' | 'error', scope: string, message: string) =>
    ipcRenderer.send(IPC.LOG_RENDERER, level, scope, message),
  resetPoints: () => ipcRenderer.invoke(IPC.POINTS_RESET),
  listViewers: (query: string, nach?: string) => ipcRenderer.invoke(IPC.VIEWERS_LIST, query, nach),
  setViewerFlag: (userId: string, flag: string, value: boolean) => ipcRenderer.invoke(IPC.VIEWER_FLAG, userId, flag, value),
  grantPoints: (userId: string, delta: number) => ipcRenderer.invoke(IPC.VIEWER_GRANT, userId, delta),
  setViewerVoice: (userId: string, voice: string) => ipcRenderer.invoke(IPC.VIEWER_VOICE, userId, voice),
  setViewerWelcomeMedia: (userId: string, mediaId: string) => ipcRenderer.invoke(IPC.VIEWER_WELCOME_MEDIA, userId, mediaId),

  // Settings
  getSettings: () => ipcRenderer.invoke(IPC.SETTINGS_GET),
  updateSettings: (patch: Record<string, unknown>) => ipcRenderer.invoke(IPC.SETTINGS_UPDATE, patch),

  // Replay / Test
  replayRecordStart: () => ipcRenderer.invoke(IPC.REPLAY_RECORD_START),
  replayRecordStop: () => ipcRenderer.invoke(IPC.REPLAY_RECORD_STOP),
  replayPlay: (speed: number) => ipcRenderer.invoke(IPC.REPLAY_PLAY, speed),
  replayStop: () => ipcRenderer.invoke(IPC.REPLAY_STOP),
  sendTestEvent: (event: Record<string, unknown>) => ipcRenderer.invoke(IPC.TEST_EVENT, event),

  // Events Main → Renderer
  onPlatformStatus: listen<{ status: string; isReconnect: boolean; attempt?: number }>(IPC.PLATFORM_STATUS),
  onBusEvent: listen<Record<string, unknown>>(IPC.BUS_EVENT),
  onStats: listen<Record<string, unknown>>(IPC.STATS_UPDATE),
  onSoundPlay: listen<{ soundId: string; url: string; volume: number; category?: string; plattform?: string }>(IPC.SOUND_PLAY),
  /** Renderer meldet, dass ein Audio fertig ist (fürs TTS-Sequencing). */
  reportSoundEnded: (soundId: string) => ipcRenderer.send(IPC.SOUND_ENDED, soundId),
  onToast: listen<{ type: 'error' | 'warn' | 'info'; message: string }>(IPC.TOAST_SHOW),
  /** Live-Protokoll: ein Trigger hat gefeuert (Live-Seite). */
  onTriggerLog: listen<{ id: string; at: number; rule: string; action: string; reason: string }>(IPC.TRIGGER_LOG),
};

export type StudioApi = typeof api;

contextBridge.exposeInMainWorld('studio', api);

// Telemetrie-Zustimmung: der Haupt-Prozess hängt --bx-telemetry=1|0 an die
// Argumente (nur bei 'on'). Der Renderer startet Sentry nur, wenn hier true.
contextBridge.exposeInMainWorld(
  'bxTelemetryEnabled',
  process.argv.some((a) => a === '--bx-telemetry=1'),
);
