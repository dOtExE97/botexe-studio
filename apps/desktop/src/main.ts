import { app, autoUpdater, BrowserWindow, clipboard, dialog, globalShortcut, ipcMain, Menu, Notification, powerMonitor, session, shell } from 'electron';
import path from 'node:path';
import fs from 'node:fs';
import started from 'electron-squirrel-startup';
import { updateElectronApp, UpdateSourceType } from 'update-electron-app';
import type { StudioEvent } from '@botexe/trigger-engine';
import { validateTriggerRules, validateChatCommands, validateRedemptions, validatePanelButtons, validateTriggerAction } from './main/services/validators';
import { IPC } from './shared/constants';
import { parseChangelog } from './shared/changelog';
import { Studio } from './main/services/studio';
import { sanitizeSettingsPatch, einstellungenFuerRenderer } from './main/services/settings-store';
import { searchMyInstants, downloadMyInstants } from './main/services/myinstants';
import { BYOK_PROVIDERS } from './main/services/tts-byok';
import { TUNING_SPECS } from './main/services/tts-tuning';
import { CREW_LOG_SCOPE } from './main/services/crew/crew-service';
import { log, initFileLogging, getLogDir, formatLocalStamp, setzeDiagnoseModus, diagnoseRestMs } from './main/core/logger';
import { generateLayers, generateRules, listGeminiModels, type AiCatalogEntry, type AiTriggerContext } from './main/services/ai-overlay';
import { toTtlsUrl, ttlsHostResolves, hostsEntryInstalled, installHostsEntry, uninstallHostsEntry, TTLS_HOST } from './main/services/ttls-link';
// Statisch (nicht dynamisch) importiert: der Start muss VOR dem 'ready'-Ereignis
// passieren, ein nachgeladenes Modul käme zu spät. Siehe Block weiter unten.
import { initMainTelemetry, sendTelemetryTest } from './main/telemetry-main';
import { ladeBildPaket } from './main/services/gift-image-pack';
import { starteTray, stoppeTray, trayLaeuft } from './main/services/tray';
import { zeigeSplash, schliesseSplash } from './main/services/splash';
import { darfBeenden } from './main/services/lebenszyklus';
import { nachDemAufwachen, AUFWACH_WARTEZEIT_MS } from './main/services/standby';

// Squirrel-Installer (Windows) startet die App während Install/Update kurz —
// dann sofort beenden, sonst öffnen sich Geister-Fenster.
// Beim Uninstall: unseren hosts-Eintrag mit aufräumen (fire-and-forget,
// PowerShell läuft detached weiter, auch wenn die App gleich beendet).
if (process.argv.some((a) => a === '--squirrel-uninstall')) {
  void uninstallHostsEntry();
}
if (started) {
  app.quit();
}

// Absturzberichte (Sentry) — MUSS hier oben stehen: das SDK verweigert den
// Dienst, wenn es erst nach dem 'ready'-Ereignis startet („Sentry SDK should be
// initialized before the Electron app 'ready' event is fired"). Genau das war
// bis v0.39.1 der Fall — die Berichte kamen deshalb NIE an, obwohl zugestimmt.
// Die Zustimmung wird darum direkt aus der settings.json gelesen; der
// Einstellungs-Speicher selbst entsteht erst viel später mit dem Studio.
// Hinweis: Das Modul wird zwar immer geladen, aber `initMainTelemetry` (und
// damit Sentry selbst) läuft NUR bei ausdrücklicher Zustimmung — ohne 'on'
// verlässt nichts den Rechner.
// Merker für die Log-Zeile: hier oben läuft das Datei-Log noch NICHT (das
// startet erst in app.whenReady), ein log.info() an dieser Stelle landet also
// nie in der Datei. Genau daran ist die Ferndiagnose gescheitert — „keine
// Zeile im Log" wurde als „Sentry ist aus" gelesen, obwohl der Nutzer
// zugestimmt hatte. Der Zustand wird deshalb gemerkt und nach dem Start des
// Datei-Logs nachgetragen.
/** Läuft gerade ein Geschenk-Bilder-Download? (nur einer gleichzeitig) */
let giftBilderLaufend = false;
let herzPackLaufend = false;

let telemetrieStatus = 'aus (nicht zugestimmt)';
// Läuft der Melder in DIESEM Programmlauf wirklich? Nicht dasselbe wie der
// gespeicherte Schalter: eine frische Zustimmung wirkt erst beim nächsten Start.
let telemetrieLaeuft = false;
try {
  const datei = path.join(app.getPath('userData'), 'settings.json');
  const roh = JSON.parse(fs.readFileSync(datei, 'utf-8')) as { telemetry?: string };
  if (roh.telemetry === 'on') {
    initMainTelemetry(app.getVersion(), app.isPackaged);
    telemetrieLaeuft = true;
    telemetrieStatus = 'AKTIV (Sentry) — mit Geheimnis-Filter';
  } else {
    telemetrieStatus = `aus (Zustimmung: ${roh.telemetry ?? 'noch nicht gefragt'})`;
  }
} catch {
  // Keine/unlesbare Einstellungen (z.B. Erststart) → keine Telemetrie.
  telemetrieStatus = 'aus (keine Einstellungen gefunden — Erststart?)';
}

// Performance neben dem Spiel: Chromium drosselt verdeckte/Hintergrund-Fenster
// hart (Renderer-Priorität runter, Timer/rAF gebremst). Wenn der Streamer
// Fortnite im Vollbild zockt, ist unser Fenster verdeckt — ohne diese Switches
// würde die Editor-Vorschau/Overlay-Logik einbrechen. Das ungebremste rAF, das
// dadurch sonst entstünde, fängt unser eigener 60fps-Cap ab (fps-cap.js).
// Bewusst NICHT: --disable-gpu-vsync (würde rAF auf 200+fps treiben) und
// powerSaveBlocker (hält System künstlich wach — für ein Overlay unnötig).
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');

// Nur eine Instanz — zweiter Start fokussiert das bestehende Fenster.
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

// Auto-Update über GitHub Releases (Squirrel-Delta: Nutzer laden nur die
// Änderungen). Funktioniert nur, wenn die Releases öffentlich sind.
const UPDATE_REPO = 'dOtExE97/botexe-studio';
/** Letzter bekannter Update-Zustand — fürs UI (Settings) + Toasts. */
let updateState: { state: string; version?: string; message?: string } = { state: 'idle' };

function pushUpdateStatus(next: typeof updateState): void {
  updateState = next;
  sendToRenderer(IPC.UPDATE_STATUS, next);
}

/** eulerstream-Key gegen die API prüfen (200 = gültig, 401 = ungültig). */
async function testEulerKey(key: string): Promise<{ ok: boolean; reason?: string; message?: string }> {
  const k = key.trim();
  if (!k) return { ok: false, reason: 'empty' };
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 8000);
    const res = await fetch(
      `https://api.eulerstream.com/webcast/rate_limits?apiKey=${encodeURIComponent(k)}`,
      { signal: ctl.signal },
    );
    clearTimeout(timer);
    const body = (await res.json().catch(() => ({}))) as { code?: number; message?: string };
    if (res.ok && body.code === 200) return { ok: true };
    return { ok: false, reason: 'invalid', message: body.message ?? `HTTP ${res.status}` };
  } catch {
    return { ok: false, reason: 'offline' };
  }
}

/** App mit dem Betriebssystem-Login starten (Windows/macOS). So läuft der
 *  Overlay-Server schon, bevor OBS/TTLS die Browser-Quelle lädt. Fehler nie
 *  eskalieren — die Funktion ist auf manchen Linux-Setups nicht verfügbar. */
function applyAutostart(enabled: boolean): void {
  try {
    app.setLoginItemSettings({ openAtLogin: enabled });
  } catch (err) {
    // Der Schalter in den Einstellungen zeigt dann etwas anderes an, als
    // tatsächlich passiert — das merkt man sonst erst beim nächsten Neustart.
    log.warn('Start', `Der Autostart konnte nicht ${enabled ? 'eingerichtet' : 'entfernt'} werden — das Betriebssystem `
      + 'hat es abgelehnt. Der Schalter in den Einstellungen zeigt deshalb etwas anderes an, als wirklich eingestellt ist.',
      (err as Error).message);
  }
}

function setupAutoUpdate(): void {
  if (!app.isPackaged || !UPDATE_REPO) {
    pushUpdateStatus({ state: 'dev' }); // Auto-Update nur in der installierten App
    return;
  }
  try {
    // „Kein Release"/404 ist der NORMALFALL, solange keine öffentlichen Releases
    // existieren — soll NICHT als Riesen-Stacktrace im Log landen.
    const isNoRelease = (m: unknown) => /\b404\b|not found/i.test(String(m ?? ''));
    const firstLine = (m: unknown) => (String(m ?? '').split('\n')[0] ?? '').slice(0, 180);
    // Eigener, kompakter Logger für update-electron-app → schluckt Squirrels
    // verbose Child-Prozess-Ausgabe (sonst dumpt sie via console den ganzen Stack).
    const updLogger = {
      log: () => undefined, info: () => undefined,
      warn: (...a: unknown[]) => log.warn('Update', firstLine(a[0])),
      error: (...a: unknown[]) => { if (!isNoRelease(a[0])) log.warn('Update', firstLine(a[0])); },
    };
    // notifyUser:false → kein eigener Dialog der Lib; wir steuern das UI selbst.
    updateElectronApp({
      updateSource: { type: UpdateSourceType.ElectronPublicUpdateService, repo: UPDATE_REPO },
      // 1h statt 6h: die App läuft durch Autostart oft tagelang — mit langem
      // Intervall + „Install erst beim Neustart" wirkten Updates wie „kommt nie".
      updateInterval: '1 hour',
      notifyUser: false,
      logger: updLogger,
    });
    autoUpdater.on('checking-for-update', () => pushUpdateStatus({ state: 'checking' }));
    autoUpdater.on('update-available', () => pushUpdateStatus({ state: 'available' }));
    autoUpdater.on('update-not-available', () => pushUpdateStatus({ state: 'none' }));
    autoUpdater.on('update-downloaded', (_e, _notes, name) => {
      // UI zeigt daraufhin ein persistentes Banner (UpdateBanner) mit
      // „Jetzt neu starten" / „Später" — kein flüchtiger Toast mehr nötig.
      log.info('Update', `Update ${typeof name === 'string' ? name : ''} heruntergeladen — wird beim nächsten App-Neustart installiert.`);
      pushUpdateStatus({ state: 'downloaded', version: typeof name === 'string' ? name : undefined });
    });
    autoUpdater.on('error', (err) => {
      // Fertig geladenes Update NIE wieder „wegnehmen" — das Neustart-Banner
      // soll stehen bleiben, auch wenn ein späterer Check transient scheitert.
      if (updateState.state === 'downloaded') return;
      // 404 = noch kein öffentliches Release → harmloser Normalzustand, nur knapp + leise.
      if (isNoRelease(err?.message)) {
        log.info('Update', 'Kein Update verfügbar (noch kein öffentliches Release)');
        pushUpdateStatus({ state: 'none' });
        return;
      }
      // „Läuft schon"-Meldungen von Squirrel (Check/Download parallel) sind
      // KEIN Fehler für den Nutzer — Zustand einfach beibehalten.
      if (/in progress|already|downloading|applying/i.test(String(err?.message ?? ''))) {
        log.info('Update', `Update-Vorgang läuft bereits: ${firstLine(err?.message)}`);
        return;
      }
      log.warn('Update', 'Auto-Update-Fehler', firstLine(err?.message ?? err));
      pushUpdateStatus({ state: 'error', message: firstLine(err?.message ?? 'unbekannt') });
    });
  } catch (err) {
    log.warn('Update', 'Auto-Update nicht verfügbar', (err as Error).message);
    pushUpdateStatus({ state: 'error', message: (err as Error).message });
  }
}

