// thema-infinite.js — umschaltbares Design-Thema „Fortnite Infinite" für die
// Twitch-Widgets (Chat, Ziel-Leiste, Bestenliste, Zähler, Infoleiste, Neu-in-
// der-Crew, Follow-Banner, Ereignis-Alarme). KEIN eigenes Widget, nur der
// gemeinsame Baukasten.
//
// Umgeschaltet wird AUSSCHLIESSLICH über die Seiten-URL der Browser-Quelle:
//   …/overlay?token=…&profile=…&thema=infinite
// Ohne den Parameter liefert istInfinite() false, kein Stil wird eingehängt,
// und jedes Widget baut exakt dasselbe DOM wie vorher. Darum steht hier auch
// nichts, was beim bloßen Importieren etwas am Dokument verändert.
//
// Optik nach dem freigegebenen Entwurf (entwurf-referenz.html): Glas-Panels mit
// umlaufender Lichtkante (conic-gradient über @property), HUD-Eckwinkel in
// Cyan, Glanz-Sweep, Tags mit blinkendem Punkt, ∞-Splitter-Kristall.
// Farben: Leere #05041a, Tiefe #110c33, Violett #8b5cff, Magenta #ff4fd8,
// Portal #4fe6ff, Schnee #f2f0ff, Nebel #aaa4dc.
// Schriften: Lilita One (Anzeige) + Saira Semi Condensed als Ersatz für
// Chakra Petch — beide liegen schon in widget-base.css. Nichts von außen laden:
// die Overlays laufen offline in OBS.

export const THEMA_INFINITE = 'infinite';

/** Thema aus einer Query (`?a=1&thema=infinite`). Unbekanntes → ''. */
export function themaAusQuery(query) {
  try {
    const wert = new URLSearchParams(String(query || '')).get('thema');
    return wert && wert.trim().toLowerCase() === THEMA_INFINITE ? THEMA_INFINITE : '';
  } catch {
    return '';
  }
}

/**
 * Läuft die Seite im Infinite-Thema? Quelle ist die Seiten-URL; die Runtime
 * reicht sie nicht weiter, jedes Widget liest dieselbe Seite. Beim ersten
 * Treffer wird `data-thema` an <html> gesetzt (nur zum Nachsehen im DOM und
 * für künftige CSS-Regeln) — ohne Thema bleibt <html> unberührt.
 */
export function istInfinite() {
  const g = globalThis;
  let an = false;
  try {
    an = themaAusQuery(g.location && g.location.search) === THEMA_INFINITE;
    if (!an && g.document && g.document.documentElement && g.document.documentElement.dataset) {
      an = g.document.documentElement.dataset.thema === THEMA_INFINITE;
    }
    if (an && g.document && g.document.documentElement && g.document.documentElement.dataset
      && g.document.documentElement.dataset.thema !== THEMA_INFINITE) {
      g.document.documentElement.dataset.thema = THEMA_INFINITE;
    }
  } catch {
    an = false;
  }
  return an;
}

/** Eigene Schriften des Themas — nur, solange der Nutzer keine eigene gewählt hat. */
export function setzeInfiniteSchriften(el, props) {
  if (!el || (props && props.fontFamily)) return;
  el.style.setProperty('--bx-font-display', "'Lilita One', 'Arial Black'");
  el.style.setProperty('--bx-font-body', "'Saira Semi Condensed', 'Arial Narrow'");
}

/** Schriften für Canvas-Text anstoßen (die @font-face stehen in widget-base.css). */
export function ladeInfiniteSchriften() {
  try {
    const f = globalThis.document && globalThis.document.fonts;
    if (!f || typeof f.load !== 'function') return Promise.resolve();
    return Promise.all([f.load("400 100px 'Lilita One'"), f.load("600 100px 'Saira Semi Condensed'")]).catch(() => {});
  } catch {
    return Promise.resolve();
  }
}

/** Namensfarben im Thema (hell genug auf Nachtblau). */
const FARBEN = ['#ff4fd8', '#4fe6ff', '#b79cff', '#8bf3ff', '#ff8ae6', '#a98bff', '#6ff0ff', '#ffa6f0', '#c6b5ff', '#5fd8ff'];
export function infiniteFarbe(name) {
  const s = String(name || '');
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return FARBEN[Math.abs(h) % FARBEN.length];
}

// Verläufe in Inline-SVGs brauchen eindeutige IDs: Liegt dieselbe ID in einer
// ausgeblendeten Ebene, zeichnet Chrome den Verlauf sonst evtl. gar nicht.
let svgNr = 0;

