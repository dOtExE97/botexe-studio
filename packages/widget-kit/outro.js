// outro.js — der Abspann am Stream-Ende: ein 3D-Kameraflug, der die Leute ehrt
// (neue Follower, meiste Likes/Kommentare/Shares, längste Serie, größtes
// Geschenk, Top 3) — mit den echten Zahlen aus der Session-Statistik.
//
// Das Widget ist unsichtbar, bis es ausgelöst wird: Stream Deck/Steuer-API
// (POST /api/outro) oder eine Regel (Alert auf dieses Widget). Erst dann wird
// der Film (outro-film.js + Three.js) geladen, und am Ende komplett abgebaut.
//
// props: { gruss: Name unter „Bis zum nächsten Mal“, soundId ('' = stumm), bleibtSek }
// Aktion (fire_alert): params { aktion: 'start'|'stop', demo?: true }

const STYLE_ID = 'bx-outro-style';
const CSS = `
.bx-outro { position: absolute; inset: 0; overflow: hidden; opacity: 0; transition: opacity 450ms ease; pointer-events: none; background: #03020f; }
.bx-outro.an { opacity: 1; }
.bx-outro canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.bx-outro-vorschau { position: absolute; inset: 0; overflow: hidden; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3cqmin; text-align: center;
  background: radial-gradient(circle at 50% 45%, rgba(90,40,190,.55), rgba(5,4,26,.72) 70%); border: .4cqmin dashed rgba(190,150,255,.5); box-sizing: border-box; color: #f2f0ff; }
.bx-outro-vorschau b { font-family: var(--bx-font-display); font-weight: 400; font-size: calc(9cqmin * var(--bx-fs, 1)); line-height: 1; }
.bx-outro-vorschau span { font-family: var(--bx-font-body); font-size: calc(3.6cqmin * var(--bx-fs, 1)); color: #c9bfff; max-width: 86%; }
`;

function ensureStyle() {
  if (document.getElementById(STYLE_ID)) return;
  const s = document.createElement('style');
  s.id = STYLE_ID;
  s.textContent = CSS;
  document.head.appendChild(s);
}

const zahl = (x) => (Number.isFinite(Number(x)) ? Math.max(0, Math.floor(Number(x))) : 0);
const url = (x) => (typeof x === 'string' && /^(https?:|data:image\/|\/)/.test(x) ? x : '');
const wort = (x) => (typeof x === 'string' && x.trim() ? Array.from(x.trim()).slice(0, 28).join('') : 'Unbekannt');

/** Session-Statistik → das, was der Film zeigt. Reine Funktion, verträgt Lücken. */
export function datenAus(stats, gruss) {
  const s = stats && typeof stats === 'object' ? stats : {}, t = s.totals || {};
  const handle = typeof gruss === 'string' && gruss.trim() ? gruss.trim().slice(0, 24) : 'Danke!';
  // Der Streamer selbst gewinnt nichts: seine eigenen Chat-Zeilen zählen hier nicht.
  const ich = handle.replace(/^@/, '').toLowerCase();
  const liste = (l) => (Array.isArray(l) ? l.filter((p) => p && typeof p === 'object') : [])
    .filter((p) => String(p.id ?? '').toLowerCase() !== ich && String(p.nickname ?? '').toLowerCase() !== ich);
  const person = (p, feld) => (p && zahl(p[feld]) > 0 ? { name: wort(p.nickname), bild: url(p.profilePic), wert: zahl(p[feld]) } : null);
  const highlight = (h) => (h && typeof h === 'object' ? { name: wort(h.nickname), avatar: url(h.profilePic), bild: url(h.giftIcon), anzahl: zahl(h.count), coins: zahl(h.coins) } : null);
  const geschenk = highlight(s.topGift);
  return {
    handle,
    follower: liste(s.neueFollower).map((p) => ({ name: wort(p.nickname), bild: url(p.profilePic) })),
    liker: person(liste(s.topLikers)[0], 'likes'),
    chatter: person(liste(s.topChatters)[0], 'chats'),
    teiler: person(liste(s.topSharers)[0], 'shares'),
    serie: highlight(s.topStreak),
    geschenk: geschenk && geschenk.coins > 0 ? geschenk : null,
    geschenke: (Array.isArray(s.geschenke) ? s.geschenke : []).filter((g) => g && zahl(g.count) > 0).map((g) => ({ bild: url(g.icon), anzahl: zahl(g.count) })),
    gifter: liste(s.topGifters).map((p) => person(p, 'coins')).filter(Boolean).slice(0, 3),
    summen: { likes: zahl(t.likes), chats: zahl(t.chats), follows: zahl(t.follows), gifts: zahl(t.gifts), coins: zahl(t.coins) },
  };
}

/** Beispiel-Abend für den Probelauf (demo) — damit man das Outro vor dem Stream sehen kann. */
export const DEMO_STATS = {
  totals: { likes: 12480, chats: 734, follows: 9, gifts: 86, coins: 2417 },
  neueFollower: ['Romy', 'KalleDerKnaller', 'mia.zockt', 'Nova', 'Jonas_97', 'Pixelina', 'Tarek', 'lenchen', 'Gamer_Opa'].map((n) => ({ id: 'demo-' + n, nickname: n })),
  topLikers: [{ id: 'demo-1', nickname: 'Nova ✨', likes: 4210 }], topChatters: [{ id: 'demo-2', nickname: 'KalleDerKnaller', chats: 87 }], topSharers: [{ id: 'demo-3', nickname: 'mia.zockt', shares: 12 }],
  topGift: { nickname: 'Romy 🔥', count: 1, coins: 1000 }, topStreak: { nickname: 'Tarek', count: 25, coins: 25 },
  geschenke: [{ slug: 'a', count: 40 }, { slug: 'b', count: 30 }, { slug: 'c', count: 16 }],
  topGifters: [{ id: 'demo-4', nickname: 'Romy 🔥', coins: 1200 }, { id: 'demo-5', nickname: 'Tarek', coins: 640 }, { id: 'demo-6', nickname: 'Pixelina', coins: 310 }],
};

