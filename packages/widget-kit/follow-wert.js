// follow-wert.js — „FOLLOW = Deine Aura / Dein IQ / Dein Infinite-Level".
//
// Zwei Teile in EINER Box, damit ein einziger Umschalter beides ändert:
//  • unten links der feste Sticker „∞ FOLLOW = DEINE AURA" (Glas-Pille),
//  • oben rechts bei jedem Follow eine kleine Pille: Profilbild im drehenden
//    Ring, Name, Wert zählt hoch (z.B. „1.337 AURA"), nach ein paar Sekunden weg.
// Der Wert hängt fest am Follower (Hash aus Art + Nutzer-ID): dieselbe Person
// bekommt bei derselben Art immer dieselbe Zahl — so wird aus dem Gag kein
// Würfelspiel, und „warum hab ich jetzt 80 statt 140?" kann nicht passieren.
//
// Wortwahl bewusst ohne Gewinn/Chance/Preis: TikTok wertet „Follow gegen
// Gegenleistung" als Interaktions-Köder (LIVE Monetization Guidelines) — das
// ist ein reiner Spaß-Wert, kein Los.
//
// props: { art: 'aura'|'iq'|'level'|'eigen', teile: 'beides'|'sticker'|'anzeige',
//          stickerText, anzeigeText ('{wert} Jahre'), wertMin, wertMax, dauerMs, plattform,
//          stil: 'glas'|'kraeftig' (Sticker-Look), zeichen: ∞ zeigen (Standard ja),
//          followGross: „FOLLOW =“ so groß wie „DEIN“ (nur kräftig, Standard aus),
//          stupsSek: alle n Sekunden kurzer Hüpfer am Sticker (0 = aus) }

const STYLE_ID = 'bx-flw-style';

/** Voreinstellungen je Art. `anzeige` bekommt den fertig formatierten Wert. */
export const ARTEN = {
  aura: { sticker: 'Deine Aura', anzeige: '{wert} Aura', min: 100, max: 9999 },
  iq: { sticker: 'Dein IQ', anzeige: '{wert} IQ', min: 60, max: 160 },
  level: { sticker: 'Dein Infinite-Level', anzeige: 'Level {wert}', min: 1, max: 999 },
};

const MAX_SCHLANGE = 20;
const ZAEHL_MS = 900;

