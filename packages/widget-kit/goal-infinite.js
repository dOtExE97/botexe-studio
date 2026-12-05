// goal-infinite.js — Thema „Infinite" der Ziel-Leiste (goal-bar.js nimmt sie
// statt der Schatzkarte, wenn die Overlay-URL ?thema=infinite trägt). Kein
// eigenes Widget, nur die Szene — mit genau derselben Schnittstelle wie
// goal-schatzkarte.js (setTitel, setze, destroy), damit goal-bar.js nichts
// anderes tun muss als die Klasse zu wählen.
//
// Optik nach dem Entwurf („Ziel-Leiste"): Glas-Panel mit Lichtkante, links groß
// der Stand („43/50"), rechts daneben der Titel und ein Energiebalken mit
// fließenden Streifen, der zum leuchtenden ∞ hin lädt.
//
// Steigt der Stand: Balken blitzt auf, Funken sprühen am Kopf, die Zahl hüpft.
// Ziel erreicht: Balken glüht magenta, „ZIEL ERREICHT!" schlägt ein, Splitter
// fliegen. Reduzierte Bewegung und Sparmodus: alles still (thema-infinite.js).
//
// Geometrie: Das Panel füllt die Box, eingerückt um --ifx-aus (so weit stehen
// die HUD-Ecken über). Nichts ragt aus der Box.
import { ensureInfiniteStil, achtSvg, kantenVersatz } from './thema-infinite.js';
import { kartenZahl } from './goal-schatzkarte.js';