let mainWindow: BrowserWindow | null = null;
let studio: Studio | null = null;

/** true ab „Beenden" (Menü/Tray/Herunterfahren) — erst dann darf das Schließen
 *  des Fensters die App wirklich beenden statt sie in den Infobereich zu legen. */
let beendetWirklich = false;

/** true, sobald das Hauptfenster einmal erzeugt wurde.
 *
 *  Nötig, weil das Startbild ein echtes Fenster ist: Schließt es sich, während
 *  das Hauptfenster noch nicht existiert (Notaus-Zeitschaltung, weil der
 *  Overlay-Server ungewöhnlich lange braucht), sinkt die Fensterzahl auf 0 —
 *  und Electrons 'window-all-closed' würde die App beenden, bevor sie je
 *  sichtbar war. */
let hauptfensterErzeugt = false;

/** Ordner mit den mitgelieferten Bildern (Tray-Symbol). */
function assetsDir(): string {
  return app.isPackaged && process.resourcesPath
    ? path.join(process.resourcesPath, 'assets')
    : path.join(app.getAppPath(), 'assets');
}

/** Fenster in den Vordergrund holen — aus dem Infobereich oder minimiert. */
function fensterZeigen(): void {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createMainWindow();
    return;
  }
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

/** Wirklich beenden (Tray-Menü). */
function beendeApp(): void {
  beendetWirklich = true;
  app.quit();
}

/** Zoomstufen der App-Oberfläche. Bewusst grob und begrenzt: 60 % ist noch
 *  bedienbar, 200 % hilft auf großen Fernsehern und bei schlechten Augen. */
const UI_ZOOM_STEPS = [0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];

function saveUiZoom(): void {
  const f = mainWindow?.webContents.getZoomFactor() ?? 1;
  studio?.settings.update({ uiZoom: Math.round(f * 100) / 100 });
}

/** dir: +1 größer, -1 kleiner, 0 zurücksetzen. */
function setUiZoom(dir: 1 | -1 | 0): void {
  const wc = mainWindow?.webContents;
  if (!wc) return;
  if (dir === 0) {
    wc.setZoomFactor(1);
  } else {
    const cur = wc.getZoomFactor();
    // Nächste Stufe in der gewünschten Richtung (Rundungsfehler tolerieren).
    const i = UI_ZOOM_STEPS.findIndex((s) => s > cur + 0.001);
    const at = dir === 1
      ? (i === -1 ? UI_ZOOM_STEPS.length - 1 : i)
      : Math.max(0, (i === -1 ? UI_ZOOM_STEPS.length : i) - 2);
    wc.setZoomFactor(UI_ZOOM_STEPS[at] ?? 1);
  }
  saveUiZoom();
}

function sendToRenderer(channel: string, payload: unknown): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, payload);
  }
}