const CSS = `
/* Wurzel = Box (container-type setzt die Runtime). --u = 1 px bei 1080 Breite,
   zusätzlich durch die Höhe gedeckelt, damit Sticker und Pille sich nie
   überlappen. Nur transform/opacity animiert (TTLS-Browser ist schwach). */
.bx-flw { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
.bx-flw-in { position: absolute; inset: 0; --u: min(calc(100cqi / 1080), calc(100cqh / 300));
  --fw-cyan: #8ff6ff; --fw-lila: #c9a2ff; --fw-pink: #ff8ce0; }

/* ── Sticker ── */
.bx-flw-st { position: absolute; left: calc(var(--u) * 24); bottom: calc(var(--u) * 14);
  display: flex; align-items: center; gap: calc(var(--u) * 16); padding: calc(var(--u) * 13) calc(var(--u) * 30) calc(var(--u) * 13) calc(var(--u) * 16);
  border-radius: 999px; overflow: hidden; white-space: nowrap;
  background: linear-gradient(100deg, rgba(18,10,48,.78), rgba(52,22,110,.7));
  box-shadow: inset 0 1px 0 rgba(255,255,255,.25), 0 0 0 calc(var(--u) * 2) rgba(190,150,255,.45), 0 0 calc(var(--u) * 26) rgba(130,90,255,.45); }
.bx-flw-st::after { content: ''; position: absolute; top: 0; bottom: 0; left: 0; width: 30%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,.28), transparent);
  transform: translateX(-120%) skewX(-20deg); animation: bx-flw-glanz 7s ease-in-out 2s infinite; }
.bx-flw-acht { width: calc(var(--u) * 74); height: calc(var(--u) * 44); flex: none; filter: drop-shadow(0 0 calc(var(--u) * 6) var(--fw-cyan)); }
.bx-flw-acht path { fill: none; stroke-width: 10; stroke-linecap: round; }
.bx-flw-acht .p { animation: bx-flw-puls 3.2s ease-in-out infinite; }
.bx-flw-t { font-family: var(--bx-font-display); font-size: calc(var(--u) * 50 * var(--bx-fs, 1)); line-height: 1; letter-spacing: .03em;
  text-transform: uppercase; color: var(--bx-text, #fff); padding-top: .12em; }
.bx-flw-t small { font-size: .56em; letter-spacing: .06em; color: #cfe4ff; margin-right: .4em; vertical-align: .3em; }
.bx-flw-t b { font-weight: inherit; background: linear-gradient(90deg, var(--fw-cyan), var(--fw-lila) 55%, var(--fw-pink));
  -webkit-background-clip: text; background-clip: text; color: transparent; }

/* ── Anzeige-Pille ── */
.bx-flw-pl { position: absolute; right: calc(var(--u) * 30); top: calc(var(--u) * 16);
  display: flex; align-items: center; gap: calc(var(--u) * 14); padding: calc(var(--u) * 8) calc(var(--u) * 24) calc(var(--u) * 8) calc(var(--u) * 8);
  border-radius: 999px; white-space: nowrap; max-width: calc(var(--u) * 640);
  background: rgba(14,8,38,.66); box-shadow: 0 0 0 calc(var(--u) * 1.5) rgba(190,150,255,.38), 0 calc(var(--u) * 6) calc(var(--u) * 16) rgba(0,0,0,.35);
  opacity: 0; transform: translateY(calc(var(--u) * -16)); transition: opacity 350ms ease, transform 350ms cubic-bezier(.2,1.3,.4,1); }
.bx-flw-pl.da { opacity: 1; transform: none; }
.bx-flw-pl.weg { opacity: 0; transform: translateY(calc(var(--u) * -10)); transition-duration: 400ms; }

/* ── Einzeln (teile = sticker | anzeige): der Teil füllt SEINE Box, mittig.
   --u setzt dann passeAn() per JS (Box-Größe / Eigengröße des Teils), damit
   Verschieben + Größer-Ziehen im Editor direkt den Teil bewegt/vergrößert. ── */
.bx-flw.solo .bx-flw-st, .bx-flw.solo .bx-flw-pl { left: 50%; right: auto; top: 50%; bottom: auto; }
.bx-flw.solo .bx-flw-st { transform: translate(-50%, -50%); }
.bx-flw.solo .bx-flw-pl { transform: translate(-50%, -50%) translateY(calc(var(--u) * -16)); }
.bx-flw.solo .bx-flw-pl.da { transform: translate(-50%, -50%); }
.bx-flw.solo .bx-flw-pl.weg { transform: translate(-50%, -50%) translateY(calc(var(--u) * -10)); }
/* Anzeige links-/rechtsbündig in ihrer Box (lange Namen wachsen zur Mitte). */
.bx-flw.solo.links .bx-flw-pl { left: 2%; }
.bx-flw.solo.rechts .bx-flw-pl { left: auto; right: 2%; }
.bx-flw.solo.links .bx-flw-pl, .bx-flw.solo.rechts .bx-flw-pl { transform: translateY(-50%) translateY(calc(var(--u) * -16)); }
.bx-flw.solo.links .bx-flw-pl.da, .bx-flw.solo.rechts .bx-flw-pl.da { transform: translateY(-50%); }
.bx-flw.solo.links .bx-flw-pl.weg, .bx-flw.solo.rechts .bx-flw-pl.weg { transform: translateY(-50%) translateY(calc(var(--u) * -10)); }
.bx-flw-av { position: relative; width: calc(var(--u) * 64); height: calc(var(--u) * 64); flex: none; }
.bx-flw-ring { position: absolute; inset: 0; border-radius: 50%;
  background: repeating-conic-gradient(var(--fw-cyan) 0 7deg, transparent 7deg 15deg, var(--fw-pink) 15deg 22deg, transparent 22deg 30deg);
  -webkit-mask: radial-gradient(circle, transparent 0 calc(var(--u) * 28), #000 calc(var(--u) * 28.5));
  mask: radial-gradient(circle, transparent 0 calc(var(--u) * 28), #000 calc(var(--u) * 28.5));
  animation: bx-flw-dreh 6s linear infinite; }
.bx-flw-bild { position: absolute; inset: calc(var(--u) * 6); border-radius: 50%; overflow: hidden; display: grid; place-items: center;
  background: radial-gradient(circle at 40% 32%, #5a3fb0, #1a1040 75%); }
.bx-flw-bild img { width: 100%; height: 100%; object-fit: cover; display: block; }
.bx-flw-bild b { font-family: var(--bx-font-display); font-weight: 400; font-size: calc(var(--u) * 26); color: #fff; }
.bx-flw-txt { min-width: 0; padding-top: calc(var(--u) * 4); }
.bx-flw-name { font-family: var(--bx-font-display); font-size: calc(var(--u) * 18 * var(--bx-fs, 1)); letter-spacing: .08em; line-height: 1.1;
  text-transform: uppercase; color: #d8e4ff; opacity: .88; overflow: hidden; text-overflow: ellipsis; }
.bx-flw-wert { font-family: var(--bx-font-display); font-size: calc(var(--u) * 34 * var(--bx-fs, 1)); line-height: 1.05; letter-spacing: .03em;
  text-transform: uppercase; color: var(--bx-text, #fff); font-variant-numeric: tabular-nums; }
.bx-flw-wert b { font-weight: inherit; color: var(--fw-cyan); }

/* ── Stil „kräftig“: sticht beim Durchwischen raus. Weißer Rand + Leuchten,
   „+“-Knopf vorn (kennt man von TikTok), Schrift mit dunkler Kontur, das
   Schlüsselwort groß, schräg und leuchtend. ── */
.bx-flw.kraeftig .bx-flw-st { gap: calc(var(--u) * 14); padding: calc(var(--u) * 12) calc(var(--u) * 34) calc(var(--u) * 12) calc(var(--u) * 16);
  background: linear-gradient(100deg, rgba(18,10,48,.92), rgba(70,28,140,.9));
  box-shadow: 0 0 0 calc(var(--u) * 4) #fff, 0 0 0 calc(var(--u) * 7) #b07bff, 0 0 calc(var(--u) * 34) rgba(160,110,255,.9); }
.bx-flw-plus { flex: none; position: relative; width: calc(var(--u) * 58); height: calc(var(--u) * 58); border-radius: 50%;
  background: #fe2c55; box-shadow: 0 0 0 calc(var(--u) * 3.5) #fff, 0 0 calc(var(--u) * 16) rgba(254,44,85,.8); }
/* Kreuz aus zwei Balken statt Schrift-„+“: sitzt exakt mittig und ist kräftig (TikTok-Folgen-Knopf). */
.bx-flw-plus::before, .bx-flw-plus::after { content: ''; position: absolute; left: 50%; top: 50%; width: calc(var(--u) * 30); height: calc(var(--u) * 8);
  border-radius: calc(var(--u) * 4); background: #fff; transform: translate(-50%, -50%); }
.bx-flw-plus::after { transform: translate(-50%, -50%) rotate(90deg); }
.bx-flw.kraeftig .bx-flw-t { font-size: calc(var(--u) * 56 * var(--bx-fs, 1)); padding-top: 0;
  -webkit-text-stroke: calc(var(--u) * 7) #12062b; paint-order: stroke fill; text-shadow: 0 calc(var(--u) * 4) 0 #12062b; }
.bx-flw.kraeftig .bx-flw-t small { -webkit-text-stroke-width: calc(var(--u) * 5); }
.bx-flw.kraeftig .bx-flw-t b { display: inline-block; font-size: 1.5em; vertical-align: -.1em; margin-left: .05em; transform: rotate(-4deg);
  background: none; -webkit-background-clip: border-box; background-clip: border-box; color: var(--fw-cyan);
  text-shadow: 0 calc(var(--u) * 4) 0 #12062b, 0 0 calc(var(--u) * 22) rgba(143,246,255,.9); }
/* followGross: „FOLLOW =“ so groß wie „DEIN“ (Schlüsselwort dafür etwas kleiner). */
.bx-flw.kraeftig.fgross .bx-flw-t small { font-size: 1em; vertical-align: 0; color: #fff; letter-spacing: .03em; margin-right: .22em; -webkit-text-stroke-width: calc(var(--u) * 7); }
.bx-flw.kraeftig.fgross .bx-flw-t b { font-size: 1.3em; }
/* Stupser: kurz größer + wackeln. Eigene scale/rotate-Eigenschaften, damit das
   translate der Einzel-Ansicht (solo) unangetastet bleibt. */
.bx-flw-st.stups { animation: bx-flw-stups 1.2s ease-out; }
@keyframes bx-flw-stups { 0% { scale: 1; rotate: 0deg; } 18% { scale: 1.14; rotate: 0deg; } 30% { scale: 1.08; rotate: 4deg; }
  45% { scale: 1.06; rotate: -3.5deg; } 60% { scale: 1.04; rotate: 2deg; } 75% { scale: 1.02; rotate: -1deg; } 100% { scale: 1; rotate: 0deg; } }
@keyframes bx-flw-glanz { 0%, 70% { transform: translateX(-120%) skewX(-20deg); } 100% { transform: translateX(460%) skewX(-20deg); } }
@keyframes bx-flw-puls { 0%, 100% { opacity: .55; } 50% { opacity: 1; } }
@keyframes bx-flw-dreh { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .bx-flw *, .bx-flw *::after { animation: none !important; } }
html.bx-perf .bx-flw *, html.bx-perf .bx-flw *::after { animation: none !important; }
/* Rahmen ausblenden: Text steht ohne Glas auf dem Bild — Kontur für Lesbarkeit. */
html .bx-frameless .bx-flw-st, html .bx-frameless .bx-flw-pl { background: none; box-shadow: none; }
html .bx-frameless .bx-flw-t, html .bx-frameless .bx-flw-wert, html .bx-frameless .bx-flw-name { -webkit-text-stroke: max(1.5px, .08em) #0a0b12; paint-order: stroke fill; }
html .bx-frameless .bx-flw-t b { -webkit-text-stroke: 0; filter: drop-shadow(0 0 .06em #0a0b12) drop-shadow(0 0 .06em #0a0b12); }
`;

