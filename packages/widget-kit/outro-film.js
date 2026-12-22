// outro-film.js — der 3D-Abspann: EIN durchgehender Kameraflug durch Portale,
// an jeder Station wird jemand geehrt. Wird vom Widget outro.js erst beim
// Auslösen geladen (Three.js ist groß und soll sonst nichts kosten).
//
// Aufbau: Stationen stehen alle 40 Einheiten hintereinander. Jede hat eine
// eigene Uhr `l` (0 = Kamera kommt an) und `da` (1 → 0 beim Weiterflug).
// Fehlt etwas im Stream (kein Geschenk, niemand hat geteilt), entfällt die Station.
import * as THREE from './outro-three.js';
import SCHRIFT from './outro-schrift.js';

export const START = 0.9;
export const TAKT = 3.6;
const HALTEN = 2.5;
const VIOLETT = 0x8b5cff, MAGENTA = 0xff4fd8, CYAN = 0x4fe6ff, GOLD = 0xffc54a;
const klemm = (x) => Math.min(1, Math.max(0, x)), ramp = (t, a, b) => klemm((t - a) / (b - a));
const weich = (x) => x * x * x * (x * (x * 6 - 15) + 10), raus = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const feder = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-6.5 * x) * Math.cos(11 * x));
const zuf = (i, s = 1) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const hell = (hex, k) => new THREE.Color(hex).multiplyScalar(k);
const nz = (x) => Math.max(0.001, x);

/** Welche Stationen gibt es bei diesen Daten? Reine Funktion (Test). */
export function stationenFuer(d) {
  const l = ['danke'];
  if (d.follower.length) l.push('follower');
  if (d.liker) l.push('likes');
  if (d.chatter) l.push('chats');
  if (d.teiler) l.push('shares');
  if (d.serie && d.serie.anzahl > 1) l.push('serie');
  if (d.geschenk) l.push('geschenk');
  if (d.geschenke.length > 1) l.push('alle');
  if (d.gifter.length) l.push('top');
  l.push('ende');
  return l;
}

