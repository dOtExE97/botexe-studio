// crew-eidechsen.js — Crew-Eidechsen: jede/r Twitch-Zuschauer/in bekommt eine
// eigene Piraten-Eidechse, die in der Pause über das Deck (= die Widget-Box)
// läuft. Chat erscheint als Sprechblase über dem Kopf, reine Emotes lassen sie
// hüpfen. Optik nach dem abgenommenen Prototyp
// (docs/superpowers/specs/2026-11-22-crew-eidechsen-assets/).
//
// Daten kommen vom CrewService (apps/desktop/src/main/services/crew/crew-service.ts):
//   onGameState({ gameKind:'crew', state:{ aktiv, figuren:[{id,name,level,titel,farbe,hut}], boss, kampf } })
//   onGameEvent({ gameKind:'crew', event, payload })
//     'sag'     { id, text, art?, sticker?:[{bild,index}], an? }
//     'emote'   { id, bilder:[url], zeichen:[emoji] }
//     'xp'      { id, plus, xp (im Level), xpBisNaechstes }
//     'levelup' { id, level, titel, perkAngebot?, neueSachen }
//     'weg'     { id }
//   Kampf/Boss ('herausforderung','kampf','kampf-ende','boss') zeigt Task 8 —
//   bis dahin werden sie still übergangen.
//
// Aufbau: CrewWidget (Box, Platz, Laufschleife) + Figur (eine Eidechse samt
// Blasen). Kampf-Animationen hängen sich später als weitere Figur-Methoden an.
//
// props: { groesse } — Wunschgröße einer Eidechse in px (100–220).
import { textMitStickern } from './sticker-text.js';

const GAME_KIND = 'crew';
const STYLE_ID = 'bx-crew-style';

// Kampf-Takt — spiegeln SCHRITT_MS / NACHLAUF_MS in crew-service.ts. Der Service
// rechnet damit das Kampf-Ende aus; das Widget muss im selben Takt abspielen
// (Task 8). Ändert sich dort etwas, muss es hier mit.
export const SCHRITT_MS = 1100;
export const NACHLAUF_MS = 3000;

// Darstellung (keine Spiel-Balance): Blasentext-Kürzung wie im Service
// (REGELN.chat.textMax), falls ein Ereignis ungekürzt ankommt.
const TEXT_MAX = 120;
/** Kleinste Figurgröße, bevor Figuren unter Deck gehen. */
const MIN_GROESSE = 100;
/** Platz je Figur auf dem Deck, relativ zur Figurgröße. */
const ABSTAND = 1.05;
/** Abstand der Blasen zum Box-Rand in px. */
const RAND = 4;
/** Takt der Laufschleife. */
const TAKT_MS = 250;
/** Senkrechter/waagerechter Abstand zwischen Blasen in px. */
const BLASEN_LUECKE = 6;
/** Tipp-Pünktchen, bevor der Text erscheint. */
const TIPPEN_MS = 420;

// Paletten: hell, mittel, dunkel/Kontur, Bauch.
const PALETTE = {
  gruen: ['#7bd389', '#4fae63', '#2f7a43', '#d9f7c9'],
  blau: ['#7cc7ff', '#4a98dd', '#2b5f9e', '#d8efff'],
  gold: ['#ffd166', '#f0a92e', '#a8681a', '#fff1c7'],
  rosa: ['#ffa6c9', '#ec6f9f', '#a83c69', '#ffe1ee'],
  lila: ['#cdb4ff', '#9d7bea', '#5f3dc4', '#efe7ff'],
};

const HUT = {
  dreispitz: '<path d="M50 60 Q60 30 92 26 Q118 6 144 26 Q176 30 184 60 Q160 46 118 48 Q76 46 50 60Z" fill="#2b2d42" stroke="#111" stroke-width="3" stroke-linejoin="round"/><path d="M56 56 Q80 40 118 42 Q156 40 178 56" fill="none" stroke="#ffd166" stroke-width="4" stroke-linecap="round"/><circle cx="118" cy="30" r="7" fill="#fff"/><circle cx="115.5" cy="29" r="1.6" fill="#2b2d42"/><circle cx="120.5" cy="29" r="1.6" fill="#2b2d42"/>',
  kopftuch: '<path d="M60 70 Q66 34 116 34 Q160 34 166 70 Q116 52 60 70Z" fill="#ef476f" stroke="#9d1c3c" stroke-width="3"/><circle cx="84" cy="52" r="3" fill="#fff"/><circle cx="104" cy="44" r="3" fill="#fff"/><circle cx="130" cy="44" r="3" fill="#fff"/><path d="M62 68 q-14 4 -18 16 q12 -2 20 -8" fill="#ef476f" stroke="#9d1c3c" stroke-width="3"/>',
  krone: '<path d="M84 46 L90 18 L104 34 L118 12 L132 34 L146 18 L150 46Z" fill="#ffd166" stroke="#a8681a" stroke-width="3" stroke-linejoin="round"/><circle cx="118" cy="36" r="4" fill="#ef476f"/><circle cx="98" cy="40" r="3" fill="#06d6a0"/><circle cx="138" cy="40" r="3" fill="#118ab2"/>',
  augenklappe: '<path d="M60 62 L166 74" stroke="#222" stroke-width="3"/><ellipse cx="140" cy="86" rx="18" ry="17" fill="#222"/>',
  keiner: '',
};