const ACHT = '<svg class="bx-flw-acht" viewBox="-60 -30 120 60" aria-hidden="true"><defs><linearGradient id="bx-flw-g" x1="0" x2="1"><stop offset="0" stop-color="#8ff6ff"/><stop offset="1" stop-color="#ff8ce0"/></linearGradient></defs>'
  + '<path stroke="url(#bx-flw-g)" d="M0,0 C-14,-22 -50,-24 -50,0 C-50,24 -14,22 0,0 C14,-22 50,-24 50,0 C50,24 14,22 0,0Z"/>'
  + '<path class="p" stroke="#fff" stroke-opacity=".35" d="M0,0 C-14,-22 -50,-24 -50,0 C-50,24 -14,22 0,0 C14,-22 50,-24 50,0 C50,24 14,22 0,0Z"/></svg>';

function ensureStyle() {
  if (document.getElementById(STYLE_ID)) return;
  const s = document.createElement('style');
  s.id = STYLE_ID;
  s.textContent = CSS;
  document.head.appendChild(s);
}

/** Feste Zahl 0…1 aus einem Text (FNV-1a) — gleiche Eingabe, gleiche Zahl. */
export function hash01(text) {
  let h = 0x811c9dc5;
  for (const ch of String(text)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  // Nachmischen, damit ähnliche Namen nicht ähnliche Zahlen bekommen.
  // `^` liefert eine VORZEICHENBEHAFTETE 32-Bit-Zahl — ohne `>>> 0` würde
  // der Wert negativ und die Zahl fiele unter das Minimum.
  h = (h ^ (h >>> 16)) >>> 0; h = Math.imul(h, 0x45d9f3b) >>> 0; h = (h ^ (h >>> 16)) >>> 0;
  return h / 4294967296;
}

/** Aus den props die wirksamen Einstellungen: Texte und Spanne je Art. */
export function einstellungen(props) {
  const p = props || {};
  const art = ARTEN[p.art] ? p.art : (p.art === 'eigen' ? 'eigen' : 'aura');
  const vor = ARTEN[art] || { sticker: 'Dein Alter', anzeige: '{wert} Jahre', min: 1, max: 99 };
  const text = (v, std) => (typeof v === 'string' && v.trim() ? v.trim() : std);
  let min = Math.round(Number(p.wertMin));
  let max = Math.round(Number(p.wertMax));
  // Beide 0 / leer / verdreht = die Standard-Spanne der Art.
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) { min = vor.min; max = vor.max; }
  return {
    art,
    sticker: art === 'eigen' ? text(p.stickerText, vor.sticker) : vor.sticker,
    anzeige: art === 'eigen' ? text(p.anzeigeText, vor.anzeige) : vor.anzeige,
    min, max,
  };
}

