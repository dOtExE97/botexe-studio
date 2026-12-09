// infinite-rekord.js — Rekord-Kasten im Infinite-Thema des Piraten-Zählers
// (nur mit ?thema=infinite). Ersetzt dort die Victory-Royale-Tafel:
//   groß  = höchstes Infinite-Level bisher (Rekord, überlebt neue Streams)
//   klein = „Run“: Siege am Stück im laufenden Run (= der bisherige Sieg-Zähler)
//   10 Balken = Schild-Boni bis Level 10, danach gold (die Zahl läuft weiter)
// Links das ∞ im Original-Stil (Gerono-Kurve, viele Ringe) als Portal auf die
// Map, dahinter fliegt die Map langsam vorbei — alles auf einem Canvas.
//
// Bedienung unverändert über die Sieg-Aktionen des Zählers:
//   Sieg +1 → Run +1 (übertrifft er den Rekord: große Rekord-Show)
//   Sieg auf 0 (reset/setzen 0, neuer Stream) → „Run vorbei“, Rekord bleibt
//   Sieg −1 → Korrektur: ein gerade erst aufgestellter Rekord wird mit zurückgenommen

const MAX = 99999;
const ganz = (v) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(0, Math.min(MAX, n)) : null; };

/**
 * Rekord nach einer Änderung des Run-Zählers. DOM-frei, damit prüfbar.
 * rk.vorRun = Rekord, bevor der laufende Run begann (für Korrekturen).
 * @returns {{ rekord: number, vorRun: number, neuerRekord: boolean, runVorbei: boolean }}
 */
export function rekordNach(rk, alt, neu) {
  const rekord = ganz(rk && rk.rekord) ?? 0;
  const vorRun = Math.min(rekord, ganz(rk && rk.vorRun) ?? rekord);
  const a = ganz(alt) ?? 0, n = ganz(neu) ?? 0;
  if (n === 0) return { rekord, vorRun: rekord, neuerRekord: false, runVorbei: a > 0 };
  const r = Math.max(vorRun, n);
  return { rekord: r, vorRun, neuerRekord: r > rekord, runVorbei: false };
}

/** Gespeicherten Rekord lesen (eigener Schlüssel: ein neuer Stream löscht ihn NICHT). */
export function ladeRekord(key, mindestens = 0) {
  let rk = { rekord: 0, vorRun: 0 };
  try {
    const ls = (globalThis.window || globalThis).localStorage;
    const roh = ls && ls.getItem(key);
    if (roh) { const o = JSON.parse(roh); rk = { rekord: ganz(o.rekord) ?? 0, vorRun: ganz(o.vorRun) ?? 0 }; }
  } catch { /* privater Modus, kaputter Eintrag */ }
  const min = ganz(mindestens) ?? 0;
  if (min > rk.rekord) rk = { rekord: min, vorRun: Math.max(rk.vorRun, min) };
  return rk;
}

export function speichereRekord(key, rk) {
  try { const ls = (globalThis.window || globalThis).localStorage; if (ls) ls.setItem(key, JSON.stringify({ rekord: rk.rekord, vorRun: rk.vorRun })); } catch { /* egal */ }
}