/** Film bauen. `d` = Daten aus outro.js (datenAus). Liefert { bild(t), dauer, weg(), … }. */
export async function baueFilm(canvas, d, { W, H, sparsam = false } = {}) {
  const plan = stationenFuer(d), Z = (i) => -40 * i;
  const AN = plan.map((_, i) => START + i * TAKT), WEG = AN.map((a, i) => (i === plan.length - 1 ? 1e9 : a + HALTEN));
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  r.setPixelRatio(1); r.setSize(W, H, false); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  const szene = new THREE.Scene(); szene.background = new THREE.Color(0x03020f); szene.fog = new THREE.FogExp2(0x070320, 0.026);
  const kam = new THREE.PerspectiveCamera(50, W / H, 0.1, 400), hilf = new THREE.Object3D();

  // Spiegel-Umgebung aus Leuchtflächen — davon leben Chrom und Glas.
  const pm = new THREE.PMREMGenerator(r), u = new THREE.Scene(); u.background = new THREE.Color(0x04030f);
  for (const [f, k, x, y, z, b, h] of [[0xffffff, 9, 0, 9, 3, 9, 2.2], [CYAN, 7, -9, 1, 3, 2, 10], [MAGENTA, 7, 9, 1, 3, 2, 10], [VIOLETT, 4, 0, -7, 6, 12, 3], [0xffffff, 5, -4, 3, 9, 1, 6], [VIOLETT, 3, 0, 2, -10, 14, 5]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({ color: hell(f, k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); u.add(m);
  }
  szene.environment = pm.fromScene(u, 0.02).texture;

  const schrift = new THREE.Font(SCHRIFT);
  const phys = (o) => new THREE.MeshPhysicalMaterial({ clearcoat: 1, ...o });
  const chrom = phys({ color: 0xf2f0ff, metalness: 1, roughness: 0.16 });
  const goldM = phys({ color: 0xffb52e, metalness: 1, roughness: 0.17, emissive: 0x7a3a00, emissiveIntensity: 0.35 });
  const chromVorn = phys({ color: 0xffffff, metalness: 0.55, roughness: 0.32, clearcoatRoughness: 0.12, emissive: 0xcfc4ff, emissiveIntensity: 0.5 });
  const goldVorn = phys({ color: 0xffc23a, metalness: 0.6, roughness: 0.3, clearcoatRoughness: 0.12, emissive: 0xff9a10, emissiveIntensity: 0.62 });
  const vorn = (m) => (m === chrom ? [chromVorn, chrom] : m === goldM ? [goldVorn, goldM] : m);
  const obsidian = phys({ color: 0x0b0720, metalness: 0.6, roughness: 0.2 });
  const leucht = (f, k) => new THREE.MeshBasicMaterial({ color: hell(f, k) });
  const geoText = (s, gr) => new THREE.TextGeometry(s, { font: schrift, size: gr, depth: gr * 0.32, curveSegments: 8, bevelEnabled: true, bevelThickness: gr * 0.06, bevelSize: gr * 0.035, bevelSegments: 4 });
  const breite = (g) => { g.computeBoundingBox(); return g.boundingBox.max.x - g.boundingBox.min.x; };
  function text3d(s, gr, mat = chrom) { const g = geoText(s, gr); breite(g); const b = g.boundingBox; g.translate(-(b.max.x + b.min.x) / 2, 0, 0); return new THREE.Mesh(g, vorn(mat)); }
  // Zahlen: jede Ziffer EINMAL bauen und umhängen — sonst entstünde beim Hochzählen je Bild neue Geometrie.
  const ziffern = new Map();
  function zahl(gr, mat, nach = '') {
    const g = new THREE.Group(); let alt = null; const vorrat = new Map();
    const geo = (c) => { const k = c + '|' + gr; if (!ziffern.has(k)) ziffern.set(k, geoText(c, gr)); return ziffern.get(k); };
    const vor = (c) => ((SCHRIFT.glyphs[c]?.ha ?? SCHRIFT.resolution * 0.3) * gr) / SCHRIFT.resolution + gr * 0.03;
    g.userData.setz = (v) => { const s = Math.round(v).toLocaleString('de-DE') + nach; if (s === alt) return; alt = s; g.clear();
      let x = 0; const n = new Map(), teile = [];
      for (const c of s) { if (c !== ' ') { const i = n.get(c) ?? 0; n.set(c, i + 1); const l = vorrat.get(c) ?? []; vorrat.set(c, l); const m = l[i] ?? (l[i] = new THREE.Mesh(geo(c), vorn(mat))); m.position.x = x; teile.push(m); } x += vor(c); }
      for (const m of teile) { m.position.x -= x / 2; g.add(m); } g.userData.breite = x; };
    return g;
  }
  function schild(s, px, farbe = '#fff', font = "'Lilita One'") { // scharfer flacher Text: Namen mit Emojis
    const c = document.createElement('canvas'), x = c.getContext('2d'), f = `${px * 2}px ${font}, "Segoe UI Emoji", "Noto Color Emoji", sans-serif`; x.font = f;
    c.width = Math.ceil(x.measureText(s).width) + 40; c.height = px * 3; x.font = f; x.fillStyle = farbe; x.textBaseline = 'middle'; x.fillText(s, 20, c.height / 2);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.Mesh(new THREE.PlaneGeometry(c.width / 200, c.height / 200), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
  }
  const maxB = (m, b) => { const w = m.geometry.parameters.width; m.userData.s = Math.min(1, b / w); m.scale.setScalar(m.userData.s); return m; };
  function notbild(text, rund) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), v = x.createLinearGradient(0, 0, 256, 256); v.addColorStop(0, '#8b5cff'); v.addColorStop(1, '#ff4fd8');
    if (rund) { x.fillStyle = v; x.fillRect(0, 0, 256, 256); } x.fillStyle = '#fff'; x.font = `${rund ? 140 : 190}px 'Lilita One', "Segoe UI Emoji", "Noto Color Emoji", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 138); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  // Bild laden; klappt es nicht (Link abgelaufen, offline), Anfangsbuchstabe bzw. Päckchen — der Film läuft immer.
  const bilder = new Map();
  const lade = (url, name, rund = true) => { const k = url || `!${rund}${name}`; if (!bilder.has(k)) bilder.set(k, new Promise((ok) => {
    const not = () => ok(notbild(rund ? (Array.from(name || '?')[0] || '?').toUpperCase() : '🎁', rund)); if (!url) { not(); return; }
    const z = setTimeout(not, 5000), l = new THREE.TextureLoader(); l.setCrossOrigin('anonymous');
    l.load(url, (t) => { clearTimeout(z); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ok(t); }, undefined, () => { clearTimeout(z); not(); }); })); return bilder.get(k); };
  function medaille(tex, R, farbe, rand = chrom) { const g = new THREE.Group(), k = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.25, 64), obsidian); k.rotation.x = Math.PI / 2;
    const b = new THREE.Mesh(new THREE.CircleGeometry(R * 0.96, 64), new THREE.MeshBasicMaterial({ map: tex, fog: false })); b.position.z = 0.14;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 1.04, R * 0.085, 20, 96), rand); ring.position.z = 0.08; g.add(k, b, ring, new THREE.Mesh(new THREE.TorusGeometry(R * 1.2, R * 0.018, 10, 96), leucht(farbe, 2.4))); return g; }
  function dickesBild(tex, gr, n = 18) { const g = new THREE.Group(), geo = new THREE.PlaneGeometry(gr, gr); // Geschenk mit echter Dicke: geschichtete Freisteller
    for (let i = 0; i < n; i++) { const v = i === n - 1, p = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: v ? 0.05 : 0.6, color: v ? 0xffffff : new THREE.Color(0x5a2fb0).multiplyScalar(0.35 + 0.4 * i / n), side: 2, fog: false })); p.position.z = (i - n) * gr * 0.117 / n; p.renderOrder = i; g.add(p); } return g; }
  function schwarm(geo, mat, n) { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); m.frustumCulled = false; return m; }
  const setz = (m, i, x, y, z, rx, ry, rz, s) => { hilf.position.set(x, y, z); hilf.rotation.set(rx, ry, rz); hilf.scale.setScalar(nz(s)); hilf.updateMatrix(); m.setMatrixAt(i, hilf.matrix); };
  const splitterGeo = new THREE.OctahedronGeometry(1, 0); splitterGeo.scale(0.35, 1, 0.35); const splitterMat = phys({ color: 0xb9a4ff, metalness: 0.85, roughness: 0.08, emissive: 0x3a1a90, emissiveIntensity: 0.5 });
  const splitter = (n, innen, aussen) => { const m = schwarm(splitterGeo, splitterMat, n); return { m, bild(t, auf) { for (let i = 0; i < n; i++) { const w = i / n * 6.283 + t * (0.18 + zuf(i) * 0.2), R = (innen + zuf(i, 2) * (aussen - innen)) * (0.15 + 0.85 * auf); setz(m, i, Math.cos(w) * R, 5 + Math.sin(w) * R * 0.95, -1.5 + (zuf(i, 3) - 0.5) * 4, t * zuf(i, 4) + i, t * 0.7 + i, i, (0.1 + zuf(i, 5) ** 3 * 0.55) * auf); } m.instanceMatrix.needsUpdate = true; } }; };
  /** Titelzeile einer Station: fliegt von der Seite ein, dreht sich fest. */
  function zeile(s, gr, y, mat, a, dx = 0, max = 6.6, z = 0) { const m = text3d(s, gr, mat), k = Math.min(1, max / breite(m.geometry)); return { m, bild(l, da, t) { const p = feder(ramp(l, a, a + 1)) * da; m.visible = l > a && da > 0; m.scale.setScalar(nz(k * p)); m.position.set(dx * (1 - raus(ramp(l, a, a + 0.7))), y, z); m.rotation.set(0.5 * (1 - p), Math.sin(t * 0.9) * 0.1 + (1 - p) * 1.2, 0); } }; }
  function person(name, tex, farbe, a, y = 1.35, z = 1.6) { const g = new THREE.Group(), m = medaille(tex, 0.62, farbe), s = maxB(schild(name, 60), 4.4), b = s.geometry.parameters.width * s.scale.x; m.position.x = -(b + 0.3) / 2; s.position.set(0.95, 0, 0.1); g.add(m, s); g.position.set(0, y, z); return { m: g, bild(l, da) { g.visible = l > a; g.scale.setScalar(nz(feder(ramp(l, a, a + 0.9)) * da)); } }; }
  const zaehler = (gr, mat, nach, wert, a, b, y, z = 1, max = 6.6) => { const g = zahl(gr, mat, nach); g.userData.setz(wert); const k = Math.min(1, max / g.userData.breite); g.position.set(0, y, z); return { m: g, bild(l, da, t) { g.visible = l > a; g.userData.setz(wert * raus(ramp(l, a, b))); g.scale.setScalar(nz(k * feder(ramp(l, a, a + 0.9)) * da)); g.rotation.y = Math.sin(t) * 0.08; } }; };
  /** Geehrte Person in der Mitte (Likes, Kommentare, Teilen): großes Bild, Zahl, Wort, Name. */
  const ehrung = (p, tex, wort, farbe) => { const m = medaille(tex, 1.55, farbe), n = maxB(schild(p.name, 60), 6); m.position.set(0, 5, 1); n.position.set(0, 1.45, 2);
    return [{ m, bild(l, da, t) { const k = feder(ramp(l, -0.1, 0.9)) * da; m.visible = l > -0.1; m.scale.setScalar(nz(k)); m.rotation.y = (1 - k) * 4 + Math.sin(t * 1.2) * 0.25; } }, zaehler(1.35, chrom, '', p.wert, 0, 1.6, 9.35, 1.2), zeile(wort, 0.75, 8.1, chrom, 0.3, 0, 6.4, 2.4),
      { m: n, bild(l, da) { n.visible = l > 0.6; n.scale.setScalar(nz(n.userData.s * feder(ramp(l, 0.6, 1.4)) * da)); } }]; };

  // ── Die Stationen: bau() liefert Teile { m, bild(l, da, t) } im eigenen Raum ──
  const herzForm = new THREE.Shape(); herzForm.moveTo(0, -0.9); herzForm.bezierCurveTo(-1.5, 0.1, -1, 1.15, 0, 0.5); herzForm.bezierCurveTo(1, 1.15, 1.5, 0.1, 0, -0.9);
  const blase = new THREE.Shape(); blase.moveTo(-0.7, -0.55); blase.lineTo(-0.35, -0.55); blase.lineTo(-0.55, -1.05); blase.lineTo(0.1, -0.55); blase.lineTo(0.7, -0.55); blase.quadraticCurveTo(1, -0.55, 1, -0.25); blase.lineTo(1, 0.4); blase.quadraticCurveTo(1, 0.7, 0.7, 0.7); blase.lineTo(-0.7, 0.7); blase.quadraticCurveTo(-1, 0.7, -1, 0.4); blase.lineTo(-1, -0.25); blase.quadraticCurveTo(-1, -0.55, -0.7, -0.55);
  for (const x of [-0.45, 0, 0.45]) { const p = new THREE.Path(); p.absarc(x, 0.08, 0.14, 0, 6.283, true); blase.holes.push(p); }
  const pfeil = new THREE.Shape(); pfeil.moveTo(1.1, 0.15); pfeil.lineTo(0.1, 1); pfeil.lineTo(0.1, 0.5); pfeil.quadraticCurveTo(-0.95, 0.4, -1.1, -0.85); pfeil.quadraticCurveTo(-0.6, -0.25, 0.1, -0.25); pfeil.lineTo(0.1, -0.7); pfeil.closePath();
  const praegen = (s) => new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.1, bevelSegments: 2, curveSegments: 8 });
  const glanz = (f, e, k = 0.55) => phys({ color: f, metalness: 0.35, roughness: 0.2, emissive: e, emissiveIntensity: k });
  const BAU = {
    danke: () => [zeile('DANKE', 1.75, 5.3, chrom, -0.45, -6, 6.6, -4), zeile('EXE-ARMY', 1.2, 3.6, goldM, -0.28, 6, 6.6, -4)],
    follower: async () => { // Reihen statt Karussell: jeder Name bleibt lesbar
      const l = d.follower.slice(0, 12), n = l.length, texe = await Promise.all(l.map((p) => lade(p.bild, p.name))), sp = n < 3 ? n : n === 4 ? 2 : 3, rn = Math.ceil(n / sp), gr = [0, 1.3, 0.98, 0.58, 0.4][rn], hoehe = 5.7 / rn;
      const teile = l.map((p, i) => { const rei = Math.floor(i / sp), inR = Math.min(sp, n - rei * sp), h = new THREE.Group(), m = medaille(texe[i], gr, i % 2 ? MAGENTA : CYAN), nm = maxB(schild(p.name, 46), sp === 3 ? 2.3 : 3.2); nm.position.set(0, -gr * 1.25 - 0.3, 0.3); h.add(m, nm);
        const x = (i % sp - (inR - 1) / 2) * (sp === 3 ? 2.65 : 3.5), y = 5.55 + ((rn - 1) / 2 - rei) * hoehe + 0.2, a = -0.15 + i * Math.min(0.14, 1.1 / n);
        return { m: h, bild(l2, da, t) { const k = feder(ramp(l2, a, a + 0.9)) * da, w = i * 2.4; h.visible = l2 > a && da > 0; h.scale.setScalar(nz(k)); h.position.set(x + Math.cos(w) * 7 * (1 - raus(ramp(l2, a, a + 0.7))), y + Math.sin(t * 1.5 + i * 1.9) * 0.07, 0.8 + 7 * (1 - raus(ramp(l2, a, a + 0.7)))); m.rotation.y = (1 - k) * 6 + Math.sin(t * 1.3 + i) * 0.22; } }; });
      return [zeile('NEU DABEI', 0.95, 9.3, chrom, -0.3, -7), zaehler(0.75, goldM, ' FOLLOWER', Math.max(n, d.summen.follows), 0.3, 1.3, 1.25, 2), ...teile]; },
    likes: async () => { const p = d.liker, n = Math.min(sparsam ? 700 : 2400, p.wert), m = schwarm(praegen(herzForm), glanz(0xff2f6d, 0xff1560), n);
      return [...ehrung(p, await lade(p.bild, p.name), 'LIKES', MAGENTA), { m, bild(l, da, t) { m.visible = l > -0.9 && da > 0; if (!m.visible) return; const auf = weich(ramp(l, -0.6, 1.3)), v = 1 + 3.2 * (1 - da);
        for (let i = 0; i < n; i++) { const q = weich(klemm(auf * 1.75 - zuf(i, 1) * 0.75)), w = i * 2.39996 + t * (0.35 + 0.5 / (1 + (i % 40) * 0.1)), R = v * (2.15 + Math.pow(i / n, 0.62) * 3.6), sw = w + (1 - q) * 5, SR = 3 + zuf(i, 8) * 13;
          setz(m, i, Math.cos(w) * R * q + Math.cos(sw) * SR * (1 - q), 5 + (Math.sin(w) * R * 0.92 + (zuf(i, 5) - 0.5) * 0.5) * q + (Math.sin(sw) * SR * 0.8 + 1) * (1 - q), ((zuf(i, 6) - 0.5) * 1.8 - 1) * q - (1 - q) * (4 + zuf(i, 9) * 34), Math.sin(t * 2 + i) * 0.4, t * 1.4 + i, Math.sin(i) * 0.4, 0.055 + zuf(i, 4) ** 4 * 0.17); } m.instanceMatrix.needsUpdate = true; } }]; },
    chats: async () => { const p = d.chatter, n = Math.min(110, Math.max(46, p.wert)), m = schwarm(praegen(blase), glanz(0x35c9ff, 0x0a6cff, 0.6), n); // Sprechblasen steigen wie Blasen auf
      return [...ehrung(p, await lade(p.bild, p.name), p.wert === 1 ? 'KOMMENTAR' : 'KOMMENTARE', CYAN), { m, bild(l, da, t) { m.visible = l > -0.9 && da > 0; if (!m.visible) return; const auf = raus(ramp(l, -0.8, 1.2));
        for (let i = 0; i < n; i++) { const seite = i % 2 ? 1 : -1, hoch = (zuf(i, 1) * 13 + t * (1.2 + zuf(i, 2) * 1.6)) % 13, x = seite * (2.3 + zuf(i, 3) * 2.5) * (1 + (1 - da) * 2), rand = Math.min(1, hoch * 0.8, (13 - hoch) * 0.6);
          setz(m, i, x + Math.sin(t * 1.3 + i) * 0.25, hoch - 1.2, (zuf(i, 4) - 0.6) * 5, Math.sin(t + i) * 0.15, Math.sin(t * 1.1 + i * 2) * 0.5, Math.sin(t * 0.9 + i) * 0.14, (0.26 + zuf(i, 5) ** 2 * 0.4) * auf * rand); } m.instanceMatrix.needsUpdate = true; } }]; },
    shares: async () => { const p = d.teiler, n = 72, m = schwarm(praegen(pfeil), glanz(0x46f0b0, 0x00a86a, 0.6), n); // Pfeile schießen in Wellen nach außen
      const ringe = [0, 1, 2].map(() => new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 8, 128), leucht(0x46f0b0, 2.4))); const g = new THREE.Group(); g.add(...ringe);
      return [...ehrung(p, await lade(p.bild, p.name), 'MAL GETEILT', 0x46f0b0), { m: g, bild(l, da, t) { ringe.forEach((o, i) => { const q = (t * 0.55 + i / 3) % 1; o.visible = l > 0 && da > 0.5; o.position.set(0, 5, -0.5); o.scale.setScalar(1.8 + q * 6); }); } },
        { m, bild(l, da, t) { m.visible = l > -0.5 && da > 0; if (!m.visible) return; const auf = raus(ramp(l, -0.4, 1)); for (let i = 0; i < n; i++) { const w = (i % 12) / 12 * 6.283 + Math.floor(i / 12) * 0.26, q = (t * 0.42 + Math.floor(i / 12) / 6) % 1, R = 2.1 + q * 5.2 + (1 - da) * 6; setz(m, i, Math.cos(w) * R, 5 + Math.sin(w) * R * 0.95, -0.6 - q * 2, 0, Math.sin(t * 2 + i) * 0.35, w - 0.15, 0.3 * auf * Math.sin(q * Math.PI)); } m.instanceMatrix.needsUpdate = true; } }]; },
    serie: async () => { const s = d.serie, n = Math.min(s.anzahl, sparsam ? 8 : 16), tex = await lade(s.bild, s.name, false), av = await lade(s.avatar, s.name), g = new THREE.Group(), z = zahl(1.9, goldM, '×'); z.position.set(0, 2.35, 1.4);
      const stk = Array.from({ length: n }, () => { const h = dickesBild(tex, 4.4, 8); g.add(h); return h; }), takt = (i) => -0.05 + 1.35 * Math.pow(i / n, 0.8);
      return [zeile('LÄNGSTE SERIE', 0.72, 9, chrom, -0.3, -7), person(s.name, av, MAGENTA, 1.4), { m: g, bild(l, da, t) { stk.forEach((h, i) => { const a = takt(i), k = raus(ramp(l, a - 0.28, a)); let nach = 0; for (let j = i + 1; j < n; j++) if (l > takt(j)) nach++;
        h.visible = l > a - 0.28 && da > 0; const tief = Math.min(nach, 12), w = i * 2.4 + t * 0.25, x = tief ? Math.cos(w) * (1.7 + tief * 0.16) : 0, y = tief ? Math.sin(w) * (1.4 + tief * 0.15) : 0;
        h.position.set(x + (1 - k) * (i % 2 ? 9 : -9), 5.9 + y + (1 - k) * 4, -(tief ? 1.2 + tief * 0.1 : 0) + (1 - k) * 8); h.scale.setScalar(nz((tief ? 0.34 : 1) * (1 + 0.16 * Math.exp(-Math.max(0, l - a) * 14)) * da)); h.rotation.set(0, Math.sin(t * 1.6 + i) * 0.32 + (1 - k) * 4, 0); }); } },
      { m: z, bild(l, da, t) { let i = -1; while (i + 1 < n && l > takt(i + 1)) i++; z.visible = i >= 0; if (i < 0) return; z.userData.setz(Math.round((i + 1) / n * s.anzahl)); z.scale.setScalar(nz(da * 0.8 * Math.min(1, 7.6 / z.userData.breite) * (1 + 0.28 * Math.exp(-(l - takt(i)) * 11)))); z.rotation.set(0, Math.sin(t * 1.2) * 0.1, -0.05); } }]; },
    geschenk: async () => { const s = d.geschenk, h = dickesBild(await lade(s.bild, s.name, false), 4.6), av = await lade(s.avatar, s.name), sp = splitter(70, 3, 6.5);
      return [zeile('GRÖSSTES', 0.72, 9.2, chrom, -0.25, -7), zeile('GESCHENK', 0.72, 8.25, chrom, -0.13, 7), zaehler(1, goldM, s.coins === 1 ? ' COIN' : ' COINS', s.coins, 0.2, 1.4, 2.55), person(s.name, av, GOLD, 0.6),
        { m: h, bild(l, da, t) { const p = feder(ramp(l, -0.4, 0.7)) * da; h.visible = l > -0.4; h.scale.setScalar(nz(p)); h.position.set(0, 5.75 + Math.sin(t * 2) * 0.12, 0); h.rotation.set(Math.sin(t * 1.3) * 0.08, (1 - p) * 5 + Math.sin(t * 1.5) * 0.42, 0); } }, { m: sp.m, bild(l, da, t) { sp.m.visible = l > -0.4 && da > 0; sp.bild(t, raus(ramp(l, -0.3, 0.9)) * (1 + 1.6 * (1 - da))); } }]; },
    alle: async () => { const l = d.geschenke.slice(0, 10), ges = l.reduce((s, g) => s + g.anzahl, 0), texe = await Promise.all(l.map((g) => lade(g.bild, '', false))), geo = new THREE.PlaneGeometry(1.5, 1.5);
      const regen = l.map((g, k) => { const n = Math.max(5, Math.min(26, Math.round(g.anzahl / ges * 90))), m = schwarm(geo, new THREE.MeshBasicMaterial({ map: texe[k], alphaTest: 0.35, side: 2, fog: false }), n);
        return { m, bild(l2, da, t) { m.visible = l2 > -0.9 && da > 0; if (!m.visible) return; for (let i = 0; i < n; i++) { const q = i * 7 + k * 131, y = 13 - ((zuf(q, 1) * 14 + (l2 + 1) * (3.2 + zuf(q, 2) * 2.4)) % 14), x = (zuf(q, 3) - 0.5) * 9.5 * (1 + (1 - da) * 1.5), z = -4.5 + zuf(q, 4) * 5; setz(m, i, x, y, z, Math.sin(t * 1.4 + q) * 0.5, Math.sin(t * (1 + zuf(q, 5)) + q) * 0.9, Math.sin(t + q) * 0.4, (0.75 + zuf(q, 6) * 0.75) * raus(ramp(l2, -0.8, 0.2)) * da); } m.instanceMatrix.needsUpdate = true; } }; });
      return [...regen, zaehler(1.9, goldM, '', d.summen.gifts, -0.1, 1.5, 5.3, 2.2), zeile('GESCHENKE', 0.95, 4, chrom, 0.1, 0, 6.6, 2.6), zaehler(0.7, goldM, ' COINS', d.summen.coins, 0.5, 1.7, 2.7, 2.8)]; },
    top: async () => { const l = d.gifter.slice(0, 3), sp = splitter(60, 5, 9), texe = await Promise.all(l.map((p) => lade(p.bild, p.name)));
      const saeulen = l.map((p, i) => { const [x, h, f, rand, R] = [[0, 4, GOLD, goldM, 1.5], [-2.55, 2.7, CYAN, chrom, 1.05], [2.55, 1.9, MAGENTA, chrom, 1.05]][i], g = new THREE.Group(); g.position.set(x, 0, i ? 0.6 : 0);
        const k = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.3, h, 6), obsidian); k.position.y = h / 2; const o = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.035, 8, 6), leucht(f, 2.8)); o.rotation.set(Math.PI / 2, 0, Math.PI / 6); o.position.y = h; const o2 = o.clone(); o2.position.y = 0.05; o2.scale.setScalar(1.08);
        const platz = text3d(String(i + 1), 0.95, rand); platz.position.set(0, (h - 0.7) * 0.5 - 0.42, 1.12); const m = medaille(texe[i], R, f, rand), n = maxB(schild(p.name, 46), i ? 2.35 : 2.9); n.position.set(0, h + 0.62, 1.4); const c = maxB(schild(`${p.wert.toLocaleString('de-DE')} ${p.wert === 1 ? 'Coin' : 'Coins'}`, 46, '#ffd36b'), 1.7); c.position.set(0, h - 0.42, 1.25); g.add(k, o, o2, platz, m, n, c);
        const a = [0.5, 0.15, -0.15][i]; return { m: g, bild(l2, da, t) { const q = weich(ramp(l2, a - 0.5, a + 0.35)), e = feder(ramp(l2, a + 0.1, a + 1.1)) * da; g.visible = l2 > -0.8 && da > 0; g.position.y = -(h + 6) * (1 - q * da); m.scale.setScalar(nz(e)); m.rotation.y = (1 - e) * 6 + Math.sin(t * 1.1 + i * 2) * 0.22; m.position.y = h + R + 1.1 + Math.sin(t * 1.6 + i) * 0.06; n.visible = c.visible = l2 > a + 0.5 && da > 0.5; } }; });
      return [...saeulen, zeile('MVP', 1.35, 10, goldM, 0.75, 0, 6.6, -1), { m: sp.m, bild(l2, da, t) { sp.m.visible = da > 0; sp.bild(t, raus(ramp(l2, 0.5, 1.6)) * (1 + (1 - da))); } }]; },
    ende: () => { const sp = splitter(90, 4.2, 9), s = [['likes', 'Likes'], ['chats', 'Kommentare'], ['follows', 'neue Follower']].filter(([k]) => d.summen[k] > 0);
      return [zeile('BIS ZUM', 1.05, 7.7, chrom, -0.3, -7), zeile('NÄCHSTEN MAL', 1.05, 6.3, chrom, -0.18, 7, 6.7), zeile(d.handle, 0.8, 4.5, goldM, 0.3, 0, 6.6, 0.5), { m: sp.m, bild(l, da, t) { sp.m.visible = l > -0.6; sp.bild(t, raus(ramp(l, -0.6, 1))); } },
        ...s.map(([k, wort], i) => { const g = new THREE.Group(), a = zahl(0.56, chrom), b = maxB(schild(wort, 40, '#c9bfff', "'Saira Semi Condensed'"), 2.1), t0 = 0.5 + i * 0.14; a.userData.setz(d.summen[k]); const eng = Math.min(1, 2.15 / a.userData.breite); a.scale.setScalar(eng); b.position.set(0, -0.38, 0.1); g.add(a, b); g.position.set((i - (s.length - 1) / 2) * 2.35, 2.35, 1); return { m: g, bild(l) { g.visible = l > t0; g.scale.setScalar(nz(feder(ramp(l, t0, t0 + 0.9)))); a.userData.setz(d.summen[k] * raus(ramp(l, t0, t0 + 1.1))); } }; })]; },
  };

  // ── Welt: Nebelhimmel, Spiegelboden, Portale, Lichtstreifen ──
  const himmel = new THREE.Mesh(new THREE.SphereGeometry(180, 48, 32), new THREE.ShaderMaterial({ side: 1, depthWrite: false, fog: false, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 p; uniform float t;
    float h(vec3 q){return fract(sin(dot(q,vec3(127.1,311.7,74.7)))*43758.5453);} float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float w(vec3 q){float a=.5,s=0.;for(int i=0;i<${sparsam ? 3 : 6};i++){s+=a*n(q);q=q*2.03+1.7;a*=.5;}return s;}
    void main(){ vec3 q=p*3.2+vec3(0,0,t*.05); float a=w(q+w(q*1.4)*1.6), b=w(q*1.7+5.); float s=smoothstep(.45,.95,a);
    vec3 c=vec3(.008,.005,.035)+s*mix(vec3(.16,.05,.5),vec3(.6,.08,.42),smoothstep(.35,.7,b))*.75+pow(s,3.)*vec3(.1,.45,.6)*.5;
    float st=pow(h(floor(p*330.)),420.); c+=st*vec3(1.6,1.6,2.2); gl_FragColor=vec4(c*(.35+.65*smoothstep(-.25,.35,p.y)),1.); }` })); szene.add(himmel);
  const bodenGeo = new THREE.PlaneGeometry(160, 700);
  const boden = sparsam ? new THREE.Mesh(bodenGeo, new THREE.MeshBasicMaterial({ color: 0x070318 })) : new THREE.Reflector(bodenGeo, { textureWidth: Math.round(W * 0.7), textureHeight: Math.round(H * 0.7), clipBias: 0.003, shader: { name: 'b', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
    vertexShader: 'uniform mat4 textureMatrix; varying vec4 u; varying vec3 q; void main(){ u=textureMatrix*vec4(position,1.); vec4 w=modelMatrix*vec4(position,1.); q=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform sampler2D tDiffuse; varying vec4 u; varying vec3 q; void main(){ vec2 c=u.xy/u.w; vec3 s=vec3(0); float d=distance(cameraPosition,q); c+=.0025*vec2(sin(q.z*5.+sin(q.x*3.)),cos(q.x*6.+q.z*2.));
    for(int i=-3;i<=3;i++) for(int j=-1;j<=1;j++) s+=texture2D(tDiffuse,c+vec2(float(j)*.0015,float(i)*.0032)).rgb; s/=21.; vec2 g=abs(fract(q.xz*.5)-.5); float l=smoothstep(.492,.5,max(g.x,g.y))*exp(-d*.09);
    gl_FragColor=vec4(s*vec3(.42,.36,.6)+l*vec3(.10,.05,.32)+vec3(.004,.002,.016),1.); }` } });
  boden.rotation.x = -Math.PI / 2; boden.position.set(0, -0.02, -240); szene.add(boden);
  const licht = [[CYAN, 30, -9, 7, 9], [MAGENTA, 30, 9, 5, 9]].map(([f, k, x, y, ab]) => { const l = new THREE.PointLight(f, k, 40, 1.6); l.position.set(x, y, 0); l.userData.ab = ab; szene.add(l); return l; });
  const FARBEN = { danke: CYAN, follower: CYAN, likes: MAGENTA, chats: CYAN, shares: 0x46f0b0, serie: MAGENTA, geschenk: GOLD, alle: GOLD, top: GOLD, ende: MAGENTA };
  const portale = plan.map((k, i) => { const g = new THREE.Group(); g.position.set(0, 5.6, Z(i) - 14); g.add(new THREE.Mesh(new THREE.TorusGeometry(5, 0.07, 12, 160), leucht(FARBEN[k], 3.6)), new THREE.Mesh(new THREE.TorusGeometry(5.35, 0.24, 16, 160), chrom), new THREE.Mesh(new THREE.TorusGeometry(5.75, 0.025, 6, 160), leucht(VIOLETT, 3))); szene.add(g); return g; });
  const streifen = schwarm(new THREE.BoxGeometry(0.02, 0.02, 1), leucht(0x9fb4ff, 1.5), sparsam ? 250 : 700); szene.add(streifen);
  const stationen = []; for (let i = 0; i < plan.length; i++) { const g = new THREE.Group(); g.position.z = Z(i); const teile = await BAU[plan[i]](); for (const x of teile) g.add(x.m); szene.add(g); stationen.push({ g, teile }); }

  // ── Kamera: ruhig an der Station, schnell dazwischen ──
  // Hochkant ist die Heimat. Quer (Twitch) passt dieselbe Höhe, es ist nur mehr Rand zu sehen.
  const AB = 17.5;
  function kamZ(t) { for (let i = plan.length - 1; i >= 0; i--) { const vor = i ? WEG[i - 1] : -0.4; if (t < vor && i) continue; const von = i ? Z(i - 1) + AB - 1.4 : 62; return t < AN[i] ? von + (Z(i) + AB - von) * weich(ramp(t, vor, AN[i])) : Z(i) + AB - 1.4 * weich(ramp(t, AN[i], Math.min(WEG[i], AN[i] + HALTEN))); } return 62; }

  const ziel = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: sparsam ? 0 : 4 }), comp = new THREE.EffectComposer(r, ziel);
  comp.addPass(new THREE.RenderPass(szene, kam)); const bloom = new THREE.UnrealBloomPass(new THREE.Vector2(W, H), 0.26, 0.55, 1); if (!sparsam) comp.addPass(bloom);
  const linse = new THREE.ShaderPass({ uniforms: { tDiffuse: { value: null }, v: { value: 0 }, blitz: { value: 0 }, t: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float v,blitz,t; varying vec2 u; void main(){ vec2 d=u-.5; vec3 c=vec3(0); for(int i=0;i<12;i++){ float k=1.-v*.16*float(i)/12.; float a=.0016+v*.008; c+=vec3(texture2D(tDiffuse,.5+d*k*(1.+a)).r,texture2D(tDiffuse,.5+d*k).g,texture2D(tDiffuse,.5+d*k*(1.-a)).b); } c/=12.;
    c*=1.-smoothstep(.35,.95,length(d*vec2(1.,.85)))*.65; c+=blitz*vec3(.75,.7,1.); c+=(fract(sin(dot(u*1000.+t,vec2(12.9898,78.233)))*43758.5)-.5)*.012; gl_FragColor=vec4(c,1.); }` }); comp.addPass(linse); comp.addPass(new THREE.OutputPass());

  function bild(t) { const z = kamZ(t), v = klemm((kamZ(t - 0.03) - kamZ(t + 0.03)) / 0.06 / 75);
    // Leichter Stoß bei jeder Ankunft.
    let stoss = 0; for (const a of AN) if (t > a) stoss = Math.max(stoss, Math.exp(-(t - a) * 7)); if (t > AN[AN.length - 1] + 3) stoss = 0;
    kam.position.set(Math.sin(t * 0.55) * 0.55 + Math.sin(t * 71) * 0.05 * stoss, 5.3 + Math.sin(t * 0.7) * 0.18 + Math.sin(t * 83) * 0.07 * stoss, z); kam.up.set(0, 1, 0); kam.lookAt(Math.sin(t * 0.55) * 0.12, 5.25, z - 14); kam.rotation.z += Math.sin(t * 0.8) * 0.012 + v * 0.1 * Math.sin(t * 1.7); kam.fov = 50 + v * 26 - stoss * 1.6; kam.updateProjectionMatrix();
    himmel.position.copy(kam.position); himmel.material.uniforms.t.value = t; for (const l of licht) l.position.z = z - l.userData.ab;
    portale.forEach((p, i) => { p.rotation.z = t * 0.2 * (i % 2 ? 1 : -1); p.scale.setScalar(1 + 0.05 * Math.exp(-Math.max(0, t - AN[i]) * 5) * (t > AN[i])); p.visible = p.position.z < z + 2 && p.position.z > z - 90; });
    const n = streifen.count; for (let i = 0; i < n; i++) { const w = zuf(i) * 6.283, R = 4.5 + zuf(i, 2) * 14; hilf.position.set(Math.cos(w) * R, 5 + Math.abs(Math.sin(w)) * R * 0.8 - 2.5 * zuf(i, 7), z - 60 + ((zuf(i, 3) * 70 + t * 4) % 70)); hilf.rotation.set(0, 0, 0); hilf.scale.set(1, 1, 0.05 + v * 9); hilf.updateMatrix(); streifen.setMatrixAt(i, hilf.matrix); } streifen.instanceMatrix.needsUpdate = true;
    stationen.forEach(({ g, teile }, i) => { const l = t - AN[i], da = 1 - weich(ramp(t, WEG[i] - 0.12, WEG[i] + 0.3)); g.visible = l > -1.1 && da > 0; if (g.visible) for (const x of teile) x.bild(l, da, t); });
    linse.uniforms.v.value = v; linse.uniforms.t.value = t % 7; linse.uniforms.blitz.value = 0.9 * Math.exp(-Math.abs(t - 0.12) * 10) + 0.1 * stoss * (t > AN[0] + 1); bloom.strength = 0.26 + v * 0.25; comp.render(); }

  const gl = r.getContext(), px = new Uint8Array(4), fertig = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  /** Alles einmal zeichnen (Shader übersetzen, Bilder hochladen) und dann die Zeit je Bild messen. */
  async function aufwaermen() { for (const a of AN) { bild(a + 1.2); fertig(); await new Promise((ok) => setTimeout(ok, 0)); } const t0 = performance.now(); let n = 0; for (const a of AN) for (const x of [0.4, 1.8]) { bild(a + x); fertig(); n++; } return (performance.now() - t0) / n; }
  function weg() { szene.traverse((o) => { o.geometry?.dispose?.(); for (const m of [].concat(o.material ?? [])) { m.map?.dispose?.(); m.dispose?.(); } if (o.isInstancedMesh) o.dispose(); }); for (const g of ziffern.values()) g.dispose(); if (!sparsam) boden.dispose?.(); bloom.dispose(); ziel.dispose(); comp.dispose(); pm.dispose(); r.dispose(); r.forceContextLoss(); }
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  return { bild, weg, aufwaermen, plan, ankunft: AN, endeAb: AN[AN.length - 1], gpu: String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).slice(0, 80) };
}