const STYLE_ID = 'bx-zl-ifx';
const CSS = `
.ifx-zl { position: absolute; inset: 0; container-type: size; overflow: hidden; pointer-events: none;
  --ifx-aus: clamp(3px, 4.5cqh, 7px); --ifx-l: clamp(10px, 22cqh, 26px); --ifx-s: clamp(2px, 2.6cqh, 3px); }
.ifx-zl-pn { inset: var(--ifx-aus); display: flex; align-items: center; gap: clamp(8px, 3.4cqi, 24px);
  padding: 0 clamp(8px, 3.6cqi, 26px); }
.ifx-zl-zahlblock { position: relative; z-index: 3; flex: none; display: grid; justify-items: start; gap: clamp(2px, 4cqh, 6px); }
.ifx-zl-zahl { position: relative; flex: none; display: flex; align-items: baseline; white-space: nowrap; line-height: 1;
  font-family: var(--bx-font-display); color: var(--bx-text, #f2f0ff);
  font-size: calc(clamp(14px, min(44cqh, 8.4cqi), 56px) * var(--bx-fs, 1)); text-shadow: 0 0 .4em #8b5cff; }
.ifx-zl-lang .ifx-zl-zahl { font-size: calc(clamp(12px, min(34cqh, 6.4cqi), 44px) * var(--bx-fs, 1)); }
.ifx-zl-soll { font-size: .5em; color: #aaa4dc; margin-left: .06em; text-shadow: none; }
.ifx-zl-bahn { position: relative; z-index: 3; flex: 1 1 auto; min-width: 0; display: grid; gap: clamp(4px, 9cqh, 10px); }
.ifx-zl-kopfzeile { display: flex; align-items: baseline; min-width: 0;
  font-family: var(--bx-font-body); font-weight: 700; letter-spacing: .16em; text-transform: uppercase; line-height: 1;
  font-size: calc(clamp(8px, min(13cqh, 2.4cqi), 15px) * var(--bx-fs, 1)); color: #aaa4dc; }
.ifx-zl-titel { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ifx-zl-einheit { font-family: var(--bx-font-body); font-weight: 700; letter-spacing: .16em; text-transform: uppercase; line-height: 1;
  font-size: calc(clamp(7px, 10cqh, 12px) * var(--bx-fs, 1)); color: #4fe6ff; text-shadow: 0 0 .6em rgba(79,230,255,.7); }
.ifx-zl-einheit:empty { display: none; }
.ifx-zl-spur { position: relative; height: clamp(8px, 15cqh, 16px); border-radius: 99px; background: rgba(255,255,255,.065);
  box-shadow: inset 0 0 0 1px rgba(255,255,255,.08); }
.ifx-zl-fuell { position: absolute; left: 0; top: 0; bottom: 0; width: 0; border-radius: 99px;
  background: repeating-linear-gradient(115deg, rgba(255,255,255,.19) 0 8px, transparent 8px 20px), linear-gradient(90deg, #8b5cff, #4fe6ff);
  background-size: 40px 100%, 100% 100%; animation: ifx-zl-fliessen .8s linear infinite;
  box-shadow: 0 0 1.1em rgba(79,230,255,.6); transition: width 900ms cubic-bezier(.2,.8,.2,1); }
.ifx-zl-kopf { position: absolute; top: 50%; width: clamp(10px, 18cqh, 18px); aspect-ratio: 1; border-radius: 50%; background: #fff;
  translate: -50% -50%; left: 0; box-shadow: 0 0 .7em #fff, 0 0 1.6em #4fe6ff; animation: ifx-puls 1.2s infinite;
  transition: left 900ms cubic-bezier(.2,.8,.2,1); }
.ifx-zl-leer .ifx-zl-kopf { opacity: 0; }
.ifx-zl-acht { position: relative; z-index: 3; flex: none; height: clamp(18px, 40cqh, 42px); width: auto; aspect-ratio: 104 / 48; }
.ifx-zl-pn > .ifx-glanz { z-index: 1; }

/* Anstieg: Balken blitzt, Zahl hüpft, Funken am Kopf. */
.ifx-zl-schub .ifx-zl-fuell { animation: ifx-zl-fliessen .8s linear infinite, ifx-zl-blitz 900ms ease-out; }
.ifx-zl-schub .ifx-zl-zahlblock { animation: ifx-zl-hops 700ms cubic-bezier(.2,1.6,.4,1); }
.ifx-zl-funke { position: absolute; top: 50%; width: 5px; height: 5px; margin: -2.5px 0 0 -2.5px; border-radius: 50%; background: #fff; opacity: 0;
  box-shadow: 0 0 6px #4fe6ff, 0 0 12px #4fe6ff; animation: ifx-zl-funke 900ms cubic-bezier(.1,.7,.3,1) forwards; animation-delay: var(--d, 0ms); }

/* Ziel erreicht */
.ifx-zl-fertig .ifx-zl-fuell { background: repeating-linear-gradient(115deg, rgba(255,255,255,.22) 0 8px, transparent 8px 20px), linear-gradient(90deg, #8b5cff, #ff4fd8);
  background-size: 40px 100%, 100% 100%; box-shadow: 0 0 1.2em rgba(255,79,216,.75); }
.ifx-zl-fertig .ifx-zl-titel { color: #ff4fd8; text-shadow: 0 0 .7em rgba(255,79,216,.8); }
.ifx-zl-meldung { position: absolute; left: 50%; top: 50%; z-index: 9; translate: -50% -50%; opacity: 0; scale: .4; max-width: 96cqi; pointer-events: none; }
.ifx-zl-meldung span { display: block; white-space: nowrap; line-height: 1; padding: .2em .9em .16em;
  font-family: var(--bx-font-display); font-size: calc(clamp(12px, min(36cqh, 7cqi), 46px) * var(--bx-fs, 1)); letter-spacing: .03em; color: #fff;
  text-shadow: 0 0 .4em #ff4fd8, 0 .08em 0 #2a1870; background: linear-gradient(90deg, rgba(17,12,51,.94), rgba(42,24,112,.96), rgba(17,12,51,.94));
  box-shadow: inset 0 0 0 1px rgba(255,79,216,.7), 0 0 1em rgba(255,79,216,.45);
  clip-path: polygon(.5em 0, calc(100% - .5em) 0, 100% 50%, calc(100% - .5em) 100%, .5em 100%, 0 50%); }
.ifx-zl-meldung.zeigen { animation: ifx-zl-meldung 4200ms cubic-bezier(.2,1.3,.4,1) forwards; }
.ifx-zl-fx { position: absolute; inset: 0; z-index: 8; overflow: hidden; pointer-events: none; }
.ifx-zl-splitter { position: absolute; top: 50%; width: clamp(6px, 9cqh, 12px); aspect-ratio: 10 / 13; opacity: 0;
  background: linear-gradient(135deg, #eafcff, #4fe6ff 40%, #8b5cff 80%, #ff4fd8);
  clip-path: polygon(50% 0, 88% 31%, 70% 100%, 30% 100%, 12% 31%); filter: drop-shadow(0 0 4px #4fe6ff);
  animation: ifx-zl-splitter 1600ms cubic-bezier(.2,.7,.35,1) forwards; animation-delay: var(--d, 0ms); }

@keyframes ifx-zl-fliessen { to { background-position: 40px 0, 0 0; } }
@keyframes ifx-zl-blitz { 0% { filter: brightness(1); } 20% { filter: brightness(1.9) saturate(1.2); } 100% { filter: brightness(1); } }
@keyframes ifx-zl-hops { 0% { transform: none; } 35% { transform: translateY(-10%) scale(1.08); } 100% { transform: none; } }
@keyframes ifx-zl-funke { 0% { opacity: 1; transform: translate(0, 0) scale(1.3); } 100% { opacity: 0; transform: translate(var(--dx, 0px), var(--dy, -20px)) scale(0); } }
@keyframes ifx-zl-meldung { 0% { opacity: 0; scale: .4; } 10% { opacity: 1; scale: 1.08; } 16% { scale: 1; } 85% { opacity: 1; scale: 1; } 100% { opacity: 0; scale: .92; } }
@keyframes ifx-zl-splitter { 0% { opacity: 0; transform: translate(0, -50%) scale(.3) rotate(0deg); } 12% { opacity: 1; }
  100% { opacity: 0; transform: translate(var(--dx, 0px), var(--dy, -30px)) scale(1) rotate(var(--rot, 300deg)); } }
html.bx-perf .ifx-zl-fx, html.bx-perf .ifx-zl-funke { display: none; }
@media (prefers-reduced-motion: reduce) { .ifx-zl-fx, .ifx-zl-funke { display: none; } }
`;