export const CSS_REKORD = `
.ifx-rk .ifx-rk-bild { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; z-index: 0; }
.ifx-rk .ifx-rk-bild canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.ifx-rk .ifx-pz-reihe { display: none; }
.ifx-rk-zahlbox { position: absolute; z-index: 3; left: 50%; right: 7%; top: 23cqh; height: 33cqh; display: flex; align-items: center; justify-content: center; pointer-events: none; }
.ifx-rk-zahl { font-family: var(--bx-font-display); font-size: calc(clamp(14px, 36cqh, 56px) * var(--bx-fs, 1)); line-height: 1;
  background: linear-gradient(180deg, #fff 0%, #eae2ff 50%, #a98bff 100%); -webkit-background-clip: text; background-clip: text; color: transparent;
  filter: drop-shadow(0 .04em 0 #22095a) drop-shadow(0 0 .16em rgba(140,110,255,.85)); }
.ifx-rk.gold .ifx-rk-zahl { background: linear-gradient(180deg, #fffbe6, #ffd75a 50%, #ff9d1c); -webkit-background-clip: text; background-clip: text;
  filter: drop-shadow(0 .04em 0 #5a3000) drop-shadow(0 0 .18em rgba(255,190,60,.9)); }
.ifx-rk-geist { position: absolute; font-family: var(--bx-font-display); font-size: calc(clamp(14px, 36cqh, 56px) * var(--bx-fs, 1)); line-height: 1; mix-blend-mode: screen; opacity: 0; }
.ifx-rk-geist.r { color: #ff3a8a; } .ifx-rk-geist.b { color: #3af0ff; }
.ifx-rk-run { position: absolute; z-index: 3; left: 44%; right: 2%; top: 57cqh; width: fit-content; margin: 0 auto; display: flex; align-items: center; gap: .4em; white-space: nowrap; pointer-events: none;
  padding: .12em .6em .1em; border-radius: 99px; background: linear-gradient(180deg, rgba(20,12,60,.92), rgba(6,3,24,.92)); box-shadow: inset 0 0 0 1.5px rgba(79,230,255,.85), 0 0 .7em rgba(79,230,255,.5);
  font-family: var(--bx-font-body); font-weight: 700; letter-spacing: .12em; color: #e6fbff; text-shadow: 0 1px 2px #000;
  font-size: calc(clamp(10px, 15cqh, 24px) * var(--bx-fs, 1)); line-height: 1.15; }
.ifx-rk-run b { font-family: var(--bx-font-display); font-weight: 400; letter-spacing: .02em; font-size: 1.6em; line-height: 1; color: #fff; text-shadow: 0 0 .3em #4fe6ff, 0 0 .6em #4fe6ff, 0 .06em 0 #2a1870; }
.ifx-rk-segs { position: absolute; z-index: 3; left: 8%; right: 8%; bottom: 10cqh; height: clamp(3px, 3.6cqh, 6px); display: flex; gap: 2.2%; pointer-events: none; }
.ifx-rk-segs i { flex: 1; border-radius: 2px; background: rgba(10,4,30,.6); box-shadow: inset 0 0 0 1px rgba(255,255,255,.14); transition: background .5s, box-shadow .5s; }
.ifx-rk-segs i.an { background: linear-gradient(90deg, #ff4fd8, #a98bff 50%, #4fe6ff); box-shadow: 0 0 .5em rgba(79,230,255,.8); }
.ifx-rk.gold .ifx-rk-segs i.an { background: linear-gradient(90deg, #ff9d1c, #fff1a8 50%, #ffc93c); box-shadow: 0 0 .6em rgba(255,200,60,.95); }
.ifx-rk-banner { position: absolute; z-index: 6; left: 0; right: 0; top: 60cqh; height: 22cqh; display: flex; align-items: center; justify-content: center; overflow: hidden; opacity: 0; pointer-events: none;
  font-family: var(--bx-font-display); font-size: calc(clamp(10px, 16cqh, 30px) * var(--bx-fs, 1)); letter-spacing: .04em; color: #fff; }
.ifx-rk-banner::before { content: ''; position: absolute; inset: 0; transform: scaleX(0);
  background: linear-gradient(90deg, transparent, rgba(255,79,216,.92) 16%, rgba(120,90,255,.96) 50%, rgba(79,230,255,.92) 84%, transparent); }
.ifx-rk-banner::after { content: ''; position: absolute; top: 0; bottom: 0; width: 30%; left: -40%; transform: skewX(-20deg);
  background: linear-gradient(90deg, transparent, rgba(255,255,255,.85), transparent); }
.ifx-rk-banner span { position: relative; display: inline-block; opacity: 0; text-shadow: 0 .08em 0 #2a0860, 0 0 .5em rgba(255,255,255,.7); }
.ifx-rk-banner span.lz { width: .3em; }
.ifx-rk.rekord .ifx-rk-banner { animation: ifx-rk-banner-aus 2.6s linear 1.9s both; }
.ifx-rk.rekord .ifx-rk-banner::before { animation: ifx-rk-banner-auf .35s cubic-bezier(.2,1.4,.4,1) 1.9s both; }
.ifx-rk.rekord .ifx-rk-banner::after { animation: ifx-rk-glanz .9s ease-in 2.55s both; }
.ifx-rk.rekord .ifx-rk-banner span { animation: ifx-rk-buchstabe .5s cubic-bezier(.2,1.8,.4,1) both; animation-delay: calc(2s + var(--i) * 45ms); }
.ifx-rk-zahl.weg { animation: ifx-rk-weg .45s ease-in forwards; }
.ifx-rk-zahl.knall { animation: ifx-rk-knall .7s cubic-bezier(.15,1.7,.35,1) both; }
.ifx-rk-zahlbox.knall .ifx-rk-geist.r { animation: ifx-rk-geist-r .8s ease-out both; }
.ifx-rk-zahlbox.knall .ifx-rk-geist.b { animation: ifx-rk-geist-b .8s ease-out both; }
.ifx-rk.sieg .ifx-rk-zahl { animation: ifx-rk-tick .7s cubic-bezier(.2,1.6,.4,1); }
.ifx-rk.aus .ifx-rk-run { animation: ifx-rk-wackel .55s; }
.ifx-rk.beben { animation: ifx-rk-beben .45s cubic-bezier(.36,.07,.19,.97); }
@keyframes ifx-rk-banner-aus { 0%, 85% { opacity: 1; } 100% { opacity: 0; } }
@keyframes ifx-rk-banner-auf { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes ifx-rk-glanz { to { left: 120%; } }
@keyframes ifx-rk-buchstabe { 0% { opacity: 0; transform: translateY(-120%) scale(1.8) rotate(-12deg); } 100% { opacity: 1; transform: none; } }
@keyframes ifx-rk-weg { to { transform: scale(3.2); opacity: 0; filter: blur(10px); } }
@keyframes ifx-rk-knall { 0% { transform: scale(4); opacity: 0; } 45% { opacity: 1; } 100% { transform: none; opacity: 1; } }
@keyframes ifx-rk-geist-r { 0% { opacity: .9; transform: translate(-.2em, .04em) scale(1.4); } 100% { opacity: 0; transform: none; } }
@keyframes ifx-rk-geist-b { 0% { opacity: .9; transform: translate(.2em, -.04em) scale(1.4); } 100% { opacity: 0; transform: none; } }
@keyframes ifx-rk-tick { 35% { transform: scale(1.12); } 100% { transform: none; } }
@keyframes ifx-rk-wackel { 20% { transform: translateX(-6%); color: #ff5a7a; } 40% { transform: translateX(5%); } 60% { transform: translateX(-3%); } 100% { transform: none; } }
@keyframes ifx-rk-beben { 10% { transform: translate(-1.5%, .8%) rotate(-.6deg); } 25% { transform: translate(1.8%, -1%) rotate(.5deg); } 40% { transform: translate(-1.2%, 1%); } 60% { transform: translate(.9%, -.6%); } 80% { transform: translate(-.3%, .3%); } 100% { transform: none; } }
`;

