// ObsService.onSzene: Programm-Szene melden (für die Crew-Eidechsen), ohne echtes OBS.
// Der obs-websocket-Client wird durch eine Attrappe ersetzt — connect/call/disconnect
// gestubbt, Ereignisse per emit() auf demselben Emitter, den ObsService abonniert.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ObsService } from './obs-service';

interface Attrappe {
  connect: (...a: unknown[]) => Promise<unknown>;
  disconnect: () => Promise<void>;
  call: (req: string) => Promise<unknown>;
  emit: (name: string, data?: unknown) => boolean;
}

function mitAttrappe(antwort: () => Promise<unknown> = async () => ({ sceneName: 'Pause', currentProgramSceneName: 'Pause' })) {
  const svc = new ObsService();
  const obs = (svc as unknown as { obs: Attrappe }).obs;
  obs.connect = async () => ({});
  obs.disconnect = async () => undefined;
  obs.call = async (req: string) => (req === 'GetCurrentProgramScene' ? antwort() : {});
  return { svc, obs };
}

const warte = () => new Promise((r) => setTimeout(r, 0));
const AN = { enabled: true, url: 'ws://127.0.0.1:4455', password: '' };

test('onSzene: meldet sofort den bekannten Stand (null), nach Verbindung die aktuelle Szene', async () => {
  const { svc } = mitAttrappe();
  const gesehen: (string | null)[] = [];
  svc.onSzene((n) => gesehen.push(n));
  assert.deepEqual(gesehen, [null], 'ohne OBS sofort null');
  svc.applyConfig(AN);
  await warte(); await warte();
  assert.deepEqual(gesehen, [null, 'Pause']);
  svc.dispose();
});

test('onSzene: Szenenwechsel kommen durch, Trennung behält die letzte Szene, gleiche Werte nicht doppelt', async () => {
  const { svc, obs } = mitAttrappe();
  const gesehen: (string | null)[] = [];
  svc.onSzene((n) => gesehen.push(n));
  svc.applyConfig(AN);
  await warte(); await warte();
  obs.emit('CurrentProgramSceneChanged', { sceneName: 'Spiel', sceneUuid: 'x' });
  obs.emit('CurrentProgramSceneChanged', { sceneName: 'Spiel', sceneUuid: 'x' });
  obs.emit('ConnectionClosed', undefined);
  obs.emit('ConnectionClosed', undefined);
  // Ein Wackler in der Verbindung darf eine pausierte Crew nicht mitten im Spiel aufwecken.
  assert.deepEqual(gesehen, [null, 'Pause', 'Spiel']);
  const spaeter: (string | null)[] = [];
  svc.onSzene((n) => spaeter.push(n));
  assert.deepEqual(spaeter, ['Spiel'], 'neuer Hörer bekommt die zuletzt bekannte Szene');
  svc.dispose();
});

test('onSzene: OBS in den Einstellungen ausschalten meldet null; Abmelden stoppt die Meldungen', async () => {
  const { svc, obs } = mitAttrappe();
  const a: (string | null)[] = [];
  const b: (string | null)[] = [];
  svc.onSzene((n) => a.push(n));
  const abmelden = svc.onSzene((n) => b.push(n));
  svc.applyConfig(AN);
  await warte(); await warte();
  abmelden();
  svc.applyConfig({ ...AN, enabled: false });
  obs.emit('CurrentProgramSceneChanged', { sceneName: 'Spiel', sceneUuid: 'x' });
  assert.deepEqual(a, [null, 'Pause', null], 'nach dem Ausschalten zählt kein Ereignis mehr');
  assert.deepEqual(b, [null, 'Pause']);
  svc.dispose();
});

test('onSzene: scheitert die Abfrage, bleibt die Szene unbekannt — ein späteres Ereignis kommt trotzdem an', async () => {
  const { svc, obs } = mitAttrappe(async () => { throw new Error('kaputt'); });
  const gesehen: (string | null)[] = [];
  svc.onSzene((n) => gesehen.push(n));
  svc.applyConfig(AN);
  await warte(); await warte();
  assert.deepEqual(gesehen, [null]);
  obs.emit('CurrentProgramSceneChanged', { sceneName: 'Ende', sceneUuid: 'y' });
  assert.deepEqual(gesehen, [null, 'Ende']);
  svc.dispose();
});
