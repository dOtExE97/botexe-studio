import { test } from 'node:test';
import assert from 'node:assert/strict';
import { einstellungen, wertFuer, follower, hash01, ARTEN } from './follow-wert.js';

test('jede Art hat ihre eigene Standard-Spanne', () => {
  assert.deepEqual([einstellungen({ art: 'iq' }).min, einstellungen({ art: 'iq' }).max], [60, 160]);
  assert.deepEqual([einstellungen({ art: 'aura' }).min, einstellungen({ art: 'aura' }).max], [100, 9999]);
  assert.deepEqual([einstellungen({ art: 'level' }).min, einstellungen({ art: 'level' }).max], [1, 999]);
  assert.equal(einstellungen({}).art, 'aura', 'ohne Angabe: Aura');
  assert.equal(einstellungen({ art: 'quatsch' }).art, 'aura');
});

test('eigene Spanne gilt nur, wenn sie Sinn ergibt', () => {
  assert.deepEqual([einstellungen({ art: 'iq', wertMin: 80, wertMax: 200 }).min, einstellungen({ art: 'iq', wertMin: 80, wertMax: 200 }).max], [80, 200]);
  // 0/0 (Vorbelegung), verdreht, leer → Standard der Art
  for (const p of [{ wertMin: 0, wertMax: 0 }, { wertMin: 300, wertMax: 10 }, { wertMin: '', wertMax: '' }, { wertMin: 'x', wertMax: 5 }]) {
    const o = einstellungen({ art: 'iq', ...p });
    assert.deepEqual([o.min, o.max], [60, 160], JSON.stringify(p));
  }
});

test('eigener Text nur bei Art „eigen", sonst die Voreinstellung', () => {
  const e = einstellungen({ art: 'eigen', stickerText: 'Dein Alter', anzeigeText: '{wert} Jahre' });
  assert.equal(e.sticker, 'Dein Alter');
  assert.equal(e.anzeige, '{wert} Jahre');
  const i = einstellungen({ art: 'iq', stickerText: 'Dein Alter' });
  assert.equal(i.sticker, ARTEN.iq.sticker, 'ein liegengebliebener Eigentext darf IQ nicht überschreiben');
  assert.equal(einstellungen({ art: 'eigen', stickerText: '  ' }).sticker, 'Dein Alter', 'leerer Text → Vorgabe');
});

test('Wert ist fest je Person und Art und liegt in der Spanne', () => {
  const iq = einstellungen({ art: 'iq' });
  assert.equal(wertFuer('romy123', iq), wertFuer('romy123', iq));
  assert.equal(wertFuer('Romy123', iq), wertFuer('romy123', iq), 'Groß-/Kleinschreibung egal');
  const werte = new Set<number>();
  for (let i = 0; i < 2000; i++) {
    const w = wertFuer(`nutzer${i}`, iq);
    assert.ok(w >= 60 && w <= 160, `außerhalb: ${w}`);
    werte.add(w);
  }
  assert.ok(werte.size > 90, `zu wenig Streuung: ${werte.size} verschiedene Werte`);
  assert.ok(werte.has(60) && werte.has(160), 'Ränder werden erreicht');
  // Andere Art → (fast immer) andere Zahl für dieselbe Person
  const aura = einstellungen({ art: 'aura' });
  assert.ok(wertFuer('romy123', aura) >= 100);
});

test('hash01 liegt in [0,1)', () => {
  for (const t of ['', 'a', 'Romy', '🏴‍☠️', 'x'.repeat(500)]) {
    const h = hash01(t);
    assert.ok(h >= 0 && h < 1, `${t}: ${h}`);
  }
});

test('follower(): nur echte Follows, Replays und fremde Plattformen bleiben draußen', () => {
  const ev = { type: 'follow', ts: 1, user: { id: 'u1', nickname: 'Romy', profilePic: 'https://x/y.jpg' } };
  assert.deepEqual(follower(ev, 'alle'), { id: 'u1', name: 'Romy', bild: 'https://x/y.jpg' });
  assert.equal(follower({ ...ev, sticky: true }, 'alle'), null, 'Reconnect-Replay');
  assert.equal(follower({ ...ev, type: 'chat' }, 'alle'), null);
  assert.equal(follower({ ...ev, plattform: 'twitch' }, 'tiktok'), null);
  assert.ok(follower({ ...ev, plattform: 'twitch' }, 'twitch'));
  // TikTok lässt Felder weg: nackt geht trotzdem, mit Ersatzname
  assert.deepEqual(follower({ type: 'follow', ts: 1 }, 'alle'), { id: 'Neuer Follower', name: 'Neuer Follower', bild: '' });
  assert.equal(follower({ ...ev, user: { id: 'u1', nickname: 'R', profilePic: 'javascript:alert(1)' } }, 'alle')?.bild, '', 'nur http(s)-Bilder');
  assert.equal(follower(null, 'alle'), null);
});

// ── Einzel-Teile frei platzierbar (13.12.2026) ─────────────────────────────
import { installiereFakeDom, type FakeElement } from './fake-dom.test-helfer.ts';
/* eslint-disable @typescript-eslint/no-explicit-any */
const gl = globalThis as any;
const { default: FollowWert } = await import('./follow-wert.js');
const alle = (el: FakeElement): FakeElement[] => el.children.flatMap((k) => [k, ...alle(k)]);

test('„Sticker + Anzeige“ bleibt wie bisher: kein solo, kein eigenes --u', () => {
  const root = installiereFakeDom();
  const w: any = new FollowWert(root, { art: 'iq' }, {});
  assert.equal(w.el.className, 'bx-flw');
  assert.equal(w.innen.style.getPropertyValue('--u'), '', 'CSS-Formel (Box-Breite/1080) gilt unverändert');
  w.destroy();
});