// ── Zeichnen ────────────────────────────────────────────────────────────────
// Gerono-Lemniskate wie im Portal-Stinger (Original-∞-Form)
function ger(a, ys = .86, n = 140) {
  const p = [];
  for (let i = 0; i <= n; i++) { const u = i / n * Math.PI * 2; p.push([a * Math.cos(u), a * ys * Math.sin(u) * Math.cos(u)]); }
  return p;
}
function pfad(c, pkt) { c.beginPath(); pkt.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); }
const PAL = { normal: ['255,255,255', '150,225,255', '255,120,220', '170,140,255', '90,200,255'], gold: ['255,255,255', '255,230,150', '255,190,70', '255,240,200', '255,160,60'] };

/**
 * Rekord-Anzeige in einer Tafel. el = die Tafel (.bx-pz-tafel), nutzt die dort
 * schon gebaute .ifx-pz-pn. Ohne Canvas (Tests, alte Engine) bleibt alles DOM.
 */
export class RekordAnzeige {
  constructor(tafel, pn, { rekord, run, still = false, spaeter }) {
    this.tafel = tafel; this.still = still; this.spaeter = spaeter;
    this.rekord = rekord; this.run = run;
    this.z = { flare: 0, aus: 0, gold: rekord >= 10 ? 1 : 0, warp: -1, warpStart: 0, zoom: 1 };
    this.wellen = []; this.funken = []; this.raf = 0; this.alt = 0; this.W = 0; this.H = 0; this.D = 1;
    let s = 7; this.rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    this.str = Array.from({ length: 14 }, (_, i) => ({ s: .9 + this.rnd() * .16, y: .72 + this.rnd() * .26, ph: this.rnd() * 6.28, w: .8 + this.rnd() * 2.2, i }));
    this.sterne = Array.from({ length: 60 }, () => ({ x: this.rnd(), z: this.rnd(), w: this.rnd() * 6.28 }));
    tafel.classList.add('ifx-rk');
    const bild = document.createElement('div'); bild.className = 'ifx-rk-bild';
    pn.insertBefore(bild, pn.firstChild);
    this.zb = document.createElement('div'); this.zb.className = 'ifx-rk-zahlbox';
    this.zb.innerHTML = '<span class="ifx-rk-geist r"></span><span class="ifx-rk-geist b"></span><div class="ifx-rk-zahl"></div>';
    this.zahl = this.zb.querySelector('.ifx-rk-zahl');
    this.runEl = document.createElement('div'); this.runEl.className = 'ifx-rk-run';
    this.runZahl = document.createElement('b');
    this.runEl.appendChild(document.createTextNode('RUN ')); this.runEl.appendChild(this.runZahl);
    this.segs = document.createElement('div'); this.segs.className = 'ifx-rk-segs';
    for (let i = 0; i < 10; i++) this.segs.appendChild(document.createElement('i'));
    this.banner = document.createElement('div'); this.banner.className = 'ifx-rk-banner';
    tafel.appendChild(this.zb); tafel.appendChild(this.runEl); tafel.appendChild(this.segs); tafel.appendChild(this.banner);
    this.zeige();
    // Canvas nur, wo es eins gibt (Fake-DOM in Tests hat keins)
    const cv = document.createElement('canvas');
    this.c = typeof cv.getContext === 'function' ? cv.getContext('2d') : null;
    if (this.c) {
      bild.appendChild(cv); this.cv = cv;
      this.map = null;
      import('./infinite-map.js').then((m) => { const img = new Image(); img.onload = () => { this.map = img; if (this.still) this.malen(performance.now()); }; img.src = m.MAP_DATEN; }).catch(() => {});
      this.schleife = (t) => { this.raf = 0; if (this.weg) return; this.malen(t); this.planen(); };
      this.planen();
    }
  }

