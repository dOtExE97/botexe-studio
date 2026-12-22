import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';
import { createDefaultLayout, type OverlayLayout, type MomentPayload } from '@botexe/overlay-engine';
import { EventBus } from '../core/event-bus';
import { OverlayServer, isAllowedWsOrigin } from './overlay-server';

test('isAllowedWsOrigin: lokale Overlay-Hosts erlaubt', () => {
  for (const o of ['http://127.0.0.1:27415', 'http://localhost', 'https://app.localtest.me', 'http://localtest.me:27415']) {
    assert.equal(isAllowedWsOrigin(o), true, o);
  }
});

test('isAllowedWsOrigin: fremde Origins abgelehnt (CSWSH-Schutz)', () => {
  for (const o of ['https://evil.com', 'http://attacker.localtest.me.evil.com', 'http://192.168.178.50', 'not-a-url', '']) {
    assert.equal(isAllowedWsOrigin(o), false, o);
  }
});

function makeDirs(): { runtimeDir: string; widgetDir: string; mediaDir: string } {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'botexe-overlay-test-'));
  const runtimeDir = path.join(base, 'runtime');
  const widgetDir = path.join(base, 'widgets');
  const mediaDir = path.join(base, 'media');
  fs.mkdirSync(runtimeDir);
  fs.mkdirSync(widgetDir);
  fs.mkdirSync(mediaDir);
  fs.writeFileSync(path.join(runtimeDir, 'overlay.html'), '<!doctype html><html><head></head><body>RUNTIME</body></html>');
  fs.writeFileSync(path.join(runtimeDir, 'runtime.js'), '// runtime');
  fs.writeFileSync(path.join(widgetDir, 'gift-alert.js'), '// widget');
  fs.writeFileSync(path.join(widgetDir, 'combo.js'), 'export const x = 1;');
  fs.writeFileSync(path.join(widgetDir, 'with-import.js'), "import { x } from './combo.js';\n");
  fs.writeFileSync(path.join(mediaDir, 'logo.png'), Buffer.from('PNGDATA-0123456789'));
  return { runtimeDir, widgetDir, mediaDir };
}

async function setup(heartbeatMs = 0, extra: Record<string, unknown> = {}) {
  const bus = new EventBus();
  const layout = createDefaultLayout('Test-Layout', 'test-layout');
  const profileB = createDefaultLayout('Profil-B', 'profile-b');
  const server = new OverlayServer(bus, {
    port: 0,
    ...makeDirs(),
    heartbeatMs,
    getLayout: (id) => (id === 'profile-b' ? profileB : id === 'test-layout' || !id ? layout : null),
    getDefaultLayoutId: () => 'test-layout',
    ...extra,
  });
  await server.start();
  return { bus, server, layout, profileB };
}

interface WsClient {
  ws: WebSocket;
  next(): Promise<Record<string, unknown>>;
  /** Die hello-Begrüßung (App-Version), die der Server als ALLERERSTES schickt. */
  whenHello(): Promise<Record<string, unknown>>;
  close(): void;
}

// Message-Listener hängt VOR dem open-await — sonst Race: Handshake + erste
// Server-Nachricht können im selben TCP-Paket ankommen und die Nachricht
// wäre verloren, bevor der Test lauscht.
function wsConnect(url: string): Promise<WsClient> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const queue: Record<string, unknown>[] = [];
    const waiters: Array<(m: Record<string, unknown>) => void> = [];
    // hello (App-Version) kommt immer zuerst — separat halten, damit die übrigen
    // Tests ihre erste Inhalts-Nachricht (layout/event) unverändert sehen.
    let hello: Record<string, unknown> | null = null;
    let helloWaiter: ((m: Record<string, unknown>) => void) | null = null;
    ws.on('message', (data) => {
      const msg = JSON.parse(String(data)) as Record<string, unknown>;
      if (msg.kind === 'hello') {
        hello = msg;
        helloWaiter?.(msg);
        return;
      }
      const waiter = waiters.shift();
      if (waiter) waiter(msg);
      else queue.push(msg);
    });
    ws.on('error', reject);
    ws.on('open', () =>
      resolve({
        ws,
        next: () =>
          new Promise((res) => {
            const queued = queue.shift();
            if (queued) res(queued);
            else waiters.push(res);
          }),
        whenHello: () =>
          new Promise((res) => {
            if (hello) res(hello);
            else helloWaiter = res;
          }),
        close: () => ws.close(),
      }),
    );
  });
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

test('http: /api/panel listet Knöpfe + /api/panel/fire löst per ID aus (token-geschützt)', async () => {
  const fired: string[] = [];
  const { server } = await setup(0, {
    listPanelButtons: () => [{ id: 'b1', label: 'Airhorn' }],
    firePanelButton: (id: string) => { fired.push(id); return id === 'b1'; },
  });
  try {
    const base = `http://127.0.0.1:${server.getPort()}`;
    const token = server.getToken();

    const denied = await fetch(`${base}/api/panel`);
    assert.equal(denied.status, 403);

    const list = await (await fetch(`${base}/api/panel?token=${token}`)).json();
    assert.equal(list.buttons[0]?.label, 'Airhorn');

    const ok = await fetch(`${base}/api/panel/fire?token=${token}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: 'b1' }),
    });
    assert.equal(ok.status, 200);
    assert.deepEqual(fired, ['b1']);

    const miss = await fetch(`${base}/api/panel/fire?token=${token}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: 'nope' }),
    });
    assert.equal(miss.status, 404);
  } finally {
    await server.stop();
  }
});