export default class Outro {
  constructor(root, props, ctx) {
    ensureStyle();
    this.props = props || {};
    this.ctx = ctx || {};
    this.stats = null;
    this.film = null;
    this.lauf = 0; // jede Auslösung/jeder Abbruch zieht eine neue Nummer; ältere Läufe hören dann auf
    this.laeuft = false;
    this.raf = 0;
    this.timers = new Set();
    this.el = document.createElement('div');
    if (this.ctx.preview) {
      this.el.className = 'bx-outro-vorschau';
      const b = document.createElement('b'); b.textContent = 'OUTRO';
      const s = document.createElement('span'); s.textContent = 'Im Stream unsichtbar, bis du es startest. Dann füllt der 3D-Abspann diese Fläche.';
      this.el.append(b, s);
    } else {
      this.el.className = 'bx-outro';
      this.el.style.visibility = 'hidden';
    }
    root.appendChild(this.el);
  }

  onStats(s) { if (s) this.stats = s; }

  onReset() { this.stats = null; this.stop(); }

  onAction(action) {
    if (this.ctx.preview || !action || action.kind !== 'fire_alert') return;
    const p = action.params || {};
    if (p.aktion === 'stop') { this.stop(); return; }
    void this.start(p.demo === true);
  }

  async start(demo = false) {
    if (this.laeuft) return; // Doppeldruck: der laufende Abspann bleibt
    this.laeuft = true;
    const nr = ++this.lauf, gilt = () => nr === this.lauf;
    try {
      const daten = datenAus(demo ? DEMO_STATS : this.stats, this.props.gruss);
      const bw = this.el.clientWidth || 1080, bh = this.el.clientHeight || 1920;
      const { baueFilm } = await import('./outro-film.js');
      await Promise.all(["60px 'Lilita One'", "60px 'Saira Semi Condensed'"].map((f) => document.fonts?.load?.(f))).catch(() => {});
      if (!gilt()) return;
      // Stufen: volle Pracht → kleiner → schlicht. Gemessen wird VOR dem Start, damit nie ein ruckelnder Abspann live geht.
      let ms = 0, stufe = 0;
      for (const [k, sparsam] of [[1, false], [0.6, false], [0.5, true]]) {
        const canvas = document.createElement('canvas');
        const film = await baueFilm(canvas, daten, { W: Math.round(bw * k), H: Math.round(bh * k), sparsam });
        if (!gilt()) { film.weg(); return; }
        ms = await film.aufwaermen();
        if (!gilt()) { film.weg(); return; }
        stufe++;
        if (ms < 24 || sparsam) { this.film = film; this.canvas = canvas; break; }
        film.weg();
      }
      this.ctx.notify?.(`Outro startet: ${this.film.plan.length} Stationen, Stufe ${stufe} von 3, ${ms.toFixed(1)} ms je Bild, Grafik: ${this.film.gpu}`);
      this.el.replaceChildren(this.canvas);
      this.el.style.visibility = 'visible';
      this.film.bild(0);
      this.el.classList.add('an');
      if (this.props.soundId) this.ctx.playSound?.(this.props.soundId);
      const t0 = performance.now(), halten = Math.max(10, Math.min(600, Number(this.props.bleibtSek) || 120));
      const schluss = this.film.endeAb + halten;
      let letztes = 0;
      const schritt = (jetzt) => {
        if (!gilt()) return;
        this.raf = requestAnimationFrame(schritt);
        if (jetzt - letztes < 15) return; // höchstens 60 Bilder/s, auch auf schnellen Monitoren
        letztes = jetzt;
        const t = (jetzt - t0) / 1000;
        if (t > schluss) { this.stop(); return; }
        try { this.film.bild(Math.max(0, t)); } catch (err) { this.fehler(err); }
      };
      this.raf = requestAnimationFrame(schritt);
    } catch (err) {
      if (gilt()) this.fehler(err);
    }
  }

  fehler(err) {
    this.ctx.notify?.(`Outro abgebrochen: ${err && err.message ? err.message : err}`);
    this.stop();
  }

  /** Ausblenden und ALLES freigeben (Grafikspeicher!). Danach ist ein neuer Start möglich. */
  stop() {
    this.lauf++;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    const film = this.film;
    this.film = null;
    this.laeuft = false;
    if (!film) return;
    this.el.classList.remove('an');
    const canvas = this.canvas, nr = this.lauf;
    const id = setTimeout(() => {
      this.timers.delete(id);
      try { film.weg(); } catch { /* Kontext schon weg */ }
      canvas?.remove();
      if (nr === this.lauf) this.el.style.visibility = 'hidden';
    }, 500);
    this.timers.add(id);
    this.offen = { film, canvas };
  }

  destroy() {
    this.stop();
    for (const id of this.timers) clearTimeout(id);
    if (this.timers.size && this.offen) { try { this.offen.film.weg(); } catch { /* schon weg */ } }
    this.timers.clear();
    this.el.remove();
  }
}
