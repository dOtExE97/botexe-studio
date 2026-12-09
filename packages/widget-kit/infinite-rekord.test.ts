// infinite-rekord.test.ts — Rekord-Kasten im Infinite-Thema des Piraten-Zählers:
// Run = Sieg-Zähler, Rekord = höchster Run (überlebt Reset und neuen Stream),
// Korrektur nimmt einen frisch aufgestellten Rekord zurück, „Run vorbei" bei 0.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installiereFakeDom, type FakeElement } from './fake-dom.test-helfer.ts';

/* eslint-disable @typescript-eslint/no-explicit-any */
const g = globalThis as any;
installiereFakeDom();
g.Image ??= class { onload: (() => void) | null = null; src = ''; width = 900; height = 456; };
g.requestAnimationFrame ??= () => 0;
g.cancelAnimationFrame ??= () => {};
g.location = { search: '?token=x&thema=infinite' };

const { rekordNach, ladeRekord } = await import('./infinite-rekord.js');
const { default: Zaehler } = await import('./piraten-zaehler.js');

const sieg = (delta = 1) => ({ kind: 'fire_alert', params: { zaehler: 'siege', delta } });
const runVorbei = { kind: 'fire_alert', params: { zaehler: 'siege', wert: 0 } };
function baue(layerId: string, props: Record<string, unknown> = {}) {
  const root = g.document.createElement('div') as FakeElement;
  const w: any = new Zaehler(root, props, { layerId });
  return { root, w };
}

test('rekordNach: Run steigt, Rekord zieht mit; 0 = Run vorbei, Rekord bleibt', () => {
  assert.deepEqual(rekordNach({ rekord: 3, vorRun: 3 }, 0, 1), { rekord: 3, vorRun: 3, neuerRekord: false, runVorbei: false });
  assert.deepEqual(rekordNach({ rekord: 3, vorRun: 3 }, 3, 4), { rekord: 4, vorRun: 3, neuerRekord: true, runVorbei: false });
  assert.deepEqual(rekordNach({ rekord: 4, vorRun: 3 }, 4, 0), { rekord: 4, vorRun: 4, neuerRekord: false, runVorbei: true });
  // schon 0 und nochmal 0 → kein „Run vorbei"-Effekt
  assert.equal(rekordNach({ rekord: 4, vorRun: 4 }, 0, 0).runVorbei, false);
});

test('rekordNach: Korrektur (−1) nimmt einen frisch aufgestellten Rekord zurück, alten nie', () => {
  assert.equal(rekordNach({ rekord: 4, vorRun: 3 }, 4, 3).rekord, 3);
  assert.equal(rekordNach({ rekord: 5, vorRun: 5 }, 2, 1).rekord, 5);
});

test('rekordNach: Kaputtes wirft nicht', () => {
  for (const rk of [null, {}, { rekord: 'x' }, { rekord: -5, vorRun: 99 }]) {
    const r = rekordNach(rk as any, 'a', 2);
    assert.ok(Number.isInteger(r.rekord) && r.rekord >= 0, JSON.stringify(rk));
    assert.ok(r.vorRun <= r.rekord);
  }
});

test('Widget im Thema: Rekord-Kasten statt Victory-Tafel, Siege = Run', () => {
  const { root, w } = baue('R1');
  assert.ok(root.querySelector('.ifx-rk'), 'Rekord-Kasten gebaut');
  assert.equal(root.querySelectorAll('.bx-pz-titel')[0]!.textContent, 'Rekord-Level');
  for (let i = 0; i < 3; i++) w.onAction(sieg());
  assert.equal(w.rk.rekord, 3);
  assert.equal(w.rekordAnz.runZahl.textContent, '3');
  assert.equal(root.querySelector('.bx-pz-band')!.classList.contains('zeigen'), false, 'kein Victory-Band im Thema');
  w.onAction(runVorbei);
  assert.deepEqual(w.rk, { rekord: 3, vorRun: 3 });
  assert.equal(w.rekordAnz.runZahl.textContent, '0');
  w.onAction(sieg()); w.onAction(sieg());
  assert.equal(w.rk.rekord, 3, 'Run 2 schlägt Rekord 3 nicht');
  w.destroy();
});

test('Widget im Thema: Rekord überlebt Neuladen und neuen Stream', () => {
  const a = baue('R2');
  for (let i = 0; i < 5; i++) a.w.onAction(sieg());
  a.w.onReset();
  assert.equal(a.w.stand.siege, 0);
  assert.equal(a.w.rk.rekord, 5);
  a.w.destroy();
  const b = baue('R2');
  assert.equal(b.w.rk.rekord, 5);
  assert.equal(b.w.rekordAnz.zahl.textContent, '5');
  assert.deepEqual(ladeRekord('bx-pz-rk-R2'), { rekord: 5, vorRun: 5 });
  b.w.destroy();
});

test('Widget im Thema: rekordStart als Mindestwert, Kills unverändert', () => {
  const { w } = baue('R3', { rekordStart: 8 });
  assert.equal(w.rk.rekord, 8);
  w.onAction({ kind: 'counter_add', delta: 2 });
  assert.equal(w.stand.kills, 2);
  w.destroy();
  w.onAction(sieg());
});
