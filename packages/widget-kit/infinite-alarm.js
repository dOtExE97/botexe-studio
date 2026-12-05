// infinite-alarm.js — Thema „Infinite" der Twitch-Alarme im Herz-Alarm
// (Modus „Ereignisse"). ereignis-alarm.js nimmt diesen Renderer statt des
// Piraten-Renderers aus alarm-anim.js, wenn die Overlay-URL ?thema=infinite
// trägt — für genau die vier Piraten-Animationen:
//   piraten-orakel (Follow) · piraten-sub · piraten-bits (Cheer) · piraten-raid
//
// Gleiche Schnittstelle wie erzeugeRenderer() ({ dauer, zeichne, destroy }) und
// GLEICHE Dauer wie der Piraten-Renderer (aus ANIMATIONEN): Warteschlange,
// Sicherheits-Aus und Sounds laufen unverändert weiter. Auch die Daten sind
// dieselben (alarmDaten): Kistennummer, Glücks-Grenze, Größe, Name, Bild …
//
// Optik nach dem Entwurf („Alerts"): halbtransparenter Nachtschleier, Portal-
// Ring mit Welle und Kern, Funken, Glas-Karte mit kleiner Kopfzeile, großem
// Namen und Text. Beim Follow fliegt der ∞-Splitter-Kristall ins Portal, und
// die Kapselnummer läuft über Ziffernwalzen ein (Zeiten wie beim Orakel).
// Glücksspiel-Vokabular kommt in den Texten bewusst nicht vor (Plattform-Regeln).
//
// Gezeichnet wird in eine Designfläche 1080×1920, mittig in w×h eingepasst —
// wie alarm-anim.js. Nur der Schleier geht bis an den Rand der Box.

import { ANIMATIONEN, formatDe } from './alarm-anim.js';

const W = 1080, H = 1920, CX = 540;
const PY = 640, RING = 270;
const AUSSEN = 4200;
const UI = "'Saira Semi Condensed', 'Arial Narrow', sans-serif";
const DISPLAY = "'Lilita One', 'Arial Black', sans-serif";