/** Der Wert eines Followers — fest je Art + Person. */
export function wertFuer(id, opt) {
  const span = opt.max - opt.min + 1;
  return opt.min + Math.min(span - 1, Math.floor(hash01(`${opt.art}|${String(id).toLowerCase()}`) * span));
}

/** Ein Follow-Ereignis in { id, name, bild } — oder null, wenn es keins ist. */
export function follower(e, plattform) {
  if (!e || typeof e !== 'object' || e.type !== 'follow' || e.sticky) return null;
  if (plattform && plattform !== 'alle' && e.plattform && e.plattform !== plattform) return null;
  const u = e.user && typeof e.user === 'object' ? e.user : {};
  const roh = [u.nickname, u.uniqueId, u.userId, u.id].find((x) => typeof x === 'string' && x.trim());
  const name = roh ? roh.trim().slice(0, 40) : 'Neuer Follower';
  const id = [u.id, u.userId, u.uniqueId, u.nickname].find((x) => typeof x === 'string' && x.trim()) || name;
  const bild = typeof u.profilePic === 'string' && /^https?:\/\//.test(u.profilePic) ? u.profilePic : '';
  return { id, name, bild };
}

const DEMO = [
  { id: 'demo-romy', name: 'Romy', bild: '' },
  { id: 'demo-kalle', name: 'KalleDerKnaller', bild: '' },
  { id: 'demo-mia', name: 'mia.zockt', bild: '' },
];

