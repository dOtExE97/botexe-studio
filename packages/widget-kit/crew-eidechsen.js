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
//     'xp'      { id, plus, xp (im Level), xpBisNaechstes (noch FEHLENDE XP; Bedarf = xp + xpBisNaechstes) }
//     'levelup' { id, level, titel, perkAngebot?, perkBefehl?, neueSachen }
//     'weg'     { id }
//     'herausforderung' { a, b, bisUm }
//     'herausforderung-ende' { a, b }  (abgelehnt, verfallen, Szene gewechselt → Marker weg)
//     'kampf'      { a, b, ergebnis:{lebenStart, underdog?, schritte, sieger, verlierer}, figuren }
//     'kampf-ende' { sieger, verlierer, xp:{[id]:n} }
//     'boss'       { ereignisse:[start|treffer|schlag|ko|ende] } (crew-boss.ts)
//   state.kampf {a,b} / state.boss {lebenProzent,endeUm,teilnehmer,ko,teilnehmerInfo}
//   werden beim Mount nachgereicht (Overlay neu geladen mitten im Kampf).
//
// Aufbau: CrewWidget (Box, Platz, Laufschleife, Duell, Boss) + Figur (eine
// Eidechse samt Blasen, Lebensleiste, K.o.). Effekte (Zahlen, Funken, Banner)
// liegen in einer eigenen Ebene über allen Figuren. Sperren (kampf/boss) fallen
// auch im Fehlerfall und spätestens per Endzeit-Notbremse.
//
// props: { groesse } — Wunschgröße einer Eidechse in px (100–220).
import { textMitStickern } from './sticker-text.js';

const GAME_KIND = 'crew';
const STYLE_ID = 'bx-crew-style';

// Kampf-Takt — spiegeln SCHRITT_MS / NACHLAUF_MS in crew-service.ts. Der Service
// rechnet damit das Kampf-Ende aus; das Widget spielt im selben Takt ab
// (kampfZeitplan). Ändert sich dort etwas, muss es hier mit.
import { istInfinite } from './thema-infinite.js';
import { spriteFuer } from './crew-sprites.js';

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

// Duell-Darstellung (Takt, keine Balance): Anlauf vor dem ersten Schritt. Der
// letzte Schritt (1500 + (n−1)·1100 ms, Animation < 1100 ms) endet damit 1,5 s
// vor dem Kampf-Ende des Service (n·1100 + 3000 ms).
const ANLAUF_MS = 1500;
/** Kommt kein `kampf-ende`, räumt das Widget so lange nach dem erwarteten Ende selbst auf. */
const KAMPF_NOTBREMSE_MS = 4000;
/** Nur Ersatz, falls ein Boss-Start ohne gültiges `endeUm` ankommt: spiegelt REGELN.boss.dauerMs
 *  (crew-regeln.ts). Die echte Endzeit kommt immer vom Service. */
const BOSS_DAUER_ERSATZ_MS = 90_000;
/** Kommt kein Boss-`ende`, wird der Boss so lange nach `endeUm` abgebaut. */
const BOSS_NOTBREMSE_MS = 12000;
/** Boss-Größe relativ zur Crew. */
const BOSS_FAKTOR = 2.4;
/** Takt der Boss-Uhr. */
const BOSS_TAKT_MS = 250;
/** K.o. aus einem Ereignis höchstens so lange anzeigen (falls bisUm kaputt ist). */
const KO_MAX_MS = 15000;
/** Dauer der Flutwelle über die Box. */
const WELLE_MS = 1600;
/** Flugzeit einer Kanonenkugel. */
const KUGEL_MS = 700;

// Anzeige der Perks (Namen wie PERKS in crew-regeln.ts, Farben der Pillen).
const PERK_ANZEIGE = {
  tarnung: { text: '🦎 Chamäleon-Tarnung', farbe: '#2a9d8f' },
  peitsche: { text: '🌀 Schwanzpeitsche ×2', farbe: '#7b2cbf' },
  zunge: { text: '👅 Zungenschnapper', farbe: '#e63946' },
  sonnenbad: { text: '☀️ Sonnenbad', farbe: '#f4a261' },
  panzer: { text: '🛡️ Panzerschuppen', farbe: '#118ab2' },
};
const BOSS_ANGRIFF = {
  kanonensalve: '💣 Kanonensalve!',
  flutwelle: '🌊 Flutwelle!',
  schwanzfeger: '🌀 Schwanzfeger!',
};
const KOMIK = ['ZACK!', 'BAM!', 'WUMM!'];
const FUNKE_SVG = '<svg viewBox="-60 -60 120 120" aria-hidden="true"><path d="M0-58L12-14 56-20 18 6 40 50 0 22-40 50-18 6-56-20-12-14Z" fill="#fff6b3" stroke="#ffb703" stroke-width="5" stroke-linejoin="round"/></svg>';
const WELLE_SVG = '<svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="crew-welle-v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ecae6"/><stop offset="1" stop-color="#1d4a78"/></linearGradient></defs>'
  + '<path d="M0 100 L0 52 Q14 6 52 18 Q34 30 44 44 Q70 22 104 40 Q140 58 176 44 Q214 32 248 56 Q280 78 300 100Z" fill="url(#crew-welle-v)" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>'
  + '<path d="M18 40 Q30 26 46 30 M96 46 Q112 40 128 48 M190 42 Q206 38 222 46" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/></svg>';
const KONFETTI_FARBEN = ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#cdb4ff', '#fff'];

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
.crew-fig .schwanz, .crew-boss .schwanz { transform-box:view-box; transform-origin:62px 150px; animation: crew-wedeln 1.8s ease-in-out infinite; }
@keyframes crew-wedeln { 50% { transform: rotate(-9deg); } }
.crew-fig .augen, .crew-boss .augen { transform-box:view-box; transform-origin:120px 86px; animation: crew-blinzeln 4.3s infinite;
  animation-delay: var(--blinz, 0s); }
@keyframes crew-blinzeln { 0%,93%,100% { transform: scaleY(1); } 95% { transform: scaleY(.1); } }
.crew-fig .xaugen, .crew-boss .xaugen { display:none; }
/* Zunge schnellt per scaleX aus dem Maul (nur transform/opacity). */
.crew-fig .zunge, .crew-boss .zunge { opacity:0; transform-box:view-box; transform-origin:140px 114px; transform:scaleX(0); }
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

/* ── Duell & Boss ─────────────────────────────────────────────────────────
   Regel: Elemente, deren transform/opacity später per Klasse wechselt, laufen
   OHNE Füllung (kein both/forwards). Reine Effekt-Elemente (Zahl, Funke …)
   werden nach der Animation entfernt und dürfen forwards behalten. */
.crew.crew-wackel { animation: crew-wackel .35s; }
@keyframes crew-wackel { 20% { transform: translate(calc(var(--g) * -.05px), calc(var(--g) * .03px)); }
  40% { transform: translate(calc(var(--g) * .045px), calc(var(--g) * -.04px)); }
  60% { transform: translate(calc(var(--g) * -.03px), calc(var(--g) * .025px)); }
  80% { transform: translate(calc(var(--g) * .025px), calc(var(--g) * -.012px)); } }
/* overflow:hidden: Ring, Knall, Konfetti und Zahlen bleiben in der Widget-Box. */
.crew-fx-ebene { position:absolute; inset:0; z-index:2147483000; pointer-events:none; overflow:hidden; }
.crew-fx { position:absolute; left:0; top:0; transform: translate(-50%,-50%); white-space:nowrap; line-height:1; }

/* Lebensleiste über dem Namensschild: weißer Nachlauf-Balken (u) hinter der Füllung (i). */
.crew-hp { position:absolute; left:50%; bottom:calc(100% + var(--schild) * 1px + 2px); width:calc(var(--g) * .8px);
  height:max(6px, calc(var(--g) * .09px)); border-radius:99px; background:#0009; border:2px solid #fff4; overflow:hidden;
  opacity:0; transform: translateX(-50%) scale(.6); transition: opacity .35s, transform .35s cubic-bezier(.3,1.6,.5,1); }