/** ∞-Splitter-Kristall (Symbol `kristall` aus dem Entwurf). */
export function kristallSvg(klasse = '') {
  const id = `ifx-gk${++svgNr}`;
  return `<svg class="ifx-kristall${klasse ? ` ${klasse}` : ''}" viewBox="0 0 100 130" aria-hidden="true">`
    + `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eafcff"/><stop offset=".4" stop-color="#4fe6ff"/><stop offset=".8" stop-color="#8b5cff"/><stop offset="1" stop-color="#ff4fd8"/></linearGradient></defs>`
    + `<path d="M50 2 L88 40 L70 126 L30 126 L12 40 Z" fill="url(#${id})"/>`
    + '<path d="M50 2 L50 126 M12 40 L88 40 M50 2 L30 126 M50 2 L70 126 M12 40 L50 70 L88 40" stroke="#ffffffaa" stroke-width="1.5" fill="none"/>'
    + '<path d="M50 2 L88 40 L50 70 Z" fill="#ffffff40"/>'
    + '<path d="M50 78 c7 -11 22 -11 22 0 s-15 11 -22 0 s-22 -11 -22 0 s15 11 22 0" stroke="#05041a" stroke-width="4" fill="none"/></svg>';
}

/** Tech-Kapsel (ersetzt die Kiste): Glas-Hülle, leuchtende Naht, Fenster mit ∞. */
export function kapselSvg(klasse = '') {
  const a = `ifx-gc${++svgNr}`, b = `ifx-gc${++svgNr}`;
  return `<svg class="ifx-kapsel${klasse ? ` ${klasse}` : ''}" viewBox="0 0 120 96" aria-hidden="true">`
    + `<defs><linearGradient id="${a}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2a8c"/><stop offset=".48" stop-color="#1a1250"/><stop offset=".52" stop-color="#120c38"/><stop offset="1" stop-color="#07061d"/></linearGradient>`
    + `<linearGradient id="${b}" x1="0" x2="1"><stop offset="0" stop-color="#4fe6ff"/><stop offset=".5" stop-color="#8b5cff"/><stop offset="1" stop-color="#ff4fd8"/></linearGradient></defs>`
    + `<rect x="6" y="16" width="108" height="70" rx="24" fill="url(#${a})" stroke="url(#${b})" stroke-width="3.5"/>`
    + '<path d="M18 26 Q60 14 102 26" stroke="#ffffff55" stroke-width="3" fill="none" stroke-linecap="round"/>'
    + '<rect x="6" y="47" width="108" height="5" fill="#4fe6ff" opacity=".9"/>'
    + '<rect x="40" y="34" width="40" height="32" rx="9" fill="#05041a" stroke="#4fe6ff" stroke-width="2.4"/>'
    + '<path d="M60 50 c4 -6 12 -6 12 0 s-8 6 -12 0 s-12 -6 -12 0 s8 6 12 0" stroke="#4fe6ff" stroke-width="2.6" fill="none"/>'
    + '<circle cx="20" cy="50" r="3.2" fill="#ff4fd8"/><circle cx="100" cy="50" r="3.2" fill="#ff4fd8"/></svg>';
}

/** Kristall als CSS-Hintergrund (für ::before-Symbole ohne zusätzliches DOM). */
export const KRISTALL_URL = "url(\"data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 130'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%23eafcff'/%3E%3Cstop offset='.4' stop-color='%234fe6ff'/%3E%3Cstop offset='.8' stop-color='%238b5cff'/%3E%3Cstop offset='1' stop-color='%23ff4fd8'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath d='M50 2 L88 40 L70 126 L30 126 L12 40 Z' fill='url(%23g)'/%3E%3Cpath d='M50 2 L88 40 L50 70 Z' fill='%23ffffff55'/%3E%3Cpath d='M12 40 L50 70 L88 40 M50 70 L50 126 M50 2 L50 70' stroke='%23ffffffaa' stroke-width='3' fill='none'/%3E%3C/svg%3E\")";