export default class GoalInfinite {
  /**
   * @param {any} root   die Widget-Box
   * @param {{ titel: string, einheit: string, eigeneSchrift: boolean }} opt
   */
  constructor(root, opt) {
    ensureInfiniteStil(STYLE_ID, CSS);
    this.timers = new Set();
    this.zerstoert = false;
    this.fertig = false;
    this.el = document.createElement('div');
    this.el.className = 'ifx ifx-zl ifx-zl-leer';
    if (!opt.eigeneSchrift) {
      this.el.style.setProperty('--bx-font-display', "'Lilita One', 'Arial Black'");
      this.el.style.setProperty('--bx-font-body', "'Saira Semi Condensed', 'Arial Narrow'");
    }
    this.el.innerHTML = '<div class="ifx-pn ifx-zl-pn"><div class="ifx-glanz"></div>'
      + '<div class="ifx-zl-zahlblock"><div class="ifx-zl-zahl"><span class="ifx-zl-ist">0</span><span class="ifx-zl-soll"></span></div><div class="ifx-zl-einheit"></div></div>'
      + '<div class="ifx-zl-bahn"><div class="ifx-zl-kopfzeile"><span class="ifx-zl-titel"></span></div>'
      + '<div class="ifx-zl-spur"><div class="ifx-zl-fuell"></div><i class="ifx-zl-kopf"></i></div></div>'
      + `${achtSvg('ifx-zl-acht')}</div>`
      + '<div class="ifx-zl-meldung"><span>ZIEL ERREICHT!</span></div>'
      + '<div class="ifx-zl-fx"></div>';
    this.el.querySelector('.ifx-zl-pn').style.setProperty('--ifx-k', kantenVersatz());
    this.titelEl = this.el.querySelector('.ifx-zl-titel');
    this.istEl = this.el.querySelector('.ifx-zl-ist');
    this.sollEl = this.el.querySelector('.ifx-zl-soll');
    this.spur = this.el.querySelector('.ifx-zl-spur');
    this.fuell = this.el.querySelector('.ifx-zl-fuell');
    this.kopf = this.el.querySelector('.ifx-zl-kopf');
    this.fx = this.el.querySelector('.ifx-zl-fx');
    this.meldung = this.el.querySelector('.ifx-zl-meldung');
    this.el.querySelector('.ifx-zl-einheit').textContent = opt.einheit || '';
    this.titel = opt.titel || '';
    this.titelEl.textContent = this.titel;
    root.appendChild(this.el);
    this.setze(null, 1, false, false);
  }

  setTitel(t) { this.titel = t || ''; if (!this.fertig) this.titelEl.textContent = this.titel; }