  planen() {
    if (this.raf || this.weg || !this.c || typeof requestAnimationFrame !== 'function') return;
    // Sparmodus / reduzierte Bewegung: ruhiges Standbild, nur bei Änderungen neu
    if (this.still && this.z.warp < 0 && !this.z.flare && !this.z.aus) { this.malen(performance.now()); return; }
    this.raf = requestAnimationFrame(this.schleife);
  }

  zeige() {
    if (!this.zahl.classList.contains('weg')) this.zahl.textContent = String(this.rekord);
    this.runZahl.textContent = String(this.run);
    [...this.segs.children].forEach((s, i) => s.classList.toggle('an', i < Math.min(10, this.rekord)));
    this.tafel.classList.toggle('gold', this.rekord >= 10);
  }

  klasse(n, ms) { this.tafel.classList.remove(n); void this.tafel.offsetWidth; this.tafel.classList.add(n); this.spaeter(ms, () => this.tafel.classList.remove(n)); }

  /** Neuer Stand: welche Show läuft, entscheidet der Aufrufer über rekordNach(). */
  aendern(rekord, run, { neuerRekord = false, runVorbei = false } = {}) {
    const war = this.run;
    this.run = run;
    if (neuerRekord && !this.still) { this.rekord = rekord; this.show(); return; }
    this.rekord = rekord;
    if (runVorbei) { this.z.aus = 1; this.klasse('aus', 600); }
    else if (run > war) { this.z.flare = 1; this.klasse('sieg', 750); }
    this.zeige(); this.planen();
  }