const CSS = `
.crew { position:absolute; inset:0; pointer-events:none; color:#fff;
  font-family: var(--bx-font-display, 'Baloo 2', 'Lilita One', system-ui, sans-serif); font-weight:800;
  transition: opacity .8s ease; }
.crew.crew-aus { opacity:0; }
.crew-fig { position:absolute; left:0; bottom:0; width:calc(var(--g) * 1px); height:calc(var(--g) * 1px);
  transition: opacity .6s ease; will-change: transform; }
.crew-fig.crew-neu { animation: crew-neu .55s cubic-bezier(.2,1.6,.4,1) backwards; }
@keyframes crew-neu { from { scale:.2; opacity:0; } to { scale:1; opacity:1; } }
.crew-fig.crew-unterdeck, .crew-fig.crew-geht-weg { opacity:0; }
.crew-dreh { width:100%; height:100%; transition: transform .25s; }
.crew-huelle { width:100%; height:100%; }
.crew-fig svg { display:block; width:100%; height:100%; overflow:visible; }
.crew-fig .schwanz { transform-box:view-box; transform-origin:62px 150px; animation: crew-wedeln 1.8s ease-in-out infinite; }
@keyframes crew-wedeln { 50% { transform: rotate(-9deg); } }
.crew-fig .augen { transform-box:view-box; transform-origin:120px 86px; animation: crew-blinzeln 4.3s infinite; }
@keyframes crew-blinzeln { 0%,93%,100% { transform: scaleY(1); } 95% { transform: scaleY(.1); } }
.crew-fig .xaugen { display:none; }
.crew-fig .zunge { opacity:0; stroke-dasharray:120; stroke-dashoffset:120; }
.crew-geht .crew-huelle { animation: crew-hopsen .34s ease-in-out infinite alternate; }
@keyframes crew-hopsen { from { transform: translateY(0) rotate(-2deg); } to { transform: translateY(-6%) rotate(2deg); } }
.crew-geht .fv { animation: crew-schritt .34s infinite alternate; }
.crew-geht .fh { animation: crew-schritt .34s infinite alternate-reverse; }
@keyframes crew-schritt { to { transform: translateY(-7px); } }
.crew-atmet .crew-huelle { transform-origin: 50% 100%; animation: crew-atmen 2.2s ease-in-out infinite; }
@keyframes crew-atmen { 50% { transform: scale(1.03,.97); } }
.crew-fig.crew-jubel .crew-huelle { animation: crew-jubel .45s 3 cubic-bezier(.3,1.5,.5,1); }
@keyframes crew-jubel { 50% { transform: translateY(-22%) scale(.95,1.08); } }

/* Namensschild + XP-Leiste: über dem Kopf, nie breiter als die Figur. */
.crew-schild { position:absolute; left:50%; bottom:calc(100% + var(--g) * .06px); transform:translateX(-50%);
  display:flex; gap:.3em; align-items:baseline; max-width:calc(var(--g) * 1px); white-space:nowrap;
  font-size:calc(max(9px, var(--g) * .12px) * var(--bx-fs, 1)); line-height:1.2;
  padding:.05em .6em .12em; border-radius:1em; background:#0b1d33d9; border:2px solid #ffffff30;
  text-shadow:0 1px 2px #0008; }
.crew-name { min-width:0; overflow:hidden; text-overflow:ellipsis; }
.crew-lvl { flex:none; color:#ffd166; }
.crew-xp { position:absolute; left:50%; bottom:calc(100% + var(--g) * .01px); width:calc(var(--g) * .6px); height:max(3px, calc(var(--g) * .035px));
  margin-left:calc(var(--g) * -.3px); border-radius:4px; background:#0007; overflow:hidden; opacity:0; transition:opacity .3s; }
.crew-xp-i { display:block; height:100%; width:100%; transform-origin:0 50%; transform:scaleX(0);
  background:linear-gradient(90deg,#8ecae6,#bde0fe); transition: transform 1.2s cubic-bezier(.2,.8,.2,1); }
.crew-zeigexp .crew-xp { opacity:1; }

/* Sprechblasen: Stapel über dem Namensschild. Lage (left) und Schwanz (--sw)
   setzt das Widget nach dem Vermessen, damit nichts aus der Box ragt. */
.crew-blasen { position:absolute; left:0; bottom:calc(100% + var(--schild) * 1px); width:0; height:0; }
.crew-blase { position:absolute; bottom:.55em; left:0; width:max-content; max-width:calc(var(--bmax) * 1px);
  padding:.35em .7em .45em; background:#fff; color:#14213d; border:.14em solid #14213d; border-radius:.95em;
  font-size:calc(clamp(10px, var(--g) * .15px, 34px) * var(--bx-fs, 1)); line-height:1.15; box-shadow:0 .22em 0 #0003;
  transform-origin: calc(var(--sw, 30) * 1px) 120%;
  /* backwards, NICHT both: Eine nach dem Ende stehende Füllung (scale 1,
     opacity 1) überstimmt .crew-hoch/.crew-weg — ältere Blasen würden weder
     hochrutschen noch ausblenden, sondern hart verschwinden. */
  animation: crew-aufpoppen .42s cubic-bezier(.2,1.7,.4,1) backwards; transition: transform .35s, opacity .35s; }
.crew-blase::before { content:""; position:absolute; left:calc(var(--sw, 30) * 1px - .45em); bottom:-.6em; width:.9em; height:.9em;
  background:inherit; border:0 solid #14213d; border-width:0 .14em .14em 0; border-radius:0 0 .25em 0;
  transform: skewX(25deg) rotate(45deg); }
.crew-blase.crew-links::before { transform: skewX(-25deg) rotate(45deg); }
@keyframes crew-aufpoppen { from { transform: scale(0) rotate(-8deg); opacity:0; } to { transform: scale(1); opacity:1; } }
.crew-blase.crew-hoch { transform: translateY(calc(var(--h) * -1px)) scale(.92); opacity:.75; }
.crew-blase.crew-weg { opacity:0; transform: translateY(-.8em) scale(.9); }
/* Hochgeschobene Blase blendet von IHRER Höhe aus nach oben weg, statt zurückzufallen. */
.crew-blase.crew-hoch.crew-weg { transform: translateY(calc(var(--h) * -1px - .8em)) scale(.86); }
.crew-bt { display:-webkit-box; -webkit-box-orient:vertical; overflow:hidden; overflow-wrap:anywhere; }
.crew-bt img { height:1.2em; width:auto; vertical-align:-.25em; }
.crew-an { color:#7b2cbf; }
.crew-tippen i { display:inline-block; width:.42em; height:.42em; margin:0 .12em; border-radius:50%; background:#14213d;
  animation: crew-punkt .9s infinite; }
.crew-tippen i:nth-child(2) { animation-delay:.15s; }
.crew-tippen i:nth-child(3) { animation-delay:.3s; }
@keyframes crew-punkt { 30% { transform: translateY(-.3em); opacity:.5; } }
.crew-blase.crew-schrei { background:#ffd166; letter-spacing:.02em; border-radius:.4em;
  animation: crew-aufpoppen .3s cubic-bezier(.2,1.7,.4,1) backwards, crew-zittern .12s .3s 6; }
@keyframes crew-zittern { 50% { transform: translate(2px,-2px) rotate(1deg); } }
.crew-blase.crew-frage { border-style:dashed; }
.crew-emote { position:absolute; bottom:0; font-size:calc(var(--g) * .3px); line-height:1;
  animation: crew-emote 1.6s cubic-bezier(.2,1.4,.4,1) both; }
.crew-emote img { height:1em; width:auto; display:block; }
@keyframes crew-emote { 0% { transform: translateY(20%) scale(0); opacity:1; } 25% { transform: translateY(calc(var(--luft) * -.3px)) scale(1.25); }
  70% { opacity:1; } 100% { transform: translateY(calc(var(--luft) * -.75px)) scale(1); opacity:0; } }

/* „Rahmen ausblenden" löscht alle Randfarben — Blase und Schild tragen ihre
   Form über den Rand, also zurückholen. */
html .bx-frameless .crew-blase, html .bx-frameless .crew-blase::before { border-color:#14213d !important; }
html .bx-frameless .crew-schild { border-color:#ffffff30 !important; }
`;