.crew-kampf .crew-hp { opacity:1; transform: translateX(-50%) scale(1); }
.crew-hp i, .crew-hp u { position:absolute; inset:0; transform-origin:0 50%; }
.crew-hp u { background:#fff; transition: transform .9s .35s; }
.crew-hp i { background:linear-gradient(#5ef0b6,#14b57f); transition: transform .45s; }
.crew-hp.crew-niedrig i { background:linear-gradient(#ff8fa3,#e5383b); }
html .bx-frameless .crew-hp { border-color:#fff4 !important; }

/* Herausforderung: gekreuzte Säbel pulsieren über dem Herausgeforderten. */
.crew-ruf { position:absolute; left:50%; bottom:calc(100% + var(--schild) * 1px + 4px); margin-left:calc(var(--g) * -.14px);
  font-size:calc(var(--g) * .22px); line-height:1; animation: crew-ruf .7s ease-in-out infinite alternate; }
@keyframes crew-ruf { from { transform: translateY(0) scale(.9) rotate(-6deg); } to { transform: translateY(-20%) scale(1.1) rotate(6deg); } }

/* Kampf-Banner oben in der Box. */
.crew-kbanner { position:absolute; left:50%; top:4px; display:flex; align-items:center; gap:.55em; max-width:calc(100% - 8px);
  padding:.28em .9em .32em; border-radius:.65em; background:#14213df0; border:.09em solid #ffd16688; box-shadow:0 .2em 0 #0005;
  font-size:calc(clamp(11px, var(--g) * .14px, 30px) * var(--bx-fs, 1)); line-height:1.15; white-space:nowrap;
  opacity:0; transform: translate(-50%, -40%) scale(.7); transition: transform .6s cubic-bezier(.3,1.5,.5,1), opacity .4s; }
.crew-kbanner.crew-da { opacity:1; transform: translate(-50%, 0) scale(1); }
.crew-kb-seite { display:flex; flex-direction:column; align-items:center; min-width:0; }
.crew-kb-zeile { display:flex; gap:.3em; align-items:baseline; min-width:0; max-width:100%; }
.crew-kb-name { min-width:0; overflow:hidden; text-overflow:ellipsis; }
.crew-kb-seite b { flex:none; color:#ffd166; }
.crew-kb-seite small { font-size:.6em; color:#5ef0b6; }
.crew-kb-vs { flex:none; font-size:1.35em; }
.crew-kb-sieg { color:#ffd166; font-size:1.1em; overflow:hidden; text-overflow:ellipsis; }
html .bx-frameless .crew-kbanner { border-color:#ffd16688 !important; }

/* Kampf-Bewegungen der Hülle (Richtung folgt der Blickrichtung, weil die Hülle in .crew-dreh steckt). */
.crew-fig.crew-ausfall .crew-huelle, .crew-boss.crew-ausfall .crew-huelle { animation: crew-ausfall .42s cubic-bezier(.5,0,.3,1.3); }
@keyframes crew-ausfall { 30% { transform: translateX(-9%) scale(1.05,.95); } 60% { transform: translateX(44%) rotate(8deg); } }
.crew-fig.crew-getroffen .crew-huelle, .crew-boss.crew-getroffen .crew-huelle { animation: crew-treffer .4s; }
@keyframes crew-treffer { 20% { transform: translateX(-9%); filter: brightness(2.2) saturate(.3); } 45% { transform: translateX(6%); } 70% { transform: translateX(-3%); } }
.crew-fig.crew-ausweichen .crew-huelle { animation: crew-ausw .8s; }
@keyframes crew-ausw { 30%,70% { opacity:.18; transform: translateX(-25%) translateY(-6%); } }
.crew-fig.crew-wirbel .crew-huelle { animation: crew-wirbel .6s; }
@keyframes crew-wirbel { to { transform: rotate(360deg); } }
.crew-fig.crew-heilt .crew-huelle { animation: crew-heilt .9s; }
@keyframes crew-heilt { 40% { filter: brightness(1.4) drop-shadow(0 0 calc(var(--g) * .08px) #5ef0b6); transform: scale(1.06); } }
.crew-fig.crew-sonne .crew-huelle { animation: crew-sonne 1s; }
@keyframes crew-sonne { 40% { filter: brightness(1.5) sepia(.5) drop-shadow(0 0 calc(var(--g) * .12px) #ffd166); } }
.crew-fig.crew-schwanken .crew-huelle { animation: crew-schwanken .9s ease-in-out; }
@keyframes crew-schwanken { 20% { transform: rotate(-10deg) translateX(-6%); } 50% { transform: rotate(8deg) translateY(-8%); } 80% { transform: rotate(-4deg); } }
.crew-fig.crew-geschleudert .crew-huelle { animation: crew-geschleudert .7s cubic-bezier(.3,1.4,.5,1); }
@keyframes crew-geschleudert { 35% { transform: translate(-18%, -35%) rotate(-25deg); } 70% { transform: translate(-6%, 0) rotate(6deg); } }
.crew-fig.crew-haeutung .crew-huelle { animation: crew-haeut 1.1s; }
@keyframes crew-haeut { 30% { filter: brightness(3) drop-shadow(0 0 calc(var(--g) * .2px) #fff); transform: scale(1.25); } }
.crew-fig .zunge.crew-raus { animation: crew-zunge .5s ease-in-out; }
@keyframes crew-zunge { 0% { opacity:1; transform: scaleX(0); } 50% { opacity:1; transform: scaleX(1); } 100% { opacity:1; transform: scaleX(0); } }
/* K.o.: umkippen (Keyframe endet auf dem Ruhewert, darum ohne Füllung), X-Augen, Sterne. */
.crew-fig.crew-ko .crew-huelle, .crew-boss.crew-ko .crew-huelle { animation: crew-umkippen .5s cubic-bezier(.5,1.8,.5,1);
  transform-origin:50% 50%; transform: rotate(-95deg) translate(-6%, 8%); }
@keyframes crew-umkippen { from { transform: none; } to { transform: rotate(-95deg) translate(-6%, 8%); } }
.crew-ko .augen { display:none; }
.crew-fig.crew-ko .xaugen, .crew-boss.crew-ko .xaugen { display:block; }
.crew-sterne { position:absolute; left:12%; top:52%; width:0; height:0; }
.crew-sterne i { position:absolute; left:0; top:0; font-style:normal; font-size:calc(var(--g) * .15px); line-height:1;
  animation: crew-kreisen 1s linear infinite; }
.crew-sterne i:nth-child(2) { animation-delay:-.33s; }
.crew-sterne i:nth-child(3) { animation-delay:-.66s; }
@keyframes crew-kreisen { from { transform: rotate(0) translateX(calc(var(--g) * .17px)) rotate(0); }
  to { transform: rotate(360deg) translateX(calc(var(--g) * .17px)) rotate(-360deg); } }

/* Effekte (werden nach dem Abspielen entfernt). */
.crew-zahl { font-size:calc(var(--g) * .27px * var(--bx-fs, 1)); color:#fff; -webkit-text-stroke:calc(var(--g) * .018px) #14213d; paint-order:stroke fill;
  animation: crew-zahl 1.1s cubic-bezier(.2,1.2,.4,1) forwards; }
.crew-zahl.crew-krit { font-size:calc(var(--g) * .42px * var(--bx-fs, 1)); color:#ffd166; }
.crew-zahl.crew-heil { color:#5ef0b6; }
.crew-zahl.crew-text { font-size:calc(var(--g) * .17px * var(--bx-fs, 1)); color:#bde0fe; }
@keyframes crew-zahl { 0% { transform: translateY(0) scale(.3); opacity:1; } 20% { transform: translateY(calc(var(--g) * -.22px)) scale(1.2); opacity:1; }
  70% { transform: translateY(calc(var(--g) * -.48px)) scale(1); opacity:1; } 100% { transform: translateY(calc(var(--g) * -.62px)) scale(1); opacity:0; } }
.crew-zack { font-size:calc(var(--g) * .3px * var(--bx-fs, 1)); color:#fff; -webkit-text-stroke:calc(var(--g) * .024px) #e63946; paint-order:stroke fill;
  animation: crew-zack .55s ease-out forwards; }
@keyframes crew-zack { 0% { transform: rotate(-12deg) scale(0); opacity:1; } 40% { transform: rotate(-12deg) scale(1.3); opacity:1; }
  75% { transform: rotate(-12deg) scale(1.05); opacity:1; } 100% { transform: rotate(-12deg) scale(1); opacity:0; } }
.crew-funke { width:calc(var(--g) * .7px); height:calc(var(--g) * .7px); animation: crew-funke .45s ease-out forwards; }
.crew-funke svg { display:block; width:100%; height:100%; }
@keyframes crew-funke { from { transform: scale(.2) rotate(0); } to { transform: scale(1.5) rotate(40deg); opacity:0; } }
.crew-perk { padding:.22em .7em .26em; border-radius:.55em; background:var(--pf, #7b2cbf); border:.11em solid #fff;
  font-size:calc(var(--g) * .15px * var(--bx-fs, 1)); box-shadow:0 .22em 0 #0005; animation: crew-perk 1.5s cubic-bezier(.2,1.6,.4,1) forwards; }
@keyframes crew-perk { 0% { transform: scale(0); } 15% { transform: scale(1.15); } 25%,80% { transform: scale(1); opacity:1; }
  100% { transform: translateY(calc(var(--g) * -.2px)); opacity:0; } }
.crew-ring { width:calc(var(--g) * .25px); height:calc(var(--g) * .25px); border-radius:50%; border:calc(var(--g) * .035px) solid #fff;
  animation: crew-ring .8s ease-out forwards; }
@keyframes crew-ring { to { transform: scale(8); opacity:0; } }
.crew-splitter { width:calc(var(--g) * .1px); height:calc(var(--g) * .075px); border-radius:3px; background:var(--sf, #fff);
  animation: crew-splitter 1s ease-out forwards; }
@keyframes crew-splitter { to { transform: translate(var(--x), var(--y)) rotate(var(--r)); opacity:0; } }
.crew-lvlbanner { padding:.3em .8em .34em; border-radius:.5em; color:#14213d; background:linear-gradient(#ffe8a3,#ffd166);
  border:.1em solid #fff; box-shadow:0 .2em 0 #0005; text-align:center; line-height:1.15;
  font-size:calc(clamp(12px, var(--g) * .17px, 36px) * var(--bx-fs, 1)); animation: crew-perk 2.8s cubic-bezier(.2,1.6,.4,1) forwards; }
.crew-lvlbanner small { display:block; font-size:.6em; color:#7b2cbf; }
html .bx-frameless .crew-lvlbanner, html .bx-frameless .crew-perk { border-color:#fff !important; }

/* ── Boss: Käpt'n ExE ── */
.crew-bossbahn { position:absolute; inset:0; overflow:hidden; pointer-events:none; }
.crew-boss { position:absolute; left:0; bottom:0; width:calc(var(--bg) * 1px); height:calc(var(--bg) * 1px);
  transition: opacity .8s ease; will-change: transform; }
.crew-boss .crew-huelle { position:relative; }
.crew-boss svg { position:absolute; left:0; top:0; width:100%; height:100%; overflow:visible; }
.crew-boss.crew-geht .crew-huelle { animation: crew-stapfen .5s ease-in-out infinite alternate; }
@keyframes crew-stapfen { from { transform: translateY(0) rotate(-3deg); } to { transform: translateY(-4%) rotate(3deg); } }
.crew-boss.crew-feger .crew-huelle { animation: crew-feger .9s ease-in-out; }
@keyframes crew-feger { 25% { transform: scaleX(-1) rotate(-6deg); } 50% { transform: scaleX(1) rotate(6deg); } 75% { transform: scaleX(-1); } }
.crew-boss.crew-rueckstoss .crew-huelle { animation: crew-rueckstoss .45s ease-out; }
@keyframes crew-rueckstoss { 25% { transform: translateX(-6%) scale(1.04,.96); } }
.crew-boss.crew-lacht .crew-huelle { animation: crew-lachen .32s ease-in-out 6; }
@keyframes crew-lachen { 50% { transform: translateY(-3%) rotate(3deg) scale(1.02,.98); } }
.crew-boss.crew-boss-weg { opacity:0; }
.crew-bossspruch { padding:.35em .7em .45em; border-radius:.9em; background:#fff; color:#5f3dc4; border:.14em solid #14213d;
  font-size:calc(clamp(11px, var(--g) * .15px, 32px) * var(--bx-fs, 1)); box-shadow:0 .22em 0 #0003;
  animation: crew-spruch 2.6s cubic-bezier(.2,1.7,.4,1) forwards; }
@keyframes crew-spruch { 0% { transform: scale(0) rotate(6deg); } 12%,85% { transform: scale(1); opacity:1; } 100% { transform: translateY(-.6em) scale(.9); opacity:0; } }
html .bx-frameless .crew-bossspruch { border-color:#14213d !important; }

.crew-bossleiste { position:absolute; left:50%; top:4px; display:flex; align-items:center; gap:.5em; max-width:calc(100% - 8px);
  padding:.25em .7em .3em; border-radius:.7em; background:#14213df0; border:.09em solid #cdb4ff88; box-shadow:0 .2em 0 #0005;
  font-size:calc(clamp(11px, var(--g) * .13px, 28px) * var(--bx-fs, 1)); line-height:1.1; white-space:nowrap;
  opacity:0; transform: translate(-50%, -40%) scale(.7); transition: transform .6s cubic-bezier(.3,1.5,.5,1), opacity .4s; }
.crew-bossleiste.crew-da { opacity:1; transform: translate(-50%, 0) scale(1); }
.crew-bl-name { flex:none; color:#cdb4ff; }
.crew-bl-balken { position:relative; flex:1; min-width:3em; height:.8em; border-radius:99px; background:#0009; border:.1em solid #fff4; overflow:hidden; }
.crew-bl-balken i, .crew-bl-balken u { position:absolute; inset:0; transform-origin:0 50%; }
.crew-bl-balken u { background:#fff; transition: transform .9s .35s; }
.crew-bl-balken i { background:linear-gradient(#ff8fa3,#c9184a); transition: transform .45s; }
.crew-bl-pz { flex:none; color:#fff; min-width:2.6em; text-align:right; font-variant-numeric:tabular-nums; }
.crew-bl-zeit { flex:none; color:#ffd166; font-variant-numeric:tabular-nums; }
.crew-bossleiste.crew-knapp .crew-bl-zeit { color:#ff8fa3; }
html .bx-frameless .crew-bossleiste { border-color:#cdb4ff88 !important; }
html .bx-frameless .crew-bl-balken { border-color:#fff4 !important; }

.crew-kugel { width:0; height:0; animation: crew-kugel-x .7s linear forwards; }
.crew-kugel i { position:absolute; left:calc(var(--g) * -.08px); top:calc(var(--g) * -.08px); width:calc(var(--g) * .16px); height:calc(var(--g) * .16px);
  border-radius:50%; background: radial-gradient(circle at 35% 30%, #8d99ae, #14213d 60%); box-shadow:0 0 0 2px #0006;
  animation: crew-kugel-y .7s forwards; }
@keyframes crew-kugel-x { to { transform: translateX(var(--dx)); } }
@keyframes crew-kugel-y { 0% { transform: translateY(0); animation-timing-function: ease-out; }
  45% { transform: translateY(var(--hoch)); animation-timing-function: ease-in; } 100% { transform: translateY(var(--dy)); } }
.crew-knall { font-size:calc(var(--g) * .34px); animation: crew-knall .5s ease-out forwards; }
@keyframes crew-knall { 0% { transform: scale(.2); } 40% { transform: scale(1.25); } 100% { transform: scale(1); opacity:0; } }
.crew-welle { position:absolute; left:0; bottom:0; width:calc(var(--ww) * 1px); height:calc(var(--g) * .8px); z-index:2147482000; pointer-events:none;
  transform: translateX(calc(var(--von) * 1px)); animation: crew-welle 1.6s linear forwards; }
.crew-welle svg { display:block; width:100%; height:100%; }
@keyframes crew-welle { 0% { transform: translateX(calc(var(--von) * 1px)); opacity:0; } 8% { opacity:.95; } 85% { opacity:.95; }
  100% { transform: translateX(calc(var(--bis) * 1px)); opacity:0; } }
.crew-wind { font-size:calc(var(--g) * .3px); animation: crew-wind .8s ease-out forwards; }
@keyframes crew-wind { to { transform: translateX(calc(var(--g) * -1.6px)) scaleX(1.4); opacity:0; } }
.crew-angriff { padding:.2em .7em .24em; border-radius:.55em; background:#5f3dc4; border:.11em solid #fff;
  font-size:calc(var(--g) * .15px * var(--bx-fs, 1)); box-shadow:0 .22em 0 #0005; animation: crew-perk 1.6s cubic-bezier(.2,1.6,.4,1) forwards; }
.crew-konfetti { width:calc(var(--g) * .07px); height:calc(var(--g) * .11px); border-radius:2px; background:var(--kf);
  animation: crew-konfetti var(--kd, 2.6s) cubic-bezier(.3,.6,.6,1) var(--kv, 0s) both; }
@keyframes crew-konfetti { 0% { transform: translate(0,0) rotate(0); opacity:1; } 85% { opacity:1; }
  100% { transform: translate(var(--x), var(--y)) rotate(var(--r)); opacity:0; } }
.crew-siegbanner { padding:.3em .9em .36em; border-radius:.55em; color:#14213d; background:linear-gradient(#ffe8a3,#ffd166);
  border:.1em solid #fff; box-shadow:0 .22em 0 #0005; text-align:center; line-height:1.15;
  font-size:calc(clamp(13px, var(--g) * .2px, 44px) * var(--bx-fs, 1)); animation: crew-perk 4.2s cubic-bezier(.2,1.6,.4,1) forwards; }
.crew-siegbanner small { display:block; margin-top:.2em; font-size:.55em; color:#7b2cbf; }
html .bx-frameless .crew-siegbanner, html .bx-frameless .crew-angriff { border-color:#fff !important; }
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

/**
 * Wann welcher Duell-Schritt abgespielt wird (ms nach dem `kampf`-Ereignis):
 * erst der Anlauf, dann SCHRITT_MS je Schritt — derselbe Takt, mit dem der
 * Service das Kampf-Ende ausrechnet (`schritte.length × 1100 + 3000`).
 * @returns {Array<{beiMs:number, schritt:object}>}
 */
export function kampfZeitplan(schritte) {
  if (!Array.isArray(schritte)) return [];
  return schritte.map((schritt, i) => ({ beiMs: ANLAUF_MS + i * SCHRITT_MS, schritt }));
}

/** Käpt'n-ExE-Ebene über der lila Eidechse: Mantel, großer Dreispitz, böse Augenbrauen. */
function bossEbeneSvg() {
  return '<svg viewBox="0 0 200 200" aria-hidden="true">'
    // Mantel (hinten/links und vorn/rechts offen, Bauch bleibt sichtbar) + Knöpfe + Schulterstück
    + '<path d="M72 118 Q50 138 50 174 L94 176 Q86 148 98 124 Z" fill="#9d1c3c" stroke="#5c0f24" stroke-width="3.5" stroke-linejoin="round"/>'
    + '<path d="M124 121 Q142 128 147 150 Q150 164 146 176 L124 176 Q130 150 124 121 Z" fill="#9d1c3c" stroke="#5c0f24" stroke-width="3.5" stroke-linejoin="round"/>'
    + '<path d="M70 120 Q100 134 132 121" fill="none" stroke="#ffd166" stroke-width="4.5" stroke-linecap="round"/>'
    + '<circle cx="90" cy="140" r="3.4" fill="#ffd166" stroke="#a8681a" stroke-width="1.5"/><circle cx="88" cy="155" r="3.4" fill="#ffd166" stroke="#a8681a" stroke-width="1.5"/><circle cx="88" cy="169" r="3.4" fill="#ffd166" stroke="#a8681a" stroke-width="1.5"/>'
    + '<ellipse cx="70" cy="123" rx="15" ry="6.5" fill="#ffd166" stroke="#a8681a" stroke-width="2.5"/>'
    + '<path d="M58 127 v7 M64 128 v8 M70 129 v8 M76 128 v8 M82 127 v7" stroke="#ffd166" stroke-width="2.5" stroke-linecap="round"/>'
    // böse Augenbrauen
    + '<path d="M82 64 L113 76 M159 62 L128 75" stroke="#2a1460" stroke-width="8" stroke-linecap="round"/>'
    // großer Dreispitz mit Feder und Totenkopf
    + '<path d="M150 22 Q178 -6 198 2 Q182 10 162 30 Z" fill="#ef476f" stroke="#9d1c3c" stroke-width="2.5" stroke-linejoin="round"/>'
    + '<path d="M38 62 Q50 20 90 16 Q118 -8 148 16 Q188 20 196 62 Q164 44 118 46 Q72 44 38 62Z" fill="#1b1b2f" stroke="#000" stroke-width="3.5" stroke-linejoin="round"/>'
    + '<path d="M46 56 Q80 36 118 38 Q158 36 188 56" fill="none" stroke="#ffd166" stroke-width="5" stroke-linecap="round"/>'
    + '<path d="M105 39 L131 15 M131 39 L105 15" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/>'
    + '<circle cx="118" cy="25" r="9" fill="#fff"/><circle cx="114.5" cy="24" r="2.2" fill="#1b1b2f"/><circle cx="121.5" cy="24" r="2.2" fill="#1b1b2f"/>'
    + '<path d="M115 31 h6" stroke="#1b1b2f" stroke-width="1.6"/>'
    + '</svg>';
}

// ── Eine Figur ────────────────────────────────────────────────────────────

let svgZaehler = 0;

function el(tag, klasse, text) {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  if (text != null) e.textContent = text;
  return e;
}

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
    // Jede blinzelt im eigenen Takt (sonst alle gleichzeitig, weil zugleich erzeugt).
    el.style.setProperty('--blinz', `${(-Math.random() * 4.3).toFixed(2)}s`);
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
    if (istInfinite()) {
      // Thema „Infinite“: fester Sprite je Zuschauer statt Eidechse (Farbe/Hut spielen keine Rolle)
      if (!this.spriteGesetzt) {
        const img = document.createElement('img');
        img.className = 'crew-sprite'; img.alt = ''; img.src = spriteFuer(this.id);
        img.style.cssText = 'display:block;width:100%;height:100%;object-fit:contain;object-position:50% 100%;filter:drop-shadow(0 0 10px rgba(139,92,255,.6))';
        this.huelle.innerHTML = ''; this.huelle.appendChild(img); this.spriteGesetzt = true;
      }
    } else if (info.farbe !== this.info.farbe || info.hut !== this.info.hut) {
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
    // `bis` = noch fehlende XP (Service: levelAusXp) → Bedarf des Levels = xp + bis.
    const bedarf = xp + bis;
    const anteil = bedarf > 0 ? Math.max(0, Math.min(1, xp / bedarf)) : 0;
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

  // ── Kampf ──
  /** Lebensleiste einblenden (Element entsteht beim ersten Kampf). */
  hpZeigen(prozent = 100) {
    if (!this.hp) {
      this.hp = document.createElement('div'); this.hp.className = 'crew-hp';
      this.hpU = document.createElement('u'); this.hpU.className = 'crew-hp-u';
      this.hpI = document.createElement('i'); this.hpI.className = 'crew-hp-i';
      this.hp.appendChild(this.hpU); this.hp.appendChild(this.hpI);
      this.el.appendChild(this.hp);
    }
    this.setzeHp(prozent);
    this.el.classList.add('crew-kampf');
  }

  hpWeg() {
    this.el.classList.remove('crew-kampf');
  }

  /** Füllung springt, der weiße Nachlauf-Balken folgt verzögert (CSS-Übergang). */
  setzeHp(prozent) {
    if (!this.hp) return;
    const p = Math.max(0, Math.min(100, Number(prozent) || 0));
    const s = `scaleX(${Math.round(p * 10) / 1000})`;
    this.hpI.style.transform = s;
    this.hpU.style.transform = s;
    this.hp.classList.toggle('crew-niedrig', p < 35);
  }

  /** Umkippen bis `bisUm` (X-Augen + kreisende Sterne). Späteres koAn verlängert/verkürzt. */
  koAn(bisUm) {
    const jetzt = Date.now();
    this.koBis = Math.min(Number(bisUm) || 0, jetzt + KO_MAX_MS);
    if (this.koBis <= jetzt) { this.koAus(); return; }
    this.anhalten();
    if (!this.el.classList.contains('crew-ko')) {
      this.el.classList.add('crew-ko');
      const st = this.sterne = document.createElement('div'); st.className = 'crew-sterne';
      for (const z of ['⭐', '💫', '⭐']) { const i = document.createElement('i'); i.textContent = z; st.appendChild(i); }
      this.dreh.appendChild(st);
    }
    this.crew.nach(this.koBis - jetzt + 20, () => { if (Date.now() >= this.koBis) this.koAus(); });
  }

  koAus() {
    this.koBis = 0;
    this.el.classList.remove('crew-ko');
    if (this.sterne) { this.sterne.remove(); this.sterne = null; }
  }

  istKo() {
    return this.el.classList.contains('crew-ko');
  }

  zungeRaus() {
    const z = this.huelle.querySelector('.zunge');
    if (!z) return;
    z.classList.remove('crew-raus');
    void this.el.offsetWidth;
    z.classList.add('crew-raus');
    this.crew.nach(550, () => z.classList.remove('crew-raus'));
  }

  /** ⚔️ über dem Kopf, solange eine Herausforderung offen ist. */
  rufZeigen() {
    if (this.ruf) return;
    this.ruf = document.createElement('div'); this.ruf.className = 'crew-ruf'; this.ruf.textContent = '⚔️';
    this.el.appendChild(this.ruf);
  }

  rufWeg() {
    if (this.ruf) { this.ruf.remove(); this.ruf = null; }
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
    // Effekt-Ebene (Zahlen, Funken, Banner) über allen Figuren.
    this.fxEbene = document.createElement('div');
    this.fxEbene.className = 'crew-fx-ebene';
    this.el.appendChild(this.fxEbene);
    this.kampf = null;     // laufendes Duell (Sperre)
    this.boss = null;      // laufender Boss-Kampf (Sperre)
    this.herausf = null;   // offene Herausforderung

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
    this.schildPx = schild;
    this.el.style.setProperty('--schild', String(Math.round(schild)));
    this.el.style.setProperty('--luft', String(Math.round(this.luft)));
    // Die zuletzt Aktiven bleiben an Deck, der Rest geht unter Deck.
    const reihe = [...da].sort((a, b) => b.aktivUm - a.aktivUm);
    reihe.forEach((f, i) => f.el.classList.toggle('crew-unterdeck', i >= sichtbar));
    const maxX = this.deckMaxX();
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
      this.standNachziehen(this.stand);
      if (this.aktiv) this.laufStarten();
      return;
    }
    if (this.boss && !this.boss.el) this.bossSicher(() => this.bossBauen(true));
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
    const maxX = this.deckMaxX();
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
      const maxX = this.deckMaxX();
      for (const f of this.figuren.values()) {
        if (f.weg || f.el.classList.contains('crew-unterdeck')) continue;
        if (f.gehtBis && jetzt >= f.gehtBis) {
          f.setzeX(f.x);
          f.ruheBis = jetzt + 1200 + Math.random() * 2600;
        } else if (!f.gehtBis && jetzt >= f.ruheBis && jetzt >= f.redetBis && !f.gesperrt && !(f.koBis > jetzt)) {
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

  /** Zufälliges Laufziel, möglichst weit weg von den anderen (wenig Gedränge),
   *  nie in eine Sperrzone (Duell-Arena) oder durch sie hindurch. Findet sich
   *  nichts, bleibt sie stehen. */
  freiesZiel(f, maxX) {
    const andere = [...this.figuren.values()]
      .filter((o) => o !== f && !o.weg && !o.el.classList.contains('crew-unterdeck'))
      .map((o) => o.x);
    const zonen = this.sperrZonen();
    const von = f.aktuellX();
    // Weder in der Zone stehen noch quer durch sie hindurchlaufen.
    const frei = (x) => !zonen.some(([l, r]) => (x + this.g > l && x < r)
      || (von + this.g <= l && x >= r) || (von >= r && x + this.g <= l));
    let bestes = null;
    let abstand = -1;
    for (let i = 0; i < 10; i++) {
      const x = RAND + Math.random() * Math.max(0, maxX - RAND);
      if (!frei(x)) continue;
      const naechste = andere.length ? Math.min(...andere.map((o) => Math.abs(o - x))) : Infinity;
      if (naechste > abstand) { abstand = naechste; bestes = x; }
    }
    return bestes ?? f.x;
  }

  /** Rechter Rand fürs Laufen: steht der Boss an Deck, bleibt die Crew links von ihm. */
  deckMaxX() {
    const max = Math.max(RAND, this.W - this.g - RAND);
    const b = this.boss;
    if (!b || !b.bg) return max;
    return Math.max(RAND, Math.min(max, b.x + b.bg * 0.12 - this.g * 0.85));
  }

  /** Bereiche [links, rechts], in die gerade niemand hineinlaufen soll. */
  sperrZonen() {
    return this.kampf && this.kampf.zone ? [this.kampf.zone] : [];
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

  // ── Effekte ──
  /** Figur mit dieser ID, falls an Deck. */
  fig(id) {
    if (typeof id !== 'string') return null;
    const f = this.figuren.get(id);
    return f && !f.weg ? f : null;
  }

  /**
   * Effekt-Element mittig auf (x, y) in der Box, nach `ms` wieder weg.
   * Standard: so verschoben, dass es ganz in der Box bleibt. Inhalt ist Text
   * (textContent) oder eine Liste fertiger Knoten; `opts.html` nur für feste SVGs.
   */
  fx(klasse, inhalt, x, y, ms, opts = {}) {
    if (!this.W || !this.H || !this.fxEbene) return null;
    const aussen = el('div', 'crew-fx');
    const d = el('div', klasse);
    if (opts.html) d.innerHTML = opts.html;
    else if (Array.isArray(inhalt)) for (const k of inhalt) d.appendChild(k);
    else if (inhalt) d.textContent = String(inhalt);
    aussen.appendChild(d);
    this.fxEbene.appendChild(aussen);
    let px = x;
    let py = y;
    if (opts.klemmen !== false) {
      const w = Number(aussen.offsetWidth) || 0;
      const h = Number(aussen.offsetHeight) || 0;
      if (opts.rechts) px = x - w / 2;
      px = w > this.W - 2 * RAND ? this.W / 2 : Math.max(RAND + w / 2, Math.min(this.W - RAND - w / 2, px));
      py = h > this.H - 2 * RAND ? this.H / 2 : Math.max(RAND + h / 2, Math.min(this.H - RAND - h / 2, py));
    }
    aussen.style.left = `${Math.round(px)}px`;
    aussen.style.top = `${Math.round(py)}px`;
    this.nach(ms, () => aussen.remove());
    return d;
  }

  kopfX(f) { return f.aktuellX() + this.g / 2; }

  /** Schwebender Text über dem Kopf (+XP, AUSGEWICHEN!). */
  fxText(f, text, ms = 1300) {
    return this.fx('crew-zahl crew-text', text, this.kopfX(f), this.H - this.g * 0.95, ms);
  }

  /** Perk-Pille über Namensschild und Lebensleiste. */
  pille(f, text, farbe, ms = 1500) {
    const g = this.g;
    const ueberLeiste = this.H - g - (this.schildPx || 0) - Math.max(6, g * 0.09) - 6;
    const d = this.fx('crew-perk', text, this.kopfX(f), ueberLeiste - g * 0.13, ms);
    if (d) d.style.setProperty('--pf', farbe);
    return d;
  }

  /** Bildwackeln — nur die Crew-Ebene in der Box, nie das ganze Overlay. */
  wackeln() {
    this.el.classList.remove('crew-wackel');
    void this.el.offsetWidth;
    this.el.classList.add('crew-wackel');
    this.nach(400, () => this.el.classList.remove('crew-wackel'));
  }

  /** Treffer an einer Figur: Sternfunke, Comic-Wort, Schadenszahl (Krit groß + Wackeln). */
  einschlag(f, richtung, wert, krit) {
    const g = this.g;
    const x = this.kopfX(f) - richtung * g * 0.18;
    this.fx('crew-funke', '', x, this.H - g * 0.45, 500, { html: FUNKE_SVG, klemmen: false });
    this.fx('crew-zack', krit ? 'KRITISCH!' : KOMIK[Math.floor(Math.random() * KOMIK.length)], x - richtung * g * 0.38, this.H - g * 0.95, 600);
    f.klasse('crew-getroffen', 420);
    this.fx(`crew-zahl${krit ? ' crew-krit' : ''}`, `-${wert}`, this.kopfX(f) + richtung * g * 0.15, this.H - g * 0.7, 1100);
    if (krit) this.wackeln();
  }

  // ── Herausforderung ──
  herausforderung(p) {
    this.herausforderungWeg();
    const fa = this.fig(p.a);
    const fb = this.fig(p.b);
    if (!fa || !fb || fa === fb) return;
    const jetzt = Date.now();
    this.figurNachVorn(fa); this.figurNachVorn(fb);
    fa.anhalten(); fb.anhalten();
    fa.schau(fb.x >= fa.x ? 1 : -1);
    fb.schau(-fa.blick);
    fa.ruheBis = Math.max(fa.ruheBis, jetzt + 2500);
    fb.ruheBis = Math.max(fb.ruheBis, jetzt + 2500);
    fb.rufZeigen();
    const bis = Number(p.bisUm);
    const ms = Number.isFinite(bis) ? Math.max(500, Math.min(35000, bis - jetzt)) : 30000;
    const t = this.nach(ms, () => { if (this.herausf && this.herausf.timer === t) this.herausforderungWeg(); });
    this.herausf = { a: fa.id, b: fb.id, fb, timer: t };
  }

  /** Service meldet: Anfrage abgelehnt/verfallen/verworfen → Marker sofort weg (nur dieses Paar). */
  herausforderungEnde(p) {
    const h = this.herausf;
    if (h && h.a === p.a && h.b === p.b) this.herausforderungWeg();
  }

  herausforderungWeg() {
    const h = this.herausf;
    if (!h) return;
    this.herausf = null;
    clearTimeout(h.timer); this.timers.delete(h.timer);
    h.fb.rufWeg();
  }

  // ── Duell ──
  get kampfLaeuft() { return !!this.kampf; }

  /** Timer, der nur im laufenden Duell feuert. Wirft der Rumpf, fällt die Sperre sofort. */
  kampfNach(ms, f) {
    const k = this.kampf;
    if (!k) return;
    const t = this.nach(ms, () => {
      k.timers.delete(t);
      if (this.kampf !== k) return;
      try { f(); } catch (err) {
        console.warn('[crew-eidechsen] Duell abgebrochen:', err && err.message ? err.message : err);
        this.kampfAufraeumen();
      }
    });
    k.timers.add(t);
  }

  kampfStarten(p) {
    const e = p.ergebnis && typeof p.ergebnis === 'object' ? p.ergebnis : null;
    if (typeof p.a !== 'string' || typeof p.b !== 'string' || !e) return;
    this.kampfAufraeumen();
    this.herausforderungWeg();
    const schritte = Array.isArray(e.schritte) ? e.schritte : [];
    const k = this.kampf = { a: p.a, b: p.b, timers: new Set(), hp: {}, max: {}, sieger: e.sieger, verlierer: e.verlierer, underdog: null, zone: null };
    // Notbremse: Kommt kein kampf-ende, fällt die Sperre trotzdem.
    k.notbremse = this.nach(schritte.length * SCHRITT_MS + NACHLAUF_MS + KAMPF_NOTBREMSE_MS, () => {
      if (this.kampf === k) this.kampfAufraeumen();
    });
    try {
      const start = e.lebenStart && typeof e.lebenStart === 'object' ? e.lebenStart : {};
      for (const id of [p.a, p.b]) {
        const v = Number(start[id]);
        k.max[id] = v > 0 ? v : 100;
        k.hp[id] = k.max[id];
      }
      const u = e.underdog;
      if (u && typeof u.id === 'string' && Number(u.bonus) > 0) k.underdog = { id: u.id, prozent: Math.round(Number(u.bonus) * 100) };
      const infos = Array.isArray(p.figuren) ? p.figuren.filter((o) => o && typeof o.id === 'string') : [];
      this.kampfAufstellen(k, infos, false);
      for (const { beiMs, schritt } of kampfZeitplan(schritte)) this.kampfNach(beiMs, () => this.kampfSchritt(schritt));
    } catch (err) {
      console.warn('[crew-eidechsen] Duell nicht gestartet:', err && err.message ? err.message : err);
      this.kampfAufraeumen();
    }
  }

  /** Overlay neu geladen mitten im Duell: beide stehen sich gegenüber, bis der Stand es beendet. */
  kampfStandZeigen(sk) {
    const k = this.kampf = { a: sk.a, b: sk.b, timers: new Set(), hp: {}, max: {}, underdog: null, zone: null, nurStand: true };
    k.notbremse = this.nach(60 * SCHRITT_MS + NACHLAUF_MS + KAMPF_NOTBREMSE_MS, () => {
      if (this.kampf === k) this.kampfAufraeumen();
    });
    try { this.kampfAufstellen(k, [], true); } catch (err) {
      console.warn('[crew-eidechsen] Duell-Stand nicht gezeigt:', err && err.message ? err.message : err);
      this.kampfAufraeumen();
    }
  }

  kaempferInfo(id, infos) {
    const f = this.figuren.get(id);
    const i = f ? f.info : infos.find((o) => o.id === id);
    return { name: i && typeof i.name === 'string' && i.name ? i.name : 'Matrose', level: i && Number.isFinite(Number(i.level)) ? Number(i.level) : 1 };
  }

  /** Banner zeigen, beide aufeinander zulaufen lassen, Zuschauer aus der Arena schieben. */
  kampfAufstellen(k, infos, nurStand) {
    const fa = this.fig(k.a);
    const fb = this.fig(k.b);
    for (const f of [fa, fb]) if (f) { f.gesperrt = true; this.figurNachVorn(f); f.anhalten(); }
    // Wer links steht, bleibt links (niemand läuft durch den anderen hindurch).
    let [links, rechts, idL, idR] = [fa, fb, k.a, k.b];
    if (fa && fb && fb.aktuellX() < fa.aktuellX()) [links, rechts, idL, idR] = [fb, fa, k.b, k.a];
    this.bannerZeigen(this.kaempferInfo(idL, infos), idL, this.kaempferInfo(idR, infos), idR, k.underdog);
    if (!this.W || (!fa && !fb)) return;
    const g = this.g;
    const maxX = this.deckMaxX();
    const abstand = g * 1.45;
    let lx;
    let rx;
    if (links && rechts) {
      const mitte = (links.aktuellX() + rechts.aktuellX()) / 2;
      lx = Math.max(RAND, Math.min(mitte - abstand / 2, Math.max(RAND, maxX - abstand)));
      rx = Math.min(maxX, lx + abstand);
    } else {
      lx = rx = (links || rechts).aktuellX();
    }
    k.zone = [lx - g * 0.15, rx + g * 1.15];
    const hin = (f, x, blick) => {
      if (!f) return;
      const weite = Math.abs(x - f.aktuellX());
      if (weite >= 2) f.gehZu(x, Math.max(g, weite / 0.95));
      this.kampfNach(1000, () => {
        f.setzeX(x);
        f.schau(links && rechts ? blick : f.blick);
        if (!nurStand) f.hpZeigen(100);
      });
    };
    hin(links, lx, 1);
    hin(rechts, rx, -1);
    this.arenaRaeumen(k, maxX);
  }

  /** Zuschauer in der Arena gehen an eine freie Stelle (außerhalb der Zone, weg von Nachbarn). */
  arenaRaeumen(k, maxX) {
    const [l, r] = k.zone;
    const g = this.g;
    const jetzt = Date.now();
    for (const o of this.figuren.values()) {
      if (o.weg || o.gesperrt || o.id === k.a || o.id === k.b || o.el.classList.contains('crew-unterdeck')) continue;
      const x = o.aktuellX();
      if (!(x + g > l && x < r)) continue;
      const ziel = this.freiesZiel(o, maxX);
      if (ziel === o.x) continue;
      o.gehZu(ziel, g * 1.3);
      o.ruheBis = jetzt + 2500;
    }
  }

  bannerZeigen(l, idL, r, idR, underdog) {
    this.bannerWeg(true);
    if (!this.fxEbene) return;
    const b = el('div', 'crew-kbanner');
    const seite = (info, id) => {
      const s = el('span', 'crew-kb-seite');
      const z = el('span', 'crew-kb-zeile');
      z.appendChild(el('span', 'crew-kb-name', info.name));
      z.appendChild(el('b', null, `Lvl ${info.level}`));
      s.appendChild(z);
      if (underdog && underdog.id === id) s.appendChild(el('small', null, `Underdog-Bonus +${underdog.prozent} % 💪`));
      return s;
    };
    b.appendChild(seite(l, idL));
    b.appendChild(el('span', 'crew-kb-vs', '⚔️'));
    b.appendChild(seite(r, idR));
    this.fxEbene.appendChild(b);
    void b.offsetWidth;
    b.classList.add('crew-da');
    this.kbanner = b;
  }

  /** Banner zeigt kurz den Sieger, dann blendet es aus. */
  bannerSieg(name) {
    const b = this.kbanner;
    if (!b) return;
    b.innerHTML = '';
    b.appendChild(el('span', 'crew-kb-sieg', `🏆 ${name} siegt!`));
    this.nach(1500, () => { if (this.kbanner === b) this.bannerWeg(); });
  }

  bannerWeg(sofort = false) {
    const b = this.kbanner;
    if (!b) return;
    this.kbanner = null;
    if (sofort) { b.remove(); return; }
    b.classList.remove('crew-da');
    this.nach(650, () => b.remove());
  }

  kampfSchritt(s) {
    if (!s || typeof s !== 'object') return;
    switch (s.art) {
      case 'treffer':
      case 'krit':
        this.kampfTreffer(s, s.art === 'krit');
        break;
      case 'ausweichen':
        this.kampfAusweichen(s);
        break;
      case 'perk':
        this.kampfPerk(s);
        break;
      case 'heilung':
        this.kampfHeilung(s);
        break;
      case 'ko': {
        const f = this.fig(s.wer);
        if (f) f.koAn(Date.now() + KO_MAX_MS); // kampf-ende verkürzt es
        break;
      }
      default:
        break;
    }
  }

  /** Angreifer macht einen Ausfallschritt; Richtung zum Ziel. */
  ausfall(von, an) {
    const r = an.aktuellX() >= von.aktuellX() ? 1 : -1;
    von.schau(r);
    von.klasse('crew-ausfall', 450);
    return r;
  }

  kampfTreffer(s, krit) {
    const k = this.kampf;
    const an = this.fig(s.an);
    if (!an) return;
    const von = this.fig(s.von);
    let richtung = 1;
    if (von && von !== an) {
      if (k.underdog && k.underdog.id === s.von && !k.underdogGezeigt) {
        k.underdogGezeigt = true;
        this.pille(von, `💪 Underdog +${k.underdog.prozent} %`, '#118ab2');
      }
      richtung = this.ausfall(von, an);
    }
    this.kampfNach(von ? 220 : 0, () => {
      const max = k.max[s.an] || 100;
      const wert = Math.max(0, Math.round(Number(s.wert) || 0));
      const leben = Number.isFinite(Number(s.lebenAn)) ? Number(s.lebenAn) : Math.max(0, (k.hp[s.an] ?? max) - wert);
      k.hp[s.an] = leben;
      this.einschlag(an, richtung, wert, krit);
      an.setzeHp((leben / max) * 100);
    });
  }

  kampfAusweichen(s) {
    const an = this.fig(s.an);
    if (!an) return;
    const von = this.fig(s.von);
    if (von && von !== an) this.ausfall(von, an);
    this.kampfNach(von ? 220 : 0, () => {
      an.klasse('crew-ausweichen', 800);
      this.fxText(an, 'AUSGEWICHEN!', 1100);
    });
  }

  kampfPerk(s) {
    const f = this.fig(s.wer);
    const perk = Object.prototype.hasOwnProperty.call(PERK_ANZEIGE, s.perk) ? PERK_ANZEIGE[s.perk] : null;
    if (!f || !perk) return;
    this.pille(f, perk.text, perk.farbe);
    if (s.perk === 'peitsche') f.klasse('crew-wirbel', 650);
    else if (s.perk === 'zunge') f.zungeRaus();
    else if (s.perk === 'sonnenbad') f.klasse('crew-sonne', 1000);
  }

  /** Angezeigt wird, was wirklich dazukam (Leben vorher → nachher), nicht der Nennwert. */
  kampfHeilung(s) {
    const k = this.kampf;
    const f = this.fig(s.wer);
    if (!f) return;
    const max = k.max[s.wer] || 100;
    const vorher = k.hp[s.wer] ?? max;
    const leben = Number.isFinite(Number(s.leben)) ? Number(s.leben) : Math.min(max, vorher + (Number(s.wert) || 0));
    const plus = Math.round(leben - vorher);
    k.hp[s.wer] = leben;
    f.setzeHp((leben / max) * 100);
    if (plus > 0) {
      this.fx('crew-zahl crew-heil', `+${plus}`, this.kopfX(f), this.H - this.g * 0.7, 1100);
      f.klasse('crew-heilt', 900);
    }
  }

  kampfEnde(p) {
    const k = this.kampf;
    const sieger = typeof p.sieger === 'string' ? p.sieger : k && k.sieger;
    const verlierer = typeof p.verlierer === 'string' ? p.verlierer : k && k.verlierer;
    this.kampfAufraeumen(true);
    const xp = p.xp && typeof p.xp === 'object' ? p.xp : {};
    const jetzt = Date.now();
    const fs = this.fig(sieger);
    const fv = this.fig(verlierer);
    if (fs) {
      if (fs.istKo()) fs.koAus();
      fs.klasse('crew-jubel', 1400);
      const n = Number(xp[sieger]);
      if (n > 0) this.fxText(fs, `+${n} XP`);
      fs.haeutungAb = jetzt + 2000;
      this.bannerSieg(fs.info.name);
    } else {
      this.bannerWeg();
    }
    if (fv) {
      if (fv.istKo()) fv.koAn(jetzt + 2200);
      const n = Number(xp[verlierer]);
      if (n > 0) this.fx('crew-zahl crew-text', `+${n} XP fürs Mitkämpfen`, this.kopfX(fv), this.H - this.g * 0.75, 1300);
      fv.haeutungAb = jetzt + 2000;
    }
  }

  /** Sperre lösen. `sanft` (normales Ende): Banner und K.o. bleiben kurz stehen. */
  kampfAufraeumen(sanft = false) {
    const k = this.kampf;
    if (!k) return;
    this.kampf = null;
    for (const t of k.timers) { clearTimeout(t); this.timers.delete(t); }
    clearTimeout(k.notbremse); this.timers.delete(k.notbremse);
    if (!sanft) this.bannerWeg();
    const jetzt = Date.now();
    for (const id of [k.a, k.b]) {
      const f = this.figuren.get(id);
      if (!f) continue;
      f.gesperrt = false;
      f.hpWeg();
      f.ruheBis = jetzt + 1500 + Math.random() * 1500;
      if (!sanft && f.istKo()) f.koAus();
    }
  }

  // ── Level-Aufstieg = Häutung ──
  levelAufstieg(f, p) {
    const level = Number(p.level);
    if (!Number.isFinite(level)) return;
    const zeigen = () => {
      f.aktualisieren({ ...f.info, level, titel: p.titel ?? f.info.titel });
      this.haeutung(f, level, p);
    };
    const warte = (f.haeutungAb || 0) - Date.now();
    if (warte > 0) this.nach(warte, () => { if (!f.weg) zeigen(); });
    else zeigen();
  }

  haeutung(f, level, p) {
    if (!this.W) return;
    const g = this.g;
    f.klasse('crew-haeutung', 1100);
    const x = this.kopfX(f);
    const y = this.H - g * 0.45;
    this.fx('crew-ring', '', x, y, 800, { klemmen: false });
    const farben = PALETTE[f.info.farbe] || PALETTE.gruen;
    for (let i = 0; i < 18; i++) {
      const d = this.fx('crew-splitter', '', x, y, 1000, { klemmen: false });
      if (!d) break;
      const w = Math.random() * Math.PI * 2;
      const r = g * (0.55 + Math.random() * 0.55);
      d.style.setProperty('--sf', farben[i % 3]);
      d.style.setProperty('--x', `${Math.round(Math.cos(w) * r)}px`);
      d.style.setProperty('--y', `${Math.round(Math.sin(w) * r - g * 0.35)}px`);
      d.style.setProperty('--r', `${Math.round(Math.random() * 720 - 360)}deg`);
    }
    const zeilen = [el('span', null, `✨ LEVEL ${level} – Häutung! ✨`)];
    if (Array.isArray(p.perkAngebot) && p.perkAngebot.length) {
      const befehl = typeof p.perkBefehl === 'string' && /^![\p{L}\p{N}_-]{1,30}$/u.test(p.perkBefehl) ? p.perkBefehl : '!perk';
      zeilen.push(el('small', null, `Neuer Perk frei: ${befehl}`));
    }
    const neu = Array.isArray(p.neueSachen) ? p.neueSachen.filter((s) => typeof s === 'string' && s) : [];
    if (neu.length) zeilen.push(el('small', null, `Neu: ${neu.join(', ')}`));
    this.fx('crew-lvlbanner', zeilen, x, this.H - g - (this.schildPx || 0) - g * 0.3, 2800);
  }

  // ── Boss ──
  get bossLaeuft() { return !!this.boss; }

  /** Timer, der nur im laufenden Boss-Kampf feuert (ms ≤ 0: sofort). Wirft der Rumpf, wird der Boss abgebaut. */
  bossNach(ms, f) {
    const lauf = () => {
      try { f(); } catch (err) {
        console.warn('[crew-eidechsen] Boss-Kampf abgebrochen:', err && err.message ? err.message : err);
        this.bossAbbauen();
      }
    };
    if (ms <= 0) { lauf(); return; }
    const b = this.boss;
    if (!b) return;
    const t = this.nach(ms, () => { b.timers.delete(t); if (this.boss === b) lauf(); });
    b.timers.add(t);
  }

  bossEreignisse(liste) {
    if (!Array.isArray(liste)) return;
    let verz = 0;
    const jetzt = Date.now();
    for (const e of liste) {
      if (!e || typeof e !== 'object') continue;
      switch (e.art) {
        case 'start': this.bossNach(0, () => this.bossStart(e)); break;
        case 'treffer': this.bossNach(verz, () => this.bossTreffer(e)); verz += 320; break;
        case 'schlag': this.bossNach(verz, () => this.bossSchlag(e)); break;
        case 'ko': this.bossNach(verz, () => this.bossKo(e)); break;
        case 'ende': {
          if (!this.boss) break; // Ende ohne Start: nichts zu zeigen
          const ab = verz + 200;
          this.boss.endeKommt = true; // folgender Stand (boss: null) bricht die Feier nicht ab
          // Die XP-Ereignisse kommen direkt hinterher — ihre Zahl erscheint nach dem Banner.
          for (const id of Array.isArray(e.teilnehmer) ? e.teilnehmer : []) {
            const f = this.fig(id);
            if (f) { f.xpText = { ab: jetzt + ab + 900, bis: jetzt + ab + 6000 }; f.haeutungAb = jetzt + ab + 2200; }
          }
          this.bossNach(ab, () => this.bossEnde(e));
          break;
        }
        default: break;
      }
    }
  }

  bossStart(e) {
    const endeUm = Number(e.endeUm);
    if (this.boss) { if (Number.isFinite(endeUm)) this.boss.endeUm = endeUm; return; }
    this.bossZeigen(Number.isFinite(endeUm) ? endeUm : Date.now() + BOSS_DAUER_ERSATZ_MS, 100, false);
  }

  bossZeigen(endeUm, prozent, sofort) {
    this.boss = { endeUm, prozent: Number.isFinite(prozent) ? prozent : 100, timers: new Set(), x: 0, bg: 0, el: null, leiste: null, endet: false, endeKommt: false, namen: {}, aufprall: new Map(), n: ++svgZaehler };
    this.bossSicher(() => { this.bossBauen(sofort); this.bossTakt(); });
  }

  /** Aufbau/Uhr abgesichert: Wirft etwas, wird der Boss abgebaut (sonst bliebe die Sperre ohne Notbremse stehen). */
  bossSicher(f) {
    try { f(); } catch (err) {
      console.warn('[crew-eidechsen] Boss nicht aufgebaut:', err && err.message ? err.message : err);
      this.bossAbbauen();
    }
  }

  /** Boss-Figur + Leiste bauen — erst, wenn die Box Maße hat. */
  bossBauen(sofort) {
    const b = this.boss;
    if (!b || b.el || !this.messen()) return;
    if (!this.g || !this.schildPx) this.anordnen();
    const fs = this.textFaktor();
    const leisteH = Math.max(11, Math.min(28, this.g * 0.13)) * fs * 1.9 + 8;
    const bg = b.bg = Math.round(Math.max(40, Math.min(this.g * BOSS_FAKTOR, this.H - leisteH - 6, this.W * 0.45)));
    b.x = Math.max(RAND, this.W - bg - RAND);
    const be = b.el = el('div', 'crew-boss crew-atmet');
    be.style.setProperty('--bg', String(bg));
    be.style.setProperty('--g', String(bg));
    b.dreh = el('div', 'crew-dreh');
    b.dreh.style.transform = 'scaleX(-1)'; // schaut nach links, zur Crew
    b.huelle = el('div', 'crew-huelle');
    b.huelle.innerHTML = eidechseSvg('lila', 'keiner', `boss-${b.n}`) + bossEbeneSvg();
    b.dreh.appendChild(b.huelle);
    be.appendChild(b.dreh);
    // Eigene Bahn mit Beschnitt: Ein- und Auslaufen und das Umkippen bleiben in der Box.
    b.bahn = el('div', 'crew-bossbahn');
    b.bahn.appendChild(be);
    this.el.insertBefore(b.bahn, this.fxEbene); // hinter der Crew
    if (sofort) {
      be.style.transform = `translateX(${b.x}px)`;
    } else {
      // Stapft von rechts herein.
      be.style.transform = `translateX(${this.W + 10}px)`;
      void be.offsetWidth;
      be.classList.remove('crew-atmet'); be.classList.add('crew-geht');
      be.style.transition = 'transform 1800ms linear, opacity .8s ease';
      be.style.transform = `translateX(${b.x}px)`;
      this.bossNach(1850, () => {
        be.classList.remove('crew-geht'); be.classList.add('crew-atmet');
        this.wackeln();
        this.bossSpruch('Wer entert mein Schiff?!');
      });
    }
    // Leiste oben: Name, Balken mit Nachlauf, Prozent, Restzeit.
    const l = b.leiste = el('div', 'crew-bossleiste');
    l.style.width = `${Math.round(Math.min(this.W - 8, Math.max(this.W * 0.5, 260)))}px`;
    l.appendChild(el('span', 'crew-bl-name', "☠️ Käpt'n ExE"));
    const balken = el('div', 'crew-bl-balken');
    b.balkenU = el('u'); b.balkenI = el('i');
    balken.appendChild(b.balkenU); balken.appendChild(b.balkenI);
    l.appendChild(balken);
    b.pzEl = el('b', 'crew-bl-pz');
    b.zeitEl = el('span', 'crew-bl-zeit');
    l.appendChild(b.pzEl); l.appendChild(b.zeitEl);
    // Stand vor dem Einhängen setzen: nach Overlay-Neuladen kein Nachlauf von 100 % aus.
    this.bossProzent(b.prozent);
    this.bossZeit();
    this.fxEbene.appendChild(l);
    void l.offsetWidth;
    l.classList.add('crew-da');
    // Crew macht dem Boss Platz.
    const maxX = this.deckMaxX();
    for (const f of this.figuren.values()) {
      if (f.weg || f.gesperrt || f.x <= maxX) continue;
      f.gehZu(Math.max(RAND, maxX - Math.random() * this.g * 0.6), this.g * 1.2);
      f.ruheBis = Date.now() + 2500;
    }
  }

  bossProzent(p) {
    const b = this.boss;
    if (!b) return;
    const v = Math.max(0, Math.min(100, Number(p) || 0));
    b.prozent = v;
    if (!b.balkenI) return;
    const s = `scaleX(${Math.round(v * 10) / 1000})`;
    b.balkenI.style.transform = s;
    b.balkenU.style.transform = s;
    b.pzEl.textContent = `${Math.round(v)} %`;
  }

  bossZeit() {
    const b = this.boss;
    if (!b || !b.zeitEl || b.endet) return;
    const s = Math.max(0, Math.ceil((b.endeUm - Date.now()) / 1000));
    b.zeitEl.textContent = `⏳ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    b.leiste.classList.toggle('crew-knapp', s <= 10);
  }

  /** Uhr + Notbremse (kein Ende-Ereignis → nach endeUm + Puffer abbauen). */
  bossTakt() {
    const b = this.boss;
    if (!b) return;
    if (!b.endet && Date.now() - b.endeUm > BOSS_NOTBREMSE_MS) { this.bossAbbauen(); return; }
    this.bossZeit();
    const t = this.nach(BOSS_TAKT_MS, () => { b.timers.delete(t); if (this.boss === b) this.bossTakt(); });
    b.timers.add(t);
  }

  bossKlasse(k, ms) {
    const be = this.boss && this.boss.el;
    if (!be) return;
    be.classList.remove(k);
    void be.offsetWidth;
    be.classList.add(k);
    this.bossNach(ms, () => be.classList.remove(k));
  }

  /** Sprechblase links neben dem Kopf (über dem Kopf ist kein Platz). */
  bossSpruch(text) {
    const b = this.boss;
    if (!b || !b.el) return;
    if (b.spruch && b.spruch.parentNode) b.spruch.parentNode.remove(); // nie zwei Blasen übereinander
    b.spruch = this.fx('crew-bossspruch', text, b.x + b.bg * 0.22, this.H - b.bg * 0.72, 2600, { rechts: true });
  }

  bossTreffer(e) {
    const b = this.boss;
    if (!b || b.endet) return;
    const f = this.fig(e.von);
    const springt = f && !f.istKo();
    if (f) this.figurNachVorn(f);
    if (springt) {
      f.anhalten();
      f.schau(1);
      f.klasse('crew-ausfall', 450);
      const perk = Object.prototype.hasOwnProperty.call(PERK_ANZEIGE, e.perk) ? PERK_ANZEIGE[e.perk] : null;
      if (perk) this.pille(f, perk.text, perk.farbe);
    }
    this.bossNach(springt ? 200 : 0, () => {
      if (b.el) {
        const krit = e.krit === true;
        const wert = Math.max(0, Math.round(Number(e.wert) || 0));
        const x = b.x + b.bg * (0.2 + Math.random() * 0.14);
        const y = this.H - b.bg * (0.3 + Math.random() * 0.25);
        this.fx('crew-funke', '', x, y, 500, { html: FUNKE_SVG, klemmen: false });
        this.fx(`crew-zahl${krit ? ' crew-krit' : ''}`, `-${wert}`, x - b.bg * (0.05 + Math.random() * 0.15), y - this.g * 0.25, 1100);
        if (krit) { this.fx('crew-zack', 'KRITISCH!', x - this.g * 0.4, y - this.g * 0.7, 600); this.wackeln(); }
        this.bossKlasse('crew-getroffen', 420);
      }
      if (Number.isFinite(Number(e.lebenProzent))) this.bossProzent(e.lebenProzent);
    });
  }

  bossSchlag(e) {
    const b = this.boss;
    const text = Object.prototype.hasOwnProperty.call(BOSS_ANGRIFF, e.angriff) ? BOSS_ANGRIFF[e.angriff] : null;
    if (!b || b.endet || !b.el || !text) return;
    const ziele = (Array.isArray(e.ziele) ? e.ziele : []).map((id) => this.fig(id)).filter(Boolean);
    const jetzt = Date.now();
    b.aufprall = new Map();
    this.fx('crew-angriff', text, b.x + b.bg * 0.1, this.H - b.bg * 0.88, 1600, { rechts: true });
    if (e.angriff === 'kanonensalve') {
      this.bossKlasse('crew-rueckstoss', 450);
      ziele.forEach((f, i) => {
        b.aufprall.set(f.id, jetzt + i * 160 + KUGEL_MS);
        this.bossNach(i * 160, () => this.kugel(b, f));
      });
    } else if (e.angriff === 'flutwelle') {
      this.welle(b, ziele);
    } else {
      // Schwanzfeger: Boss dreht sich, ein Windstoß fegt die vordere Reihe.
      this.bossKlasse('crew-feger', 900);
      this.fx('crew-wind', '💨', b.x + b.bg * 0.1, this.H - this.g * 0.3, 800, { klemmen: false });
      for (const f of ziele) {
        b.aufprall.set(f.id, jetzt + 450);
        this.bossNach(450, () => {
          if (f.weg) return;
          f.klasse('crew-geschleudert', 700);
          this.fx('crew-zack', 'WUSCH!', this.kopfX(f), this.H - this.g * 0.95, 600);
        });
      }
    }
  }

  /** Kanonenkugel im Bogen vom Boss auf eine Figur. */
  kugel(b, f) {
    if (f.weg || !b.el) return;
    const sx = b.x + b.bg * 0.3;
    const sy = this.H - b.bg * 0.5;
    const tx = this.kopfX(f);
    const ty = this.H - this.g * 0.5;
    const gipfel = Math.max(RAND + 10, Math.min(sy, ty) - this.g * 0.7);
    this.fx('crew-knall', '💥', sx, sy, 500, { klemmen: false });
    const d = this.fx('crew-kugel', [el('i')], sx, sy, KUGEL_MS, { klemmen: false });
    if (d) {
      d.style.setProperty('--dx', `${Math.round(tx - sx)}px`);
      d.firstChild?.style?.setProperty?.('--hoch', `${Math.round(gipfel - sy)}px`);
      d.firstChild?.style?.setProperty?.('--dy', `${Math.round(ty - sy)}px`);
    }
    this.bossNach(KUGEL_MS, () => {
      if (f.weg) return;
      this.fx('crew-knall', '💥', this.kopfX(f), ty, 500, { klemmen: false });
      f.klasse('crew-getroffen', 420);
    });
  }

  /** Flutwelle rollt von rechts über das Deck; wen sie erreicht, schwankt und rutscht zurück. */
  welle(b, ziele) {
    const ww = Math.round(Math.max(this.W * 0.3, this.g * 2.6));
    const w = el('div', 'crew-welle');
    w.style.setProperty('--ww', String(ww));
    w.style.setProperty('--von', String(this.W));
    w.style.setProperty('--bis', String(-ww));
    w.innerHTML = WELLE_SVG;
    this.fxEbene.appendChild(w);
    this.nach(WELLE_MS + 50, () => w.remove());
    this.fx('crew-zack', 'PLATSCH!', this.W * 0.5, this.H - this.g * 1.05, 700);
    const jetzt = Date.now();
    for (const f of ziele) {
      const t = Math.max(0, Math.min(WELLE_MS, ((this.W - this.kopfX(f)) / (this.W + ww)) * WELLE_MS));
      b.aufprall.set(f.id, jetzt + t);
      this.bossNach(t, () => {
        if (f.weg) return;
        f.klasse('crew-schwanken', 900);
        if (!f.istKo() && !f.gesperrt) {
          f.gehZu(Math.max(RAND, f.aktuellX() - this.g * 0.3), this.g * 1.5);
          f.schau(1); // rutscht rückwärts, Blick bleibt beim Boss
          f.ruheBis = Date.now() + 1500;
        }
      });
    }
  }

  bossKo(e) {
    const b = this.boss;
    const f = this.fig(e.wer);
    if (!b || !f) return;
    const um = b.aufprall.get(f.id) ?? Date.now();
    this.bossNach(Math.max(0, um - Date.now()) + 50, () => { if (!f.weg) f.koAn(e.bisUm); });
  }

  bossEnde(e) {
    const b = this.boss;
    if (!b) return;
    b.endet = true;
    const teilnehmer = (Array.isArray(e.teilnehmer) ? e.teilnehmer : []).map((id) => this.fig(id)).filter(Boolean);
    if (e.besiegt) {
      this.bossProzent(0);
      if (b.el) {
        b.el.classList.add('crew-ko');
        const cx = b.x + b.bg * 0.5;
        const cy = this.H - b.bg * 0.5;
        this.fx('crew-ring', '', cx, cy, 800, { klemmen: false });
        this.fx('crew-knall', '💥', cx, cy, 500, { klemmen: false });
        this.wackeln();
      }
      this.konfetti();
      const zeilen = [el('span', null, "☠️ Käpt'n ExE besiegt!")];
      const m = e.meisterSchaden;
      if (m && typeof m.id === 'string') {
        const f = this.fig(m.id);
        const name = f ? f.info.name : b.namen[m.id];
        if (name) zeilen.push(el('small', null, `🏅 Ehrenplatz: ${name} – ${Math.round(Number(m.schaden) || 0)} Schaden`));
      }
      this.fx('crew-siegbanner', zeilen, this.W / 2, this.H * 0.4, 4200);
      for (const f of teilnehmer) if (!f.istKo()) this.bossNach(Math.random() * 400, () => f.klasse('crew-jubel', 1400));
      this.bossNach(4300, () => {
        if (b.el) b.el.classList.add('crew-boss-weg');
        if (b.leiste) b.leiste.classList.remove('crew-da');
      });
      this.bossNach(5300, () => this.bossAbbauen());
    } else {
      if (b.el) { this.bossKlasse('crew-lacht', 2000); this.bossSpruch('Hahaha, ihr Landratten!'); }
      this.bossNach(2300, () => {
        if (b.leiste) b.leiste.classList.remove('crew-da');
        if (!b.el) return;
        // Dreht sich um und stapft davon.
        b.dreh.style.transform = '';
        b.el.classList.remove('crew-atmet'); b.el.classList.add('crew-geht', 'crew-boss-weg');
        b.el.style.transition = 'transform 1600ms linear, opacity 1.6s ease';
        b.el.style.transform = `translateX(${this.W + 10}px)`;
      });
      this.bossNach(4300, () => this.bossAbbauen());
    }
  }

  konfetti() {
    // Fällt nur innerhalb der Box: Start mit Abstand zum Rand, Fall bis knapp über den Boden.
    const drift = this.g * 0.6;
    for (let i = 0; i < 40; i++) {
      const sx = RAND + drift + Math.random() * Math.max(0, this.W - 2 * (RAND + drift));
      const sy = RAND + 6 + Math.random() * this.H * 0.2;
      const d = this.fx('crew-konfetti', '', sx, sy, 3800, { klemmen: false });
      if (!d) return;
      d.style.setProperty('--kf', KONFETTI_FARBEN[i % KONFETTI_FARBEN.length]);
      d.style.setProperty('--x', `${Math.round((Math.random() - 0.5) * 2 * drift)}px`);
      d.style.setProperty('--y', `${Math.round(Math.max(0, this.H - RAND - 8 - sy) * (0.7 + Math.random() * 0.3))}px`);
      d.style.setProperty('--r', `${Math.round(Math.random() * 1080 - 540)}deg`);
      d.style.setProperty('--kd', `${(2.2 + Math.random() * 1.2).toFixed(2)}s`);
      d.style.setProperty('--kv', `${(Math.random() * 0.4).toFixed(2)}s`);
    }
  }

  /** Sperre lösen, Boss und Leiste entfernen. */
  bossAbbauen() {
    const b = this.boss;
    if (!b) return;
    this.boss = null;
    for (const t of b.timers) { clearTimeout(t); this.timers.delete(t); }
    if (b.bahn) b.bahn.remove();
    if (b.leiste) b.leiste.remove();
  }

  // ── Stand (auch nach Overlay-Neuladen) ──
  bossAbgleichen(sb) {
    const ok = sb && typeof sb === 'object' && Number.isFinite(Number(sb.endeUm));
    if (!ok) {
      if (this.boss && !this.boss.endet && !this.boss.endeKommt) this.bossAbbauen();
      return;
    }
    const pz = Number(sb.lebenProzent);
    if (!this.boss) this.bossZeigen(Number(sb.endeUm), Number.isFinite(pz) ? pz : 100, true);
    // Boss lief schon (Start kam bei unsichtbarer Ebene), wurde aber nie gezeichnet → jetzt bauen.
    else if (!this.boss.el) this.bossSicher(() => this.bossBauen(true));
    const b = this.boss;
    if (!b) return;
    for (const i of Array.isArray(sb.teilnehmerInfo) ? sb.teilnehmerInfo : []) {
      if (i && typeof i.id === 'string' && typeof i.name === 'string') b.namen[i.id] = i.name;
    }
    if (!b.endet && !b.endeKommt) {
      b.endeUm = Number(sb.endeUm);
      if (Number.isFinite(pz)) this.bossProzent(pz);
      this.bossZeit();
    }
    if (sb.ko && typeof sb.ko === 'object') {
      for (const [id, bis] of Object.entries(sb.ko)) {
        const f = this.fig(id);
        if (f && !f.istKo()) f.koAn(bis);
      }
    }
  }

  kampfAbgleichen(sk) {
    const ok = sk && typeof sk === 'object' && typeof sk.a === 'string' && typeof sk.b === 'string';
    if (ok && !this.kampf) this.kampfStandZeigen(sk);
    else if (!ok && this.kampf && this.kampf.nurStand) this.kampfAufraeumen();
  }

  /** Stand übernehmen: Figuren, laufender Boss, laufendes Duell. */
  standNachziehen(st) {
    this.abgleichen(st && Array.isArray(st.figuren) ? st.figuren : []);
    if (!st) return;
    this.sicher(() => this.bossAbgleichen(st.boss));
    this.sicher(() => this.kampfAbgleichen(st.kampf));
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
    this.standNachziehen(st);
    if (this.aktiv) this.laufStarten(); else this.laufStoppen();
  }

  onGameEvent(msg) {
    if (this.destroyed || !msg || msg.gameKind !== GAME_KIND) return;
    const event = msg.event || msg.type;
    const p = msg.payload && typeof msg.payload === 'object' ? msg.payload : null;
    if (!p) return;
    switch (event) {
      case 'herausforderung': this.herausforderung(p); return;
      case 'herausforderung-ende': this.herausforderungEnde(p); return;
      case 'kampf': this.kampfStarten(p); return;
      case 'kampf-ende': this.kampfEnde(p); return;
      case 'boss': this.bossEreignisse(p.ereignisse); return;
      default: break;
    }
    if (typeof p.id !== 'string') return;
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
          if (!ziel.gehtBis && !ziel.gesperrt) ziel.schau(f.x >= ziel.x ? 1 : -1);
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
      case 'xp': {
        f.zeigeXp(Number(p.xp) || 0, Number(p.xpBisNaechstes) || 0);
        // Nach dem Boss: „+n XP" über jedem Teilnehmer (Duell zeigt es schon bei kampf-ende).
        const plus = Number(p.plus);
        const jetzt = Date.now();
        if (f.xpText && jetzt < f.xpText.bis && plus > 0) {
          this.nach(Math.max(0, f.xpText.ab - jetzt), () => { if (!f.weg) this.fxText(f, `+${plus} XP`); });
          f.xpText = null;
        }
        break;
      }
      case 'levelup':
        this.levelAufstieg(f, p);
        break;
      case 'weg':
        this.figuren.delete(f.id);
        f.gehWeg();
        this.anordnen();
        break;
      default:
        break;
    }
  }

  destroy() {
    this.destroyed = true;
    this.demo = false;
    this.laufStoppen();
    for (const t of this.timers) clearTimeout(t);
    this.timers.clear();
    this.kampf = null;
    this.boss = null;
    this.herausf = null;
    if (this.ro) { try { this.ro.disconnect(); } catch { /* egal */ } this.ro = null; }
    try { document.fonts?.removeEventListener?.('loadingdone', this.beiSchrift); } catch { /* ohne Font-API */ }
    this.figuren.clear();
    if (this.el) this.el.remove();
  }
}