  /** Große Rekord-Show (ca. 4,5 s): aufladen, Portal reißt auf, Flug durch die Map, neue Zahl knallt rein. */
  show() {
    for (const id of this.showIds || []) clearTimeout(id);
    const ids = this.showIds = [];
    const bei = (ms, f) => ids.push(this.spaeter(ms, f));
    const neu = this.rekord;
    this.runZahl.textContent = String(this.run);
    this.banner.innerHTML = [...'NEUER REKORD!'].map((ch, i) => `<span${ch === ' ' ? ' class="lz"' : ''} style="--i:${i}">${ch === ' ' ? '' : ch}</span>`).join('');
    this.z.warp = 0; this.z.warpStart = performance.now(); this.klasse('rekord', 4700); this.planen();
    const nx = () => this.W * .71, ny = () => this.H * .47;
    bei(500, () => { this.klasse('beben', 460); this.welle(this.W * .5, this.H * .5, 0, '79,230,255', this.W * .9); this.welle(this.W * .5, this.H * .5, 90, '255,79,216', this.W * .75); this.welle(this.W * .5, this.H * .5, 180, '255,255,255', this.W * .6); });
    bei(600, () => { this.zahl.classList.remove('knall'); this.zahl.classList.add('weg'); });
    bei(1650, () => {
      this.zahl.textContent = String(neu); for (const g of this.zb.querySelectorAll('.ifx-rk-geist')) g.textContent = String(neu);
      this.zahl.classList.remove('weg'); void this.zahl.offsetWidth; this.zahl.classList.add('knall');
      this.zb.classList.remove('knall'); void this.zb.offsetWidth; this.zb.classList.add('knall');
    });
    bei(1700, () => { this.klasse('beben', 460); this.welle(nx(), ny(), 0, '255,255,255', this.W * .45); this.welle(nx(), ny(), 110, '79,230,255', this.W * .6); this.funkenregen(nx(), ny(), 60); this.zeige(); });
    bei(2700, () => this.funkenregen(this.W * .5, this.H * .7, 20));
    bei(2500, () => { this.zahl.classList.remove('knall'); this.zb.classList.remove('knall'); });
  }

  welle(x, y, verz, farbe, max) { this.wellen.push({ x, y, t0: performance.now() + verz, farbe, max }); }
  funkenregen(x, y, n) {
    const f = ['255,255,255', '79,230,255', '255,79,216', '255,201,60'];
    for (let i = 0; i < n; i++) { const w = Math.random() * 6.28, v = (.12 + Math.random() * .42) * this.W / 440;
      this.funken.push({ x, y, vx: Math.cos(w) * v, vy: Math.sin(w) * v * .8 - .12 * this.W / 440, leben: 1, dauer: 700 + Math.random() * 900, f: f[i % 4], gross: (1 + Math.random() * 2) * this.W / 440 }); }
  }