function ensureStyle() {
  if (!document.getElementById(STYLE_ID)) {
    const s = document.createElement('style'); s.id = STYLE_ID; s.textContent = CSS; document.head.appendChild(s);
  }
}

// ── Reine Hilfsfunktionen (getestet) ──────────────────────────────────────

/**
 * Wie groß dürfen die Figuren sein, und wie viele passen nebeneinander aufs Deck?
 * Erst schrumpfen alle gemeinsam (bis MIN_GROESSE), danach gehen die übrigen
 * unter Deck (`sichtbar < anzahl`).
 * @returns {{groesse:number, sichtbar:number}}
 */
export function deckPlaetze(boxBreite, anzahl, groesse) {
  const breite = Number(boxBreite) > 0 ? Number(boxBreite) : 0;
  const n = Math.max(0, Math.floor(Number(anzahl) || 0));
  const wunsch = Number(groesse) > 0 ? Number(groesse) : 150;
  if (n === 0) return { groesse: wunsch, sichtbar: 0 };
  if (breite === 0) return { groesse: wunsch, sichtbar: 0 };
  if (n * wunsch * ABSTAND <= breite) return { groesse: wunsch, sichtbar: n };
  const kleinste = Math.min(MIN_GROESSE, wunsch);
  const g = Math.max(kleinste, Math.floor(breite / (n * ABSTAND)));
  return { groesse: g, sichtbar: Math.min(n, Math.max(0, Math.floor(breite / (g * ABSTAND)))) };
}

const graphemSegmenter = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('de', { granularity: 'grapheme' }) : null;
function grapheme(text) {
  return graphemSegmenter ? [...graphemSegmenter.segment(text)].map((s) => s.segment) : Array.from(text);
}

/**
 * Blasentext und -art bestimmen, falls das Ereignis keine Art mitbringt.
 * Gleiche Regeln wie im CrewService: GROSS (ab 5 Zeichen, mit Buchstaben) =
 * Schrei, `?` am Ende = Frage; über TEXT_MAX Zeichen wird mit … gekürzt.
 * @returns {{text:string, art:'normal'|'schrei'|'frage'}}
 */
export function blasenText(text) {
  const t = typeof text === 'string' ? text : '';
  const teile = grapheme(t);
  const sichtbar = teile.length > TEXT_MAX ? `${teile.slice(0, TEXT_MAX).join('')}…` : t;
  const art = t.length >= 5 && t === t.toUpperCase() && t !== t.toLowerCase()
    ? 'schrei'
    : t.trimEnd().endsWith('?') ? 'frage' : 'normal';
  return { text: sichtbar, art };
}

/**
 * Lage einer neuen Blase, die keine fremde Blase überdeckt.
 * Die neue Blase sitzt auf der Grundlinie (senkrecht 0…h), fremde Blasen sind
 * Rechtecke {l, r, u, o} (u/o = Unter-/Oberkante über der Grundlinie).
 * Gesucht wird die erlaubte linke Kante (minX…maxX) nächst am Wunsch, an der
 * nichts überlappt. Gibt es keine, bleibt sie am Wunsch und `imWeg` nennt die
 * überlappenden Rechtecke (Indizes) — die muss der Aufrufer wegräumen.
 * @returns {{x:number, imWeg:number[]}}
 */
export function blasenPlatz(wunsch, w, h, minX, maxX, belegt, luecke = BLASEN_LUECKE) {
  const klemme = (x) => Math.max(minX, Math.min(maxX, x));
  const liste = Array.isArray(belegt) ? belegt : [];
  const stoesst = (x, r) => r.l < x + w + luecke && r.r + luecke > x && r.u < h && r.o > 0;
  const imWegBei = (x) => liste.map((r, i) => (stoesst(x, r) ? i : -1)).filter((i) => i >= 0);
  const kandidaten = [wunsch, ...liste.flatMap((r) => [r.l - luecke - w, r.r + luecke])]
    .filter((x) => Number.isFinite(x) && x >= minX - 0.5 && x <= maxX + 0.5)
    .map(klemme)
    .sort((a, b) => Math.abs(a - wunsch) - Math.abs(b - wunsch));
  for (const x of kandidaten) if (imWegBei(x).length === 0) return { x, imWeg: [] };
  const x = klemme(wunsch);
  return { x, imWeg: imWegBei(x) };
}