test('Einzel-Teil füllt seine Box: --u aus Box-Größe, Pille mit fester Bezugsgröße 420×80', () => {
  const root = installiereFakeDom();
  let ro: (() => void) | null = null;
  const alt = gl.ResizeObserver;
  gl.ResizeObserver = class { constructor(cb: () => void) { ro = cb; } observe() {} disconnect() {} };
  try {
    const w: any = new FollowWert(root, { art: 'iq', teile: 'anzeige' }, {});
    assert.equal(w.el.className, 'bx-flw solo');
    assert.equal(alle(root).filter((x) => x.classList.contains('bx-flw-st')).length, 0, 'kein Sticker im Anzeige-Teil');
    Object.assign(w.el, { clientWidth: 840, clientHeight: 400 }); // breit → Höhe begrenzt nicht, Breite 840/420 = 2
    ro!();
    assert.equal(w.innen.style.getPropertyValue('--u'), `${(2 * 0.96).toFixed(4)}px`);
    Object.assign(w.el, { clientWidth: 840, clientHeight: 40 }); // flach → Höhe 40/80 = 0.5 gewinnt
    ro!();
    assert.equal(w.innen.style.getPropertyValue('--u'), `${(0.5 * 0.96).toFixed(4)}px`);
    w.destroy();
  } finally { gl.ResizeObserver = alt; }
});

test('Sticker-Teil misst sich selbst (Eigengröße bei --u = 1px) und passt sich ein', () => {
  const root = installiereFakeDom();
  const w: any = new FollowWert(root, { art: 'aura', teile: 'sticker' }, {});
  Object.assign(w.stickerEl, { offsetWidth: 550, offsetHeight: 82 });
  Object.assign(w.el, { clientWidth: 1100, clientHeight: 82 });
  w.passeAn();
  assert.equal(w.innen.style.getPropertyValue('--u'), `${(1 * 0.96).toFixed(4)}px`, 'Höhe begrenzt: 82/82');
  w.destroy();
});

// ── Stil „kräftig“, ∞-Schalter, Stupser (14.12.2026) ─────────────────────────
test('Standard bleibt unverändert: Glas, ∞ vorn, kein Plus, kein Stupser', () => {
  const root = installiereFakeDom();
  const w: any = new FollowWert(root, { art: 'iq', teile: 'sticker' }, {});
  assert.ok(!w.el.classList.contains('kraeftig'));
  assert.ok(w.stickerEl.innerHTML.startsWith('<svg class="bx-flw-acht"'), 'Markup wie vorher');
  assert.ok(!w.stickerEl.innerHTML.includes('bx-flw-plus'));
  assert.equal(w.stupsTimer, undefined);
  w.destroy();
});

test('kräftig ohne ∞: Klasse, Plus-Knopf, kein Zeichen', () => {
  const root = installiereFakeDom();
  const w: any = new FollowWert(root, { art: 'iq', teile: 'sticker', stil: 'kraeftig', zeichen: false }, {});
  assert.ok(w.el.classList.contains('kraeftig'));
  assert.ok(w.el.classList.contains('solo'), 'Einzel-Ansicht bleibt');
  assert.ok(w.stickerEl.innerHTML.includes('bx-flw-plus'));
  assert.ok(!w.stickerEl.innerHTML.includes('bx-flw-acht'));
  w.destroy();
});

test('FOLLOW groß: nur auf Wunsch und nur im kräftigen Look', () => {
  const hat = (props: any) => {
    const w: any = new FollowWert(installiereFakeDom(), { teile: 'sticker', ...props }, {});
    const da = w.el.classList.contains('fgross');
    w.destroy();
    return da;
  };
  assert.equal(hat({ stil: 'kraeftig', followGross: true }), true);
  assert.equal(hat({ stil: 'kraeftig' }), false, 'bestehende Overlays bleiben gleich');
  assert.equal(hat({ stil: 'glas', followGross: true }), false);
});

test('Stupser: Takt gedeckelt, nur mit Sticker, beim Abbau gestoppt', () => {
  const alt = gl.setInterval, altClear = gl.clearInterval;
  const takte: number[] = []; const gestoppt: unknown[] = [];
  gl.setInterval = (_fn: () => void, ms: number) => { takte.push(ms); return takte.length; };
  gl.clearInterval = (id: unknown) => { gestoppt.push(id); };
  try {
    const root = installiereFakeDom();
    const w: any = new FollowWert(root, { teile: 'sticker', stupsSek: 1 }, {});
    assert.deepEqual(takte, [5000], 'unter 5 s → 5 s');
    w.destroy();
    assert.ok(gestoppt.includes(1), 'Timer beim Abbau gestoppt');
    const w2: any = new FollowWert(installiereFakeDom(), { teile: 'anzeige', stupsSek: 25 }, {});
    assert.deepEqual(takte, [5000], 'Anzeige-Teil hat keinen Sticker → kein Stupser');
    w2.destroy();
  } finally { gl.setInterval = alt; gl.clearInterval = altClear; }
});

test('kräftiger Sticker lässt Platz für den Leuchtrand (sonst schneidet die Box ihn ab)', () => {
  const w: any = new FollowWert(installiereFakeDom(), { teile: 'sticker', stil: 'kraeftig' }, {});
  Object.assign(w.stickerEl, { offsetWidth: 550, offsetHeight: 82 });
  Object.assign(w.el, { clientWidth: 1100, clientHeight: 82 });
  w.passeAn();
  assert.equal(w.innen.style.getPropertyValue('--u'), `${(1 * 0.84).toFixed(4)}px`);
  w.destroy();
});