/** Kleine Symbole (24er-Raster) — Farbe über currentColor. */
export const IFX_SYMBOL = {
  herz: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z" fill="currentColor"/></svg>',
  stern: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 7 7 .6-5.3 4.6L18.3 22 12 18l-6.3 4 1.6-7.8L2 9.6 9 9z" fill="currentColor"/></svg>',
  blitz: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="currentColor"/></svg>',
  // Krone (Victory Royale): goldene Krone mit Steinen — eigene Farben, auch klein sofort als Krone erkennbar
  krone: '<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="ifx-krone-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#ffcf3f"/><stop offset="1" stop-color="#e08a00"/></linearGradient></defs>'
    + '<path d="M8 46 4 18l14 12 14-20 14 20 14-12-4 28z" fill="url(#ifx-krone-g)" stroke="#7a4300" stroke-width="2.5" stroke-linejoin="round"/>'
    + '<rect x="7" y="46" width="50" height="10" rx="3" fill="url(#ifx-krone-g)" stroke="#7a4300" stroke-width="2.5"/>'
    + '<circle cx="4" cy="16" r="4" fill="#ffe27a" stroke="#7a4300" stroke-width="2"/><circle cx="32" cy="8" r="4.5" fill="#ffe27a" stroke="#7a4300" stroke-width="2"/><circle cx="60" cy="16" r="4" fill="#ffe27a" stroke="#7a4300" stroke-width="2"/>'
    + '<circle cx="32" cy="51" r="3.2" fill="#ff4fd8"/><circle cx="19" cy="51" r="2.4" fill="#4fe6ff"/><circle cx="45" cy="51" r="2.4" fill="#4fe6ff"/><circle cx="32" cy="34" r="4" fill="#4fe6ff" stroke="#7a4300" stroke-width="1.5"/></svg>',
  fadenkreuz: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="7.5"/><path d="M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5"/></g><circle cx="12" cy="12" r="2" fill="currentColor"/></svg>',
  portal: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12c2-3.2 7-3.2 7 0s-5 3.2-7 0-7-3.2-7 0 5 3.2 7 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  geschenk: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h18v4H3zM5 13h14v8H5z" fill="currentColor"/><path d="M12 9v12M12 9c-2-4-6-4-6-1.5S10 9 12 9c2 0 6 0 6-1.5S14 5 12 9" stroke="#05041a" stroke-width="1.4" fill="none"/></svg>',
};

/** ∞-Emblem (Lemniskate) als kleines Inline-SVG für Leisten. */
export function achtSvg(klasse = '') {
  const id = `ifx-ga${++svgNr}`;
  const pfad = 'M0 0 C 14 -18 44 -18 44 0 S 14 18 0 0 S -44 -18 -44 0 S -14 18 0 0';
  return `<svg class="ifx-acht${klasse ? ` ${klasse}` : ''}" viewBox="-52 -24 104 48" aria-hidden="true">`
    + `<defs><linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="#4fe6ff"/><stop offset=".5" stop-color="#8b5cff"/><stop offset="1" stop-color="#ff4fd8"/></linearGradient></defs>`
    + `<path d="${pfad}" fill="none" stroke="url(#${id})" stroke-width="9" opacity=".35"/>`
    + `<path d="${pfad}" fill="none" stroke="url(#${id})" stroke-width="4" stroke-linecap="round"/>`
    + `<path class="ifx-komet" d="${pfad}" pathLength="1000" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>`
    + '<circle r="5" fill="#fff" opacity=".85"/></svg>';
}