/** SVG einer Eidechse. `id` macht die Verlaufs-IDs im Dokument eindeutig. */
export function eidechseSvg(farbe, hut, id) {
  const [h, m, d, bauch] = PALETTE[farbe] || PALETTE.gruen;
  const hutSvg = Object.prototype.hasOwnProperty.call(HUT, hut) ? HUT[hut] : '';
  const i = String(id ?? '').replace(/[^A-Za-z0-9_-]/g, '_');
  const k = `crew-k-${i}`;
  const a = `crew-a-${i}`;
  const schwanz = 'M62 150 C25 150 18 120 34 104 C46 92 64 102 56 114 C52 120 44 116 46 111';
  const fuss = ([x, y, c]) => `<g class="${c}"><ellipse cx="${x}" cy="${y}" rx="15" ry="9" fill="${m}" stroke="${d}" stroke-width="3"/>${[-9, 0, 9].map((o) => `<circle cx="${x + o}" cy="${y + 6}" r="4" fill="${h}" stroke="${d}" stroke-width="2"/>`).join('')}</g>`;
  const auge = ([x, y]) => `<circle cx="${x}" cy="${y}" r="17" fill="#fff" stroke="${d}" stroke-width="3"/><circle cx="${x + 3}" cy="${y + 2}" r="12" fill="url(#${a})"/><circle cx="${x + 7}" cy="${y - 3}" r="4.5" fill="#fff"/><circle cx="${x - 1}" cy="${y + 7}" r="2" fill="#fff" opacity=".8"/>`;
  const xauge = ([x, y]) => `<path d="M${x - 9} ${y - 9}l18 18M${x + 9} ${y - 9}l-18 18"/>`;
  const augenPos = [[100, 86], [140, 86]];
  return `<svg viewBox="0 0 200 200" aria-hidden="true"><defs><radialGradient id="${k}" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="${h}"/><stop offset="1" stop-color="${m}"/></radialGradient>`
    + `<radialGradient id="${a}" cx="35%" cy="35%" r="70%"><stop offset="0" stop-color="#5a3d2b"/><stop offset="1" stop-color="#1b1020"/></radialGradient></defs>`
    + '<ellipse cx="100" cy="188" rx="58" ry="9" fill="#0004"/>'
    + `<g class="schwanz"><path d="${schwanz}" fill="none" stroke="${d}" stroke-width="25" stroke-linecap="round"/><path d="${schwanz}" fill="none" stroke="url(#${k})" stroke-width="19" stroke-linecap="round"/></g>`
    + [[70, 176, 'fh'], [128, 176, 'fv']].map(fuss).join('')
    + `<ellipse cx="100" cy="146" rx="44" ry="34" fill="url(#${k})" stroke="${d}" stroke-width="3.5"/>`
    + `<ellipse cx="108" cy="154" rx="25" ry="20" fill="${bauch}" opacity=".9"/>`
    + `<circle cx="76" cy="132" r="5" fill="${d}" opacity=".35"/><circle cx="88" cy="122" r="4" fill="${d}" opacity=".35"/><circle cx="70" cy="148" r="3.5" fill="${d}" opacity=".35"/>`
    + [[64, 60], [80, 46], [98, 40], [116, 42]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="${m}" stroke="${d}" stroke-width="3"/>`).join('')
    + `<path d="M58 88 C58 52 88 40 116 42 C150 44 170 64 168 92 C166 120 140 128 112 128 C80 128 58 118 58 88Z" fill="url(#${k})" stroke="${d}" stroke-width="3.5"/>`
    + '<ellipse cx="96" cy="58" rx="20" ry="8" fill="#fff" opacity=".25"/>'
    + `<g class="augen">${augenPos.map(auge).join('')}</g>`
    + `<g class="xaugen" stroke="${d}" stroke-width="4.5" stroke-linecap="round">${augenPos.map(xauge).join('')}</g>`
    + '<ellipse cx="86" cy="110" rx="9" ry="5" fill="#ff6b8b" opacity=".45"/><ellipse cx="156" cy="108" rx="8" ry="5" fill="#ff6b8b" opacity=".45"/>'
    + '<path class="zunge" d="M140 114 Q190 112 230 118" fill="none" stroke="#ff4d6d" stroke-width="7" stroke-linecap="round"/>'
    + `<path d="M112 110 Q121 118 130 110" fill="none" stroke="${d}" stroke-width="3.5" stroke-linecap="round"/>`
    + `<circle cx="150" cy="98" r="1.8" fill="${d}"/><circle cx="156" cy="97" r="1.8" fill="${d}"/>${hutSvg}</svg>`;
}

// ── Eine Figur ────────────────────────────────────────────────────────────

let svgZaehler = 0;

class Figur {
  constructor(crew, info) {
    this.crew = crew;
    this.id = info.id;
    this.info = {};
    this.x = 0;           // linke Kante in px (Ziel bzw. Ruheposition)
    this.vonX = 0;        // Start des laufenden Wegs
    this.gehtAb = 0;      // Startzeit des laufenden Wegs
    this.gehtBis = 0;     // 0 = steht
    this.ruheBis = 0;     // frühestens dann der nächste Weg
    this.redetBis = 0;    // solange bleibt sie für die Blase stehen
    this.blick = 1;       // 1 = nach rechts, -1 = nach links
    this.aktivUm = 0;     // zuletzt gesprochen/gekommen → wer an Deck bleibt
    this.weg = false;

    const el = this.el = document.createElement('div');
    el.className = 'crew-fig crew-atmet';
    this.blasen = document.createElement('div'); this.blasen.className = 'crew-blasen';
    this.xp = document.createElement('div'); this.xp.className = 'crew-xp';
    this.xpI = document.createElement('i'); this.xpI.className = 'crew-xp-i';
    this.xp.appendChild(this.xpI);
    this.schild = document.createElement('div'); this.schild.className = 'crew-schild';
    this.nameEl = document.createElement('span'); this.nameEl.className = 'crew-name';
    this.lvlEl = document.createElement('b'); this.lvlEl.className = 'crew-lvl';
    this.schild.appendChild(this.nameEl); this.schild.appendChild(this.lvlEl);
    this.dreh = document.createElement('div'); this.dreh.className = 'crew-dreh';
    this.huelle = document.createElement('div'); this.huelle.className = 'crew-huelle';
    this.dreh.appendChild(this.huelle);
    for (const k of [this.blasen, this.xp, this.schild, this.dreh]) el.appendChild(k);
    this.aktualisieren(info);
  }

  /** Name/Level/Farbe/Hut übernehmen; das SVG nur neu bauen, wenn sich die Optik ändert. */
  aktualisieren(info) {
    const name = typeof info.name === 'string' && info.name ? info.name : 'Matrose';
    const level = Number.isFinite(Number(info.level)) ? Number(info.level) : 1;
    if (name !== this.info.name) { this.nameEl.textContent = name; this.schild.title = name; }
    if (level !== this.info.level) this.lvlEl.textContent = String(level);
    if (info.farbe !== this.info.farbe || info.hut !== this.info.hut) {
      this.huelle.innerHTML = eidechseSvg(info.farbe, info.hut, `${this.id}-${++svgZaehler}`);
    }
    this.info = { ...info, name, level };
  }

  /** Aktuelle linke Kante — auch mitten im Laufen (linear interpoliert). */
  aktuellX(jetzt = Date.now()) {
    if (!this.gehtBis || jetzt >= this.gehtBis) return this.x;
    const t = Math.max(0, Math.min(1, (jetzt - this.gehtAb) / Math.max(1, this.gehtBis - this.gehtAb)));
    return this.vonX + (this.x - this.vonX) * t;
  }

  /** Sofort an eine Stelle setzen (ohne Laufen). */
  setzeX(x) {
    this.x = x; this.vonX = x; this.gehtBis = 0;
    this.el.style.transition = 'opacity .6s ease';
    this.el.style.transform = `translateX(${Math.round(x)}px)`;
    this.el.classList.remove('crew-geht'); this.el.classList.add('crew-atmet');
  }

  schau(r) {
    this.blick = r < 0 ? -1 : 1;
    this.dreh.style.transform = this.blick < 0 ? 'scaleX(-1)' : '';
  }

  gehZu(ziel, tempo) {
    const jetzt = Date.now();
    const von = this.aktuellX(jetzt);
    const weite = Math.abs(ziel - von);
    if (weite < 2) return;
    const ms = Math.round((weite / Math.max(1, tempo)) * 1000);
    this.schau(ziel > von ? 1 : -1);
    this.vonX = von; this.x = ziel; this.gehtAb = jetzt; this.gehtBis = jetzt + ms;
    this.el.classList.remove('crew-atmet'); this.el.classList.add('crew-geht');
    this.el.style.transition = `transform ${ms}ms linear, opacity .6s ease`;
    this.el.style.transform = `translateX(${Math.round(ziel)}px)`;
  }

  /** Mitten im Weg stehen bleiben (z. B. um zu reden). */
  anhalten() {
    if (this.gehtBis) this.setzeX(this.aktuellX());
  }

  /** Klasse kurz setzen (Jubel usw.). */
  klasse(k, ms) {
    this.el.classList.remove(k);
    void this.el.offsetWidth;
    this.el.classList.add(k);
    this.crew.nach(ms, () => this.el.classList.remove(k));
  }

  /** x-Position (in der Box) des Kopfes — Ankerpunkt für Blasen. */
  kopfMitte() {
    return this.x + this.crew.g * (this.blick < 0 ? 0.44 : 0.56);
  }

  /** Sprechblase zeigen. `sofort` überspringt die Tipp-Pünktchen (Vorschau). */
  sag(inhalt, sofort = false) {
    const art = inhalt.art === 'schrei' || inhalt.art === 'frage' ? inhalt.art : 'normal';
    const jetzt = Date.now();
    const standMs = Math.min(8000, 1800 + 70 * inhalt.text.length);
    this.anhalten();
    this.redetBis = Math.max(this.redetBis, jetzt + standMs + (sofort ? 0 : TIPPEN_MS) + 400);
    // Wer zuletzt spricht, liegt oben — sonst verdeckt eine ältere Nachbarblase die neue.
    this.el.style.zIndex = String(++this.crew.zZaehler);
    const alt = [...this.blasen.children].filter((b) => b.classList.contains('crew-blase') && !b.classList.contains('crew-weg'));
    const b = document.createElement('div');
    b.className = `crew-blase${art === 'normal' ? '' : ` crew-${art}`}`;
    this.blasen.appendChild(b);
    if (sofort) {
      this.blaseFuellen(b, inhalt);
      this.altHochschieben(alt, b);
    } else {
      const tippen = document.createElement('span'); tippen.className = 'crew-tippen';
      for (let i = 0; i < 3; i++) tippen.appendChild(document.createElement('i'));
      b.appendChild(tippen);
      this.platziere(b);
      this.crew.nach(TIPPEN_MS, () => { this.blaseFuellen(b, inhalt); this.altHochschieben(alt, b); });
    }
    this.crew.nach(standMs + (sofort ? 0 : TIPPEN_MS), () => this.blaseWeg(b));
  }

  /** Text (mit @-Hervorhebung und Stickern) in die Blase — nur über textContent. */
  blaseFuellen(b, inhalt) {
    b.innerHTML = '';
    const bt = document.createElement('span'); bt.className = 'crew-bt';
    const sticker = Array.isArray(inhalt.sticker)
      ? inhalt.sticker.filter((s) => s && typeof s.bild === 'string').map((s) => ({ id: s.bild, bild: s.bild, index: s.index }))
      : [];
    for (const teil of textMitStickern(inhalt.text, sticker)) {
      if (teil.art === 'sticker') {
        const img = document.createElement('img'); img.src = teil.wert.bild; img.alt = ''; bt.appendChild(img);
        continue;
      }
      // @name farbig hervorheben.
      let rest = teil.wert;
      for (const m of teil.wert.matchAll(/@[\p{L}\p{N}_]+/gu)) {
        const vor = rest.slice(0, rest.indexOf(m[0]));
        if (vor) bt.appendChild(document.createTextNode(vor));
        const an = document.createElement('span'); an.className = 'crew-an'; an.textContent = m[0];
        bt.appendChild(an);
        rest = rest.slice(vor.length + m[0].length);
      }
      if (rest) bt.appendChild(document.createTextNode(rest));
    }
    b.appendChild(bt);
    this.platziere(b, true);
  }

  /**
   * Blase in die Box legen: Schwanz zeigt auf den Kopf, im rechten Viertel
   * kippt sie nach links, und sie wird so verschoben, dass sie nie über den
   * Rand ragt. Zu viel Text wird auf die freie Höhe gekürzt (Zeilen-Deckel).
   */
  platziere(b, ausweichen = false) {
    const crew = this.crew;
    const W = crew.W;
    if (!W) return;
    const bt = b.querySelector('.crew-bt');
    const em = crew.blasenEm();
    const breiteMax = Math.max(40, W - 2 * RAND);
    b.style.setProperty('--bmax', String(Math.round(Math.min(breiteMax, crew.g * 2.6))));
    if (bt) {
      // Freie Höhe über dem Schild minus Polster, Rand und Schwanz der Blase.
      const textMax = Math.max(em * 1.15, crew.luft - em * 1.75);
      const zeilen = Math.max(1, Math.floor(textMax / (em * 1.15)));
      bt.style.webkitLineClamp = String(zeilen);
      bt.style.maxHeight = `${Math.round(zeilen * em * 1.15 + 1)}px`;
      // Passt der Text nicht in die Zeilen, darf die Blase breiter werden.
      if ((bt.scrollHeight || 0) > (bt.clientHeight || 0) + 2) {
        b.style.setProperty('--bmax', String(Math.round(Math.min(breiteMax, crew.g * 4))));
      }
    }
    const w = Number(b.offsetWidth) || 0;
    const anker = this.kopfMitte();
    const schwanzAbstand = em * 1.4;
    const links = anker > W * 0.75;
    let abs = links ? anker - (w - schwanzAbstand) : anker - schwanzAbstand;
    abs = Math.max(RAND, Math.min(abs, W - RAND - w));
    if (w > W - 2 * RAND) abs = RAND;
    // Fremde Blasen nicht überdecken: seitlich ausweichen, solange der Schwanz
    // noch auf den Kopf zeigen kann; sonst die ältere Nachbarblase anheben.
    const fremde = this.fremdeBlasen();
    if (fremde.length) {
      const h = Number(b.offsetHeight) || 0;
      const minX = Math.max(RAND, anker - w + em * 0.9);
      const maxX = Math.min(W - RAND - w, anker - em * 0.9);
      const platz = minX <= maxX
        ? blasenPlatz(abs, w, h, minX, maxX, fremde.map((f) => f.rechteck))
        : blasenPlatz(abs, w, h, abs, abs, fremde.map((f) => f.rechteck));
      abs = platz.x;
      if (ausweichen) for (const i of platz.imWeg) this.nachbarAnheben(fremde[i], h);
    }
    const sw = Math.max(em * 0.9, Math.min(anker - abs, w - em * 0.9));
    b.classList.toggle('crew-links', links);
    b.style.left = `${Math.round(abs - this.x)}px`;
    b.style.setProperty('--sw', String(Math.round(sw)));
    b.crewX = abs;
    b.crewFigur = this;
  }

  /** Sichtbare Blasen der anderen Figuren als Rechtecke über der Grundlinie. */
  fremdeBlasen() {
    const raus = [];
    for (const f of this.crew.figuren.values()) {
      if (f === this || f.weg) continue;
      for (const b of [...f.blasen.children]) {
        if (!b.classList.contains('crew-blase') || b.classList.contains('crew-weg') || typeof b.crewX !== 'number') continue;
        const w = Number(b.offsetWidth) || 0;
        const h = Number(b.offsetHeight) || 0;
        const u = b.classList.contains('crew-hoch') ? Number(b.crewHoch) || 0 : 0;
        raus.push({ blase: b, figur: f, rechteck: { l: b.crewX, r: b.crewX + w, u, o: u + h } });
      }
    }
    return raus;
  }

  /** Ältere Nachbarblase über die neue (Höhe h) heben; passt sie oben nicht mehr hin, blendet sie aus. */
  nachbarAnheben(fremd, h) {
    const { blase, figur, rechteck } = fremd;
    const hoch = h + BLASEN_LUECKE;
    if (blase.classList.contains('crew-hoch') || hoch + (rechteck.o - rechteck.u) > this.crew.luft) {
      figur.blaseWeg(blase);
      return;
    }
    blase.crewHoch = hoch;
    blase.style.setProperty('--h', String(Math.round(hoch)));
    blase.classList.add('crew-hoch');
    this.crew.nach(900, () => figur.blaseWeg(blase));
  }

  /** Ältere Blasen nach oben schieben; was oben nicht mehr hinpasst, blendet gleich aus. */
  altHochschieben(alt, neu) {
    const luecke = BLASEN_LUECKE;
    let h = (Number(neu.offsetHeight) || 0) + luecke;
    for (const a of alt.reverse()) {
      const ah = Number(a.offsetHeight) || 0;
      if (h + ah > this.crew.luft) {
        this.blaseWeg(a);
        continue;
      }
      a.crewHoch = h;
      a.style.setProperty('--h', String(Math.round(h)));
      a.classList.add('crew-hoch');
      h += ah + luecke;
      this.crew.nach(900, () => this.blaseWeg(a));
    }
  }

  blaseWeg(b) {
    if (!b.parentNode) return;
    b.classList.add('crew-weg');
    this.crew.nach(400, () => {
      b.remove();
      if (![...this.blasen.children].some((k) => k.classList.contains('crew-blase'))) {
        this.el.style.zIndex = '';
      }
    });
  }

  /** Nur Emotes: Zeichen/Bilder hüpfen einzeln aus dem Kopf, Figur springt. */
  emote(zeichen, bilder) {
    const alle = [
      ...zeichen.map((z) => ({ z })),
      ...bilder.map((bild) => ({ bild })),
    ].slice(0, 6);
    if (!alle.length) return;
    const g = this.crew.g;
    const schritt = g * 0.3;
    // Reihe um den Kopf, aber innerhalb der Box.
    let start = this.kopfMitte() - (alle.length * schritt) / 2;
    start = Math.max(RAND, Math.min(start, this.crew.W - RAND - alle.length * schritt));
    alle.forEach((e, i) => {
      const d = document.createElement('div');
      d.className = 'crew-emote';
      if (e.bild) {
        const img = document.createElement('img'); img.src = e.bild; img.alt = ''; d.appendChild(img);
      } else {
        d.textContent = e.z;
      }
      d.style.left = `${Math.round(start + i * schritt - this.x)}px`;
      d.style.animationDelay = `${i * 0.12}s`;
      this.blasen.appendChild(d);
      this.crew.nach(1800 + i * 120, () => d.remove());
    });
    this.anhalten();
    this.ruheBis = Math.max(this.ruheBis, Date.now() + 1500);
    this.klasse('crew-jubel', 1400);
  }

  zeigeXp(xp, bis) {
    const anteil = bis > 0 ? Math.max(0, Math.min(1, xp / bis)) : 0;
    this.xpI.style.transform = `scaleX(${Math.round(anteil * 1000) / 1000})`;
    this.el.classList.add('crew-zeigexp');
    clearTimeout(this.xpTimer);
    this.crew.timers.delete(this.xpTimer);
    this.xpTimer = this.crew.nach(2600, () => this.el.classList.remove('crew-zeigexp'));
  }

  /** Deck verlassen: zur nächsten Seite drehen, ein Stück laufen, ausblenden. */
  gehWeg() {
    if (this.weg) return;
    this.weg = true;
    const W = this.crew.W || 0;
    const nachRechts = this.x + this.crew.g / 2 > W / 2;
    const ziel = nachRechts ? Math.max(this.x, W - this.crew.g - RAND) : Math.min(this.x, RAND);
    this.gehZu(ziel, this.crew.g);
    this.schau(nachRechts ? 1 : -1);
    this.el.classList.add('crew-geht-weg');
    this.crew.nach(900, () => this.el.remove());
  }
}

// ── Widget ────────────────────────────────────────────────────────────────

const DEMO = [
  { id: 'demo:1', name: 'Kalle', level: 3, titel: 'Leichtmatrose', farbe: 'gruen', hut: 'dreispitz' },
  { id: 'demo:2', name: 'Mia', level: 1, titel: 'Leichtmatrose', farbe: 'blau', hut: 'kopftuch' },
  { id: 'demo:3', name: 'Goldi', level: 12, titel: 'Bootsmann', farbe: 'gold', hut: 'krone' },
  { id: 'demo:4', name: 'Rocco', level: 5, titel: 'Matrose', farbe: 'rosa', hut: 'augenklappe' },
  { id: 'demo:5', name: 'lena_95', level: 1, titel: 'Leichtmatrose', farbe: 'lila', hut: 'keiner' },
];
const DEMO_CHAT = [
  { id: 'demo:1', text: 'Moin Leute! 👋' },
  { id: 'demo:5', text: 'wann löst er endlich ein?? 👀' },
  { id: 'demo:2', emote: ['😂', '🔥', '😂'] },
  { id: 'demo:4', text: '@Goldi komm her, du Krone 😤', an: 'demo:3' },
  { id: 'demo:3', text: 'Ahoi, ihr Landratten!' },
  { id: 'demo:1', text: 'GOLDI ZEIG ES IHM 🔥' },
  { id: 'demo:2', text: 'Wer kommt mit auf Schatzsuche?' },
  { id: 'demo:5', emote: ['🦎'] },
];

export default class CrewWidget {
  constructor(root, props, ctx) {
    ensureStyle();
    this.root = root;
    this.ctx = ctx || {};
    this.p = props || {};
    const wunsch = Number(this.p.groesse);
    this.wunschGroesse = Number.isFinite(wunsch) && wunsch > 0 ? Math.max(100, Math.min(220, wunsch)) : 150;
    this.figuren = new Map();
    this.timers = new Set();
    this.laufTimer = null;
    this.aktiv = true;
    this.stand = null;
    this.W = 0; this.H = 0; this.g = this.wunschGroesse; this.luft = 0;
    this.destroyed = false;
    this.zZaehler = 10;

    this.el = document.createElement('div');
    this.el.className = 'crew';
    // Eigene Schrift nur, wenn der Nutzer keine gewählt hat (sonst greift seine).
    if (!this.p.fontFamily) this.el.style.setProperty('--bx-font-display', "'Baloo 2', 'Lilita One', system-ui, sans-serif");
    root.appendChild(this.el);

    if (typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(() => this.sicher(() => this.boxGeaendert()));
      this.ro.observe(root);
    }
    // Schrift lädt nach → Blasen neu vermessen (andere Breite). `ready` allein
    // reicht nicht: Die Schrift wird erst beim ersten Text angefordert, da ist
    // `ready` oft schon erfüllt. Darum zusätzlich auf `loadingdone` hören.
    this.beiSchrift = () => this.sicher(() => this.blasenNeuPlatzieren());
    try {
      document.fonts?.ready?.then(this.beiSchrift);
      document.fonts?.addEventListener?.('loadingdone', this.beiSchrift);
    } catch { /* ohne Font-API */ }

    if (this.ctx.preview) this.demoStarten();
  }

  // ── Hilfen ──
  /** Timer mit Aufräum-Liste; der Rumpf läuft abgesichert. */
  nach(ms, f) {
    const t = setTimeout(() => { this.timers.delete(t); if (!this.destroyed) this.sicher(f); }, ms);
    this.timers.add(t);
    return t;
  }

  sicher(f) {
    try { f(); } catch (err) { console.warn('[crew-eidechsen]', err && err.message ? err.message : err); }
  }

  /** Box messen. false = (noch) keine Fläche → nichts zeichnen. */
  messen() {
    const r = this.root.getBoundingClientRect();
    this.W = Math.round(r.width || 0);
    this.H = Math.round(r.height || 0);
    return this.W > 0 && this.H > 0;
  }

  textFaktor() {
    if (typeof getComputedStyle !== 'function') return 1;
    const f = parseFloat(getComputedStyle(this.el).getPropertyValue('--bx-fs'));
    return Number.isFinite(f) && f > 0 ? f : 1;
  }

  /** Schriftgröße der Blasen in px (wie im CSS). */
  blasenEm() {
    return Math.max(10, Math.min(34, this.g * 0.15)) * this.textFaktor();
  }

  /** Größe, Sichtbarkeit und Positionen an die Box anpassen. */
  anordnen() {
    if (this.destroyed || !this.messen()) return false;
    const da = [...this.figuren.values()].filter((f) => !f.weg);
    const hoechstens = Math.min(this.wunschGroesse, Math.floor(this.H * 0.55));
    const { groesse, sichtbar } = deckPlaetze(this.W, da.length, hoechstens);
    this.g = Math.max(20, Math.min(groesse, Math.floor(this.W / ABSTAND)));
    const fs = this.textFaktor();
    const schildH = Math.max(9, this.g * 0.12) * fs * 1.45 + 4;
    const schild = this.g * 0.06 + schildH + 2;
    this.luft = Math.max(0, this.H - this.g - schild);
    this.el.style.setProperty('--g', String(this.g));
    this.el.style.setProperty('--schild', String(Math.round(schild)));
    this.el.style.setProperty('--luft', String(Math.round(this.luft)));
    // Die zuletzt Aktiven bleiben an Deck, der Rest geht unter Deck.
    const reihe = [...da].sort((a, b) => b.aktivUm - a.aktivUm);
    reihe.forEach((f, i) => f.el.classList.toggle('crew-unterdeck', i >= sichtbar));
    const maxX = Math.max(RAND, this.W - this.g - RAND);
    for (const f of da) {
      const x = f.aktuellX();
      if (x > maxX || x < RAND) f.setzeX(Math.max(RAND, Math.min(x, maxX)));
    }
    return true;
  }

  /** Box hat (neue) Maße. War sie beim letzten Stand noch ohne Fläche (ausgeblendete
   *  Ebene) oder kam inzwischen ein neuerer Stand, wird der Abgleich jetzt nachgeholt. */
  boxGeaendert() {
    if (this.destroyed) return;
    if (this.figuren.size === 0 && this.demo) { this.demoStarten(); return; }
    if (this.stand && this.standNr !== this.abgeglichenNr) {
      if (!this.messen()) return;
      this.abgeglichenNr = this.standNr;
      this.abgleichen(this.stand.figuren);
      if (this.aktiv) this.laufStarten();
      return;
    }
    this.anordnen();
    this.blasenNeuPlatzieren();
  }

  blasenNeuPlatzieren() {
    if (this.destroyed) return;
    for (const f of this.figuren.values()) {
      for (const b of [...f.blasen.children]) if (b.classList.contains('crew-blase')) f.platziere(b);
    }
  }

  // ── Figuren ──
  /** Gültige Figuren aus dem Stand übernehmen (neu/aktualisieren/weg). */
  abgleichen(liste) {
    const gueltig = (Array.isArray(liste) ? liste : []).filter((f) => f && typeof f === 'object' && typeof f.id === 'string' && f.id);
    const ids = new Set(gueltig.map((f) => f.id));
    for (const f of [...this.figuren.values()]) {
      if (!ids.has(f.id)) { this.figuren.delete(f.id); f.gehWeg(); }
    }
    const neue = [];
    const jetzt = Date.now();
    gueltig.forEach((info, i) => {
      const f = this.figuren.get(info.id);
      if (f) { f.aktualisieren(info); return; }
      const nf = new Figur(this, info);
      nf.aktivUm = jetzt - i; // Reihenfolge des Stands als Start-Rangfolge
      this.figuren.set(info.id, nf);
      this.el.appendChild(nf.el);
      neue.push(nf);
    });
    if (!this.anordnen()) return;
    // Neue Figuren: erster Aufbau gleichmäßig verteilt, später zufällig + Aufploppen.
    const ersterAufbau = neue.length === this.figuren.size;
    const maxX = Math.max(RAND, this.W - this.g - RAND);
    neue.forEach((f, i) => {
      const x = ersterAufbau
        ? RAND + ((i + 0.5) / neue.length) * (maxX - RAND) + (Math.random() - 0.5) * this.g * 0.3
        : RAND + Math.random() * (maxX - RAND);
      f.setzeX(Math.max(RAND, Math.min(maxX, x)));
      f.schau(Math.random() < 0.5 ? -1 : 1);
      f.ruheBis = Date.now() + 600 + Math.random() * 2400;
      if (!ersterAufbau) f.klasse('crew-neu', 600);
    });
  }

  figurNachVorn(f) {
    f.aktivUm = Date.now();
    if (f.el.classList.contains('crew-unterdeck')) this.anordnen();
  }

  // ── Laufschleife (setTimeout, nicht rAF: läuft auch headless/in OBS stabil) ──
  laufStarten() {
    if (this.laufTimer || this.destroyed) return;
    this.laufTimer = setTimeout(() => this.laufTakt(), TAKT_MS);
  }

  laufStoppen() {
    if (this.laufTimer) clearTimeout(this.laufTimer);
    this.laufTimer = null;
  }

  laufTakt() {
    this.laufTimer = null;
    if (this.destroyed || !this.aktiv) return;
    try {
      if (!this.W || !this.H) { if (!this.anordnen()) { this.laufStarten(); return; } }
      const jetzt = Date.now();
      const maxX = Math.max(RAND, this.W - this.g - RAND);
      for (const f of this.figuren.values()) {
        if (f.weg || f.el.classList.contains('crew-unterdeck')) continue;
        if (f.gehtBis && jetzt >= f.gehtBis) {
          f.setzeX(f.x);
          f.ruheBis = jetzt + 1200 + Math.random() * 2600;
        } else if (!f.gehtBis && jetzt >= f.ruheBis && jetzt >= f.redetBis && !f.gesperrt) {
          const ziel = this.freiesZiel(f, maxX);
          f.gehZu(ziel, this.g * (0.7 + Math.random() * 0.4));
          if (!f.gehtBis) f.ruheBis = jetzt + 800;
        }
      }
    } catch (err) {
      // Wurf im Timer: alle stehen lassen und NICHT weiterplanen (sonst wirft jeder Takt).
      console.warn('[crew-eidechsen] Laufschleife angehalten:', err && err.message ? err.message : err);
      for (const f of this.figuren.values()) this.sicher(() => f.setzeX(f.aktuellX()));
      return;
    }
    this.laufStarten();
  }

  /** Zufälliges Laufziel, möglichst weit weg von den anderen (wenig Gedränge). */
  freiesZiel(f, maxX) {
    const andere = [...this.figuren.values()]
      .filter((o) => o !== f && !o.weg && !o.el.classList.contains('crew-unterdeck'))
      .map((o) => o.x);
    let bestes = RAND + Math.random() * (maxX - RAND);
    let abstand = -1;
    for (let i = 0; i < 6; i++) {
      const x = RAND + Math.random() * (maxX - RAND);
      const naechste = andere.length ? Math.min(...andere.map((o) => Math.abs(o - x))) : Infinity;
      if (naechste > abstand) { abstand = naechste; bestes = x; }
    }
    return bestes;
  }

  // ── Vorschau ──
  demoStarten() {
    this.demo = true;
    if (!this.messen()) return;
    this.aktiv = true;
    this.abgleichen(DEMO);
    const kalle = this.figuren.get('demo:1');
    const lena = this.figuren.get('demo:5');
    kalle?.schau(1);
    lena?.schau(-1);
    kalle?.sag({ ...blasenText('Moin Leute! 👋') }, true);
    lena?.sag({ ...blasenText('wann löst er endlich ein?? 👀') }, true);
    this.laufStarten();
    let i = 2;
    const weiter = () => {
      if (!this.demo) return;
      const zeile = DEMO_CHAT[i % DEMO_CHAT.length];
      i++;
      if (zeile.emote) this.onGameEvent({ gameKind: GAME_KIND, event: 'emote', payload: { id: zeile.id, zeichen: zeile.emote, bilder: [] } });
      else this.onGameEvent({ gameKind: GAME_KIND, event: 'sag', payload: { id: zeile.id, text: zeile.text, an: zeile.an } });
      this.nach(2400, weiter);
    };
    this.nach(2600, weiter);
  }

  demoBeenden() {
    if (!this.demo) return;
    this.demo = false;
    for (const t of this.timers) clearTimeout(t);
    this.timers.clear();
    for (const f of this.figuren.values()) f.el.remove();
    this.figuren.clear();
  }

  // ── Schnittstelle ──
  onGameState(msg) {
    if (this.destroyed || !msg || msg.gameKind !== GAME_KIND) return;
    const st = msg.state && typeof msg.state === 'object' ? msg.state : null;
    const figuren = st && Array.isArray(st.figuren) ? st.figuren : [];
    // Vorschau: Demo bleibt, bis echte Figuren kommen.
    if (this.demo) {
      if (!figuren.length) return;
      this.demoBeenden();
    }
    this.stand = st;
    this.standNr = (this.standNr || 0) + 1;
    this.aktiv = !!st && st.aktiv !== false;
    this.el.classList.toggle('crew-aus', !this.aktiv);
    if (!this.messen()) return; // ohne Fläche nichts spawnen — nächster Stand/Resize holt es nach
    this.abgeglichenNr = this.standNr;
    this.abgleichen(figuren);
    if (this.aktiv) this.laufStarten(); else this.laufStoppen();
  }

  onGameEvent(msg) {
    if (this.destroyed || !msg || msg.gameKind !== GAME_KIND) return;
    const event = msg.event || msg.type;
    const p = msg.payload && typeof msg.payload === 'object' ? msg.payload : null;
    if (!p || typeof p.id !== 'string') return; // Kampf/Boss (Task 8) haben kein id-Feld
    const f = this.figuren.get(p.id);
    if (!f || f.weg) return;
    switch (event) {
      case 'sag': {
        if (typeof p.text !== 'string' || !p.text.trim()) return;
        this.figurNachVorn(f);
        const auto = blasenText(p.text);
        const art = p.art === 'schrei' || p.art === 'frage' || p.art === 'normal' ? p.art : auto.art;
        const ziel = typeof p.an === 'string' ? this.figuren.get(p.an) : undefined;
        if (ziel && ziel !== f) {
          f.anhalten();
          f.schau(ziel.aktuellX() >= f.aktuellX() ? 1 : -1);
          if (!ziel.gehtBis) ziel.schau(f.x >= ziel.x ? 1 : -1);
        }
        f.sag({ text: auto.text, art, sticker: p.sticker });
        break;
      }
      case 'emote': {
        this.figurNachVorn(f);
        const zeichen = Array.isArray(p.zeichen) ? p.zeichen.filter((z) => typeof z === 'string' && z) : [];
        const bilder = Array.isArray(p.bilder) ? p.bilder.filter((b) => typeof b === 'string' && b) : [];
        f.emote(zeichen, bilder);
        break;
      }
      case 'xp':
        f.zeigeXp(Number(p.xp) || 0, Number(p.xpBisNaechstes) || 0);
        break;
      case 'levelup':
        if (Number.isFinite(Number(p.level))) f.aktualisieren({ ...f.info, level: Number(p.level), titel: p.titel ?? f.info.titel });
        break;
      case 'weg':
        this.figuren.delete(f.id);
        f.gehWeg();
        this.anordnen();
        break;
      default:
        break; // herausforderung/kampf/kampf-ende/boss: Task 8
    }
  }

  destroy() {
    this.destroyed = true;
    this.demo = false;
    this.laufStoppen();
    for (const t of this.timers) clearTimeout(t);
    this.timers.clear();
    if (this.ro) { try { this.ro.disconnect(); } catch { /* egal */ } this.ro = null; }
    try { document.fonts?.removeEventListener?.('loadingdone', this.beiSchrift); } catch { /* ohne Font-API */ }
    this.figuren.clear();
    if (this.el) this.el.remove();
  }
}