test('http: /api/twitch/* — Token Pflicht (falsch → 403, nichts ausgeführt), Parameter geprüft, Ergebnis als JSON', async () => {
  const anfragen: unknown[] = [];
  const { server } = await setup(0, {
    twitchAktion: async (a: { art: string }) => {
      anfragen.push(a);
      return a.art === 'werbung'
        ? { ok: false, fehler: 'Werbung geht erst wieder in 42 Sekunden.' }
        : { ok: true, info: `${a.art} ok`, ...(a.art === 'clip' ? { url: 'https://clips.twitch.tv/X/edit' } : {}) };
    },
  });
  try {
    const base = `http://127.0.0.1:${server.getPort()}`;
    const token = server.getToken();
    const post = (pfad: string, body?: unknown) => fetch(`${base}${pfad}`, {
      method: 'POST',
      ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
    });

    for (const pfad of ['clip', 'marker', 'werbung?sekunden=60', 'shoutout', 'chat-modus?modus=emote', 'raid?login=kumpel', 'raid-abbrechen']) {
      const ohne = await post(`/api/twitch/${pfad}`);
      assert.equal(ohne.status, 403, `${pfad} ohne Token`);
      const sep = pfad.includes('?') ? '&' : '?';
      const falsch = await post(`/api/twitch/${pfad}${sep}token=falsch`);
      assert.equal(falsch.status, 403, `${pfad} mit falschem Token`);
    }
    assert.equal(anfragen.length, 0, 'ohne gültigen Token wird nichts ausgeführt');

    const clip = await post(`/api/twitch/clip?token=${token}`);
    assert.equal(clip.status, 200);
    assert.deepEqual(await clip.json(), { ok: true, info: 'clip ok', url: 'https://clips.twitch.tv/X/edit' });

    const werbung = await post(`/api/twitch/werbung?sekunden=60&token=${token}`);
    assert.equal(werbung.status, 409);
    assert.deepEqual(await werbung.json(), { ok: false, fehler: 'Werbung geht erst wieder in 42 Sekunden.' });

    const falscheLaenge = await post(`/api/twitch/werbung?sekunden=45&token=${token}`);
    assert.equal(falscheLaenge.status, 400);
    const falscherModus = await post(`/api/twitch/chat-modus?modus=sub&token=${token}`);
    assert.equal(falscherModus.status, 400);

    assert.equal((await post(`/api/twitch/shoutout?login=kumpel&token=${token}`)).status, 200);
    assert.equal((await post(`/api/twitch/shoutout?token=${token}`)).status, 200);
    assert.equal((await post(`/api/twitch/chat-modus?modus=langsam&token=${token}`)).status, 200);
    assert.equal((await post(`/api/twitch/marker?token=${token}`, { beschreibung: 'Highlight' })).status, 200);
    assert.equal((await post(`/api/twitch/werbung?token=${token}`, { sekunden: 180 })).status, 409);
    const ohneZiel = await post(`/api/twitch/raid?token=${token}`);
    assert.equal(ohneZiel.status, 400);
    assert.match(((await ohneZiel.json()) as { fehler: string }).fehler, /login/);
    assert.equal((await post(`/api/twitch/raid?login=kumpel&token=${token}`)).status, 200);
    assert.equal((await post(`/api/twitch/raid?token=${token}`, { login: 'freundin' })).status, 200);
    assert.equal((await post(`/api/twitch/raid-abbrechen?token=${token}`)).status, 200);

    assert.deepEqual(anfragen, [
      { art: 'clip' },
      { art: 'werbung', sekunden: 60 },
      { art: 'shoutout', login: 'kumpel' },
      { art: 'shoutout' },
      { art: 'chat-modus', modus: 'langsam' },
      { art: 'marker', beschreibung: 'Highlight' },
      { art: 'werbung', sekunden: 180 },
      { art: 'raid', login: 'kumpel' },
      { art: 'raid', login: 'freundin' },
      { art: 'raid-abbrechen' },
    ]);
  } finally {
    await server.stop();
  }
});

test('http: /api/zaehler — Token Pflicht, schickt fire_alert an JEDEN Piraten-Zähler des Overlays, 409 ohne Zähler', async () => {
  const { server, layout } = await setup(0);
  try {
    const base = `http://127.0.0.1:${server.getPort()}`;
    const token = server.getToken();
    const post = (pfad: string, body?: unknown) => fetch(`${base}${pfad}`, {
      method: 'POST',
      ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
    });
    assert.equal((await post('/api/zaehler?zaehler=kills')).status, 403, 'ohne Token');
    assert.equal((await post('/api/zaehler?zaehler=kills&token=falsch')).status, 403, 'falscher Token');
    assert.equal((await post(`/api/zaehler?zaehler=tore&token=${token}`)).status, 400, 'unbekannter Zähler');

    // Ohne Overlay bzw. ohne Zähler im Overlay: ehrlich 409 statt stillem Nichts.
    const ohneClient = await post(`/api/zaehler?zaehler=kills&token=${token}`);
    assert.equal(ohneClient.status, 409);
    const client = await wsConnect(server.getWsUrl());
    await client.next(); // layout
    const ohneZaehler = await post(`/api/zaehler?zaehler=kills&token=${token}`);
    assert.equal(ohneZaehler.status, 409);
    assert.match(((await ohneZaehler.json()) as { fehler: string }).fehler, /Piraten-Zähler/);

    const ebene = (id: string) => ({ id, widgetType: 'piraten-zaehler', name: 'Zähler', x: 0, y: 0, w: 360, h: 110, z: 1, visible: true });
    layout.layers.push(ebene('pz-1'), ebene('pz-2'));
    const vr = await post(`/api/zaehler?zaehler=vr&aktion=plus&token=${token}`);
    assert.equal(vr.status, 200);
    assert.deepEqual(await vr.json(), { ok: true, ziele: 2 });
    const a = await client.next();
    const b = await client.next();
    assert.deepEqual(a, { kind: 'action', ruleId: 'api-zaehler', action: { kind: 'fire_alert', targetId: 'pz-1', params: { zaehler: 'siege', delta: 1 } } });
    assert.equal((b.action as { targetId: string }).targetId, 'pz-2');

    assert.equal((await post(`/api/zaehler?token=${token}`, { zaehler: 'kills', aktion: 'setzen', auf: 7 })).status, 200);
    assert.deepEqual(((await client.next()).action as { params: unknown }).params, { zaehler: 'kills', wert: 7 });
    await client.next();
    client.close();
  } finally {
    await server.stop();
  }
});

test('http: /api/outro — Token Pflicht, startet/stoppt nur sichtbare Outro-Widgets, 409 ohne', async () => {
  const { server, layout } = await setup(0);
  try {
    const token = server.getToken();
    const post = (q: string) => fetch(`http://127.0.0.1:${server.getPort()}/api/outro?${q}`, { method: 'POST' });
    assert.equal((await post('aktion=start')).status, 403);
    assert.equal((await post(`aktion=tanzen&token=${token}`)).status, 400);
    const client = await wsConnect(server.getWsUrl());
    await client.next(); // layout
    assert.equal((await post(`token=${token}`)).status, 409);
    const ebene = (id: string, visible: boolean) => ({ id, widgetType: 'outro', name: 'Outro', x: 0, y: 0, w: 1080, h: 1920, z: 99, visible });
    layout.layers.push(ebene('o-1', true), ebene('o-2', false));
    assert.deepEqual(await (await post(`demo=1&token=${token}`)).json(), { ok: true, ziele: 1 });
    assert.deepEqual(await client.next(), { kind: 'action', ruleId: 'api-outro', action: { kind: 'fire_alert', targetId: 'o-1', params: { aktion: 'start', demo: true } } });
    await post(`aktion=stop&token=${token}`);
    assert.deepEqual(((await client.next()).action as { params: unknown }).params, { aktion: 'stop' });
    client.close();
  } finally {
    await server.stop();
  }
});