export default class FollowWert {
  constructor(root, props, ctx) {
    ensureStyle();
    const p = props || {};
    this.opt = einstellungen(p);
    this.plattform = typeof p.plattform === 'string' ? p.plattform : 'alle';
    this.dauer = Math.max(1500, Math.min(20000, Number(p.dauerMs) || 4500));
    this.teile = ['beides', 'sticker', 'anzeige'].includes(p.teile) ? p.teile : 'beides';
    this.stil = p.stil === 'kraeftig' ? 'kraeftig' : 'glas';
    this.zeichen = p.zeichen !== false;
    this.schlange = [];
    this.aktuell = null;
    this.timers = new Set();
    this.raf = 0;
    this.zerstoert = false;

    this.el = document.createElement('div');
    const bund = this.teile === 'anzeige' && ['links', 'rechts'].includes(p.ausrichtung) ? ` ${p.ausrichtung}` : '';
    this.el.className = (this.teile === 'beides' ? 'bx-flw' : `bx-flw solo${bund}`) + (this.stil === 'kraeftig' ? ' kraeftig' : '')
      + (this.stil === 'kraeftig' && p.followGross === true ? ' fgross' : '');
    // Standardschrift Luckiest Guy — eine im Editor gewählte Schrift gewinnt.
    if (!p.fontFamily) this.el.style.setProperty('--bx-font-display', "'Luckiest Guy', 'Lilita One', cursive");
    this.innen = document.createElement('div');
    this.innen.className = 'bx-flw-in';
    this.el.appendChild(this.innen);
    if (this.teile !== 'anzeige') this.innen.appendChild(this.stickerEl = this.baueSticker());
    root.appendChild(this.el);
    if (this.teile !== 'beides') {
      // Einzeln: Teil an die Box anpassen — jetzt, bei jeder Größenänderung und
      // sobald die Schrift da ist (vorher ist der Sticker-Text schmaler).
      this.passeAn();
      if (typeof ResizeObserver === 'function') {
        this.ro = new ResizeObserver(() => this.passeAn());
        this.ro.observe(this.el);
      }
      document.fonts?.ready?.then(() => this.passeAn()).catch(() => {});
    }
    const stups = Math.round(Number(p.stupsSek));
    if (this.stickerEl && stups > 0) {
      // Sekunden 5…300; die Klasse kurz entfernen + neu setzen startet die Animation neu.
      this.stupsTimer = setInterval(() => {
        if (this.zerstoert || !this.stickerEl) return;
        this.stickerEl.classList.remove('stups');
        void this.stickerEl.offsetWidth;
        this.stickerEl.classList.add('stups');
      }, Math.max(5, Math.min(300, stups)) * 1000);
    }

    if (ctx && ctx.preview && this.teile !== 'sticker') {
      // Editor: Pille stehen lassen, damit man sieht, wo sie erscheint.
      this.demoNr = 0;
      this.zeige(DEMO[0], true);
      this.demoTimer = setInterval(() => {
        if (this.zerstoert || this.schlange.length) return;
        this.demoNr = (this.demoNr + 1) % DEMO.length;
        this.zeige(DEMO[this.demoNr], true);
      }, 3500);
    }
  }