/** Welche Animationen das Thema übernimmt. */
export const INFINITE_ALARME = new Set(['piraten-orakel', 'piraten-sub', 'piraten-bits', 'piraten-raid']);

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
const eOutC = (x) => 1 - Math.pow(1 - x, 3);
const eInC = (x) => x * x * x;
const eOutBack = (x, k = 1.9) => { const c3 = k + 1; return 1 + c3 * Math.pow(x - 1, 3) + k * Math.pow(x - 1, 2); };
function prng(seed) {
  let s = seed | 0;
  return () => {
    s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const ganz = (v, max = 99999999) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(0, Math.min(max, n)) : 0; };
const gross = (s) => String(s || '').toLocaleUpperCase('de-DE');

/** Farbe als „r,g,b" für rgba(). */
function rgb(hex) {
  const h = hex.replace('#', '');
  return `${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)}`;
}

/** Bild laden (ohne crossOrigin: nur zeichnen, nie auslesen). */
function ladeBild(url) {
  let img = null, ok = false;
  if (url && typeof Image !== 'undefined') {
    try {
      img = new Image();
      img.onload = () => { ok = (img.naturalWidth || img.width) > 0; };
      img.onerror = () => { ok = false; };
      img.src = url;
    } catch { img = null; }
  }
  return {
    bereit: () => (ok && img ? img : null),
    weg: () => { if (img) { img.onload = null; img.onerror = null; try { img.src = ''; } catch { /* egal */ } } img = null; ok = false; },
  };
}

/** Texte, Farben und Zeiten je Art. Reine Daten — prüfbar ohne Leinwand. */
export function infiniteInhalt(id, daten) {
  const d = daten && typeof daten === 'object' ? daten : {};
  const name = String(d.name ?? '').replace(/\s+/g, ' ').trim() || 'Jemand';
  const dauer = ANIMATIONEN[id] ? ANIMATIONEN[id].dauer : 6;
  if (id === 'piraten-orakel') {
    const kiste = Math.max(1, ganz(d.kiste) || 1);
    const glueckBis = d.glueckBis === undefined || d.glueckBis === null ? 1000 : ganz(d.glueckBis);
    return {
      art: 'orakel', farbe: '#4fe6ff', dauer, aus: 7.75, name,
      kopf: 'NEUER FOLLOWER', zeile: 'DEIN SPLITTER STECKT IN KAPSEL NR.',
      kiste, treffer: kiste <= glueckBis,
      schluss: kiste <= glueckBis ? '∞-SPLITTER GEFUNDEN!' : 'DAS ORAKEL HAT GESPROCHEN',
    };
  }
  if (id === 'piraten-sub') {
    const geschenk = ganz(d.geschenk, 9999), monate = ganz(d.monate, 9999);
    const kopf = geschenk ? `${formatDe(geschenk)} ${geschenk === 1 ? 'ABO' : 'ABOS'} VERSCHENKT`
      : monate > 1 ? `${formatDe(monate)} MONATE DABEI` : 'NEUES ABO';
    const zeile = geschenk ? 'macht die Crew größer!' : monate > 1 ? 'bleibt fest in der Crew!' : 'gehört jetzt fest zur Crew!';
    return { art: 'sub', farbe: '#ff4fd8', dauer, aus: 5.4, name, kopf, zeile };
  }
  if (id === 'piraten-bits') {
    const bits = ganz(d.bits);
    const nachricht = typeof d.nachricht === 'string' ? d.nachricht.replace(/\s+/g, ' ').trim().slice(0, 60) : '';
    return { art: 'bits', farbe: '#4fe6ff', dauer, aus: 5.6, name, kopf: `${formatDe(bits)} ${bits === 1 ? 'BIT' : 'BITS'}`, zeile: nachricht || 'lädt die Energie auf!' };
  }
  const z = ganz(d.zuschauer);
  return {
    art: 'raid', farbe: '#a98bff', dauer, aus: 6.4, name, kopf: 'RAID',
    zeile: z > 0 ? `bringt ${formatDe(z)} ${z === 1 ? 'Person' : 'Leute'} mit durchs Portal!` : 'kommt durchs Portal!',
  };
}

/**
 * Renderer im Infinite-Look.
 * @param {string} id  eine der INFINITE_ALARME
 * @param {object} daten  wie für erzeugeRenderer (alarmDaten)
 */
export function erzeugeInfiniteRenderer(id, daten) {
  if (!INFINITE_ALARME.has(id)) throw new Error(`Kein Infinite-Alarm: ${id}`);
  const d = daten && typeof daten === 'object' ? daten : {};
  const I = infiniteInhalt(id, d);
  const F_RGB = rgb(I.farbe);
  const ORAKEL = I.art === 'orakel';
  const groesse = Math.max(40, Math.min(100, Math.round(Number(d.groesse ?? 75)) || 75));
  const avatar = ORAKEL ? null : ladeBild(typeof d.bild === 'string' ? d.bild : '');
  const DUR = I.dauer;

  // Funken: fest gewürfelt (gleiches t → gleiches Bild).
  const r = prng(id.length * 7919 + 17);
  const funken = Array.from({ length: 42 }, () => {
    const w = r() * Math.PI * 2, weit = 300 + r() * 480;
    return { dx: Math.cos(w) * weit, dy: Math.sin(w) * weit, t0: 0.25 + r() * 0.3, gr: 5 + r() * 6 };
  });
  const sterne = Array.from({ length: 26 }, () => ({ x: CX + (r() - 0.5) * 1000, y: 120 + r() * 1700, ph: r() * 6.28, gr: 1.5 + r() * 2.5 }));

  // Orakel: Walzen (je Ziffer eine Walze, Stopps nacheinander — Zeiten wie beim Piraten-Orakel).
  const KTEXT = ORAKEL ? formatDe(I.kiste) : '';
  const ZIFFERN = [...KTEXT].filter((c) => c !== '.').length;
  const RS = 2.5, R_STOP0 = 3.25, R_SCHRITT = 0.3;
  const R_ENDE = R_STOP0 + Math.max(0, ZIFFERN - 1) * R_SCHRITT;
  const trefferFunken = ORAKEL ? Array.from({ length: I.treffer ? 70 : 26 }, () => {
    const w = r() * Math.PI * 2, weit = 160 + r() * 520;
    return { dx: Math.cos(w) * weit, dy: Math.sin(w) * weit * 0.7, gr: 4 + r() * 6, f: r() < 0.5 ? '#ff4fd8' : '#4fe6ff' };
  }) : [];

  const KARTE_Y = ORAKEL ? 960 : 1000, KARTE_H = ORAKEL ? 660 : 380, KARTE_W = 940;
  const T_KARTE = 0.53;
  let zerstoert = false;

  function setzeSchrift(g, gewicht, px, familie, abstand = 0) {
    g.font = `${gewicht} ${px}px ${familie}`;
    try { g.letterSpacing = `${abstand}px`; } catch { /* älterer Browser */ }
  }
  /** Text so klein setzen, dass er in maxB passt (höchstens bis min). */
  function passend(g, text, gewicht, px, familie, maxB, abstand = 0, min = 24) {
    let p = px;
    setzeSchrift(g, gewicht, p, familie, abstand);
    for (let i = 0; i < 12; i++) {
      const b = g.measureText(text).width;
      if (!(b > maxB) || p <= min) break;
      p = Math.max(min, p * (maxB / b) * 0.98);
      setzeSchrift(g, gewicht, p, familie, abstand * (p / px));
    }
    return p;
  }
  function glowText(g, text, x, y, farbe, glow, blur, alpha) {
    if (alpha <= 0.002) return;
    g.save(); g.globalAlpha *= alpha; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = glow; g.shadowBlur = blur; g.fillStyle = farbe; g.fillText(text, x, y);
    g.restore();
  }

  function schleier(g, t, F) {
    const auf = eOutC(seg(t, 0, 0.45));
    const gr = g.createRadialGradient(CX, PY + 300, 120, CX, PY + 300, 1500);
    gr.addColorStop(0, `rgba(17,12,51,${0.8 * auf * F})`); gr.addColorStop(0.6, `rgba(10,8,38,${0.6 * auf * F})`); gr.addColorStop(1, `rgba(5,4,26,${0.34 * auf * F})`);
    g.fillStyle = gr; g.fillRect(-AUSSEN, -AUSSEN, W + 2 * AUSSEN, H + 2 * AUSSEN);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const s of sterne) {
      const a = (0.3 + 0.7 * Math.abs(Math.sin(t * 1.3 + s.ph))) * auf * F * 0.8;
      g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(s.x, s.y, s.gr, 0, 7); g.fill();
    }
    g.restore();
  }

  function portal(g, t, F) {
    // Welle
    const pw = seg(t, 0.3, 1.7);
    if (pw > 0 && pw < 1) {
      g.save(); g.globalCompositeOperation = 'lighter';
      g.strokeStyle = `rgba(${F_RGB},${(1 - pw) * F})`; g.lineWidth = 8 * (1 - pw) + 2;
      g.beginPath(); g.arc(CX, PY, RING * (1 + 2.6 * eOutC(pw)), 0, 7); g.stroke(); g.restore();
    }
    // Kern
    const kk = eOutC(seg(t, 0.07, 0.7));
    const ka = t < 0.7 ? kk : lerp(1, 0.4, seg(t, 0.7, 1.4));
    if (kk > 0) {
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = ka * F;
      const rr = 250 * kk;
      const gr = g.createRadialGradient(CX, PY, 0, CX, PY, rr);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, `rgba(${F_RGB},.9)`); gr.addColorStop(0.6, 'rgba(139,92,255,.6)'); gr.addColorStop(0.72, 'rgba(139,92,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(CX, PY, rr, 0, 7); g.fill(); g.restore();
    }
    // Ring
    const pr = seg(t, 0, 0.8);
    const sk = pr < 0.66 ? eOutBack(pr / 0.66, 1.6) * 1.0 : lerp(1.06, 1, seg(pr, 0.66, 1));
    if (pr > 0) {
      g.save(); g.translate(CX, PY); g.rotate(-Math.PI / 2 * (1 - eOutC(pr)) + t * 0.25); g.scale(sk, sk);
      g.globalAlpha = clamp(pr * 3) * F;
      g.shadowColor = I.farbe; g.shadowBlur = 44;
      g.strokeStyle = I.farbe; g.lineWidth = 14; g.beginPath(); g.arc(0, 0, RING, 0, 7); g.stroke();
      g.shadowBlur = 0;
      g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, RING, 0, 7); g.stroke();
      // HUD-Bögen außen (drehen gegenläufig)
      g.rotate(-t * 0.6);
      g.strokeStyle = 'rgba(79,230,255,.8)'; g.lineWidth = 5;
      for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(0, 0, RING + 34, k * Math.PI / 2 + 0.15, k * Math.PI / 2 + 0.75); g.stroke(); }
      g.strokeStyle = 'rgba(255,79,216,.7)'; g.lineWidth = 3;
      for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(0, 0, RING - 30, k * 2.094 + 1, k * 2.094 + 1.6); g.stroke(); }
      g.restore();
    }
  }

  function funkenZeichnen(g, t, F) {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const f of funken) {
      const p = seg(t, f.t0, f.t0 + 1.4); if (p <= 0 || p >= 1) continue;
      const e = eOutC(p);
      const x = CX + f.dx * e, y = PY + f.dy * e, s = f.gr * (1.4 - 1.4 * p);
      g.globalAlpha = (1 - p) * F;
      g.shadowColor = I.farbe; g.shadowBlur = 20; g.fillStyle = '#fff';
      g.beginPath(); g.arc(x, y, Math.max(0.5, s), 0, 7); g.fill();
    }
    g.restore();
  }

  function kristallPfad(g) {
    g.beginPath(); g.moveTo(50, 2); g.lineTo(88, 40); g.lineTo(70, 126); g.lineTo(30, 126); g.lineTo(12, 40); g.closePath();
  }
  function kristall(g, x, y, hoehe, drehung, dreh3d, alpha) {
    if (alpha <= 0.002) return;
    const k = hoehe / 130;
    g.save(); g.globalAlpha *= alpha; g.translate(x, y); g.rotate(drehung); g.scale(k * Math.max(0.08, Math.abs(dreh3d)), k); g.translate(-50, -65);
    g.shadowColor = '#4fe6ff'; g.shadowBlur = 40;
    const gr = g.createLinearGradient(0, 0, 100, 130);
    gr.addColorStop(0, '#eafcff'); gr.addColorStop(0.4, '#4fe6ff'); gr.addColorStop(0.8, '#8b5cff'); gr.addColorStop(1, '#ff4fd8');
    kristallPfad(g); g.fillStyle = gr; g.fill(); g.shadowBlur = 0;
    g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(50, 2); g.lineTo(88, 40); g.lineTo(50, 70); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.67)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(50, 2); g.lineTo(50, 126); g.moveTo(12, 40); g.lineTo(88, 40); g.moveTo(50, 2); g.lineTo(30, 126); g.moveTo(50, 2); g.lineTo(70, 126);
    g.moveTo(12, 40); g.lineTo(50, 70); g.lineTo(88, 40); g.stroke();
    g.strokeStyle = '#05041a'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(50, 78);
    g.bezierCurveTo(57, 67, 72, 67, 72, 78); g.bezierCurveTo(72, 89, 57, 89, 50, 78);
    g.bezierCurveTo(43, 67, 28, 67, 28, 78); g.bezierCurveTo(28, 89, 43, 89, 50, 78); g.stroke();
    g.restore();
  }

  function mitte(g, t, F) {
    if (ORAKEL) {
      // Kristallflug ins Portal (Entwurf: kristallflug)
      const p = seg(t, 0.35, 1.45);
      if (p <= 0) return;
      const sc = p < 0.6 ? lerp(0, 1.15, eOutC(p / 0.6)) : lerp(1.15, 1, eOutC(seg(p, 0.6, 1)));
      const rot = p < 0.6 ? lerp(-3.5, 0.2, eOutC(p / 0.6)) : lerp(0.2, 0, seg(p, 0.6, 1));
      const schwebe = Math.sin(t * 2.2) * 12 * seg(t, 1.45, 2);
      const aus = eInC(seg(t, I.aus, DUR));
      // Halo
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = clamp(p * 2) * F * (0.7 + 0.3 * Math.sin(t * 2.6));
      const hg = g.createRadialGradient(CX, PY, 0, CX, PY, 260 * sc);
      hg.addColorStop(0, 'rgba(79,230,255,.6)'); hg.addColorStop(1, 'rgba(79,230,255,0)');
      g.fillStyle = hg; g.beginPath(); g.arc(CX, PY, 260 * sc, 0, 7); g.fill(); g.restore();
      kristall(g, CX, PY + schwebe - 200 * aus, 330 * sc * (1 - 0.6 * aus), rot, Math.cos(t * 1.7), clamp(p * 3) * F);
      return;
    }
    // Profilbild im Portal (oder Anfangsbuchstabe)
    const p = eOutBack(seg(t, 0.45, 1.0), 1.8);
    if (p <= 0) return;
    const rr = 178 * p;
    g.save(); g.globalAlpha = clamp(p) * F;
    g.shadowColor = I.farbe; g.shadowBlur = 30;
    g.fillStyle = '#0a0826'; g.beginPath(); g.arc(CX, PY, rr, 0, 7); g.fill(); g.shadowBlur = 0;
    const img = avatar && avatar.bereit();
    g.save(); g.beginPath(); g.arc(CX, PY, rr - 6, 0, 7); g.clip();
    if (img) {
      const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, f = (2 * rr) / Math.min(iw, ih);
      g.drawImage(img, CX - (iw * f) / 2, PY - (ih * f) / 2, iw * f, ih * f);
    } else {
      const gr = g.createLinearGradient(CX - rr, PY - rr, CX + rr, PY + rr);
      gr.addColorStop(0, '#2a1f6e'); gr.addColorStop(1, '#0a0826');
      g.fillStyle = gr; g.fillRect(CX - rr, PY - rr, 2 * rr, 2 * rr);
      setzeSchrift(g, 400, 170 * p, DISPLAY);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f2f0ff'; g.shadowColor = I.farbe; g.shadowBlur = 24;
      g.fillText((Array.from(I.name)[0] || '?').toLocaleUpperCase('de-DE'), CX, PY + 10 * p);
    }
    g.restore();
    g.strokeStyle = '#f2f0ff'; g.lineWidth = 6; g.beginPath(); g.arc(CX, PY, rr - 3, 0, 7); g.stroke();
    g.restore();
  }

  function hudEcken(g, x, y, w, h, farbe) {
    const l = 46, s = 7, o = 14;
    g.save(); g.fillStyle = farbe; g.shadowColor = farbe; g.shadowBlur = 14;
    for (const [px, py, sx, sy] of [[x - o, y - o, 1, 1], [x + w + o, y - o, -1, 1], [x - o, y + h + o, 1, -1], [x + w + o, y + h + o, -1, -1]]) {
      g.fillRect(sx > 0 ? px : px - l, sy > 0 ? py : py - s, l, s);
      g.fillRect(sx > 0 ? px : px - s, sy > 0 ? py : py - l, s, l);
    }
    g.restore();
  }

  function walzen(g, t, F, y) {
    const pc = eOutBack(seg(t, RS, RS + 0.4), 2); if (pc <= 0) return;
    const ZW = 92, PW = 30, ZH = 150;
    let bw = 0; for (const c of KTEXT) bw += c === '.' ? PW : ZW;
    const pop = t > R_ENDE ? 1 + (I.treffer ? 0.14 : 0.06) * Math.exp(-(t - R_ENDE) * 7) : 1;
    g.save(); g.globalAlpha *= clamp(pc) * F; g.translate(CX, y); g.scale(pc * pop, pc * pop); g.translate(-CX, -y);
    let x = CX - bw / 2, z = 0;
    const top = y - ZH / 2;
    for (const c of KTEXT) {
      if (c === '.') {
        g.fillStyle = '#4fe6ff'; g.beginPath(); g.arc(x + PW / 2, top + ZH - 30, 7, 0, 7); g.fill();
        x += PW; continue;
      }
      const ts = R_STOP0 + z * R_SCHRITT;
      const stand = t < ts ? Number(c) + (ts - t) * 16 + (ts - t) * (ts - t) * 14 : Number(c) - 0.32 * Math.exp(-(t - ts) * 9) * Math.sin((t - ts) * 26);
      g.save(); g.beginPath(); g.roundRect(x + 5, top, ZW - 10, ZH, 10); g.clip();
      const wg = g.createLinearGradient(0, top, 0, top + ZH);
      wg.addColorStop(0, '#07061d'); wg.addColorStop(0.5, '#1e1650'); wg.addColorStop(1, '#07061d');
      g.fillStyle = wg; g.fillRect(x, top, ZW, ZH);
      setzeSchrift(g, 400, 112, DISPLAY);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const zg = g.createLinearGradient(0, top + 20, 0, top + ZH - 20);
      zg.addColorStop(0, '#ffffff'); zg.addColorStop(0.55, '#bff6ff'); zg.addColorStop(1, '#4fe6ff');
      g.fillStyle = zg;
      const unscharf = t < ts && 16 + 28 * (ts - t) > 6;
      const basis = Math.floor(stand);
      for (let n = basis - 1; n <= basis + 2; n++) {
        const yy = top + ZH / 2 + (stand - n) * ZH * 0.82;
        const dz = String(((n % 10) + 10) % 10);
        if (unscharf) {
          for (const [o, a2] of [[-22, 0.25], [0, 0.6], [22, 0.25]]) { g.globalAlpha = clamp(pc) * F * a2; g.fillText(dz, x + ZW / 2, yy + o + 6); }
          g.globalAlpha = clamp(pc) * F;
        } else { g.shadowColor = '#4fe6ff'; g.shadowBlur = 18; g.fillText(dz, x + ZW / 2, yy + 6); g.shadowBlur = 0; }
      }
      const sg = g.createLinearGradient(0, top, 0, top + ZH);
      sg.addColorStop(0, 'rgba(5,4,26,.9)'); sg.addColorStop(0.28, 'rgba(5,4,26,0)'); sg.addColorStop(0.72, 'rgba(5,4,26,0)'); sg.addColorStop(1, 'rgba(5,4,26,.9)');
      g.fillStyle = sg; g.fillRect(x, top, ZW, ZH);
      const fl = seg(t, ts, ts + 0.35);
      if (fl > 0 && fl < 1) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(79,230,255,${0.6 * (1 - fl)})`; g.fillRect(x, top, ZW, ZH); g.globalCompositeOperation = 'source-over'; }
      g.restore();
      g.strokeStyle = 'rgba(79,230,255,.6)'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(x + 5, top, ZW - 10, ZH, 10); g.stroke();
      x += ZW; z++;
    }
    g.restore();
  }

  function karte(g, t, F) {
    const p = seg(t, T_KARTE, T_KARTE + 0.45);
    if (p <= 0) return;
    const aus = eInC(seg(t, I.aus, DUR));
    const ein = p < 0.75 ? eOutC(p / 0.75) : 1;
    const sc = p < 0.75 ? lerp(0.3, 1.04, ein) : lerp(1.04, 1, seg(p, 0.75, 1));
    const dy = p < 0.75 ? lerp(-120, 8, ein) : lerp(8, 0, seg(p, 0.75, 1));
    const x = CX - KARTE_W / 2, y = KARTE_Y;
    const mitteY = y + KARTE_H / 2;
    g.save();
    g.globalAlpha = clamp(p * 2.5) * F;
    g.translate(CX, mitteY + dy - 40 * aus); g.scale(sc * (1 - 0.1 * aus), sc * (1 - 0.1 * aus)); g.translate(-CX, -mitteY);
    // Glas-Karte mit Leuchtkante
    g.shadowColor = I.farbe; g.shadowBlur = 60;
    const gr = g.createLinearGradient(x, y, x + KARTE_W * 0.4, y + KARTE_H);
    gr.addColorStop(0, 'rgba(30,22,80,.94)'); gr.addColorStop(1, 'rgba(10,8,38,.96)');
    g.fillStyle = gr; g.beginPath(); g.roundRect(x, y, KARTE_W, KARTE_H, 14); g.fill();
    g.shadowBlur = 0; g.strokeStyle = I.farbe; g.lineWidth = 4; g.stroke();
    // Glanz-Sweep
    const gs = seg((t - T_KARTE) % 3.2, 0.6, 1.8);
    if (gs > 0 && gs < 1) {
      g.save(); g.beginPath(); g.roundRect(x, y, KARTE_W, KARTE_H, 14); g.clip();
      const sx = x - 300 + (KARTE_W + 600) * gs;
      const sw = g.createLinearGradient(sx - 120, y, sx + 120, y + KARTE_H * 0.3);
      sw.addColorStop(0, 'rgba(255,255,255,0)'); sw.addColorStop(0.5, 'rgba(255,255,255,.12)'); sw.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = sw; g.fillRect(x, y, KARTE_W, KARTE_H); g.restore();
    }
    hudEcken(g, x, y, KARTE_W, KARTE_H, '#4fe6ff');
    const innen = KARTE_W - 90;
    // Kopfzeile
    passend(g, I.kopf, 700, 44, UI, innen, 13, 22);
    glowText(g, I.kopf, CX, y + 70, I.farbe, I.farbe, 18, 1);
    // Name
    passend(g, I.name, 400, 150, DISPLAY, innen, 0, 50);
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#2a1870'; g.fillText(I.name, CX, y + 190 + 8);
    g.restore();
    glowText(g, I.name, CX, y + 190, '#ffffff', I.farbe, 36, 1);
    if (!ORAKEL) {
      passend(g, I.zeile, 600, 50, UI, innen, 1, 24);
      glowText(g, I.zeile, CX, y + 302, '#f2f0ff', 'rgba(5,4,26,.8)', 6, eOutC(seg(t, T_KARTE + 0.3, T_KARTE + 0.7)));
      g.restore();
      return;
    }
    // Orakel: Zeile, Walzen, Schluss
    passend(g, I.zeile, 600, 40, UI, innen, 4, 22);
    glowText(g, I.zeile, CX, y + 292, '#aaa4dc', 'rgba(5,4,26,.8)', 6, eOutC(seg(t, RS - 0.3, RS + 0.1)));
    walzen(g, t, 1, y + 430);
    const ps = eOutBack(seg(t, R_ENDE + 0.1, R_ENDE + 0.5), 2.2);
    if (ps > 0) {
      g.save(); g.translate(CX, y + 585); g.scale(ps, ps);
      if (I.treffer) {
        const puls = 0.75 + 0.25 * Math.sin((t - R_ENDE) * 7);
        passend(g, I.schluss, 400, 76, DISPLAY, innen, 2, 30);
        glowText(g, I.schluss, 0, 0, '#ffffff', '#ff4fd8', 30 + 20 * puls, clamp(ps));
      } else {
        passend(g, I.schluss, 700, 38, UI, innen, 8, 20);
        glowText(g, I.schluss, 0, 0, '#4fe6ff', '#4fe6ff', 14, clamp(ps) * 0.95);
      }
      g.restore();
    }
    g.restore();
  }

  function trefferZeichnen(g, t, F) {
    if (!ORAKEL) return;
    const p = seg(t, R_ENDE, R_ENDE + 1.6); if (p <= 0 || p >= 1) return;
    const e = eOutC(p), cy = KARTE_Y + 430;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const f of trefferFunken) {
      g.globalAlpha = (1 - p) * F; g.shadowColor = f.f; g.shadowBlur = 16; g.fillStyle = '#fff';
      g.beginPath(); g.arc(CX + f.dx * e, cy + f.dy * e + 120 * p * p, Math.max(0.5, f.gr * (1 - p)), 0, 7); g.fill();
    }
    g.restore();
  }

  return {
    dauer: DUR,
    zeichne(ctx, t, w, h) {
      if (zerstoert || !ctx || !(w > 0) || !(h > 0)) return;
      t = clamp(Number(t) || 0, 0, DUR);
      const k = Math.min(w / W, h / H);
      const F = 1 - eInC(seg(t, I.aus, DUR));
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
      ctx.setTransform(k, 0, 0, k, (w - W * k) / 2, (h - H * k) / 2);
      try {
        if (groesse < 100) { const s = groesse / 100; ctx.translate(CX, 1000); ctx.scale(s, s); ctx.translate(-CX, -1000); }
        schleier(ctx, t, F);
        portal(ctx, t, F);
        funkenZeichnen(ctx, t, F);
        mitte(ctx, t, F);
        karte(ctx, t, F);
        trefferZeichnen(ctx, t, F);
      } finally {
        ctx.restore();
      }
    },
    destroy() {
      zerstoert = true;
      if (avatar) avatar.weg();
    },
  };
}