test('http: /api/twitch/* ohne verdrahtete Aktion → 501', async () => {
  const { server } = await setup(0);
  try {
    const res = await fetch(`http://127.0.0.1:${server.getPort()}/api/twitch/clip?token=${server.getToken()}`, { method: 'POST' });
    assert.equal(res.status, 501);
  } finally {
    await server.stop();
  }
});

test('ws: gamewin wird pro winId genau EINMAL gezählt (Dedup über mehrere Clients)', async () => {
  const wins: Array<{ winId: string; user: { id: string } }> = [];
  const { server } = await setup(0, { onGameWin: (winId: string, user: { id: string }) => wins.push({ winId, user }) });
  try {
    const url = `ws://127.0.0.1:${server.getPort()}/ws?token=${server.getToken()}`;
    const a = await wsConnect(url);
    const b = await wsConnect(url);
    const msg = JSON.stringify({ kind: 'gamewin', winId: 'layer1-3', user: { id: 'mia', nickname: 'Mia' } });
    a.ws.send(msg); // Client A (z.B. OBS)
    b.ws.send(msg); // Client B (z.B. TTLS) — gleiche Runde
    await wait(40);
    assert.equal(wins.length, 1, 'gleiche winId → nur 1× gezählt');
    assert.equal(wins[0]?.user.id, 'mia');

    a.ws.send(JSON.stringify({ kind: 'gamewin', winId: 'layer1-4', user: { id: 'ben', nickname: 'Ben' } }));
    await wait(40);
    assert.equal(wins.length, 2, 'neue Runde (winId) → neu gezählt');
    a.close(); b.close();
  } finally {
    await server.stop();
  }
});

test('http: /overlay ohne token → 403, mit token → 200 + html', async () => {
  const { server } = await setup();
  try {
    const base = `http://127.0.0.1:${server.getPort()}`;
    const denied = await fetch(`${base}/overlay`);
    assert.equal(denied.status, 403);

    const ok = await fetch(server.getOverlayUrl());
    assert.equal(ok.status, 200);
    const html = await ok.text();
    assert.match(html, /RUNTIME/);
  } finally {
    await server.stop();
  }
});

test('http: /overlay nutzt den Request-Host für wsUrl/baseUrl (TTLS via localtest.me)', async () => {
  const { server } = await setup();
  // fetch() erlaubt kein eigenes Host-Header-Override → roher http-Request.
  const get = (hostHeader: string): Promise<string> =>
    new Promise((resolve, reject) => {
      const req = http.request(
        { host: '127.0.0.1', port: server.getPort(), path: `/overlay?token=${server.getToken()}`, headers: { Host: hostHeader } },
        (res) => {
          let body = '';
          res.on('data', (d) => { body += String(d); });
          res.on('end', () => resolve(body));
        },
      );
      req.on('error', reject);
      req.end();
    });
  try {
    const port = server.getPort();

    // Whitelisted Host (localtest.me) wird durchgereicht — Seite, WS und
    // Widgets laufen dann über denselben Hostnamen.
    const viaDomain = await get(`localtest.me:${port}`);
    assert.match(viaDomain, new RegExp(`ws://localtest\\.me:${port}/ws`));
    assert.match(viaDomain, new RegExp(`"baseUrl":"http://localtest\\.me:${port}"`));

    // Fremder/gespoofter Host fällt auf 127.0.0.1 zurück.
    const spoofed = await get('evil.example.com');
    assert.match(spoofed, new RegExp(`ws://127\\.0\\.0\\.1:${port}/ws`));
  } finally {
    await server.stop();
  }
});

test('http: /overlay?preview=1 injiziert preview:true, ohne param preview:false', async () => {
  const { server } = await setup();
  try {
    const token = server.getToken();
    const base = `http://127.0.0.1:${server.getPort()}`;

    const normal = await (await fetch(`${base}/overlay?token=${token}`)).text();
    assert.match(normal, /"preview":false/);

    const prev = await (await fetch(`${base}/overlay?token=${token}&preview=1`)).text();
    assert.match(prev, /"preview":true/);
  } finally {
    await server.stop();
  }
});