  /** Einzeln: --u so setzen, dass der Teil seine Box füllt (Rand 4 %).
   *  Pille: feste Bezugsgröße 420 × 80 (= langer Name wie „KalleDerKnaller“
   *  + 4-stelliger Wert), damit sie nicht je Name springt und lange Namen
   *  trotzdem in die Box passen. */
  passeAn() {
    if (this.zerstoert || this.teile === 'beides') return;
    const bw = this.el.clientWidth, bh = this.el.clientHeight;
    if (!(bw > 0 && bh > 0)) return;
    let w = 420, h = 80;
    if (this.teile === 'sticker' && this.stickerEl) {
      this.innen.style.setProperty('--u', '1px');
      w = this.stickerEl.offsetWidth; h = this.stickerEl.offsetHeight;
      if (!(w > 0 && h > 0)) return;
    }
    // „Kräftig“ hat Leuchtrand + Schein außerhalb der Pille (box-shadow zählt nicht
    // zur Eigengröße) → mehr Rand lassen, sonst schneidet die Box ihn ab.
    const rand = this.stil === 'kraeftig' && this.teile === 'sticker' ? 0.84 : 0.96;
    this.innen.style.setProperty('--u', `${(Math.min(bw / w, bh / h) * rand).toFixed(4)}px`);
  }

  baueSticker() {
    const st = document.createElement('div');
    st.className = 'bx-flw-st';
    // Standard (Glas + ∞) ergibt exakt das bisherige Markup.
    st.innerHTML = (this.stil === 'kraeftig' ? '<i class="bx-flw-plus"></i>' : '') + (this.zeichen ? ACHT : '');
    const t = document.createElement('div');
    t.className = 'bx-flw-t';
    const klein = document.createElement('small');
    klein.textContent = 'Follow =';
    t.appendChild(klein);
    // „Dein"/„Deine" weiß, der Rest im Verlauf.
    const m = /^(deine?|your)\s+(.+)$/i.exec(this.opt.sticker);
    if (m) {
      t.appendChild(document.createTextNode(`${m[1]} `));
      const b = document.createElement('b');
      b.textContent = m[2];
      t.appendChild(b);
    } else {
      const b = document.createElement('b');
      b.textContent = this.opt.sticker;
      t.appendChild(b);
    }
    st.appendChild(t);
    return st;
  }

  /** Eine Pille zeigen. Wirft etwas, fällt die Sperre und der Nächste ist dran. */
  zeige(f, stehen = false) {
    if (this.zerstoert) return;
    try {
      this.bauePille(f, stehen);
    } catch {
      this.aktuell = null;
      this.pille?.remove();
      this.pille = null;
      this.weiter();
    }
  }