  /** Wie Schatzkarte.setze: `cur === null` → „–", `ziel === null` → „– / –". */
  setze(cur, ziel, erreicht, feiern) {
    if (this.zerstoert) return;
    const sollBekannt = ziel != null;
    const soll = Math.max(1, Number(ziel) || 1);
    const ist = cur == null || !sollBekannt ? null : Math.max(0, Number(cur) || 0);
    const anteil = ist == null ? 0 : Math.min(1, ist / soll);
    const text = ist == null ? '–' : kartenZahl(ist);
    const sollText = sollBekannt ? kartenZahl(soll) : '–';
    this.istEl.textContent = text;
    this.sollEl.textContent = `/${sollText}`;
    this.el.classList.toggle('ifx-zl-lang', text.length + sollText.length > 6);
    this.el.classList.toggle('ifx-zl-leer', ist == null);
    const prozent = `${(anteil * 100).toFixed(2)}%`;
    this.fuell.style.width = prozent;
    this.kopf.style.left = prozent;
    this.anteil = anteil;
    const fertig = ist != null && (erreicht || ist >= soll);
    const warFertig = this.fertig;
    this.fertig = fertig;
    this.el.classList.toggle('ifx-zl-fertig', fertig);
    this.titelEl.textContent = fertig ? 'ZIEL ERREICHT!' : this.titel;
    if (!feiern) return;
    if (fertig && !warFertig) this.zielFeier();
    else this.schub();
  }

  /** Stand gestiegen: Balken blitzt, Funken am Kopf. */
  schub() {
    this.neuStarten(this.el, 'ifx-zl-schub', 950);
    for (const alt of this.spur.querySelectorAll('.ifx-zl-funke')) alt.remove();
    const neu = [];
    for (let k = 0; k < 8; k++) {
      const f = document.createElement('i');
      f.className = 'ifx-zl-funke';
      f.style.left = `${((this.anteil || 0) * 100).toFixed(2)}%`;
      const w = (k / 8) * Math.PI * 2 + Math.random() * 0.5;
      f.style.setProperty('--dx', `${Math.round(Math.cos(w) * (14 + Math.random() * 16))}px`);
      f.style.setProperty('--dy', `${Math.round(Math.sin(w) * (8 + Math.random() * 10))}px`);
      f.style.setProperty('--d', `${k * 25}ms`);
      this.spur.appendChild(f);
      neu.push(f);
    }
    this.spaeter(1200, () => { for (const f of neu) f.remove(); });
  }

  /** Ziel erreicht: Band schlägt ein, Splitter fliegen vom ∞ weg. */
  zielFeier() {
    this.neuStarten(this.el, 'ifx-zl-schub', 950);
    this.meldung.classList.remove('zeigen');
    void this.meldung.offsetWidth;
    this.meldung.classList.add('zeigen');
    this.spaeter(4300, () => this.meldung.classList.remove('zeigen'));
    for (const alt of [...this.fx.children]) alt.remove();
    const teile = [];
    for (let k = 0; k < 22; k++) {
      const s = document.createElement('i');
      s.className = 'ifx-zl-splitter';
      s.style.left = `${84 + Math.random() * 8}%`;
      s.style.setProperty('--dx', `${Math.round(-300 + Math.random() * 320)}px`);
      s.style.setProperty('--dy', `${Math.round(-40 + Math.random() * 80)}px`);
      s.style.setProperty('--rot', `${Math.round(200 + Math.random() * 400)}deg`);
      s.style.setProperty('--d', `${Math.round(k * 30)}ms`);
      this.fx.appendChild(s);
      teile.push(s);
    }
    this.spaeter(2600, () => { for (const t of teile) t.remove(); });
  }

  neuStarten(el, klasse, ms) {
    el.classList.remove(klasse);
    void el.offsetWidth;
    el.classList.add(klasse);
    const alt = this[`t_${klasse}`];
    if (alt) { clearTimeout(alt); this.timers.delete(alt); }
    this[`t_${klasse}`] = this.spaeter(ms, () => el.classList.remove(klasse));
  }

  spaeter(ms, f) {
    const id = setTimeout(() => {
      this.timers.delete(id);
      if (this.zerstoert) return;
      try { f(); } catch { /* Aufräumen darf die Leiste nie lahmlegen */ }
    }, ms);
    this.timers.add(id);
    return id;
  }

  destroy() {
    this.zerstoert = true;
    for (const id of this.timers) clearTimeout(id);
    this.timers.clear();
    this.el.remove();
  }
}