test('http: /media liefert Bild aus + unterstützt Range, lehnt Fremd-Endung ab', async () => {
  const { server } = await setup();
  try {
    const base = `http://127.0.0.1:${server.getPort()}`;
    const token = server.getToken();

    const ok = await fetch(`${base}/media/logo.png?token=${token}`);
    assert.equal(ok.status, 200);
    assert.equal(ok.headers.get('content-type'), 'image/png');
    assert.equal(ok.headers.get('accept-ranges'), 'bytes');

    const ranged = await fetch(`${base}/media/logo.png?token=${token}`, { headers: { Range: 'bytes=0-3' } });
    assert.equal(ranged.status, 206);
    assert.match(ranged.headers.get('content-range') ?? '', /bytes 0-3\//);

    const bad = await fetch(`${base}/media/logo.txt?token=${token}`);
    assert.equal(bad.status, 400);

    const traversal = await fetch(`${base}/media/..%2F..%2Fetc%2Fpasswd?token=${token}`);
    assert.notEqual(traversal.status, 200);
  } finally {
    await server.stop();
  }
});

test('http: /gift-img liefert auch SELBST benannte Bilder aus, wehrt Ausbrüche ab', async () => {
  const giftDir = fs.mkdtempSync(path.join(os.tmpdir(), 'botexe-giftimg-'));
  // Beide Quellen: heruntergeladen (gift-<id>) und selbst hineingelegt.
  fs.writeFileSync(path.join(giftDir, 'gift-42.png'), Buffer.from('PNGDATA'));
  fs.writeFileSync(path.join(giftDir, 'Hat and Mustache.png'), Buffer.from('PNGDATA'));
  // Geheime Datei NEBEN dem Ordner — Ziel eines Ausbruchsversuchs.
  fs.writeFileSync(path.join(giftDir, '..', 'geheim.png'), Buffer.from('SECRET'));

  const { server } = await setup(0, { giftImagesDir: giftDir });
  try {
    const base = `http://127.0.0.1:${server.getPort()}`;
    const token = server.getToken();

    const geladen = await fetch(`${base}/gift-img/gift-42.png?token=${token}`);
    assert.equal(geladen.status, 200, 'heruntergeladenes Bild');

    // Kern der Änderung: eigene Dateinamen (Leerzeichen, Großschreibung) —
    // vorher wies das strikte `gift-<id>`-Muster sie mit 400 ab.
    const eigen = await fetch(`${base}/gift-img/${encodeURIComponent('Hat and Mustache.png')}?token=${token}`);
    assert.equal(eigen.status, 200, 'selbst hinterlegtes Bild');
    assert.equal(eigen.headers.get('content-type'), 'image/png');

    // Grenzen bleiben dicht.
    assert.equal((await fetch(`${base}/gift-img/notiz.txt?token=${token}`)).status, 400, 'Fremd-Endung');
    assert.notEqual((await fetch(`${base}/gift-img/..%2Fgeheim.png?token=${token}`)).status, 200, 'Ausbruch nach oben');
    assert.notEqual((await fetch(`${base}/gift-img/unter%2Fbild.png?token=${token}`)).status, 200, 'Unterordner');
    assert.equal((await fetch(`${base}/gift-img/gift-42.png`)).status, 403, 'ohne Token');
  } finally {
    await server.stop();
  }
});

test('http: widget-files werden ausgeliefert, path-traversal abgewehrt', async () => {
  const { server } = await setup();
  try {
    const base = `http://127.0.0.1:${server.getPort()}`;
    const token = server.getToken();
    const ok = await fetch(`${base}/widgets/gift-alert.js?token=${token}`);
    assert.equal(ok.status, 200);

    const evil = await fetch(`${base}/widgets/..%2F..%2Fetc%2Fpasswd?token=${token}`);
    assert.notEqual(evil.status, 200);
  } finally {
    await server.stop();
  }
});

test('http: relative ES-Modul-Imports in Widget-JS bekommen den Token angehängt', async () => {
  const { server } = await setup();
  try {
    const base = `http://127.0.0.1:${server.getPort()}`;
    const token = server.getToken();
    const res = await fetch(`${base}/widgets/with-import.js?token=${token}`);
    assert.equal(res.status, 200);
    const body = await res.text();
    // Sonst würde der Browser ./combo.js ohne Token anfragen → 403.
    assert.match(body, new RegExp(`from\\s*['"]\\./combo\\.js\\?token=${token}['"]`));
    // Und das so referenzierte Modul ist dann auch wirklich abrufbar.
    const combo = await fetch(`${base}/widgets/combo.js?token=${token}`);
    assert.equal(combo.status, 200);
  } finally {
    await server.stop();
  }
});

test('ws: ohne gültigen token wird die verbindung geschlossen', async () => {
  const { server } = await setup();
  try {
    const closed = await new Promise<boolean>((resolve) => {
      const ws = new WebSocket(`ws://127.0.0.1:${server.getPort()}/ws?token=falsch`);
      ws.on('close', () => resolve(true));
      ws.on('error', () => undefined);
      setTimeout(() => resolve(false), 500);
    });
    assert.equal(closed, true);
  } finally {
    await server.stop();
  }
});

test('preview-proxy: nur MyInstants-URLs erlaubt (SSRF-Schutz), Token nötig', async () => {
  const { server } = await setup();
  try {
    const base = `http://127.0.0.1:${server.getPort()}`;
    const token = server.getToken();
    // Ohne Token → 403.
    assert.equal((await fetch(`${base}/preview?url=https://www.myinstants.com/x.mp3`)).status, 403);
    // Fremde Domain → 400 (kein offener Proxy).
    assert.equal((await fetch(`${base}/preview?url=${encodeURIComponent('http://169.254.169.254/latest/meta-data')}&token=${token}`)).status, 400);
    assert.equal((await fetch(`${base}/preview?url=${encodeURIComponent('https://evil.example.com/a.mp3')}&token=${token}`)).status, 400);
  } finally {
    await server.stop();
  }
});

test('ws: ALLERERSTE nachricht ist hello mit der App-Version (Auto-Reload-Handshake)', async () => {
  const { server } = await setup(0, { appVersion: '9.9.9' });
  try {
    const client = await wsConnect(server.getWsUrl());
    const hello = await client.whenHello();
    assert.equal(hello.kind, 'hello');
    assert.match(String(hello.version), /^9\.9\.9\+[0-9a-f]{10}$/, 'Version + Fingerabdruck des Overlay-Codes');
    client.close();
  } finally {
    await server.stop();
  }
});

test('hello-Version wechselt mit dem Overlay-Code, nicht mit dem bloßen Neustart', async () => {
  // Testbauten haben alle dieselbe App-Version — ohne Fingerabdruck lud TTLS nach
  // dem Einspielen NICHT neu und zeigte weiter den alten Widget-Code.
  const versionVon = async (extra: Record<string, unknown>) => {
    const { server } = await setup(0, { appVersion: '1.0.0', ...extra });
    try {
      const c = await wsConnect(server.getWsUrl());
      const v = String((await c.whenHello()).version);
      c.close();
      return v;
    } finally { await server.stop(); }
  };
  const a = await versionVon({});
  const b = await versionVon({}); // „Neustart“ mit gleichem Code
  assert.equal(a, b, 'gleicher Code → gleiche Version → kein Reload');
  const dirs = makeDirs();
  fs.writeFileSync(path.join(dirs.widgetDir, 'gift-alert.js'), '// widget v2');
  const c = await versionVon(dirs);
  assert.notEqual(c, a, 'geänderte Widget-Datei → neue Version → Overlays laden neu');
  assert.ok(c.startsWith('1.0.0+'));
});

test('ws: client bekommt beim connect das aktive layout als erste nachricht', async () => {
  const { server, layout } = await setup();
  try {
    const client = await wsConnect(server.getWsUrl());
    const msg = await client.next();
    assert.equal(msg.kind, 'layout');
    assert.deepEqual((msg.layout as { id: string }).id, layout.id);
    client.close();
  } finally {
    await server.stop();
  }
});

test('P3c-Audit: ws-Reconnect bekommt laufenden Spiel- UND Boss-Zustand mit (nicht nur layout/stats/spotify)', async () => {
  // Regression: GameService/Boss senden `game-state` bisher NUR bei echter
  // Zustandsänderung — beim (Re-)Connect (z.B. Browser-Quelle lädt nach einem
  // App-Update automatisch neu, siehe hello-Version-Mismatch) verschwand ein
  // laufendes Quiz/Bingo/Boss aus dem Overlay, bis die nächste Chat-Interaktion
  // einen neuen Push auslöste. getGameState/getBossState schließen die Lücke.
  const { server } = await setup(0, {
    getGameState: () => ({ kind: 'quiz', state: { status: 'running', question: 'Wie viel ist 6*7?' } }),
    getBossState: () => ({ hp: 42, maxHp: 100 }),
  });
  try {
    const client = await wsConnect(server.getWsUrl());
    await client.next(); // layout
    const msgs = [await client.next(), await client.next()];
    const game = msgs.find((m) => m.kind === 'game-state' && m.gameKind === 'quiz');
    const boss = msgs.find((m) => m.kind === 'game-state' && m.gameKind === 'boss');
    assert.ok(game, 'quiz-game-state fehlt beim Reconnect');
    assert.equal((game!.state as { status: string }).status, 'running');
    assert.ok(boss, 'boss-game-state fehlt beim Reconnect');
    assert.equal((boss!.state as { hp: number }).hp, 42);
    client.close();
  } finally {
    await server.stop();
  }
});

test('Crew-Eidechsen: frisch verbundenes Overlay bekommt den Crew-Zustand sofort', async () => {
  const { server } = await setup(0, {
    getCrewState: () => ({ aktiv: true, figuren: [{ id: 'u1', name: 'Rocco' }], boss: null, kampf: null }),
  });
  try {
    const client = await wsConnect(server.getWsUrl());
    await client.next(); // layout
    const msg = await client.next();
    assert.equal(msg.kind, 'game-state');
    assert.equal(msg.gameKind, 'crew');
    assert.equal((msg.state as { figuren: unknown[] }).figuren.length, 1);
    client.close();
  } finally {
    await server.stop();
  }
});

test('P3c-Audit: ohne laufendes Spiel/Boss bleibt die Rehydrierung wie vorher (kein leeres game-state-Rauschen)', async () => {
  const { server } = await setup(0, {
    getGameState: () => null,
    getBossState: () => null,
  });
  try {
    const client = await wsConnect(server.getWsUrl());
    const msg = await client.next();
    assert.equal(msg.kind, 'layout'); // keine game-state-Nachricht dazwischen
    client.close();
  } finally {
    await server.stop();
  }
});

test('bus-events erreichen verbundene clients', async () => {
  const { bus, server } = await setup();
  try {
    const client = await wsConnect(server.getWsUrl());
    await client.next(); // layout
    bus.publish({ type: 'follow', ts: 1, user: { id: 'anna', nickname: 'Anna' } });
    const msg = await client.next();
    assert.equal(msg.kind, 'event');
    assert.equal((msg.event as { type: string }).type, 'follow');
    client.close();
  } finally {
    await server.stop();
  }
});

test('genau EIN bus-listener, egal wie viele clients (H8-leak-fix)', async () => {
  const { bus, server } = await setup();
  try {
    const before = bus.listenerCount();
    const clients = await Promise.all([
      wsConnect(server.getWsUrl()),
      wsConnect(server.getWsUrl()),
      wsConnect(server.getWsUrl()),
    ]);
    assert.equal(bus.listenerCount(), before, 'kein listener pro client');
    for (const c of clients) c.close();
    await wait(50);
    assert.equal(bus.listenerCount(), before);
  } finally {
    await server.stop();
  }
});

test('H8: toter client (kein pong) wird per heartbeat terminiert und aufgeräumt', async () => {
  const { server } = await setup(40); // heartbeat alle 40ms
  try {
    const client = await wsConnect(server.getWsUrl());
    // pong-handling kappen: lib antwortet sonst automatisch auf pings
    (client.ws as unknown as { _socket: { pause(): void } })._socket.pause();
    await wait(150); // > 2 heartbeat-zyklen
    assert.equal(server.getClientCount(), 0, 'toter client wurde entfernt');
  } finally {
    await server.stop();
  }
});

test('broadcast: action-nachrichten erreichen clients', async () => {
  const { server } = await setup();
  try {
    const client = await wsConnect(server.getWsUrl());
    await client.next(); // layout
    server.broadcast({ kind: 'action', ruleId: 'r1', action: { kind: 'fire_alert', targetId: 'l1' } });
    const msg = await client.next();
    assert.equal(msg.kind, 'action');
    client.close();
  } finally {
    await server.stop();
  }
});

test('profile: WS-client mit ?profile=… bekommt genau dieses layout', async () => {
  const { server } = await setup();
  try {
    const client = await wsConnect(`${server.getWsUrl()}&profile=profile-b`);
    const msg = await client.next();
    assert.equal(msg.kind, 'layout');
    assert.equal((msg.layout as { id: string }).id, 'profile-b');
    client.close();
  } finally {
    await server.stop();
  }
});

test('profile: layout-broadcast erreicht nur clients desselben profils', async () => {
  const { bus, server } = await setup();
  try {
    const a = await wsConnect(`${server.getWsUrl()}&profile=test-layout`);
    const b = await wsConnect(`${server.getWsUrl()}&profile=profile-b`);
    await a.next(); // initial layout
    await b.next();

    // Layout für profile-b neu broadcasten — nur b darf es kriegen.
    server.broadcastLayout('profile-b');
    const bMsg = await b.next();
    assert.equal((bMsg.layout as { id: string }).id, 'profile-b');

    // a bekam KEIN layout: als nächstes erreicht a ein event (Kanal offen),
    // wäre fälschlich ein layout an a gegangen, käme das hier statt 'event'.
    bus.publish({ type: 'follow', ts: 1 });
    const aMsg = await a.next();
    assert.equal(aMsg.kind, 'event', 'a bekam event, kein b-layout');
    a.close();
    b.close();
  } finally {
    await server.stop();
  }
});

test('profile: Default-Client (ohne ?profile=) bekommt Update nach Default-Wechsel', async () => {
  // Regression: profileId eines Default-Clients darf NICHT beim Connect fest
  // aufgelöst werden — sonst erreicht ihn broadcastLayout() nach einem
  // Default-Profil-Wechsel (makeDefault()) nie mehr (Overlay bleibt still auf
  // dem alten Layout stehen).
  let defaultId = 'test-layout';
  const bus = new EventBus();
  const layout = createDefaultLayout('Test-Layout', 'test-layout');
  const profileB = createDefaultLayout('Profil-B', 'profile-b');
  const server = new OverlayServer(bus, {
    port: 0,
    ...makeDirs(),
    heartbeatMs: 0,
    getLayout: (id) => (id === 'profile-b' ? profileB : id === 'test-layout' || !id ? layout : null),
    getDefaultLayoutId: () => defaultId,
  });
  await server.start();
  try {
    // Client verbindet OHNE ?profile= — folgt also dem jeweils aktiven Default.
    const client = await wsConnect(server.getWsUrl());
    const initial = await client.next(); // initial layout
    assert.equal((initial.layout as { id: string }).id, 'test-layout');

    // Streamer wechselt das Default-Profil auf "profile-b" (makeDefault()).
    defaultId = 'profile-b';
    server.broadcastLayout('profile-b');
    const updated = await client.next();
    assert.equal((updated.layout as { id: string }).id, 'profile-b', 'Default-Client bekam das neue Default-Layout');
    client.close();
  } finally {
    await server.stop();
  }
});

test('profile: getOverlayUrl(id) hängt profile-param an', async () => {
  const { server } = await setup();
  try {
    assert.match(server.getOverlayUrl('profile-b'), /profile=profile-b/);
    assert.match(server.getOverlayUrl('profile-b'), /token=/);
  } finally {
    await server.stop();
  }
});

// Regression: Ein belegter Port darf die App NICHT umbringen.
// Der WebSocket-Server hängt am HTTP-Server und reicht dessen Fehler weiter —
// ohne eigenen 'error'-Listener wirft Node bei EADDRINUSE eine unbehandelte
// Ausnahme, und die App stirbt beim Start, BEVOR listenWithFallback auf den
// nächsten Port ausweichen kann. Für den Nutzer: „App startet einfach nicht",
// kein Fenster, keine Meldung. (Per Mutation geprüft: ohne den Listener
// stürzt genau dieser Test ab.)
test('belegter Port: weicht aus statt abzustürzen', async () => {
  const blocker = http.createServer((_req, res) => { res.end(); });
  await new Promise<void>((r) => blocker.listen(0, '127.0.0.1', () => r()));
  const belegt = (blocker.address() as { port: number }).port;

  const bus = new EventBus();
  const layout = createDefaultLayout('Port-Test', 'test-layout');
  const server = new OverlayServer(bus, {
    port: belegt,
    ...makeDirs(),
    heartbeatMs: 0,
    getLayout: () => layout,
    getDefaultLayoutId: () => 'test-layout',
  });

  await server.start(); // darf NICHT werfen und die App nicht killen
  const genutzt = (server.getDiagnostics() as { port: number }).port;
  assert.notEqual(genutzt, belegt, 'hätte auf einen freien Port ausweichen müssen');
  assert.ok(genutzt > 0);

  await server.stop();
  blocker.close();
});

// ── Plattform-Filter (Twitch-Anbindung) ─────────────────────────────────────
// Ein Overlay mit plattform 'twitch' bekommt keine TikTok-Ereignisse/-Aktionen,
// eins ohne Feld (alte Overlays) bekommt alles wie bisher.

async function setupPlattform() {
  const bus = new EventBus();
  const standard = createDefaultLayout('Standard', 'std'); // ohne plattform = alle
  const twitch = { ...createDefaultLayout('Twitch', 'tw'), plattform: 'twitch' as const };
  const tiktok = { ...createDefaultLayout('TikTok', 'tt'), plattform: 'tiktok' as const };
  const layouts = new Map<string, OverlayLayout>([['std', standard], ['tw', twitch], ['tt', tiktok]]);
  // getLayout liest in der App die Datei von der Platte — Aufrufe mitzählen,
  // damit der heiße Pfad (je Ereignis × Quelle) nachweislich ohne auskommt.
  const zaehler = { getLayout: 0 };
  let defaultId = 'std';
  const server = new OverlayServer(bus, {
    port: 0,
    ...makeDirs(),
    heartbeatMs: 0,
    getLayout: (id) => { zaehler.getLayout++; return layouts.get(id ?? defaultId) ?? null; },
    getDefaultLayoutId: () => defaultId,
  });
  await server.start();
  return { bus, server, layouts, zaehler, setDefault: (id: string) => { defaultId = id; } };
}

/** Nachrichten bis zum Marker-Ereignis (Text 'ENDE') einsammeln — so lässt sich
 *  „kam NICHT an" prüfen, ohne auf eine Zeitgrenze zu warten. */
async function bisMarker(client: WsClient): Promise<Record<string, unknown>[]> {
  const out: Record<string, unknown>[] = [];
  for (;;) {
    const m = await client.next();
    if (m.kind === 'event' && (m.event as { text?: string }).text === 'ENDE') return out;
    out.push(m);
  }
}

const texteVon = (msgs: Record<string, unknown>[]) =>
  msgs.filter((m) => m.kind === 'event').map((m) => (m.event as { text?: string }).text);

test('Plattform: Twitch-Overlay bekommt TikTok-Ereignis NICHT, Ereignis ohne Plattform JA', async () => {
  const { bus, server } = await setupPlattform();
  try {
    const tw = await wsConnect(`${server.getWsUrl()}&profile=tw`);
    const std = await wsConnect(server.getWsUrl());
    const tt = await wsConnect(`${server.getWsUrl()}&profile=tt`);
    await tw.next(); await std.next(); await tt.next(); // layout
    bus.publish({ type: 'chat', ts: 1, text: 'von-tiktok', plattform: 'tiktok' });
    bus.publish({ type: 'chat', ts: 2, text: 'von-twitch', plattform: 'twitch' });
    bus.publish({ type: 'chat', ts: 3, text: 'ohne' });
    bus.publish({ type: 'chat', ts: 4, text: 'ENDE' });
    assert.deepEqual(texteVon(await bisMarker(tw)), ['von-twitch', 'ohne']);
    assert.deepEqual(texteVon(await bisMarker(std)), ['von-tiktok', 'von-twitch', 'ohne'], 'altes Overlay bekommt alles');
    assert.deepEqual(texteVon(await bisMarker(tt)), ['von-tiktok', 'ohne']);
    tw.close(); std.close(); tt.close();
  } finally {
    await server.stop();
  }
});

test('Plattform: Aktionen werden genauso gefiltert', async () => {
  const { bus, server } = await setupPlattform();
  try {
    const tw = await wsConnect(`${server.getWsUrl()}&profile=tw`);
    const std = await wsConnect(server.getWsUrl());
    await tw.next(); await std.next();
    server.broadcast({ kind: 'action', ruleId: 'r-tt', action: { kind: 'fire_alert', targetId: 'l1' }, plattform: 'tiktok' });
    server.broadcast({ kind: 'action', ruleId: 'r-tw', action: { kind: 'fire_alert', targetId: 'l1' }, plattform: 'twitch' });
    server.broadcast({ kind: 'action', ruleId: 'r-ohne', action: { kind: 'fire_alert', targetId: 'l1' } });
    bus.publish({ type: 'chat', ts: 4, text: 'ENDE' });
    const ids = (msgs: Record<string, unknown>[]) => msgs.filter((m) => m.kind === 'action').map((m) => m.ruleId);
    assert.deepEqual(ids(await bisMarker(tw)), ['r-tw', 'r-ohne']);
    assert.deepEqual(ids(await bisMarker(std)), ['r-tt', 'r-tw', 'r-ohne']);
    tw.close(); std.close();
  } finally {
    await server.stop();
  }
});

test('Plattform: Momente werden wie Aktionen gefiltert (Twitch-Gast nicht im TikTok-Overlay)', async () => {
  const { bus, server } = await setupPlattform();
  try {
    const tt = await wsConnect(`${server.getWsUrl()}&profile=tt`);
    const std = await wsConnect(server.getWsUrl());
    await tt.next(); await std.next();
    const m = (id: string) => ({ id, channel: 'viewer', type: 'vip-welcome', priority: 1, durationMs: 1000, title: id }) as unknown as MomentPayload;
    server.broadcast({ kind: 'moment', moment: m('m-tw'), plattform: 'twitch' });
    server.broadcast({ kind: 'moment', moment: m('m-tt'), plattform: 'tiktok' });
    server.broadcast({ kind: 'moment', moment: m('m-ohne') });
    bus.publish({ type: 'chat', ts: 4, text: 'ENDE' });
    const ids = (msgs: Record<string, unknown>[]) => msgs.filter((x) => x.kind === 'moment').map((x) => (x.moment as { id: string }).id);
    assert.deepEqual(ids(await bisMarker(tt)), ['m-tt', 'm-ohne']);
    assert.deepEqual(ids(await bisMarker(std)), ['m-tw', 'm-tt', 'm-ohne'], 'altes Overlay bekommt alles');
    tt.close(); std.close();
  } finally {
    await server.stop();
  }
});

test('Plattform: andere Nachrichten (stats, reset) gehen weiter an alle', async () => {
  const { bus, server } = await setupPlattform();
  try {
    const tw = await wsConnect(`${server.getWsUrl()}&profile=tw`);
    await tw.next();
    server.broadcast({ kind: 'stats', stats: { x: 1 } });
    server.broadcastReset();
    bus.publish({ type: 'chat', ts: 4, text: 'ENDE' });
    assert.deepEqual((await bisMarker(tw)).map((m) => m.kind), ['stats', 'reset']);
    tw.close();
  } finally {
    await server.stop();
  }
});

test('Gemeinsamer Chat: Overlay mit „allePlattformen"-Ebene bekommt Fremdes markiert, Aktionen nicht', async () => {
  const { bus, server, layouts } = await setupPlattform();
  try {
    const twMisch: OverlayLayout = {
      ...createDefaultLayout('Twitch gemischt', 'twm'),
      plattform: 'twitch',
      layers: [{ id: 'chat', widgetType: 'chat-box', name: 'Chat', x: 0, y: 0, w: 400, h: 300, z: 1, visible: true, props: { allePlattformen: true } }],
    };
    layouts.set('twm', twMisch);
    const twm = await wsConnect(`${server.getWsUrl()}&profile=twm`);
    const tw = await wsConnect(`${server.getWsUrl()}&profile=tw`);
    await twm.next(); await tw.next(); // layout
    bus.publish({ type: 'chat', ts: 1, text: 'von-tiktok', plattform: 'tiktok' });
    bus.publish({ type: 'chat', ts: 2, text: 'von-twitch', plattform: 'twitch' });
    server.broadcast({ kind: 'action', ruleId: 'r-tt', action: { kind: 'fire_alert', targetId: 'l1' }, plattform: 'tiktok' });
    bus.publish({ type: 'chat', ts: 4, text: 'ENDE' });
    const misch = await bisMarker(twm);
    assert.deepEqual(texteVon(misch), ['von-tiktok', 'von-twitch']);
    const fremd = misch.filter((m) => m.kind === 'event').map((m) => (m.event as { fremd?: boolean }).fremd === true);
    assert.deepEqual(fremd, [true, false], 'nur das TikTok-Ereignis ist als fremd markiert');
    assert.equal(misch.filter((m) => m.kind === 'action').length, 0, 'fremde Aktionen kommen nie an');
    assert.deepEqual(texteVon(await bisMarker(tw)), ['von-twitch'], 'ohne die Ebene bleibt alles wie bisher');
    twm.close(); tw.close();
  } finally {
    await server.stop();
  }
});

test('Gemeinsamer Chat: ausgeblendete „allePlattformen"-Ebene mischt nicht, Sticky kommt markiert', async () => {
  const { bus, server, layouts } = await setupPlattform();
  try {
    const ebene = { id: 'chat', widgetType: 'chat-box', name: 'Chat', x: 0, y: 0, w: 400, h: 300, z: 1, props: { allePlattformen: true } };
    layouts.set('aus', { ...createDefaultLayout('aus', 'aus'), plattform: 'twitch', layers: [{ ...ebene, visible: false }] });
    layouts.set('an', { ...createDefaultLayout('an', 'an'), plattform: 'twitch', layers: [{ ...ebene, visible: true }] });
    bus.publish({ type: 'viewer_count', ts: 1, text: 'zs-tt', viewerCount: 12, plattform: 'tiktok' });
    const aus = await wsConnect(`${server.getWsUrl()}&profile=aus`);
    const an = await wsConnect(`${server.getWsUrl()}&profile=an`);
    await aus.next(); await an.next();
    bus.publish({ type: 'chat', ts: 4, text: 'ENDE' });
    assert.deepEqual(texteVon(await bisMarker(aus)), []);
    const anMsgs = await bisMarker(an);
    assert.deepEqual(texteVon(anMsgs), ['zs-tt']);
    const e = anMsgs[0]?.event as { sticky?: boolean; fremd?: boolean } | undefined;
    assert.ok(e?.sticky && e.fremd, 'Nachlieferung: sticky UND fremd');
    aus.close(); an.close();
  } finally {
    await server.stop();
  }
});

test('Plattform: Sticky-Nachlieferung beim Verbinden wird gefiltert', async () => {
  const { bus, server } = await setupPlattform();
  try {
    bus.publish({ type: 'chat', ts: 1, text: 'sticky-tt', plattform: 'tiktok' });
    bus.publish({ type: 'chat', ts: 2, text: 'sticky-tw', plattform: 'twitch' });
    bus.publish({ type: 'follow', ts: 3, text: 'sticky-ohne' });
    const tw = await wsConnect(`${server.getWsUrl()}&profile=tw`);
    const std = await wsConnect(server.getWsUrl());
    // Die Nachlieferung läuft synchron im connection-Handler zusammen mit dem
    // layout — ist das layout da, liegt sie sicher VOR dem Marker.
    await tw.next(); await std.next(); // layout
    bus.publish({ type: 'chat', ts: 4, text: 'ENDE' });
    const twMsgs = await bisMarker(tw);
    assert.deepEqual(texteVon(twMsgs), ['sticky-tw', 'sticky-ohne']);
    assert.ok(twMsgs.every((m) => (m.event as { sticky?: boolean }).sticky === true));
    assert.deepEqual(texteVon(await bisMarker(std)), ['sticky-tt', 'sticky-tw', 'sticky-ohne']);
    tw.close(); std.close();
  } finally {
    await server.stop();
  }
});

test('Plattform: Layout-Änderung im Editor greift über broadcastLayout sofort', async () => {
  const { bus, server, layouts } = await setupPlattform();
  try {
    const std = await wsConnect(server.getWsUrl());
    await std.next();
    bus.publish({ type: 'chat', ts: 1, text: 'vorher', plattform: 'tiktok' });
    // So läuft es in der App: Save im Editor → notifyLayoutSaved → broadcastLayout.
    layouts.set('std', { ...(layouts.get('std') as OverlayLayout), plattform: 'twitch' });
    server.broadcastLayout('std');
    bus.publish({ type: 'chat', ts: 2, text: 'nachher-tt', plattform: 'tiktok' });
    bus.publish({ type: 'chat', ts: 3, text: 'nachher-tw', plattform: 'twitch' });
    bus.publish({ type: 'chat', ts: 4, text: 'ENDE' });
    const msgs = await bisMarker(std);
    assert.deepEqual(msgs.map((m) => m.kind), ['event', 'layout', 'event']);
    assert.deepEqual(texteVon(msgs), ['vorher', 'nachher-tw']);
    std.close();
  } finally {
    await server.stop();
  }
});

test('Plattform: Default-Wechsel und rebroadcastLayouts aktualisieren die Plattform ebenfalls', async () => {
  const { bus, server, setDefault } = await setupPlattform();
  try {
    const std = await wsConnect(server.getWsUrl()); // folgt dem Default
    await std.next();
    setDefault('tw');
    server.broadcastLayout('tw'); // wie setActiveLayout()
    bus.publish({ type: 'chat', ts: 1, text: 'tt-weg', plattform: 'tiktok' });
    setDefault('std');
    server.rebroadcastLayouts(); // wie Session-Reset / Import
    bus.publish({ type: 'chat', ts: 2, text: 'tt-wieder', plattform: 'tiktok' });
    bus.publish({ type: 'chat', ts: 3, text: 'ENDE' });
    assert.deepEqual(texteVon(await bisMarker(std)), ['tt-wieder']);
    std.close();
  } finally {
    await server.stop();
  }
});

test('Plattform: Filter liest das Layout NICHT je Ereignis nach (kein Plattenzugriff im heißen Pfad)', async () => {
  const { bus, server, zaehler } = await setupPlattform();
  try {
    const tw = await wsConnect(`${server.getWsUrl()}&profile=tw`);
    const std = await wsConnect(server.getWsUrl());
    await tw.next(); await std.next();
    const vorher = zaehler.getLayout;
    for (let i = 0; i < 50; i++) bus.publish({ type: 'like', ts: i, text: `l${i}`, plattform: 'tiktok' });
    server.broadcast({ kind: 'action', ruleId: 'r', action: { kind: 'fire_alert', targetId: 'l1' }, plattform: 'twitch' });
    bus.publish({ type: 'chat', ts: 99, text: 'ENDE', plattform: 'twitch' });
    assert.equal(texteVon(await bisMarker(std)).length, 50);
    assert.equal(texteVon(await bisMarker(tw)).length, 0);
    assert.equal(zaehler.getLayout, vorher, 'getLayout wurde je Ereignis aufgerufen');
    tw.close(); std.close();
  } finally {
    await server.stop();
  }
});

test('Widget-Sound trägt die Plattform seines Overlays; Doppel-Sperre gilt je Plattform', async () => {
  const toene: Array<[string, string | undefined]> = [];
  const bus = new EventBus();
  const layouts = new Map<string, OverlayLayout>([
    ['tw', { ...createDefaultLayout('Twitch', 'tw'), plattform: 'twitch' }],
    ['tt', { ...createDefaultLayout('TikTok', 'tt'), plattform: 'tiktok' }],
    ['std', createDefaultLayout('Standard', 'std')],
  ]);
  const server = new OverlayServer(bus, {
    port: 0, ...makeDirs(), heartbeatMs: 0,
    getLayout: (id) => layouts.get(id ?? 'std') ?? null,
    getDefaultLayoutId: () => 'std',
    onWidgetSound: (soundId, plattform) => toene.push([soundId, plattform]),
  });
  await server.start();
  try {
    const tw = await wsConnect(`${server.getWsUrl()}&profile=tw`);
    const tt = await wsConnect(`${server.getWsUrl()}&profile=tt`);
    const tt2 = await wsConnect(`${server.getWsUrl()}&profile=tt`); // zweite TikTok-Quelle (z.B. 2. Szene)
    const std = await wsConnect(`${server.getWsUrl()}&profile=std`);
    await tw.next(); await tt.next(); await tt2.next(); await std.next();
    const ton = JSON.stringify({ kind: 'sound', soundId: 'feuerwerk.mp3' });
    tw.ws.send(ton);
    tt.ws.send(ton);
    tt2.ws.send(ton); // gleiche Plattform, gleiches Widget → derselbe Treffer, nur 1×
    await wait(60);
    std.ws.send(JSON.stringify({ kind: 'sound', soundId: 'deck.mp3' }));
    await wait(60);
    assert.deepEqual(toene, [['feuerwerk.mp3', 'twitch'], ['feuerwerk.mp3', 'tiktok'], ['deck.mp3', undefined]]);
    tw.close(); tt.close(); tt2.close(); std.close();
  } finally {
    await server.stop();
  }
});