  bauePille(f, stehen) {
    this.aktuell = f;
    this.pille?.remove();
    if (this.raf) cancelAnimationFrame(this.raf);
    const pl = document.createElement('div');
    pl.className = 'bx-flw-pl';
    pl.innerHTML = '<div class="bx-flw-av"><i class="bx-flw-ring"></i><div class="bx-flw-bild"></div></div>'
      + '<div class="bx-flw-txt"><div class="bx-flw-name"></div><div class="bx-flw-wert"></div></div>';
    pl.querySelector('.bx-flw-name').textContent = f.name;
    this.setzeBild(pl.querySelector('.bx-flw-bild'), f);
    const wertEl = pl.querySelector('.bx-flw-wert');
    const ziel = wertFuer(f.id, this.opt);
    const zeichne = (n) => this.setzeWert(wertEl, n);
    zeichne(this.opt.min);
    this.innen.appendChild(pl);
    this.pille = pl;
    void pl.offsetWidth;
    pl.classList.add('da');
    this.zaehle(zeichne, this.opt.min, ziel);
    if (stehen) { this.aktuell = null; return; }
    // Bei einer Follow-Welle kürzer, sonst hinkt die Anzeige minutenlang hinterher.
    const dauer = this.schlange.length > 2 ? Math.min(this.dauer, 2200) : this.dauer;
    this.spaeter(dauer, () => {
      pl.classList.remove('da');
      pl.classList.add('weg');
      this.spaeter(420, () => {
        pl.remove();
        if (this.pille === pl) this.pille = null;
        this.aktuell = null;
        this.weiter();
      });
    });
  }

  setzeWert(el, n) {
    const zahl = Math.round(n).toLocaleString('de-DE');
    const [vor, nach] = this.opt.anzeige.split('{wert}');
    el.textContent = '';
    if (vor) el.appendChild(document.createTextNode(vor));
    const b = document.createElement('b');
    b.textContent = zahl;
    el.appendChild(b);
    if (nach !== undefined && nach) el.appendChild(document.createTextNode(nach));
  }

  /** Zahl hochzählen. Ein Wurf im Frame darf nichts blockieren (AGENTS: Sperre). */
  zaehle(zeichne, von, bis) {
    const t0 = performance.now();
    const schritt = (t) => {
      this.raf = 0;
      if (this.zerstoert) return;
      try {
        const x = Math.min(1, (t - t0) / ZAEHL_MS);
        zeichne(von + (bis - von) * (1 - Math.pow(1 - x, 3)));
        if (x < 1) this.raf = requestAnimationFrame(schritt);
      } catch { zeichne(bis); }
    };
    this.raf = requestAnimationFrame(schritt);
  }

  /** Profilbild oder — ohne Bild / wenn es nicht lädt — der Anfangsbuchstabe. */
  setzeBild(box, f) {
    const buchstabe = () => {
      box.textContent = '';
      const b = document.createElement('b');
      b.textContent = (Array.from(f.name)[0] || '?').toUpperCase();
      box.appendChild(b);
    };
    if (!f.bild) { buchstabe(); return; }
    const img = document.createElement('img');
    img.alt = '';
    img.referrerPolicy = 'no-referrer';
    img.addEventListener('error', buchstabe);
    img.src = f.bild;
    box.appendChild(img);
  }

  weiter() {
    if (this.zerstoert || this.aktuell) return;
    const n = this.schlange.shift();
    if (n) this.zeige(n);
  }

  onEvent(e) {
    if (this.zerstoert || this.teile === 'sticker') return;
    const f = follower(e, this.plattform);
    if (!f) return;
    if (this.demoTimer) {
      clearInterval(this.demoTimer);
      this.demoTimer = null;
      this.pille?.remove();
      this.pille = null;
    }
    if ((this.aktuell && this.aktuell.id === f.id) || this.schlange.some((x) => x.id === f.id)) return;
    if (this.schlange.length >= MAX_SCHLANGE) return;
    this.schlange.push(f);
    this.weiter();
  }

  spaeter(ms, fn) {
    const id = setTimeout(() => {
      this.timers.delete(id);
      if (this.zerstoert) return;
      try { fn(); } catch { this.aktuell = null; this.weiter(); }
    }, ms);
    this.timers.add(id);
  }

  destroy() {
    this.zerstoert = true;
    this.ro?.disconnect();
    if (this.demoTimer) clearInterval(this.demoTimer);
    this.demoTimer = null;
    if (this.stupsTimer) clearInterval(this.stupsTimer);
    this.stupsTimer = null;
    if (this.raf) cancelAnimationFrame(this.raf);
    for (const id of this.timers) clearTimeout(id);
    this.timers.clear();
    this.schlange = [];
    this.el.remove();
  }
}