// Gemeinsame Bausteine: Panel, Lichtkante, HUD-Ecken, Glanz, Tag, Kristall.
// Alles hängt an Klassen mit „ifx-" — ohne Thema vergibt sie niemand.
const STYLE_ID = 'bx-ifx-basis';
const CSS = `
@property --ifx-a { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
.ifx { --leere: #05041a; --tiefe: #110c33; --violett: #8b5cff; --magenta: #ff4fd8; --portal: #4fe6ff; --schnee: #f2f0ff; --nebel: #aaa4dc; }

/* Glas-Panel: Lichtkante läuft ringsum (::before), HUD-Eckwinkel (::after).
   Die Ecken stehen um --ifx-aus nach außen — jedes Widget rückt sein Panel
   mindestens so weit ein, damit nichts aus der Box ragt. */
.ifx-pn { position: absolute; box-sizing: border-box; border-radius: var(--ifx-r, 6px);
  background: linear-gradient(160deg, rgba(30,22,80,.8), rgba(10,8,38,.9));
  -webkit-backdrop-filter: blur(16px) saturate(150%); backdrop-filter: blur(16px) saturate(150%);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.14), inset 0 0 2.2em -1em rgba(139,92,255,.45); }
.ifx-pn::before { content: ''; position: absolute; inset: 0; border-radius: inherit; padding: var(--ifx-kante, 2px); pointer-events: none; z-index: 2;
  background: conic-gradient(from var(--ifx-a), rgba(139,92,255,.34) 0deg, rgba(139,92,255,.34) 200deg, #4fe6ff 250deg, #ffffff 262deg, #ff4fd8 278deg, rgba(139,92,255,.34) 330deg);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  animation: ifx-kreisen 5s linear infinite; animation-delay: var(--ifx-k, 0s); }
.ifx-pn::after { content: ''; position: absolute; inset: calc(var(--ifx-aus, 5px) * -1); pointer-events: none; z-index: 2;
  --l: var(--ifx-l, 18px); --s: var(--ifx-s, 2.5px); --f: #4fe6ff;
  background:
    linear-gradient(var(--f) 0 0) 0 0 / var(--l) var(--s), linear-gradient(var(--f) 0 0) 0 0 / var(--s) var(--l),
    linear-gradient(var(--f) 0 0) 100% 0 / var(--l) var(--s), linear-gradient(var(--f) 0 0) 100% 0 / var(--s) var(--l),
    linear-gradient(var(--f) 0 0) 0 100% / var(--l) var(--s), linear-gradient(var(--f) 0 0) 0 100% / var(--s) var(--l),
    linear-gradient(var(--f) 0 0) 100% 100% / var(--l) var(--s), linear-gradient(var(--f) 0 0) 100% 100% / var(--s) var(--l);
  background-repeat: no-repeat; filter: drop-shadow(0 0 3px #4fe6ff); opacity: .9; }
.ifx-glanz { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; pointer-events: none; z-index: 1; }
.ifx-glanz::before { content: ''; position: absolute; inset: -50%;
  background: linear-gradient(115deg, transparent 44%, rgba(255,255,255,.11) 50%, transparent 56%);
  animation: ifx-glanz 7s ease-in-out infinite; animation-delay: var(--ifx-k, 0s); }

/* Tag mit blinkendem Punkt (Schriftgröße setzt das Widget). */
.ifx-tag { position: absolute; z-index: 4; display: flex; align-items: center; gap: .55em; white-space: nowrap; box-sizing: border-box;
  font-family: var(--bx-font-body); font-weight: 700; letter-spacing: .12em; line-height: 1; text-transform: uppercase;
  padding: .55em 1.05em; color: #4fe6ff; background: rgba(7,6,29,.94);
  box-shadow: inset 0 0 0 1px rgba(79,230,255,.45);
  clip-path: polygon(.5em 0, 100% 0, calc(100% - .5em) 100%, 0 100%); text-shadow: 0 0 .65em #4fe6ff; }
.ifx-tag i { flex: none; width: .55em; height: .55em; border-radius: 50%; background: #ff4fd8; box-shadow: 0 0 .6em #ff4fd8; animation: ifx-blink 1.4s infinite; }

/* Kristall, Kapsel, ∞ */
.ifx-kristall, .ifx-kapsel, .ifx-acht { display: block; overflow: visible; }
.ifx-kristall { filter: drop-shadow(0 0 .3em rgba(79,230,255,.85)); }
.ifx-kapsel { filter: drop-shadow(0 0 .3em rgba(139,92,255,.8)); }
.ifx-dreh { animation: ifx-drehen 6s linear infinite; }
.ifx-acht .ifx-komet { stroke-dasharray: 70 930; animation: ifx-komet 2.6s linear infinite; filter: drop-shadow(0 0 3px #fff) drop-shadow(0 0 6px #4fe6ff); }

@keyframes ifx-kreisen { to { --ifx-a: 360deg; } }
@keyframes ifx-glanz { 0%, 60% { transform: translateX(-60%); } 100% { transform: translateX(60%); } }
@keyframes ifx-blink { 50% { opacity: .25; } }
@keyframes ifx-drehen { from { transform: rotateY(0deg); } to { transform: rotateY(360deg); } }
@keyframes ifx-schweben { from { translate: 0 -4%; } to { translate: 0 4%; } }
@keyframes ifx-komet { from { stroke-dashoffset: 1000; } to { stroke-dashoffset: 0; } }
@keyframes ifx-puls { 50% { transform: scale(1.18); opacity: .6; } }
@keyframes ifx-funkel { 0%, 100% { transform: scale(0) rotate(0deg); } 50% { transform: scale(1) rotate(90deg); } }

html .bx-frameless .ifx-pn { background: none; box-shadow: none; -webkit-backdrop-filter: none; backdrop-filter: none; }
@media (prefers-reduced-motion: reduce) {
  .ifx *, .ifx *::before, .ifx *::after, .ifx::before, .ifx::after { animation: none !important; } }
html.bx-perf .ifx *, html.bx-perf .ifx *::before, html.bx-perf .ifx *::after { animation: none !important; }
`;

/** Gemeinsame Thema-Regeln einhängen (einmal je Dokument). Nur im Thema aufrufen. */
export function ensureInfiniteBasis() {
  const d = globalThis.document;
  if (!d || d.getElementById(STYLE_ID)) return;
  const s = d.createElement('style');
  s.id = STYLE_ID;
  s.textContent = CSS;
  d.head.appendChild(s);
}

/** Widget-eigene Thema-Regeln einhängen (einmal je Dokument, nach der Basis). */
export function ensureInfiniteStil(id, css) {
  ensureInfiniteBasis();
  const d = globalThis.document;
  if (!d || d.getElementById(id)) return;
  const s = d.createElement('style');
  s.id = id;
  s.textContent = css;
  d.head.appendChild(s);
}

/** Zufällige Startverzögerung für die Lichtkante (die Panels laufen nicht im Gleichschritt). */
export function kantenVersatz() {
  return `${-(Math.random() * 5).toFixed(2)}s`;
}