  messen() {
    const r = this.cv.getBoundingClientRect(), D = Math.min(2, globalThis.devicePixelRatio || 1);
    if (r.width !== this.W || r.height !== this.H || D !== this.D) { this.W = r.width; this.H = r.height; this.D = D; this.cv.width = Math.max(1, Math.round(r.width * D)); this.cv.height = Math.max(1, Math.round(r.height * D)); }
  }

  malen(t) {
    const c = this.c; if (!c) return; this.messen();
    const { W, H, D, z } = this; if (W < 4 || H < 4) return;
    const dt = this.alt ? Math.min(50, t - this.alt) : 16; this.alt = t;
    z.flare = Math.max(0, z.flare - dt / 900); z.aus = Math.max(0, z.aus - dt / 1400);
    z.gold += ((this.rekord >= 10 ? 1 : 0) - z.gold) * Math.min(1, dt / 400);
    c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, W, H);
    const k = W / 440; // Maßstab gegenüber der Vorschau
    // Hintergrund: Map fliegt langsam vorbei, abgedunkelt, Infinite-Schleier
    if (this.map) { const zz = (1.25 + Math.sin(t * .00012) * .08) * z.zoom, iw = W * zz, ih = Math.max(H * zz, iw * this.map.height / this.map.width);
      c.filter = `blur(${1.5 * D * k}px) brightness(.5) saturate(1.35)`;
      c.drawImage(this.map, (W - iw) / 2 + Math.sin(t * .00009) * W * .1, (H - ih) / 2 + Math.cos(t * .00011) * H * .08, iw, ih); c.filter = 'none'; }
    let g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(60,15,140,.55)'); g.addColorStop(.5, 'rgba(25,8,70,.35)'); g.addColorStop(1, 'rgba(10,4,40,.75)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    g = c.createLinearGradient(W * .45, 0, W, 0); g.addColorStop(0, 'rgba(8,3,28,0)'); g.addColorStop(.35, 'rgba(8,3,28,.55)'); g.addColorStop(1, 'rgba(8,3,28,.7)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // Portal: normal links. Rekord-Zeitachse (ms): 0–500 aufladen, 500–800 aufreißen, 800–1500 Flug, 1500–2300 zurück
    let cx = W * .27, cy = H * .5, a = W * .2, al = 1, auf = 1, warpSt = .35 + z.flare * 1.2, saug = 0, dunkel = 0, ms = -1;
    if (z.warp >= 0) {
      ms = t - z.warpStart;
      const ein = (x) => (x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2), kl = (x) => Math.max(0, Math.min(1, x));
      let gross = 0;
      if (ms < 500) { const e = ein(kl(ms / 500)); a *= 1 - .25 * e; saug = e; dunkel = .5 * e; z.flare = Math.max(z.flare, e * .8); }
      else if (ms < 800) { gross = 1 - Math.pow(1 - kl((ms - 500) / 300), 3); dunkel = .5 * (1 - gross); }
      else if (ms < 1500) { gross = 1; z.zoom = 1 + 1.6 * ein(kl((ms - 800) / 700)); }
      else if (ms < 2300) { const e = ein(kl((ms - 1500) / 800)); gross = 1 - e; z.zoom = 2.6 - 1.6 * e; }
      else { z.warp = -1; z.zoom = 1; }
      cx += (W * .5 - cx) * gross; cy += (H * .5 - cy) * gross; a += (W * 1.35 - a) * gross; warpSt = .35 + 3 * gross;
    }
    if (z.aus > 0) { al = 1 - z.aus * .75 * (Math.sin(t * .06) > 0 ? 1 : .4); auf = 1 - z.aus * .6; a *= 1 - z.aus * .15; }
    if (dunkel > 0) { c.fillStyle = `rgba(4,0,16,${dunkel})`; c.fillRect(0, 0, W, H); }
    if (saug > 0) this.einsaugen(cx, cy, saug, t, k);
    if (!this.still) this.strahlen(cx, cy, warpSt, t, k);
    this.acht(cx, cy, a, t, al, auf, k);
    this.wellenUndFunken(t, dt, k);
    if (ms >= 0) { const bl = Math.max(0, 1 - Math.abs(ms - 560) / 90) * .95 + Math.max(0, 1 - Math.abs(ms - 1700) / 70) * .45;
      if (bl > 0) { c.fillStyle = `rgba(255,255,255,${bl})`; c.fillRect(0, 0, W, H); } }
    g = c.createLinearGradient(0, 0, 0, H * .3); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H * .3);
  }

  acht(cx, cy, a, t, al, auf, k) {
    const c = this.c, gold = this.z.gold > .5, pal = gold ? PAL.gold : PAL.normal, D = this.D, fl0 = this.z.flare;
    c.save(); c.translate(cx, cy);
    if (this.map) {
      c.save(); pfad(c, ger(a, .84)); c.closePath(); c.clip();
      c.globalAlpha = al * auf; const iw = a * 2.5, ih = iw * this.map.height / this.map.width;
      c.drawImage(this.map, -iw / 2 + Math.sin(t * .00025) * a * .12, -ih / 2 + a * .06 + Math.cos(t * .0002) * a * .04, iw, ih);
      const v = c.createRadialGradient(0, 0, a * .1, 0, 0, a * 1.05); v.addColorStop(0, 'rgba(255,255,255,.3)'); v.addColorStop(.55, 'rgba(120,180,255,0)'); v.addColorStop(1, gold ? 'rgba(255,170,60,.55)' : 'rgba(150,120,255,.6)');
      c.fillStyle = v; c.fillRect(-a * 1.2, -a, a * 2.4, a * 2); c.restore();
    }
    c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round';
    c.globalAlpha = al * .55; c.lineWidth = a * .1; c.strokeStyle = gold ? 'rgba(255,190,80,.5)' : 'rgba(110,170,255,.5)';
    c.shadowBlur = Math.min(a, W_MAX(this)) * .2 * D; c.shadowColor = gold ? '#ffb040' : '#6aa8ff';
    pfad(c, ger(a, .84)); c.stroke();
    c.shadowBlur = Math.min(a, W_MAX(this)) * .04 * D;
    for (const r of this.str) {
      const sc = r.s + Math.sin(t * .0011 + r.ph) * .03 + fl0 * .06 * Math.sin(r.ph * 3), ys = r.y + Math.sin(t * .0009 + r.ph * 2) * .05;
      const col = pal[r.i % 5]; c.globalAlpha = al * (.7 + fl0 * .3); c.strokeStyle = `rgba(${col},.85)`; c.shadowColor = `rgb(${col})`;
      c.lineWidth = r.w * a / 260 * (1 + fl0);
      pfad(c, ger(a * sc, ys)); c.stroke();
    }
    // Lichtpunkt durch die Schleife
    const u = (t * .0016) % (Math.PI * 2); c.shadowBlur = 14 * D * k; c.shadowColor = '#fff'; c.globalAlpha = al; c.fillStyle = '#fff';
    c.beginPath(); c.arc(a * Math.cos(u), a * .84 * Math.sin(u) * Math.cos(u), a * .045, 0, 6.28); c.fill();
    c.shadowBlur = 0;
    // Lichtblitz in der Kreuzung (bei riesigem Portal begrenzt, sonst wird alles weiß)
    const gross = a > this.W * .3, b = Math.min(a, this.W * .3);
    c.globalAlpha = Math.min(1, al * (.75 + Math.sin(t * .004) * .15 + fl0 * .9)) * (gross ? .55 : 1);
    let g = c.createRadialGradient(0, 0, 0, 0, 0, b * .36); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(210,235,255,.7)'); g.addColorStop(1, 'rgba(140,120,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, b * .36, 0, 6.28); c.fill();
    g = c.createLinearGradient(-b * 1.2, 0, b * 1.2, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(-b * 1.2, -b * .01, b * 2.4, b * .02);
    g = c.createLinearGradient(0, -b * .6, 0, b * .6); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(-b * .007, -b * .6, b * .014, b * 1.2);
    c.restore(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }

  strahlen(cx, cy, st, t, k) {
    if (st <= .01) return; const c = this.c, gold = this.z.gold > .5, M = Math.max(this.W, this.H);
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (const s of this.sterne) { const v = (t * .0006 * (1 + s.z * 2) + s.x) % 1, r0 = 20 * k + v * M, len = (10 + 160 * st * v * v) * k;
      const col = gold ? (s.z > .5 ? '255,210,120' : '255,255,255') : (s.z > .66 ? '255,120,220' : s.z > .33 ? '120,220,255' : '255,255,255');
      c.strokeStyle = `rgba(${col},${Math.min(1, st) * v * .9})`; c.lineWidth = (1 + s.z * 2) * Math.min(1.6, .5 + st) * k;
      c.beginPath(); c.moveTo(cx + Math.cos(s.w) * r0, cy + Math.sin(s.w) * r0 * .75); c.lineTo(cx + Math.cos(s.w) * (r0 + len), cy + Math.sin(s.w) * (r0 + len) * .75); c.stroke(); }
    c.restore();
  }

  einsaugen(cx, cy, st, t, k) {
    const c = this.c, M = Math.max(this.W, this.H);
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (const s of this.sterne) { const v = 1 - ((t * .0012 * (1 + s.z) + s.x) % 1), r0 = 14 * k + v * M * .8, len = (30 + 90 * v) * k;
      c.strokeStyle = `rgba(${s.z > .5 ? '120,220,255' : '255,140,230'},${st * (1 - v) * .95})`; c.lineWidth = (1 + s.z * 2) * k;
      c.beginPath(); c.moveTo(cx + Math.cos(s.w) * r0, cy + Math.sin(s.w) * r0 * .7); c.lineTo(cx + Math.cos(s.w) * (r0 + len), cy + Math.sin(s.w) * (r0 + len) * .7); c.stroke(); }
    c.restore();
  }

  wellenUndFunken(t, dt, k) {
    const c = this.c; if (!this.wellen.length && !this.funken.length) return;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = this.wellen.length - 1; i >= 0; i--) { const w = this.wellen[i], alter = (t - w.t0) / 650; if (alter < 0) continue; if (alter > 1) { this.wellen.splice(i, 1); continue; }
      const r = w.max * (1 - Math.pow(1 - alter, 3)); c.strokeStyle = `rgba(${w.farbe},${(1 - alter) * .9})`; c.lineWidth = (10 * (1 - alter) + 1) * k; c.shadowBlur = 18 * k * this.D; c.shadowColor = `rgb(${w.farbe})`;
      c.beginPath(); c.ellipse(w.x, w.y, r, r * .62, 0, 0, 6.28); c.stroke(); }
    c.shadowBlur = 0; c.lineCap = 'round';
    for (let i = this.funken.length - 1; i >= 0; i--) { const f = this.funken[i]; f.leben -= dt / f.dauer; if (f.leben <= 0) { this.funken.splice(i, 1); continue; }
      const ox = f.x, oy = f.y; f.vy += .00035 * dt * k; f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= .985;
      c.strokeStyle = `rgba(${f.f},${f.leben})`; c.lineWidth = f.gross * f.leben + .5;
      c.beginPath(); c.moveTo(ox - f.vx * 30, oy - f.vy * 30); c.lineTo(f.x, f.y); c.stroke(); }
    c.restore();
  }

  destroy() { this.weg = true; if (this.raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(this.raf); this.raf = 0; }
}
const W_MAX = (s) => s.W * .3;