function createMainWindow(): void {
  hauptfensterErzeugt = true;
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#0c0c10',
    show: false,
    // Fenster-/Taskleisten-Symbol. Auf Windows steckt es schon in der .exe
    // (setupIcon), im Entwicklungsbetrieb und auf Linux braucht es das hier.
    icon: path.join(assetsDir(), 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      // Stream-Tool: auch wenn das Fenster verdeckt ist, nicht drosseln
      // (Events/Sounds laufen weiter, CDP-Captures hängen nicht).
      backgroundThrottling: false,
      // Zustimmungs-Flag an den Renderer: nur mit 'on' startet er Sentry.
      additionalArguments: [`--bx-telemetry=${studio?.settings.get().telemetry === 'on' ? '1' : '0'}`],
    },
  });

  mainWindow.once('ready-to-show', () => {
    schliesseSplash();
    mainWindow?.show();
  });

  // Zoomstufe merken. Strg +/- (bzw. Ansicht → Größer/Kleiner) hat die
  // Oberfläche bisher nur bis zum Neustart vergrößert — wer die App dauerhaft
  // größer braucht, musste das bei JEDEM Start neu machen. Beim Laden wieder
  // herstellen, bei jeder Änderung speichern (entprellt, damit gedrückt
  // gehaltenes Strg+ nicht bei jedem Schritt auf die Platte schreibt).
  mainWindow.webContents.on('did-finish-load', () => {
    const z = Number(studio?.settings.get().uiZoom ?? 1) || 1;
    if (Math.abs(z - 1) > 0.001) mainWindow?.webContents.setZoomFactor(z);
  });
  mainWindow.webContents.on('zoom-changed', () => saveUiZoom());

  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
    );
  }

  // Navigation-Härtung (Audit P2): Die App-Shell darf NICHT zu fremden Seiten
  // navigieren oder fremde Electron-Fenster öffnen. Externe http/https-Links
  // gehen in den echten Browser (shell.openExternal), nie in ein App-Fenster.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (e, url) => {
    const isDev = !!MAIN_WINDOW_VITE_DEV_SERVER_URL && url.startsWith(MAIN_WINDOW_VITE_DEV_SERVER_URL);
    if (isDev || url.startsWith('file://')) return; // eigene App-Shell
    e.preventDefault();
    if (/^https?:\/\//i.test(url)) void shell.openExternal(url);
  });

  // Rechtsklick-Menü (Ausschneiden/Kopieren/Einfügen/Alles auswählen). Electron
  // liefert das NICHT von selbst → ohne diesen Handler geht Einfügen nur per
  // Strg+V, kein Rechtsklick-Menü in Eingabefeldern.
  mainWindow.webContents.on('context-menu', (_e, params) => {
    const f = params.editFlags;
    const template: Electron.MenuItemConstructorOptions[] = [];
    if (params.isEditable) {
      template.push(
        { role: 'cut', label: 'Ausschneiden', enabled: f.canCut },
        { role: 'copy', label: 'Kopieren', enabled: f.canCopy },
        { role: 'paste', label: 'Einfügen', enabled: f.canPaste },
        { type: 'separator' },
        { role: 'selectAll', label: 'Alles auswählen', enabled: f.canSelectAll },
      );
    } else if (params.selectionText) {
      template.push({ role: 'copy', label: 'Kopieren', enabled: f.canCopy });
    }
    if (template.length && mainWindow) Menu.buildFromTemplate(template).popup({ window: mainWindow });
  });

  // Schließen legt die App in den Infobereich, statt sie zu beenden — sonst
  // reißt ein versehentliches Klicken aufs X mitten im Stream ALLE Overlays in
  // OBS ab (der Overlay-Server lebt in diesem Prozess). Beendet wird über das
  // Tray-Menü oder Datei → Beenden.
  mainWindow.on('close', (e) => {
    if (beendetWirklich || !trayLaeuft()) return;
    if (studio?.settings.get().minimizeToTray === false) return;
    e.preventDefault();
    mainWindow?.hide();
    hinweisInfobereich();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

/** Beim ERSTEN Verstecken einmal erklären, wohin die App verschwunden ist —
 *  sonst sucht der Nutzer eine App, die scheinbar nicht mehr da ist. Danach
 *  nie wieder (Merker in den Einstellungen). */
function hinweisInfobereich(): void {
  if (!studio || studio.settings.get().trayHinweisGezeigt) return;
  studio.settings.update({ trayHinweisGezeigt: true });
  if (!Notification.isSupported()) return;
  new Notification({
    title: 'bOtExE Studio läuft weiter',
    body: 'Die App liegt jetzt unten rechts im Infobereich — deine Overlays in OBS laufen weiter. '
      + 'Zum Beenden dort rechtsklicken → Beenden.',
    icon: path.join(assetsDir(), 'icon.png'),
  }).show();
}

const CHROME_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

/** Login-Fenster: der Nutzer meldet sich bei TikTok an, wir lesen danach den
 *  „sessionid"-Cookie aus (schaltet das Chat-Senden frei). Eigene, persistente
 *  Session (getrennt vom App-Shell, daher keine strikte CSP); echter Chrome-UA,
 *  sonst zeigt TikTok in Electron oft „Seite nicht verfügbar". */
async function openTiktokLogin(): Promise<{ ok: boolean; loggedIn: boolean }> {
  return new Promise((resolve) => {
    const win = new BrowserWindow({
      width: 520,
      height: 760,
      title: 'Bei TikTok anmelden — danach kann die App in den Chat schreiben',
      autoHideMenuBar: true,
      parent: mainWindow ?? undefined,
      webPreferences: { partition: 'persist:tiktok', sandbox: true },
    });
    win.webContents.setUserAgent(CHROME_UA);
    void win.loadURL('https://www.tiktok.com/login');
    let done = false;
    const finish = (loggedIn: boolean) => {
      if (done) return;
      done = true;
      clearInterval(iv);
      if (!win.isDestroyed()) win.close();
      resolve({ ok: true, loggedIn });
    };
    const check = async () => {
      try {
        const sess = win.webContents.session;
        const sidC = await sess.cookies.get({ url: 'https://www.tiktok.com', name: 'sessionid' });
        const sid = sidC.find((c) => c.value && c.value.length > 10)?.value;
        if (!sid) return; // noch nicht eingeloggt
        // tt-target-idc ist von der Lib ZWINGEND zum Senden nötig.
        const idcC = await sess.cookies.get({ url: 'https://www.tiktok.com', name: 'tt-target-idc' });
        const idc = idcC.find((c) => c.value)?.value ?? '';
        isStudio().setTiktokSession(sid, idc);
        finish(true);
      } catch { /* noch nicht eingeloggt */ }
    };
    const iv = setInterval(() => void check(), 1500);
    win.on('closed', () => { clearInterval(iv); if (!done) resolve({ ok: true, loggedIn: isStudio().isTiktokLoggedIn() }); });
  });
}

/** Gepackt: liegt als Datei direkt unter Resources (siehe forge.config.ts
 *  extraResource). Dev: Repo-Root relativ zu apps/desktop (Monorepo-Pfad, wie
 *  bei Studio.resolvePaths für widget-kit/runtime). */
function resolveChangelogPath(): string {
  return app.isPackaged && process.resourcesPath
    ? path.join(process.resourcesPath, 'CHANGELOG.md')
    : path.join(app.getAppPath(), '../../CHANGELOG.md');
}

function setupStudio(): Studio {
  const paths = Studio.resolvePaths(
    app.getAppPath(),
    process.resourcesPath,
    app.isPackaged,
    app.getPath('userData'),
  );
  paths.appVersion = app.getVersion();
  return new Studio(paths, {
    onSoundPlay: (cmd) => sendToRenderer(IPC.SOUND_PLAY, cmd),
    onStatus: (info) => sendToRenderer(IPC.PLATFORM_STATUS, info),
    onBusEvent: (e) => sendToRenderer(IPC.BUS_EVENT, e),
    onStats: (stats) => sendToRenderer(IPC.STATS_UPDATE, stats),
    onToast: (toast) => sendToRenderer(IPC.TOAST_SHOW, toast),
    onTriggerLog: (entry) => sendToRenderer(IPC.TRIGGER_LOG, entry),
    onObsStatus: (status) => sendToRenderer(IPC.OBS_STATUS, status),
    onStreamerbotStatus: (status) => sendToRenderer(IPC.SB_STATUS, status),
    onRankChange: (stand) => sendToRenderer(IPC.RANK_STATUS, stand),
    onRankListe: (staende) => sendToRenderer(IPC.RANK_LISTE, staende),
    onTwitchStatus: (info) => sendToRenderer(IPC.TWITCH_STATUS, info),
    // Nur bereits geprüfte Adressen (twitch-steuerung.ts: https auf twitch.tv).
    openExternal: (url) => void shell.openExternal(url),
  });
}

// ── IPC — alle Kanäle explizit, Inputs validiert ──────────────────────────

function isStudio(): Studio {
  if (!studio) throw new Error('Studio nicht initialisiert');
  return studio;
}

function registerIpc(): void {
  ipcMain.handle(IPC.PLATFORM_CONNECT, async (_e, username: unknown) => {
    if (typeof username !== 'string' || !/^@?[a-zA-Z0-9._]{2,40}$/.test(username)) {
      return { ok: false, error: 'Ungültiger Username' };
    }
    try {
      await isStudio().connect(username);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  });

  ipcMain.handle(IPC.PLATFORM_DISCONNECT, async () => {
    await isStudio().disconnect();
    return { ok: true };
  });

  // P1-3: Renderer-Pull des Ist-Status beim Mount — sonst verpasst die UI den
  // Push, wenn Auto-Live-Watch schon während studio.start() (VOR diesem
  // Fenster) läuft, und hängt fälschlich bei "disconnected" fest.
  ipcMain.handle(IPC.PLATFORM_GET_STATUS, () => isStudio().getPlatformStatus());

  ipcMain.handle(IPC.OVERLAY_GET_INFO, () => isStudio().getOverlayInfo());

  ipcMain.handle(IPC.APP_INFO, () => ({
    version: app.getVersion(),
    electron: process.versions.electron,
    node: process.versions.node,
    platform: process.platform,
    dataDir: app.getPath('userData'),
    overlayPort: isStudio().getOverlayInfo().port,
    control: isStudio().getControlInfo(),
  }));
  ipcMain.handle(IPC.CHANGELOG_GET, () => {
    try {
      const raw = fs.readFileSync(resolveChangelogPath(), 'utf-8');
      return { version: app.getVersion(), entries: parseChangelog(raw) };
    } catch {
      return { version: app.getVersion(), entries: [] };
    }
  });
  ipcMain.handle(IPC.APP_OPEN_DATA_DIR, () => {
    void shell.openPath(app.getPath('userData'));
    return { ok: true };
  });
  ipcMain.handle(IPC.APP_OPEN_GIFT_IMAGES, () => {
    // Merker verwerfen: wer gerade Bilder hineinkopiert, soll sie sofort sehen.
    isStudio().giftCatalog.vergisseEigeneBilder();
    void shell.openPath(isStudio().giftCatalog.getImagesDir());
    return { ok: true };
  });
  // Geschenk-Bilder-Paket einmalig laden. Läuft nur einmal gleichzeitig — zwei
  // parallele Downloads würden dieselben Dateien schreiben.
  ipcMain.handle(IPC.RANK_GET, () => isStudio().getRang());
  ipcMain.handle(IPC.RANK_LISTE, () => isStudio().rangAlle());
  ipcMain.handle(IPC.STATS_HISTORY_ENTRIES, () => isStudio().getStreamHistorie());
  ipcMain.handle(IPC.MEDIA_USAGE, (_e, id: unknown) =>
    typeof id === 'string' ? isStudio().medienVerwendung(id) : { widgets: [], zuschauer: [], regeln: [] });
  ipcMain.handle(IPC.INTRO_PREVIEW, (_e, userId: unknown) =>
    typeof userId === 'string' && userId
      ? isStudio().introVorschau(userId)
      : { ok: false, error: 'Kein Zuschauer angegeben' });
  ipcMain.handle(IPC.GIFT_IMAGES_DOWNLOAD, async (e) => {
    if (giftBilderLaufend) return { ok: false, error: 'Download läuft bereits.' };
    giftBilderLaufend = true;
    try {
      const ordner = isStudio().giftCatalog.getImagesDir();
      const r = await ladeBildPaket(ordner, (p) => {
        if (!e.sender.isDestroyed()) e.sender.send(IPC.GIFT_IMAGES_PROGRESS, p);
      });
      // Neu entpackte Bilder sollen ohne Neustart zählen.
      isStudio().giftCatalog.vergisseEigeneBilder();
      return r;
    } finally {
      giftBilderLaufend = false;
    }
  });
  ipcMain.handle(IPC.HERZ_PACK_DOWNLOAD, async (e) => {
    if (herzPackLaufend) return { ok: false, error: 'Download läuft bereits.' };
    herzPackLaufend = true;
    try {
      return await isStudio().downloadHerzPack((p) => {
        if (!e.sender.isDestroyed()) e.sender.send(IPC.HERZ_PACK_PROGRESS, p);
      });
    } finally {
      herzPackLaufend = false;
    }
  });
  ipcMain.handle(IPC.SPOTIFY_BEGIN_AUTH, () => {
    const r = isStudio().spotifyBeginAuth();
    if (r.ok && r.url) void shell.openExternal(r.url); // Login im Standardbrowser
    return r;
  });
  ipcMain.handle(IPC.SPOTIFY_STATUS, () => isStudio().spotifyStatus());
  ipcMain.handle(IPC.SPOTIFY_CONTROL, async (_e, action: unknown) => {
    if (action !== 'play' && action !== 'pause' && action !== 'next' && action !== 'previous') return { ok: false };
    return { ok: await isStudio().spotifyControl(action) };
  });
  ipcMain.handle(IPC.SPOTIFY_LOGOUT, () => { isStudio().spotifyLogout(); return { ok: true }; });
  // Twitch — keine Eingaben vom Renderer; die Client-ID kommt aus den
  // Einstellungen (dort geprüft). Fehlertexte sind deutsch und ohne Tokens.
  ipcMain.handle(IPC.TWITCH_BEGIN_LOGIN, async () => {
    try {
      return { ok: true as const, ...(await isStudio().twitchBeginLogin()) };
    } catch (err) {
      return { ok: false as const, error: (err as Error).message };
    }
  });
  ipcMain.handle(IPC.TWITCH_LOGOUT, async () => {
    try {
      await isStudio().twitchLogout();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  });
  ipcMain.handle(IPC.TWITCH_GET_STATUS, () => isStudio().twitchGetStatus());
  ipcMain.handle(IPC.TWITCH_CONNECT, async () => {
    try {
      await isStudio().twitchConnect();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  });
  ipcMain.handle(IPC.TWITCH_DISCONNECT, () => { isStudio().twitchDisconnect(); return { ok: true }; });
  ipcMain.handle(IPC.APP_COPY, (_e, text: unknown) => {
    // navigator.clipboard ist im Electron-Renderer geblockt → nativ kopieren.
    clipboard.writeText(typeof text === 'string' ? text : String(text ?? ''));
    return { ok: true };
  });
  ipcMain.handle(IPC.APP_OPEN_EXTERNAL, (_e, url: unknown) => {
    // Nur http(s) öffnen — kein file:/// o.ä. aus dem Renderer zulassen.
    if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
      void shell.openExternal(url);
      return { ok: true };
    }
    return { ok: false };
  });
  // Zwischenablage lesen — NUR für den Key-Assistenten (erkennt kopierte
  // euler_-Keys). Liefert bewusst nur Text, der wie ein Key aussieht — nie
  // beliebige Clipboard-Inhalte an den Renderer geben.
  ipcMain.handle(IPC.APP_CLIPBOARD_READ, () => {
    const t = clipboard.readText().trim();
    return /^euler_[\w-]{8,}$/.test(t) ? t : '';
  });
  // Zwischenablage-Text für „Einfügen"-Knöpfe (nutzergestartet, an einem Feld).
  ipcMain.handle(IPC.APP_CLIPBOARD_TEXT, () => clipboard.readText().trim());
  // KI-Overlay-Assistent: Wunsch + aktuelles Layout + Widget-Katalog → layers.
  // Provider/Key kommen aus den Settings (Key verlässt den Main-Prozess nie).
  ipcMain.handle(IPC.AI_WISH, async (_e, payload: unknown) => {
    const p = (payload ?? {}) as { wish?: unknown; layout?: unknown; catalog?: unknown };
    const s = isStudio().settings.get();
    const layout = p.layout as { canvas?: { width?: number; height?: number }; layers?: unknown[] } | undefined;
    if (!layout?.canvas || !Array.isArray(p.catalog)) return { ok: false, error: 'Ungültige Anfrage.' };
    return generateLayers({
      wish: String(p.wish ?? ''),
      layout: { canvas: { width: Number(layout.canvas.width) || 1080, height: Number(layout.canvas.height) || 1920 }, layers: layout.layers ?? [] },
      catalog: p.catalog as AiCatalogEntry[],
      provider: s.ai.provider,
      apiKey: s.aiApiKey,
      model: s.ai.model,
    });
  });

  // KI-Trigger: Wunsch + vorhandene Sounds/Widgets → validierte Regel(n).
  ipcMain.handle(IPC.AI_TRIGGER, async (_e, payload: unknown) => {
    const p = (payload ?? {}) as { wish?: unknown; ctx?: unknown };
    const s = isStudio().settings.get();
    const ctx = p.ctx as AiTriggerContext | undefined;
    if (!ctx || !Array.isArray(ctx.sounds) || !Array.isArray(ctx.layers)) return { ok: false, error: 'Ungültige Anfrage.' };
    return generateRules({ wish: String(p.wish ?? ''), ctx, provider: s.ai.provider, apiKey: s.aiApiKey, model: s.ai.model });
  });
  // Verfügbare Gemini-Modelle für den gespeicherten Key (Modell-Dropdown).
  ipcMain.handle(IPC.AI_MODELS, () => listGeminiModels(isStudio().settings.get().aiApiKey));

  // eulerstream-Key prüfen: 200 = gültig, 401 = ungültig, sonst Netzfehler.
  // Ohne Argument wird der GESPEICHERTE Key geprüft (für Diagnose/Start-Check),
  // der rohe Key verlässt den Main-Prozess dabei nie.
  ipcMain.handle(IPC.SIGNKEY_TEST, async (_e, key: unknown) => {
    const k = (typeof key === 'string' && key.trim()) || studio?.settings.get().tiktokSignApiKey || '';
    return testEulerKey(k);
  });
  // Konfig-Backup: alles (Einstellungen/Trigger/Store/Panel/Overlays/Zuschauer)
  // in eine JSON-Datei sichern bzw. wieder einspielen.
  ipcMain.handle(IPC.CONFIG_EXPORT, async () => {
    const stamp = new Date().toISOString().slice(0, 10);
    const { canceled, filePath } = await dialog.showSaveDialog({
      title: 'Backup speichern',
      defaultPath: `botexe-studio-backup-${stamp}.json`,
      filters: [{ name: 'JSON', extensions: ['json'] }],
    });
    if (canceled || !filePath) return { ok: false };
    try {
      const bundle = { app: app.getVersion(), exportedAt: new Date().toISOString(), ...isStudio().exportConfig() };
      fs.writeFileSync(filePath, JSON.stringify(bundle, null, 2), 'utf-8');
      return { ok: true, path: filePath };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  });
  ipcMain.handle(IPC.CONFIG_IMPORT, async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      title: 'Backup einspielen',
      filters: [{ name: 'JSON', extensions: ['json'] }],
      properties: ['openFile'],
    });
    if (canceled || !filePaths[0]) return { ok: false };
    try {
      const data = JSON.parse(fs.readFileSync(filePaths[0], 'utf-8'));
      const res = isStudio().importConfig(data);
      if (res.ok) registerPanelHotkeys(); // Hotkeys aus dem Backup neu greifen
      return res;
    } catch (err) {
      return { ok: false, layouts: 0, viewers: 0, error: (err as Error).message };
    }
  });

  // Profile (umschaltbare Konfigurations-Sets)
  ipcMain.handle(IPC.PROFILE_LIST, () => isStudio().listProfiles());
  ipcMain.handle(IPC.PROFILE_CREATE, (_e, name: unknown) =>
    typeof name === 'string' && name.trim() ? { ok: true, profile: isStudio().createProfile(name.trim()) } : { ok: false },
  );
  ipcMain.handle(IPC.PROFILE_SWITCH, (_e, id: unknown) => {
    if (typeof id !== 'string') return { ok: false };
    const res = isStudio().switchProfile(id);
    if (res.ok) registerPanelHotkeys(); // Panel-Hotkeys des neuen Profils greifen
    return res;
  });
  ipcMain.handle(IPC.PROFILE_RENAME, (_e, id: unknown, name: unknown) =>
    typeof id === 'string' && typeof name === 'string' && name.trim() ? isStudio().renameProfile(id, name.trim()) : { ok: false },
  );
  ipcMain.handle(IPC.PROFILE_DELETE, (_e, id: unknown) =>
    typeof id === 'string' ? isStudio().deleteProfile(id) : { ok: false },
  );
  // Chat-Spiele
  ipcMain.handle(IPC.GAME_START, (_e, kind: unknown, config: unknown) =>
    typeof kind === 'string' ? isStudio().startGame(kind as Parameters<Studio['startGame']>[0], config) : { ok: false },
  );
  ipcMain.handle(IPC.GAME_STOP, () => isStudio().stopGame());
  ipcMain.handle(IPC.GAME_REVEAL, () => isStudio().revealGame());
  ipcMain.handle(IPC.GAME_STATE, () => isStudio().getGameState());
  ipcMain.handle(IPC.DIAGNOSTICS, () => isStudio().getDiagnostics());
  ipcMain.handle(IPC.GAME_QUIZ_THEMES, () => isStudio().listQuizThemes());
  ipcMain.handle(IPC.BOSS_START, () => isStudio().startBoss());
  ipcMain.handle(IPC.BOSS_STOP, () => isStudio().stopBoss());
  ipcMain.handle(IPC.BOSS_STATE, () => isStudio().getBossState());
  // Crew-Eidechsen (Twitch)
  ipcMain.handle(IPC.CREW_BOSS_START, () => isStudio().startCrewBoss());
  ipcMain.handle(IPC.CREW_TEST, () => isStudio().crewTest());
  ipcMain.handle(IPC.CREW_LISTE, () => isStudio().crewListe());
  ipcMain.handle(IPC.CREW_LOESCHEN, (_e, id: unknown) => {
    if (typeof id === 'string' && id.length > 0 && id.length <= 200) return isStudio().crewLoeschen(id);
    log.gedrosselt('crew:loeschen-ungueltig', 60_000, 'warn', CREW_LOG_SCOPE, 'Crew-Löschen mit ungültiger ID verworfen');
    return false;
  });
  ipcMain.handle(IPC.CREW_STATUS, () => isStudio().crewStatus());
  ipcMain.handle(IPC.GAME_QUIZ_AUTO, (_e, themeId: unknown, opts: unknown) =>
    typeof themeId === 'string' ? isStudio().startQuizAuto(themeId, (opts ?? {}) as Parameters<Studio['startQuizAuto']>[1]) : { ok: false, error: 'Thema fehlt' },
  );
  ipcMain.handle(IPC.PROFILE_IMPORT_TIKFINITY, async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      title: 'TikFinity-Profil importieren',
      filters: [{ name: 'TikFinity-Profil', extensions: ['tfc'] }],
      properties: ['openFile'],
    });
    if (canceled || !filePaths[0]) return { ok: false, error: 'abgebrochen' };
    try {
      const content = fs.readFileSync(filePaths[0], 'utf-8');
      const res = await isStudio().importTikfinity(content);
      if (res.ok) registerPanelHotkeys();
      return res;
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  });
  // Auto-Update: manuell prüfen + installieren (Settings).
  ipcMain.handle(IPC.UPDATE_CHECK, () => {
    if (!app.isPackaged) return { state: 'dev' };
    // Squirrel wirft, wenn parallel geprüft wird ODER bereits ein Update fertig
    // gestaged ist (der Dauerzustand bei laufender Autostart-App!) → diese
    // Zustände NICHT erneut anstoßen, sondern sauber zurückmelden.
    if (updateState.state === 'downloaded') {
      pushUpdateStatus(updateState); // UI zeigt „installieren & neu starten"
      return updateState;
    }
    if (updateState.state === 'checking' || updateState.state === 'available') {
      return updateState; // läuft schon — kein Doppel-Check
    }
    try {
      pushUpdateStatus({ state: 'checking' });
      autoUpdater.checkForUpdates();
    } catch (err) {
      const msg = (err as Error).message ?? '';
      // Transiente Squirrel-Meldungen (Check/Download läuft schon) nicht als
      // Fehler in die UI drücken — freundlich auf „checking" bleiben.
      if (/in progress|already|downloading|applying/i.test(msg)) {
        log.info('Update', `Manueller Check übersprungen (läuft bereits): ${msg}`);
        return updateState;
      }
      log.warn('Update', 'Manueller Check fehlgeschlagen', msg);
      pushUpdateStatus({ state: 'error', message: msg });
    }
    return updateState;
  });
  // P2-3-Audit: reiner Pull des aktuellen Update-Zustands, OHNE Seiteneffekt
  // (im Gegensatz zu UPDATE_CHECK, das ggf. einen neuen Check anstößt). Ein
  // bereits heruntergeladenes Update wurde bisher NUR per Push (UPDATE_STATUS)
  // gemeldet — startete die Renderer-Seite NEU (Fenster neu erzeugt, App-
  // Update selbst noch nicht installiert), lief der Push ins Leere, weil der
  // main-Prozess `updateState` schon lange vorher gesetzt hatte. Die Banner-
  // UI blieb dann dauerhaft unsichtbar, obwohl ein Neustart das Update sofort
  // anwenden würde — der Streamer erfährt nie, dass ein Neustart ansteht.
  ipcMain.handle(IPC.UPDATE_GET_STATUS, () => updateState);
  ipcMain.handle(IPC.UPDATE_INSTALL, () => {
    if (updateState.state === 'downloaded') {
      try { autoUpdater.quitAndInstall(); } catch (err) { log.warn('Update', 'quitAndInstall', (err as Error).message); }
    }
    return { ok: updateState.state === 'downloaded' };
  });
  // TikTok-Live-Studio-Link: Domain-Form + Status der lokalen Auflösung
  ipcMain.handle(IPC.TTLS_LINK_GET, async (_e, layoutId: unknown) => {
    const base = typeof layoutId === 'string' && layoutId
      ? isStudio().getProfileLink(layoutId)
      : isStudio().getOverlayInfo().url;
    const resolves = await ttlsHostResolves();
    return {
      // &perf=1: der TTLS-Browser rendert oft ohne GPU — Schnell-Modus
      // (ohne Echtzeit-Blur) hält die Animationen dort smooth.
      url: `${toTtlsUrl(base)}&perf=1`,
      host: TTLS_HOST,
      ready: resolves,
      hostsEntry: hostsEntryInstalled(),
    };
  });
  ipcMain.handle(IPC.TTLS_SETUP, async () => {
    const result = await installHostsEntry();
    return { ...result, ready: await ttlsHostResolves() };
  });

  ipcMain.handle(IPC.LOGS_OPEN, () => {
    void shell.openPath(getLogDir() || app.getPath('userData'));
    return { ok: true };
  });
  // Diagnose-Modus: zeitlich begrenzt ALLES mitschreiben (auch sonst
  // unterdrückte Wiederholungen). Ohne Argument nur den Reststand abfragen.
  ipcMain.handle(IPC.LOGS_DIAGNOSE, (_e, dauerMinuten: unknown) => {
    if (typeof dauerMinuten === 'number') {
      setzeDiagnoseModus(Math.max(0, Math.min(120, dauerMinuten)) * 60_000);
    }
    return { restMs: diagnoseRestMs() };
  });
  // Renderer-Fehler (Widget-/UI-Crashes) ins zentrale Datei-Log spiegeln.
  ipcMain.on(IPC.SOUND_ENDED, (_e, soundId: unknown) => {
    if (typeof soundId === 'string') isStudio().notifySoundEnded(soundId);
  });
  ipcMain.on(IPC.LOG_RENDERER, (_e, level: unknown, scope: unknown, message: unknown) => {
    const s = typeof scope === 'string' ? scope : 'Renderer';
    const m = typeof message === 'string' ? message : String(message);
    if (level === 'error') log.error(s, m);
    else if (level === 'warn') log.warn(s, m);
    else log.info(s, m);
  });
  ipcMain.handle(IPC.VIEWERS_LIST, (_e, query: unknown, nach: unknown) =>
    isStudio().listViewers(
      typeof query === 'string' ? query : '',
      200,
      // Nur bekannte Werte durchlassen — der Store hat einen sicheren Standard.
      typeof nach === 'string' && ['punkte', 'treue', 'groesse', 'zuletzt', 'name'].includes(nach)
        ? (nach as import('./main/services/points-store').ViewerSort)
        : 'punkte',
    ),
  );
  ipcMain.handle(IPC.VIEWER_FLAG, (_e, userId: unknown, flag: unknown, value: unknown) => {
    if (typeof userId === 'string' && (flag === 'vip' || flag === 'muted') && typeof value === 'boolean') {
      isStudio().setViewerFlag(userId, flag, value);
    }
    return { ok: true };
  });
  ipcMain.handle(IPC.VIEWER_GRANT, (_e, userId: unknown, delta: unknown) => {
    if (typeof userId === 'string' && typeof delta === 'number') isStudio().grantPoints(userId, delta);
    return { ok: true };
  });
  ipcMain.handle(IPC.VIEWER_VOICE, (_e, userId: unknown, voice: unknown) => {
    if (typeof userId === 'string') isStudio().setViewerVoice(userId, typeof voice === 'string' && voice ? voice : undefined);
    return { ok: true };
  });
  ipcMain.handle(IPC.VIEWER_WELCOME_MEDIA, (_e, userId: unknown, mediaId: unknown) => {
    if (typeof userId === 'string') isStudio().setViewerWelcomeMedia(userId, typeof mediaId === 'string' && mediaId ? mediaId : undefined);
    return { ok: true };
  });
  ipcMain.handle(IPC.SESSION_RESET, () => {
    isStudio().resetSession();
    return { ok: true };
  });
  ipcMain.handle(IPC.POINTS_RESET, async () => {
    if (!mainWindow) return { ok: false };
    const res = await dialog.showMessageBox(mainWindow, {
      type: 'warning',
      buttons: ['Abbrechen', 'Punkte zurücksetzen'],
      defaultId: 0,
      cancelId: 0,
      message: 'Alle Loyalty-Punkte aller Zuschauer löschen?',
      detail: 'Das kann nicht rückgängig gemacht werden.',
    });
    if (res.response !== 1) return { ok: false };
    isStudio().resetPoints();
    return { ok: true };
  });

  // Layouts
  ipcMain.handle(IPC.LAYOUT_LIST, () => isStudio().layouts.list());
  ipcMain.handle(IPC.LAYOUT_GET, (_e, id: unknown) =>
    typeof id === 'string' ? isStudio().layouts.get(id) : null,
  );
  ipcMain.handle(IPC.LAYOUT_SAVE, (_e, layout: unknown) => {
    const result = isStudio().layouts.save(layout);
    if (result.ok) isStudio().notifyLayoutSaved(result.layout.id);
    return result;
  });
  ipcMain.handle(IPC.LAYOUT_DELETE, (_e, id: unknown) =>
    typeof id === 'string' ? isStudio().layouts.delete(id) : false,
  );
  ipcMain.handle(IPC.LAYOUT_SET_ACTIVE, (_e, id: unknown) => {
    isStudio().setActiveLayout(typeof id === 'string' ? id : null);
    return { ok: true };
  });
  ipcMain.handle(IPC.LAYOUT_PROFILE_LINK, (_e, id: unknown) =>
    typeof id === 'string' ? isStudio().getProfileLink(id) : '',
  );

  // Trigger-Regeln
  ipcMain.handle(IPC.RULES_GET, () => isStudio().getRules());
  ipcMain.handle(IPC.RULES_SET, (_e, rules: unknown) => {
    if (!Array.isArray(rules)) return { ok: false, error: 'rules muss ein Array sein' };
    isStudio().setRules(validateTriggerRules(rules));
    return { ok: true };
  });
  ipcMain.handle(IPC.GIFT_CATALOG_GET, () => isStudio().getGiftCatalog());
  ipcMain.handle(IPC.STICKER_CATALOG_GET, () => isStudio().getStickerCatalog());
  ipcMain.handle(IPC.TREUE_VERTEILUNG, () => isStudio().treueVerteilung());
  ipcMain.handle(IPC.STICKER_NAME_SET, (_e, id: unknown, name: unknown) => {
    // Beides muss Text sein — der Katalog kürzt und trimmt selbst weiter.
    if (typeof id !== 'string' || typeof name !== 'string') return;
    isStudio().stickerCatalog.umbenennen(id, name);
  });
  ipcMain.handle(IPC.GIFT_META_SET, (_e, slug: unknown, patch: unknown) => {
    if (typeof slug !== 'string' || typeof patch !== 'object' || patch === null) return {};
    // P3d-Audit: bisher nur ein TS-Cast, kein Runtime-Check der Feldtypen —
    // ein `customName:{}` oder `favorite:"ja"` lief ungeprüft in
    // giftCatalog.setMeta() (reines Merge/Write, kein eigener Schutz dort).
    // Gleiches Muster wie bei den anderen IPC-Handlern: nur bekannte Felder
    // mit korrektem Typ übernehmen.
    const raw = patch as Record<string, unknown>;
    const safe: { favorite?: boolean; customName?: string } = {};
    if (typeof raw.favorite === 'boolean') safe.favorite = raw.favorite;
    if (typeof raw.customName === 'string') safe.customName = raw.customName.slice(0, 80);
    return isStudio().setGiftMeta(slug, safe);
  });
  ipcMain.handle(IPC.OBS_SET_CONFIG, (_e, cfg: unknown) => {
    const c = (cfg ?? {}) as Record<string, unknown>;
    isStudio().setObsConfig({
      enabled: c.enabled === true,
      url: typeof c.url === 'string' ? c.url.slice(0, 200) : 'ws://127.0.0.1:4455',
      password: typeof c.password === 'string' ? c.password.slice(0, 200) : '',
    });
    return { ok: true, status: isStudio().getObsStatus() };
  });
  ipcMain.handle(IPC.OBS_GET_SCENES, () => isStudio().getObsScenes());
  // P3c-Audit: Renderer-Pull des Ist-Status beim Mount — sonst zeigt
  // SettingsPage.tsx nach einem Unmount/Remount (Seitenwechsel) fälschlich
  // "Aus", obwohl OBS längst verbunden ist (Push kommt erst beim NÄCHSTEN
  // echten Statuswechsel, kann Minuten/Stunden dauern oder nie passieren).
  ipcMain.handle(IPC.OBS_GET_STATUS, () => isStudio().getObsStatus());
  // Streamer.bot
  ipcMain.handle(IPC.SB_SET_CONFIG, (_e, cfg: unknown) => {
    const c = (cfg ?? {}) as Record<string, unknown>;
    isStudio().setStreamerbotConfig({
      enabled: c.enabled === true,
      url: typeof c.url === 'string' ? c.url.slice(0, 200) : 'ws://127.0.0.1:8080/',
    });
    return { ok: true, status: isStudio().getStreamerbotStatus() };
  });
  ipcMain.handle(IPC.SB_GET_ACTIONS, () => isStudio().getStreamerbotActions());
  // P3c-Audit: gleicher Pull wie OBS_GET_STATUS, für Streamer.bot.
  ipcMain.handle(IPC.SB_GET_STATUS, () => isStudio().getStreamerbotStatus());
  ipcMain.handle(IPC.GIFT_LIST_STATUS, () => isStudio().getGiftListStatus());
  // Absturzberichte: Ist-Zustand + Testmeldung. Getrennt vom gespeicherten
  // Schalter, weil beides auseinanderlaufen KANN und genau das die Verwirrung
  // stiftete („zugestimmt, aber nichts kommt an" = Neustart fehlt noch).
  ipcMain.handle(IPC.TELEMETRY_GET_STATUS, () => ({
    laeuft: telemetrieLaeuft,
    zustimmung: isStudio().settings.get().telemetry ?? 'unset',
    grund: telemetrieStatus,
  }));
  ipcMain.handle(IPC.TELEMETRY_TEST, async () => {
    if (!telemetrieLaeuft) return { ok: false, error: 'Absturzberichte laufen in diesem Programmlauf nicht.' };
    try {
      const raus = await sendTelemetryTest();
      log.info('Main', `Telemetrie-Testmeldung ${raus ? 'zugestellt' : 'NICHT zugestellt (Zeitüberschreitung)'}`);
      return raus ? { ok: true } : { ok: false, error: 'Zeitüberschreitung — kam nicht durch (Netz/Firewall?).' };
    } catch (e) {
      const nachricht = (e as Error).message;
      log.warn('Main', `Telemetrie-Testmeldung fehlgeschlagen: ${nachricht}`);
      return { ok: false, error: nachricht };
    }
  });
  // TikTok-Login-Fenster: nach dem Login den sessionid-Cookie auslesen.
  ipcMain.handle(IPC.TIKTOK_LOGIN, () => openTiktokLogin());
  ipcMain.handle(IPC.TIKTOK_LOGOUT, () => { isStudio().setTiktokSession(undefined); return { ok: true }; });
  ipcMain.handle(IPC.CHAT_SEND, async (_e, text: unknown) => {
    if (typeof text !== 'string') return { ok: false, error: 'kein Text' };
    return isStudio().sendChat(text);
  });
  ipcMain.handle(IPC.STATS_HISTORY_GET, (_e, range: unknown) => {
    const r = range === 'month' || range === 'year' ? range : 'week';
    return isStudio().getStatsHistory(r);
  });
  ipcMain.handle(IPC.STATS_CSV_EXPORT, async () => {
    const stamp = new Date().toISOString().slice(0, 10);
    const { canceled, filePath } = await dialog.showSaveDialog({
      title: 'Stream-Statistik als CSV speichern',
      defaultPath: `botexe-stats-${stamp}.csv`,
      filters: [{ name: 'CSV', extensions: ['csv'] }],
    });
    if (canceled || !filePath) return { ok: false };
    try {
      fs.writeFileSync(filePath, '﻿' + isStudio().exportStatsCsv(), 'utf-8'); // BOM für Excel
      return { ok: true };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  });

  // Einlöse-Store
  // P2-2-Audit: vorher nur Array.isArray() + roher Cast — z.B. `actions: [null]`
  // kam so ungeprüft bis zum Dispatcher durch und riss dort per TypeError die
  // gesamte Event-Verarbeitung ab (siehe validators.ts). Jetzt dieselbe
  // whitelist-basierte Validierung wie bei Trigger-Regeln/Chat-Befehlen.
  ipcMain.handle(IPC.REDEMPTIONS_GET, () => isStudio().getRedemptions());
  ipcMain.handle(IPC.REDEMPTIONS_SET, (_e, reds: unknown) => {
    if (!Array.isArray(reds)) return { ok: false, error: 'redemptions muss ein Array sein' };
    isStudio().setRedemptions(validateRedemptions(reds));
    return { ok: true };
  });
  ipcMain.handle(IPC.COMMANDS_GET, () => isStudio().getChatCommands());
  ipcMain.handle(IPC.COMMANDS_SET, (_e, cmds: unknown) => {
    if (!Array.isArray(cmds)) return { ok: false, error: 'commands muss ein Array sein' };
    isStudio().setChatCommands(validateChatCommands(cmds));
    return { ok: true };
  });

  // Giveaway / Verlosung
  ipcMain.handle(IPC.GIVEAWAY_STATE, () => isStudio().giveawayState());
  ipcMain.handle(IPC.GIVEAWAY_CONFIG, (_e, patch: unknown) => {
    if (typeof patch !== 'object' || patch === null) return { ok: false };
    return { ok: true, config: isStudio().setGiveawayConfig(patch as Partial<{ enabled: boolean; joinWord: string; entryCost: number }>) };
  });
  ipcMain.handle(IPC.GIVEAWAY_DRAW, () => isStudio().drawGiveaway());
  ipcMain.handle(IPC.GIVEAWAY_RESET, () => { isStudio().resetGiveaway(); return { ok: true }; });
  // Stammgast-Begrüßung
  ipcMain.handle(IPC.GREET_GET, () => isStudio().getGreetReturning());
  ipcMain.handle(IPC.GREET_SET, (_e, patch: unknown) => {
    if (typeof patch !== 'object' || patch === null) return {};
    return isStudio().setGreetReturning(patch as Partial<{ enabled: boolean; minVisits: number; template: string }>);
  });

  // Manuelles Auslöse-Panel + Hotkeys
  // P2-2-Audit: gleiches Problem wie bei den Einlösungen — nur Array.isArray()
  // + roher Cast, kein Check der einzelnen action-Objekte.
  ipcMain.handle(IPC.PANEL_GET, () => isStudio().getPanelButtons());
  ipcMain.handle(IPC.PANEL_SET, (_e, buttons: unknown) => {
    if (!Array.isArray(buttons)) return { ok: false, error: 'buttons muss ein Array sein' };
    isStudio().setPanelButtons(validatePanelButtons(buttons));
    registerPanelHotkeys();
    return { ok: true };
  });
  ipcMain.handle(IPC.PANEL_FIRE, (_e, action: unknown) => {
    const valid = validateTriggerAction(action);
    if (valid) isStudio().fireManual(valid);
    return { ok: true };
  });

  // Sounds
  ipcMain.handle(IPC.SOUND_LIST, () => isStudio().sounds.list());
  ipcMain.handle(IPC.SOUND_IMPORT, async () => {
    if (!mainWindow) return { ok: false, error: 'Kein Fenster' };
    const picked = await dialog.showOpenDialog(mainWindow, {
      title: 'Sound importieren',
      filters: [{ name: 'Audio', extensions: ['mp3', 'wav', 'ogg', 'm4a'] }],
      properties: ['openFile', 'multiSelections'],
    });
    if (picked.canceled) return { ok: true, imported: [] };
    const imported = [];
    const failed: Array<{ file: string; error: string }> = [];
    for (const file of picked.filePaths) {
      const result = isStudio().sounds.import(file);
      if (result.ok) imported.push(result.entry);
      else failed.push({ file: path.basename(file), error: result.error });
    }
    return { ok: true, imported, failed };
  });
  ipcMain.handle(IPC.SOUND_DELETE, (_e, id: unknown) =>
    typeof id === 'string' ? isStudio().sounds.delete(id) : false,
  );
  ipcMain.handle(IPC.SOUND_TEST, (_e, id: unknown) => {
    if (typeof id === 'string') isStudio().playSound(id);
    return { ok: true };
  });
  ipcMain.handle(IPC.SOUND_SEARCH_MYINSTANTS, async (_e, query: unknown) => {
    if (typeof query !== 'string' || query.trim().length < 2) {
      return { ok: false, error: 'Suchbegriff zu kurz', results: [] };
    }
    try {
      return { ok: true, results: await searchMyInstants(query) };
    } catch (err) {
      return { ok: false, error: (err as Error).message, results: [] };
    }
  });
  ipcMain.handle(IPC.SOUND_IMPORT_MYINSTANTS, async (_e, mp3Url: unknown, title: unknown) => {
    if (typeof mp3Url !== 'string' || typeof title !== 'string') {
      return { ok: false, error: 'mp3Url + title erwartet' };
    }
    try {
      const id = await downloadMyInstants(mp3Url, title, isStudio().sounds.getDir());
      return { ok: true, id };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  });
  ipcMain.handle(IPC.SOUND_PREVIEW_MYINSTANTS, (_e, mp3Url: unknown) => {
    if (typeof mp3Url !== 'string') return { ok: false, error: 'mp3Url erwartet' };
    isStudio().previewSound(mp3Url);
    return { ok: true };
  });

  // Medien (Bilder/Videos)
  ipcMain.handle(IPC.MEDIA_LIST, () => isStudio().listMedia());
  ipcMain.handle(IPC.MEDIA_IMPORT, async () => {
    if (!mainWindow) return { ok: false, error: 'Kein Fenster' };
    const picked = await dialog.showOpenDialog(mainWindow, {
      title: 'Bild oder Video importieren',
      filters: [{ name: 'Medien', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'mp4', 'webm', 'mov'] }],
      properties: ['openFile', 'multiSelections'],
    });
    if (picked.canceled) return { ok: true, imported: [] };
    const imported = [];
    const failed: Array<{ file: string; error: string }> = [];
    for (const file of picked.filePaths) {
      const result = isStudio().media.import(file);
      if (result.ok) imported.push({ ...result.entry, url: isStudio().mediaUrl(result.entry.id) });
      else failed.push({ file: path.basename(file), error: result.error });
    }
    return { ok: true, imported, failed };
  });
  ipcMain.handle(IPC.MEDIA_DELETE, (_e, id: unknown) =>
    typeof id === 'string' ? isStudio().media.delete(id) : false,
  );

  // TTS
  ipcMain.handle(IPC.TTS_VOICES, () => isStudio().tts.getVoiceGroups());
  ipcMain.handle(IPC.TTS_PIPER_SETUP, async (_e, voiceId: unknown) => {
    if (typeof voiceId !== 'string') return { ok: false, error: 'voiceId fehlt' };
    try {
      await isStudio().tts.setupPiper(voiceId);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  });
  ipcMain.handle(IPC.TTS_BYOK_PROVIDERS, () => BYOK_PROVIDERS);
  // Feineinstellungs-Regler pro Anbieter (edge/piper/openai/…) — reine Daten
  // aus tts-tuning.ts, damit die TTS-Seite nur die zur gewählten Stimme
  // passenden Regler zeigt (Task 4).
  ipcMain.handle(IPC.TTS_TUNING_SPECS, () => TUNING_SPECS);
  ipcMain.handle(IPC.TTS_BYOK_STATUS, () => isStudio().ttsCredentialStatus());
  ipcMain.handle(IPC.TTS_BYOK_SET, (_e, provider: unknown, fields: unknown) => {
    if (typeof provider !== 'string' || typeof fields !== 'object' || fields === null) {
      return { ok: false, error: 'provider + fields erwartet' };
    }
    const sane: Record<string, string> = {};
    for (const [k, v] of Object.entries(fields as Record<string, unknown>)) {
      if (typeof v === 'string') sane[k] = v;
    }
    isStudio().setTtsCredentials(provider, sane);
    return { ok: true };
  });
  ipcMain.handle(IPC.TTS_TEST, (_e, text: unknown, voice: unknown) => {
    if (typeof text !== 'string' || !text.trim()) return { ok: false, error: 'Text fehlt' };
    isStudio().speakTest(text, typeof voice === 'string' ? voice : undefined);
    return { ok: true };
  });

  // Settings
  ipcMain.handle(IPC.SETTINGS_GET, () =>
    // Geheimnisse (Keys, Tokens, Passwörter) NIE an den Renderer — nur
    // „ist gesetzt"-Flags. Die Deny-List liegt testbar in settings-store.ts.
    einstellungenFuerRenderer(isStudio().settings.get()));
  ipcMain.handle(IPC.SETTINGS_UPDATE, (_e, patch: unknown) => {
    if (typeof patch !== 'object' || patch === null) return { ok: false };
    // Feld-für-Feld-Allowlist mit Typ-Checks/Clamping — jetzt zentral in
    // settings-store.ts (sanitizeSettingsPatch), damit der Backup-Import
    // (studio.ts#importConfig) dieselbe Härtung nutzt statt einer eigenen,
    // unvollständigen Kopie (P3a-Audit: Import ließ mixer/tts/points/… roh
    // durch, hier war schon immer alles geprüft).
    const allowed = sanitizeSettingsPatch(patch, isStudio().settings.get());
    const twitchIdVorher = isStudio().settings.peek().twitchClientId ?? '';
    const saved = isStudio().settings.update(allowed);
    // Neue Twitch-Client-ID → alte Leitung/Anmeldung beenden (Tokens hat
    // settings.update() schon verworfen) und den Stand an die Oberfläche melden.
    isStudio().twitchNachEinstellungen(twitchIdVorher);
    // Auto-Live-Watch sofort anwenden (nicht erst beim Neustart).
    if (typeof allowed.autoLiveWatch === 'boolean') isStudio().setAutoLiveWatch(allowed.autoLiveWatch);
    // Autostart sofort ins Betriebssystem eintragen/austragen.
    if (typeof allowed.autostart === 'boolean') applyAutostart(allowed.autostart);
    // Wie SETTINGS_GET: Geheimnisse (Twitch-/Spotify-Tokens, Keys) nie an den
    // Renderer — vorher ging hier der volle Stand zurück.
    return { ok: true, settings: einstellungenFuerRenderer(saved) };
  });

  // Replay / Test-Events
  ipcMain.handle(IPC.REPLAY_RECORD_START, () => {
    isStudio().startRecording();
    return { ok: true };
  });
  ipcMain.handle(IPC.REPLAY_RECORD_STOP, async () => {
    const jsonl = isStudio().stopRecording();
    if (!jsonl || !mainWindow) return { ok: true, saved: false };
    const picked = await dialog.showSaveDialog(mainWindow, {
      title: 'Aufnahme speichern',
      defaultPath: `replay-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.jsonl`,
      filters: [{ name: 'Replay', extensions: ['jsonl'] }],
    });
    if (picked.canceled || !picked.filePath) return { ok: true, saved: false };
    fs.writeFileSync(picked.filePath, jsonl, 'utf-8');
    return { ok: true, saved: true, path: picked.filePath };
  });
  ipcMain.handle(IPC.REPLAY_PLAY, async (_e, speed: unknown) => {
    if (!mainWindow) return { ok: false, error: 'Kein Fenster' };
    const picked = await dialog.showOpenDialog(mainWindow, {
      title: 'Replay abspielen',
      filters: [{ name: 'Replay', extensions: ['jsonl'] }],
      properties: ['openFile'],
    });
    const file = picked.filePaths[0];
    if (picked.canceled || !file) return { ok: true, played: 0 };
    const jsonl = fs.readFileSync(file, 'utf-8');
    const played = await isStudio().playReplayJsonl(jsonl, typeof speed === 'number' ? speed : 1);
    return { ok: true, played };
  });
  ipcMain.handle(IPC.REPLAY_STOP, () => {
    isStudio().stopReplay();
    return { ok: true };
  });
  ipcMain.handle(IPC.TEST_EVENT, (_e, event: unknown) => {
    const ev = event as StudioEvent;
    if (typeof ev !== 'object' || ev === null || typeof ev.type !== 'string') {
      return { ok: false, error: 'Ungültiges Event' };
    }
    isStudio().injectTestEvent(ev);
    return { ok: true };
  });
}

/** Globale Hotkeys aus den Panel-Buttons (neu) registrieren. */
function registerPanelHotkeys(): void {
  globalShortcut.unregisterAll();
  if (!studio) return;
  for (const btn of studio.getPanelButtons()) {
    if (!btn.accelerator) continue;
    try {
      // register() WIRFT nicht, wenn das Kürzel schon von einem anderen
      // Programm belegt ist — es liefert nur false. Genau dieser Fall blieb
      // bisher stumm: Der Knopf im Auslöse-Panel reagiert auf die Taste nie,
      // und im Log stand nichts.
      const ok = globalShortcut.register(btn.accelerator, () => studio?.fireManual(btn.action));
      if (!ok) {
        log.warn('Hotkeys', `Das Tastenkürzel „${btn.accelerator}" für „${btn.label}" konnte nicht belegt werden — `
          + 'eine andere Anwendung (OBS, Discord, Steam) hat es schon. Im Auslöse-Panel ein anderes Kürzel wählen.');
      }
    } catch (err) {
      log.warn('Hotkeys', `Das Tastenkürzel „${btn.accelerator}" für „${btn.label}" ist ungültig und wurde nicht belegt.`,
        (err as Error).message);
    }
  }
}

// ── App-Lifecycle ──────────────────────────────────────────────────────────

app.on('second-instance', () => {
  // fensterZeigen() statt nur focus(): Die App lebt standardmäßig im
  // Infobereich weiter, das Fenster ist dann VERSTECKT (nicht minimiert) oder
  // ganz weg. focus() auf ein verstecktes Fenster tut nichts — der Streamer
  // klickte also auf die Verknüpfung und es passierte sichtbar gar nichts.
  // fensterZeigen() deckt alle drei Fälle ab: zerstört → neu bauen,
  // minimiert → wiederherstellen, versteckt → show + focus.
  fensterZeigen();
});

/** Deutsches Anwendungsmenü. Ohne das zeigt Electron sein englisches Standard-
 *  Menü („File/Edit/View/Window/Help") — mitten in einer deutschen App. Die
 *  Bearbeiten-Rollen bleiben drin, weil Strg+C/V daran hängen. */
function installAppMenu(): void {
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: 'Datei',
      submenu: [
        { label: 'Daten-Ordner öffnen', click: () => void shell.openPath(app.getPath('userData')) },
        { type: 'separator' },
        { role: 'quit', label: 'Beenden' },
      ],
    },
    {
      label: 'Bearbeiten',
      submenu: [
        { role: 'undo', label: 'Rückgängig' },
        { role: 'redo', label: 'Wiederholen' },
        { type: 'separator' },
        { role: 'cut', label: 'Ausschneiden' },
        { role: 'copy', label: 'Kopieren' },
        { role: 'paste', label: 'Einfügen' },
        { role: 'selectAll', label: 'Alles auswählen' },
      ],
    },
    {
      label: 'Ansicht',
      submenu: [
        { role: 'reload', label: 'Neu laden' },
        { role: 'togglefullscreen', label: 'Vollbild' },
        { type: 'separator' },
        // Bewusst KEINE Electron-Rollen: die Rollen verstellen den Zoom zwar,
        // lösen aber kein 'zoom-changed' aus (das feuert nur bei Strg+Mausrad).
        // Über die Rollen wäre die Stufe also nie gespeichert worden — und
        // genau Menü und Tastenkürzel sind der Weg, den Nutzer gehen.
        { label: 'Schrift größer', accelerator: 'CommandOrControl+Plus', click: () => setUiZoom(+1) },
        { label: 'Schrift kleiner', accelerator: 'CommandOrControl+-', click: () => setUiZoom(-1) },
        { label: 'Schriftgröße zurücksetzen', accelerator: 'CommandOrControl+0', click: () => setUiZoom(0) },
        { type: 'separator' },
        { role: 'toggleDevTools', label: 'Entwickler-Werkzeuge' },
      ],
    },
    {
      label: 'Hilfe',
      submenu: [
        { label: 'Fehler melden / Idee vorschlagen', click: () => void shell.openExternal('https://github.com/dOtExE97/botexe-studio/issues/new/choose') },
        { label: 'Alle Versionen & Neuerungen', click: () => void shell.openExternal('https://github.com/dOtExE97/botexe-studio/releases') },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.whenReady().then(async () => {
  // Zweitinstanz (Single-Instance-Lock verloren): nichts starten — sonst
  // loggt/bindet ein Geister-Studio kurz mit, bevor quit() greift.
  if (!gotLock) return;
  // Datei-Logging zuerst — damit ALLE Start-Logs/Fehler in die Datei wandern.
  initFileLogging(app.getPath('userData'), formatLocalStamp(new Date()));
  // Jetzt erst nachtragen (siehe Merker ganz oben): steht im Log, damit man aus
  // der Ferne SIEHT, ob Absturzberichte laufen — statt es raten zu müssen.
  log.info('Main', `Absturzberichte: ${telemetrieStatus}`);
  // Die erste Zeile jeder Logdatei soll sagen, WORAUF man schaut. Ohne
  // Version/Plattform/Daten-Ordner beginnt jede Ferndiagnose mit drei Rückfragen.
  log.info('Start', `bOtExE Studio ${app.getVersion()} · ${process.platform} · Electron ${process.versions.electron} `
    + `· Node ${process.versions.node} · Daten-Ordner: ${app.getPath('userData')}`);
  // Läuft die Grafikbeschleunigung — oder rechnet Chromium in Software?
  //
  // ANLASS: Ein Absturzbericht zeigte alle drei Grafikkarten als „nicht aktiv".
  // Daraus ließ sich aber NICHT sicher schließen, dass die Beschleunigung aus
  // war — das Feld sagt etwas anderes aus. Statt weiter zu raten, fragen wir
  // Chromium direkt. Ohne Beschleunigung braucht das Fenster deutlich mehr
  // Speicher (jede Kachel liegt dann im knappen System-Bereich) und läuft
  // zäher — genau die Kombination, die in dem Bericht zum Absturz führte.
  //
  // Das betrifft NUR dieses App-Fenster. Über das Overlay in OBS oder TikTok
  // Live Studio entscheidet deren eigener Browser; darauf hat die App keinen
  // Einfluss.
  try {
    const st = app.getGPUFeatureStatus();
    const bes = st?.gpu_compositing ?? 'unbekannt';
    const beschleunigt = bes.startsWith('enabled');
    log.info('Start', `Grafikbeschleunigung im App-Fenster: ${beschleunigt ? 'AN' : 'AUS'} (${bes})`
      + (beschleunigt ? '' : ' — das Fenster rechnet in Software: mehr Speicherbedarf, zähere Anzeige. '
        + 'In den Windows-Grafikeinstellungen lässt sich das meist umstellen. '
        + 'Auf das Overlay in OBS/TikTok Live Studio hat das KEINEN Einfluss — dort entscheidet deren Browser.'));
  } catch { /* Diagnose darf nie den Start verhindern */ }
  installAppMenu(); // deutsches Menü statt Electrons englischem Standard
  // Startbild SOFORT — alles darunter (Port binden, Einstellungen, Renderer)
  // dauert auf langsameren Rechnern mehrere Sekunden, in denen sonst sichtbar
  // nichts passiert. Schließt sich beim 'ready-to-show' des Hauptfensters.
  zeigeSplash(assetsDir());

  // Media-Permission auto-gewähren: ohne sie maskiert Chromium die Audio-Geräte-
  // IDs (leer/instabil über Neustarts) → die gewählte Ausgabe (setSinkId) „verfällt"
  // und fällt auf System zurück. Mit Permission sind deviceIds + Labels stabil.
  session.defaultSession.setPermissionRequestHandler((_wc, permission, cb) => cb(permission === 'media'));
  session.defaultSession.setPermissionCheckHandler((_wc, permission) => permission === 'media');

  // Restriktive CSP für den Renderer in Production (dev braucht Vite-HMR).
  if (!MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
      // Das eingebettete Overlay-iframe wird vom lokalen Server geladen und
      // injiziert seine Config per Inline-<script> + lädt Gift-Bilder vom
      // TikTok-CDN. Dafür braucht es eine eigene, lockere CSP — sonst bleibt
      // die Vorschau im Editor leer (Inline-Script geblockt). Die STRIKTE CSP
      // gilt nur fürs eigentliche App-Shell (Schutz gegen XSS).
      const isLocalOverlay = /^https?:\/\/(127\.0\.0\.1|localhost|localtest\.me)(:\d+)?\//.test(details.url);
      const csp = isLocalOverlay
        ? "default-src 'self' 'unsafe-inline' http: https: ws: wss: data: blob:"
        : "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
          "img-src 'self' data: https: http://127.0.0.1:*; media-src 'self' http://127.0.0.1:*; " +
          "frame-src http://127.0.0.1:*; " +
          "connect-src 'self' http://127.0.0.1:* ws://127.0.0.1:*";
      callback({
        responseHeaders: {
          ...details.responseHeaders,
          'Content-Security-Policy': [csp],
        },
      });
    });
  }

  studio = setupStudio();

  // (Sentry startet ganz oben in dieser Datei — vor dem 'ready'-Ereignis, sonst
  // verweigert das SDK den Dienst. Hier wäre es zu spät.)

  registerIpc();
  try {
    await studio.start();
    registerPanelHotkeys();
  } catch (err) {
    const msg = (err as Error).message;
    log.error('Main', 'Studio-Start fehlgeschlagen', msg);
    // Nicht still weitermachen: Sonst sieht der Nutzer eine voll funktionierend
    // aussehende App, aber KEIN Overlay geht (z.B. alle Ports 27415–27425 belegt).
    dialog.showErrorBox(
      'bOtExE Studio — Overlay-Server konnte nicht starten',
      `Die App startet, aber die Overlays funktionieren gerade NICHT.\n\n` +
        `Häufigste Ursache: Die Ports 27415–27425 sind belegt — meist durch ein zweites bOtExE-Studio-Fenster oder ein anderes Tool. Schließe das und starte die App neu.\n\n` +
        `Details: ${msg}`,
    );
  }

  createMainWindow();
  // Autostart-Eintrag mit der gespeicherten Einstellung synchron halten.
  applyAutostart(studio.settings.get().autostart === true);
  // Key-Gesundheitscheck: Ist der gespeicherte eulerstream-Key ungültig geworden
  // (z.B. im Dashboard gelöscht), soll der Streamer das SOFORT erfahren — nicht
  // erst beim fehlgeschlagenen Verbinden mitten im Go-Live. Netzfehler = still.
  setTimeout(() => {
    const key = studio?.settings.get().tiktokSignApiKey ?? '';
    if (!key) return;
    void testEulerKey(key).then((r) => {
      if (r.reason === 'invalid') {
        log.warn('TikTok', 'Gespeicherter eulerstream-Key wird nicht mehr akzeptiert (Start-Check).');
        sendToRenderer(IPC.TOAST_SHOW, { type: 'error', message: 'Dein eulerstream-Key wird nicht mehr akzeptiert — hol dir unter Einstellungen → TikTok-Verbindung einen neuen (Key-Assistent).' });
      }
    });
  }, 6000);
  setupAutoUpdate(); // Hintergrund-Update-Check + Event-Weiterleitung ans UI
  // Auto-Backup: 1×/Tag die (secret-freie) Konfiguration nach userData/backups
  // sichern — schützt Punkte/Overlays/Trigger vor Crash & PC-Wechsel.
  const runAutoBackup = () => {
    try {
      if (!studio || studio.settings.get().autoBackup === false) return;
      const dir = path.join(app.getPath('userData'), 'backups');
      fs.mkdirSync(dir, { recursive: true });
      const stamp = new Date().toISOString().slice(0, 10);
      const file = path.join(dir, `botexe-auto-backup-${stamp}.json`);
      if (fs.existsSync(file)) return; // heute schon gesichert
      const bundle = { app: app.getVersion(), exportedAt: new Date().toISOString(), ...studio.exportConfig() };
      fs.writeFileSync(file, JSON.stringify(bundle), 'utf-8');
      // Nur die letzten 7 behalten.
      const old = fs.readdirSync(dir).filter((f2) => f2.startsWith('botexe-auto-backup-')).sort();
      for (const f2 of old.slice(0, -7)) fs.unlinkSync(path.join(dir, f2));
      log.info('Backup', `Auto-Backup gespeichert: ${file}`);
    } catch (err) {
      log.warn('Backup', 'Auto-Backup fehlgeschlagen', (err as Error).message);
    }
  };
  setTimeout(runAutoBackup, 20_000);
  setInterval(runAutoBackup, 24 * 3600 * 1000);

  // Symbol im Infobereich — damit das Fenster zugehen darf, ohne die Overlays
  // in OBS mitzureißen.
  const trayOk = starteTray({
    fenster: () => mainWindow,
    assetsDir: assetsDir(),
    overlayUrl: () => {
      const info = studio?.getOverlayInfo();
      return info ? `http://127.0.0.1:${info.port}/` : '';
    },
    kopiere: (t) => clipboard.writeText(t),
    beende: beendeApp,
    fensterZeigen,
  });
  log.info('Tray', trayOk
    ? `Symbol im Infobereich aktiv (Weiterlaufen beim Schließen: ${studio.settings.get().minimizeToTray !== false ? 'an' : 'aus'})`
    : 'Kein Symbol im Infobereich — Schließen beendet die App wie bisher');

  einrichtenStandby();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

/** Ruhezustand des Rechners: sauber trennen und nach dem Aufwachen wieder
 *  verbinden (s. standby.ts — dort steht das Warum). */
function einrichtenStandby(): void {
  let warVerbunden = false;
  let aufwachTimer: ReturnType<typeof setTimeout> | null = null;

  // Haben wir das Einschlafen überhaupt mitbekommen?
  //
  // Windows meldet „resume" auch beim modernen Energiesparen — der Rechner
  // taucht dabei kurz in einen Sparzustand und wieder heraus, ohne je richtig
  // zu schlafen. Im Log eines Nutzers stand deshalb neunmal „Rechner ist
  // wieder wach", aber KEIN einziges Mal „geht schlafen": Zweimal davon lagen
  // zwei Sekunden auseinander. Wer das liest, glaubt, sein Laptop schlafe
  // ständig ein — dabei ist es nur die Stromsparautomatik.
  let schlafGesehen = false;

  powerMonitor.on('suspend', () => {
    if (aufwachTimer) { clearTimeout(aufwachTimer); aufwachTimer = null; }
    schlafGesehen = true;
    warVerbunden = studio?.getPlatformStatus().status === 'connected';
    if (!warVerbunden) {
      log.info('Standby', 'Rechner geht schlafen (es lief keine TikTok-Verbindung).');
      return;
    }
    log.info('Standby', 'Rechner geht schlafen — TikTok-Verbindung wird sauber getrennt.');
    void studio?.disconnect();
  });

  powerMonitor.on('resume', () => {
    if (schlafGesehen) {
      log.info('Standby', 'Rechner ist wieder wach.');
      schlafGesehen = false;
    } else {
      // Kein vorheriges Einschlafen gesehen → kurzer Sparzustand, kein Schlaf.
      // Gedrosselt, weil das im Minutentakt kommen kann.
      log.gedrosselt('standby:kurz', 10 * 60_000, 'info', 'Standby',
        'Kurzer Energiespar-Zustand beendet (Windows „modernes Energiesparen"). '
        + 'Der Rechner hat NICHT richtig geschlafen — die Verbindung lief durch.');
    }
    if (aufwachTimer) clearTimeout(aufwachTimer);
    // Kurz warten: direkt nach dem Aufwachen ist das Netz meist noch nicht da.
    aufwachTimer = setTimeout(() => {
      aufwachTimer = null;
      const e = nachDemAufwachen({
        warVerbunden,
        username: studio?.settings.get().lastUsername ?? '',
        jetztVerbunden: studio?.getPlatformStatus().status === 'connected',
      });
      warVerbunden = false;
      if (e.tu === 'nichts') {
        // „war vorher nicht verbunden" ist der Normalfall und stand im Log
        // eines Nutzers viermal, ohne dass je etwas passiert war. Nur melden,
        // wenn es überhaupt etwas zu berichten gibt.
        if (e.grund !== 'war vorher nicht verbunden') log.info('Standby', `Kein Wiederverbinden: ${e.grund}`);
        return;
      }
      log.info('Standby', `Verbinde nach dem Aufwachen wieder mit @${e.username}`);
      void studio?.connect(e.username).catch((err) => {
        log.warn('Standby', 'Wiederverbinden fehlgeschlagen', (err as Error).message);
        sendToRenderer(IPC.TOAST_SHOW, {
          type: 'error',
          message: 'Nach dem Ruhezustand konnte die TikTok-Verbindung nicht wiederhergestellt werden — bitte neu verbinden.',
        });
      });
    }, AUFWACH_WARTEZEIT_MS);
  });
}

app.on('window-all-closed', () => {
  // Mit Infobereich-Symbol lebt die App ohne Fenster weiter (Overlay-Server
  // läuft). Ohne Tray bleibt es beim alten Verhalten, sonst gäbe es einen
  // Prozess, den man nicht mehr loswird.
  // Die vier Bedingungen und ihr Warum stehen in lebenszyklus.ts (mit Tests).
  if (!darfBeenden({
    hauptfensterErzeugt,
    beendetWirklich,
    trayLaeuft: trayLaeuft(),
    minimizeToTray: studio?.settings.get().minimizeToTray !== false,
    istMac: process.platform === 'darwin',
  })) return;
  app.quit();
});

app.on('before-quit', () => {
  beendetWirklich = true; // Datei → Beenden, Alt+F4-Kette, Herunterfahren
  globalShortcut.unregisterAll();
  stoppeTray();
  void studio?.stop();
});

process.on('uncaughtException', (err) => {
  log.error('Main', 'uncaughtException', err.message);
});
process.on('unhandledRejection', (reason) => {
  log.error('Main', 'unhandledRejection', String(reason));
});
