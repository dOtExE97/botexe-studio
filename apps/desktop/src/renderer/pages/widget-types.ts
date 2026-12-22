// Widget-Katalog — die eine Wahrheit über alle Overlay-Widgets: Typ, Label,
// Beschreibung, Standardgröße (w/h), Standard-Props und die Felder des
// Eigenschaften-Panels.
//
// Bewusst ein eigenes Modul OHNE React-Import: so kann auch der
// Überlauf-Prüfer (apps/desktop/scripts/widget-overflow-check.ts) den echten
// Katalog laden, statt eine Kopie davon zu pflegen, die auseinanderläuft.
// Hier NUR Daten/Typen ergänzen — nichts, was den Renderer mitzieht.

// spinMs-Defaults (Dreh-/Ziehungsdauer) EINZIGE Quelle für die TS-Seite —
// siehe shared/constants.ts (dort auch, warum wheel.js/slot-machine.js als
// reines JS eigene, per Kommentar synchron gehaltene Kopien behalten).
import { WIDGET_TIMING_DEFAULTS } from '../../shared/constants';

export interface PropField {
  key: string;
  label: string;
  /** seconds = im UI in Sekunden, gespeichert als ms · boolean = Schalter
   *  media = visueller Bild/Video-Picker mit Import · sound = Sound-Dropdown
   *  (abgespielt über die App, nie im Overlay) */
  type: 'number' | 'text' | 'select' | 'color' | 'boolean' | 'seconds' | 'media' | 'sound' | 'gift-list' | 'gift' | 'gift-command-list' | 'list' | 'checkboxes';
  /** Für 'select' und 'checkboxes'. Bei 'checkboxes' wird der Prop-Wert als
   *  echtes String-Array gespeichert (nicht als getrennter Text) — das Widget
   *  muss also `Array.isArray(props.x)` lesen, kein `split(',')`. */
  options?: { value: string; label: string }[];
  hint?: string;
  /** Nur für 'gift-command-list' und 'list': Platzhalter im Textfeld je Zeile. */
  textPlaceholder?: string;
  /** Nur 'list': Trennzeichen, mit dem die Einträge in EINEM String gespeichert
   *  werden (rückwärtskompatibel zu den alten „a|b|c"-Feldern). Standard '|'. */
  separator?: string;
  /** Nur 'list': Beschriftung des „+"-Knopfs (z.B. „Preis hinzufügen"). */
  addLabel?: string;
  /** Nur 'list': optionale Obergrenze an Einträgen (z.B. 4 Quiz-Antworten). */
  maxItems?: number;
  /** Nur boolean: Zustand, wenn die Prop (noch) NICHT gesetzt ist. Die meisten
   *  Widgets lesen `props.x !== false`, behandeln „nicht gesetzt" also als AN —
   *  darum ist true der Standard. Felder, die ohne Wert AUS sind (z.B.
   *  „Rahmen ausblenden"), setzen hier false, sonst zeigt der Schalter „an",
   *  obwohl nichts passiert. */
  uncheckedDefault?: boolean;
  /** Feld nur zeigen, wenn diese Bedingung auf den aktuellen Props zutrifft.
   *  Gegen wirkungslose Einstellungen: z.B. „Stil" beim Geschenk-Menü nur im
   *  Rotations-Modus, „Tempo des Laufbands" nur im Laufband-Modus. */
  showIf?: (props: Record<string, unknown>) => boolean;
}

// ── Herz-Alarm: Modus „Ereignisse" (packages/widget-kit/ereignis-alarm.js) ──
// Fehlt `modus` (alle Overlays von vorher), gilt „klassisch" — der Standard
// MUSS klassisch bleiben, weil der Editor die Standard-Props in die Anzeige
// bestehender Layer mischt (sonst stünde dort „Ereignisse", der Layer liefe aber klassisch).
const istKlassisch = (p: Record<string, unknown>) => (p.modus ?? 'klassisch') === 'klassisch';
const istEreignisse = (p: Record<string, unknown>) => p.modus === 'ereignisse';
/** Standard-Häkchen — gleiche Liste wie STANDARD_ARTEN in ereignis-alarm.js. */
const EA_STANDARD_ARTEN = ['teamherz', 'level_team', 'superfan', 'truhe', 'ziel'];
const eaArtAn = (art: string) => (p: Record<string, unknown>) =>
  istEreignisse(p) && (Array.isArray(p.ereignisse) ? p.ereignisse : EA_STANDARD_ARTEN).includes(art);

/** Die Herz-Motive (WebM) — Klassisch als Motiv, im Ereignis-Modus als „motiv:<id>". */
const HERZ_MOTIV_OPTIONEN = [
  { value: 'royal', label: '👑 Royal Boss' },
  { value: 'kiss', label: '💋 Kiss Flight' },
  { value: 'angel', label: '😇 Angel Crown' },
  { value: 'signature-dj', label: '🎧 Signature DJ (Zusatzpaket)' },
  { value: 'cyber-gamer', label: '🎮 Cyber Gamer (Zusatzpaket)' },
  { value: 'solar-hero', label: '🦸 Solar Hero (Zusatzpaket)' },
  { value: 'rockstar', label: '🎸 Rockstar (Zusatzpaket)' },
  { value: 'galaxy-rider', label: '🚀 Galaxy Rider (Zusatzpaket)' },
  { value: 'golden-jackpot', label: '💰 Golden Jackpot (Zusatzpaket)' },
];

/** Live-Animationen für Level-Ups (ids aus ANIMATIONEN in alarm-anim.js). */
const EA_LEVEL_ANIM = [
  { value: 'lvl-tiktok-neon', label: '✨ TikTok-Neon' },
  { value: 'lvl-tiktok', label: '📱 TikTok-Stil' },
  { value: 'lvl-neon', label: '💡 Neon' },
  { value: 'lvl-herzschlag', label: '💓 Herzschlag' },
  { value: 'lvl-goldherz', label: '💛 Goldherz mit Flügeln' },
];

/** Standard-Animation je Art — gleiche Werte wie `std` in ARTEN (ereignis-alarm.js). */
const EA_STANDARD_ANIM: Record<string, string> = {
  teamherz: 'motiv', level_team: 'lvl-tiktok-neon', level_gifter: 'lvl-tiktok-neon', superfan: 'superfan-premium',
  superfan_betritt: 'superfan-premium', truhe: 'truhe-premium', vip: 'vip-gold', ziel: 'ziel-erreicht',
  follow: 'piraten-orakel', twitch_sub: 'piraten-sub', cheer: 'piraten-bits', raid: 'piraten-raid',
};
/** Eine der Twitch-Piraten-Arten angehakt? (Größe gilt für alle drei) */
const eaPiratAn = (p: Record<string, unknown>) => eaArtAn('twitch_sub')(p) || eaArtAn('cheer')(p) || eaArtAn('raid')(p);

function ereignisStandardProps(): Record<string, unknown> {
  const p: Record<string, unknown> = {};
  for (const [art, anim] of Object.entries(EA_STANDARD_ANIM)) {
    p[`anim_${art}`] = anim;
    p[`media_${art}`] = '';
    p[`sound_${art}`] = 'standard';
    p[`soundId_${art}`] = '';
  }
  return p;
}

/** Animation / eigene Datei / Sound je Ereignis-Art (nur sichtbar, wenn angehakt). */
function ereignisFelder(art: string, name: string, animationen: { value: string; label: string }[]): PropField[] {
  const an = eaArtAn(art);
  return [
    { key: `anim_${art}`, label: `${name} · Animation`, type: 'select', hint: `Was beim Ereignis „${name}" erscheint: eine Live-Animation mit Name, Bild und Zahlen, ein Herz-Motiv (Video) oder deine eigene Datei.`, showIf: an, options: [
      ...animationen,
      { value: 'motiv', label: '🔀 Herz-Motive abwechselnd' },
      ...HERZ_MOTIV_OPTIONEN.map((o) => ({ value: `motiv:${o.value}`, label: `Herz-Motiv: ${o.label}` })),
      { value: 'eigen', label: '📁 Eigene Datei (Bild/Video)' },
    ] },
    { key: `media_${art}`, label: `${name} · Eigene Datei`, type: 'media', hint: 'Bild, GIF oder Video, das formatfüllend gezeigt wird (Bilder 6 Sekunden, Videos so lang wie sie sind).', showIf: (p) => an(p) && p[`anim_${art}`] === 'eigen' },
    { key: `sound_${art}`, label: `${name} · Sound`, type: 'select', hint: '„Standard" = der passende eingebaute Ton (bei Videos der Ton im Video). „Eigener" = dein Sound über die App. „Aus" = stumm.', showIf: an, options: [
      { value: 'standard', label: '🔊 Standard' },
      { value: 'custom', label: '🎵 Eigener Sound' },
      { value: 'off', label: '🔇 Aus' },
    ] },
    { key: `soundId_${art}`, label: `${name} · Eigener Sound`, type: 'sound', hint: 'Spielt beim Ereignis über die App.', showIf: (p) => an(p) && p[`sound_${art}`] === 'custom' },
  ];
}

const ACCENT_FIELD: PropField = {
  key: 'accent',
  label: 'Akzentfarbe',
  type: 'color',
  hint: 'färbt Kanten, Balken und Badges dieses Widgets',
};

function styleField(options: { value: string; label: string }[]): PropField {
  return { key: 'style', label: 'Grundform / Stil', type: 'select', options };
}

// Pro-Widget-Typografie (B2.1): Schriftart + Größe + Textfarbe. Wirkt über
// CSS-Vars/Zoom, die die Runtime auf den Layer-Root setzt.
const FONT_FIELD: PropField = {
  key: 'fontFamily', label: 'Schriftart', type: 'select',
  options: [
    { value: '', label: 'Standard (Studio-Mix)' },
    { value: 'lilita', label: 'Lilita One (verspielt, fett)' },
    { value: 'baloo', label: 'Baloo 2 (rund, kräftig)' },
    { value: 'fredoka', label: 'Fredoka (rund, freundlich)' },
    { value: 'bebas', label: 'Bebas Neue (hoch, schmal)' },
    { value: 'anton', label: 'Anton (massiv, schmal)' },
    { value: 'bungee', label: 'Bungee (Urban/Gaming)' },
    { value: 'luckiest', label: 'Luckiest Guy (Comic, fett)' },
    { value: 'russo', label: 'Russo One (sportlich/Tech)' },
    { value: 'righteous', label: 'Righteous (geometrisch)' },
    { value: 'marker', label: 'Permanent Marker (Stift)' },
    { value: 'pacifico', label: 'Pacifico (Schreibschrift)' },
    { value: 'pressstart', label: 'Press Start 2P (Retro-Pixel)' },
    { value: 'sans', label: 'Sans (schlicht)' },
    { value: 'rounded', label: 'Rounded' },
    { value: 'condensed', label: 'Schmal (Condensed)' },
    { value: 'serif', label: 'Serif (elegant)' },
    { value: 'mono', label: 'Mono' },
  ],
  hint: 'Schriftart dieses Widgets (nur lokale/System-Fonts).',
};
const SIZE_FIELD: PropField = {
  // Bewusst „Textgröße" statt „Größe": die tatsächliche Widget-Größe zieht man
  // am Rahmen im Editor. Zwei Felder „Größe" (hier + das Karten-Format des
  // Action-Screens) standen sonst gleichnamig untereinander.
  key: 'fontScale', label: 'Textgröße', type: 'select',
  options: [
    { value: '0.7', label: 'Klein' },
    { value: '0.85', label: 'Kompakt' },
    { value: '1', label: 'Normal' },
    { value: '1.2', label: 'Groß' },
    { value: '1.5', label: 'Sehr groß' },
  ],
  hint: 'Skaliert den gesamten Widget-Inhalt (Schrift + Abstände).',
};
const TEXTCOLOR_FIELD: PropField = {
  key: 'textColor', label: 'Textfarbe', type: 'color', hint: 'Haupt-Textfarbe (leer = hell).',
};
/** Premium-Design ("Skin") — kuratierte Looks, durchwählbar. Akzentfarbe bleibt
 *  separat (Theme + eigene Brand-Farbe kombinierbar). */
const THEME_FIELD: PropField = {
  key: 'theme', label: 'Farb-Design (Theme)', type: 'select',
  options: [
    { value: 'glas', label: '🫧 Glas (dunkel, edel — Standard)' },
    { value: 'neon', label: '⚡ Neon (Cyber-Glow, Bungee-Schrift)' },
    { value: 'synthwave', label: '🌆 Synthwave (Retro-Pink/Lila, Bebas)' },
    { value: 'arcade', label: '🕹️ Arcade (dick gerundet, Lilita)' },
    { value: 'luxus', label: '👑 Luxus (Schwarz/Gold, Serif)' },
    { value: 'midnight', label: '🌙 Midnight (Tiefblau, Russo)' },
    { value: 'inferno', label: '🔥 Inferno (Glut/Orange, Anton)' },
    { value: 'mint', label: '🌿 Mint (hell, frisch, Fredoka) ☀️' },
    { value: 'minimal', label: '⬜ Minimal (clean, transparent)' },
    { value: 'vapor', label: '💜 Vapor (Pastell-Verlauf, Righteous) ☀️' },
    { value: 'holo', label: '🌈 Holo (echt irisierend) ☀️' },
    { value: 'royal', label: '💎 Royal (Tiefviolett/Gold, Serif)' },
    { value: 'forest', label: '🌲 Forest (Wald-Grün, Russo)' },
    { value: 'mono', label: '⬛ Mono (Schwarz/Weiß-Kontur, Bebas)' },
    { value: 'aurora', label: '❄️ Aurora (Polarlicht-Glow)' },
    { value: 'paper', label: '📝 Paper (Creme, Marker-Schrift) ☀️' },
    { value: 'bubblegum', label: '🍬 Bubblegum (Rosa, Fredoka) ☀️' },
    { value: 'frost', label: '🧊 Frost (helles Milchglas) ☀️' },
    { value: 'carbon', label: '🏁 Carbon (harte schwarze Kante, Anton)' },
    { value: 'outline', label: '⭕ Outline (nur Kontur, ultraleicht)' },
    { value: 'chrome', label: '🪙 Chrome (poliertes Metall, Russo) ☀️' },
    { value: 'sticker', label: '🏷️ Sticker (Comic, Luckiest Guy) ☀️' },
    { value: 'sunset', label: '🌅 Sunset (warmer Verlauf, Bebas)' },
    { value: 'terminal', label: '💻 Terminal (grün, Pixel-Schrift)' },
  ],
  hint: 'Edler Komplett-Look des Widgets — färbt Panel, Schatten, Radius, Schrift. Mit deiner Akzentfarbe kombinierbar.',
};
/** Volles Typo-Set (Design + Schriftart + Größe + Farbe) — für reine Text-Widgets. */
const STYLE_FIELDS: PropField[] = [THEME_FIELD, FONT_FIELD, SIZE_FIELD, TEXTCOLOR_FIELD];

/** „Rahmen ausblenden" — entfernt das Panel (Glas-Hintergrund + Schatten), zeigt
 *  nur den Inhalt. Wird universell für alle Panel-Widgets eingeblendet (s.u.). */
export const FRAME_FIELD: PropField = {
  key: 'frameless', label: 'Rahmen ausblenden', type: 'boolean', uncheckedDefault: false,
  hint: 'Entfernt Hintergrund-Panel + Schatten — zeigt nur den Inhalt (transparent, wie eine reine Liste). Ideal, wenn das Widget sonst zu viel Fläche deckt.',
};
/** Reine Effekt-/Vollbild-Widgets ohne Panel — da bringt „Rahmen ausblenden" nichts. */
// Der Geschenkzähler stand hier, solange KEINER seiner Stile eine Fläche hatte.
// Seit den Bühnen-Stilen (Studio, Vitrine, Museum) hat er eine — und gerade dann
// braucht man den Schalter: im Overlay ist oft kein Platz für einen Kasten.
export const NO_FRAME_TOGGLE = new Set(['gift-fireworks', 'heart-rain', 'emojify', 'gift-cannon', 'gift-jar', 'goal-bar', 'top-rotator', 'combo', 'herz-alarm', 'einblender', 'outro']);

/** „Premium-Effekte" — eine zuschaltbare Gestaltungs-Ebene für JEDES Widget.
 *  Die Regeln liegen gebündelt in widget-base.css unter .bx-premium; die
 *  Laufzeit setzt die Klasse. Ohne Haken ändert sich nichts — bestehende
 *  Overlays bleiben unberührt. */
export const POLISH_FIELD: PropField = {
  key: 'polish', label: 'Premium-Effekte', type: 'boolean', uncheckedDefault: false,
  hint: 'Mehr Tiefe (Lichtkante, weicher Schein unter Bildern), ruhig atmende Bewegung und ein deutlicher Effekt in dem Moment, in dem etwas passiert. Zahlen laufen tabellarisch und springen beim Hochzählen nicht mehr. Kostet kaum Leistung — im Schnell-Modus schaltet sich die Dauerbewegung automatisch ab.',
};
/** Reine Vollflächen-Effekte: dort gibt es kein Panel und keine Bilder, an
 *  denen die Premium-Ebene ansetzen könnte. */
export const NO_POLISH = new Set(['gift-fireworks', 'heart-rain', 'emojify', 'gift-cannon', 'combo', 'herz-alarm', 'einblender', 'outro']);

/** Schriftart/Größe/Farbe werden universell an JEDES Widget angehängt (außer reine
 *  Effekt-Widgets ohne Text) — dedupliziert, damit Widgets, die sie schon haben,
 *  keine Doppel-Felder bekommen. Das Runtime wendet die Werte universell an. */
export const UNIVERSAL_STYLE_FIELDS: PropField[] = [FONT_FIELD, SIZE_FIELD, TEXTCOLOR_FIELD];
// heart-rain (Namen an den Herzen) und gift-jar (Coin-Abzeichen, Zielbalken,
// Einblendungen) zeigen sehr wohl Text — die brauchen den Groessen-Regler.
// Draussen bleiben nur die, bei denen er nichts tun koennte: Feuerwerk und
// Kanone zeichnen ihren Text auf Canvas, Emojis haben ein eigenes Groessen-
// Feld, und das Medien-Widget zeigt ausser dem Platzhalter keinen Text.
export const NO_STYLE_FIELDS = new Set(['gift-fireworks', 'gift-cannon', 'emojify', 'media', 'herz-alarm', 'einblender', 'outro']);

/** Nur die Textgröße ist sinnvoll, Schriftart + Textfarbe nicht: Herz-Regen
 *  zeigt Emojis und Avatar-Kreise mit Initialen — keinen Fließtext, für den
 *  eine Schriftart oder Textfarbe etwas bewirken würde. Die Größe skaliert
 *  dagegen sichtbar Herzen und Emojis. */
export const SIZE_ONLY_STYLE = new Set(['heart-rain']);

/** Kein „Textfarbe"-Feld: bei diesen Widgets kommt die Farbe aus dem Design,
 *  dem Spielzustand oder dem Theme — eine freie Textfarbe würde nichts bewirken
 *  oder das Aussehen zerstören (Gold-Zahlen, X/O-Farben, Rad-Segmente, Skins,
 *  LED-/Uhr-Stile). Ein Feld, das nichts tut, gehört weg. Akzentfarbe + Theme
 *  bleiben. */
export const NO_TEXTCOLOR = new Set([
  'action-screen', 'subathon', 'wheel', 'hangman-game', 'tic-tac-toe-game', 'connect-four-game',
  'gift-jar', 'gift-counter', 'crew-eidechsen',
]);

/** Felder der Goal-Bar — EINE Liste für beide Einträge (Goal-Bar und
 *  Affiliate-Schatzkarte): Der Editor nimmt für einen bestehenden Layer immer
 *  die Felder des ERSTEN Eintrags seines Typs. */
const GOAL_BAR_FIELDS: PropField[] = [
  styleField([
    { value: 'glas', label: 'Glas (Standard)' },
    { value: 'arcade', label: 'Arcade (LED-Segmente)' },
    { value: 'slim', label: 'Slim (dünne Linie, minimal)' },
    { value: 'thermo', label: '🌡️ Thermometer (senkrecht, spart Breite)' },
    { value: 'akku', label: '🔋 Akku (Batterie, blitzt bei 100%)' },
    { value: 'ring', label: '⭕ Ring (kreisförmig, sehr kompakt)' },
    { value: 'schatzkarte', label: '🗺️ Schatzkarte (Piratenschiff segelt zur Truhe)' },
  ]),
  { key: 'metric', label: 'Metrik', type: 'select', hint: 'Was gezählt wird. Coins, Likes, Follower und Gifts kommen aus der laufenden Sitzung und werden beim Stream-Ende zurückgesetzt. „Twitch-Follower" ist der Gesamtstand deines Kanals — für das Affiliate-Ziel (50 Follower).', options: [
    { value: 'coins', label: 'Coins' }, { value: 'likes', label: 'Likes' },
    { value: 'follows', label: 'Follower' }, { value: 'gifts', label: 'Gifts' },
    { value: 'tiktok-ziel', label: '🎯 TikTok-LIVE-Ziel (automatisch)' },
    { value: 'twitch_follower', label: '💜 Twitch-Follower (Kanal gesamt, automatisch)' },
  ] },
  { key: 'target', label: 'Ziel', type: 'number', hint: 'Bei diesem Wert ist der Balken voll.', showIf: (p) => p.metric !== 'tiktok-ziel' },
  { key: 'label', label: 'Eigener Titel', type: 'text', hint: 'Leer = automatisch (z.B. „Coin-Ziel").' },
  { key: 'einheit', label: 'Einheit', type: 'text', hint: 'Kleines Wort hinter der Zahl, z.B. „Follower" oder „Coins". Leer = keins.', showIf: (p) => p.style === 'schatzkarte' },
  ACCENT_FIELD,
  ...STYLE_FIELDS,
];

export const WIDGET_TYPES: {
  type: string;
  label: string;
  desc: string;
  w: number;
  h: number;
  props: Record<string, unknown>;
  fields: PropField[];
}[] = [
  {
    type: 'action-screen', label: 'Action-Screen (Momente)', desc: 'Die Bühne für besondere Momente: Wenn ein VIP reinkommt, jemand ein Spiel gewinnt oder der Boss fällt, blendet sich automatisch eine schicke Karte ein — sonst unsichtbar.',
    w: 420, h: 240, props: { channels: '', types: '', sizeMode: 'standard', queueMode: 'priority', maxQueue: 6, minPriority: 0, dedupeMs: 1500, defaultSkin: 'premium', animation: 'pop', showAvatar: true, showStats: true, soundMode: 'moment', accent: '#ff5436' },
    fields: [
      { key: 'channels', label: 'Kanäle', type: 'text', hint: 'Leer = alle. Sonst kommagetrennt: vip, viewer, game, mastery, boss, loot, manual, clip.' },
      { key: 'types', label: 'Nur diese Momentarten', type: 'text', hint: 'Leer = alle Arten. Sonst kommagetrennt, z.B. vip-welcome, returning-viewer, manual-card, boss-damage, boss-kill, game-level-up, game-winner, quiz-reveal, loot-drop, card-drop, clip-marker. Feiner als „Kanäle" — damit blendest du z.B. nur den Boss-Kill dieses Kanals ein, nicht auch den Boss-Schaden.' },
      { key: 'sizeMode', label: 'Karten-Format', type: 'select', hint: 'Wie groß die Momente-Karte auftritt. (Die Textgröße stellst du weiter unten.)', options: [
        { value: 'compact', label: 'Kompakt' }, { value: 'standard', label: 'Standard' }, { value: 'full', label: 'Groß (kurz)' },
      ] },
      { key: 'defaultSkin', label: 'Design', type: 'select', hint: 'Das Aussehen der Momente-Karte: Farben, Rahmen und Schriftgewicht. Ändert nur die Optik, nicht welche Momente kommen.', options: [
        { value: 'premium', label: 'Premium Gold' }, { value: 'arcade', label: 'Arcade XP' }, { value: 'clean', label: 'Clean Stream' }, { value: 'cute', label: 'Cute Pop' }, { value: 'dark-pro', label: 'Dark Pro' },
      ] },
      { key: 'animation', label: 'Animation', type: 'select', hint: 'Wie die Karte hereinkommt: Pop springt auf, Slide fährt von der Seite, Flip dreht sich herein, Fade blendet ruhig ein.', options: [
        { value: 'pop', label: 'Pop' }, { value: 'slide', label: 'Slide' }, { value: 'flip', label: 'Flip' }, { value: 'fade', label: 'Fade' },
      ] },
      { key: 'minPriority', label: 'Mindest-Priorität', type: 'number', hint: '0 = alles. Höher = nur wichtige Momente (Boss=100, VIP=70, Game-Win=35).' },
      { key: 'queueMode', label: 'Reihenfolge bei Stau', type: 'select', hint: 'Kommen mehrere Momente schneller rein, als die Karte anzeigen kann: „Wichtigstes zuerst" zeigt zuerst die höchste Priorität (Boss vor Viewer), „Der Reihe nach" hält die Ankunftsreihenfolge ein.', options: [
        { value: 'priority', label: 'Wichtigstes zuerst' }, { value: 'fifo', label: 'Der Reihe nach' },
      ] },
      { key: 'maxQueue', label: 'Warteschlange (max.)', type: 'number', hint: 'Wie viele Momente gleichzeitig auf ihre Anzeige warten dürfen. Ist sie voll, fliegt bei einem wichtigeren Neuankömmling der unwichtigste raus.' },
      { key: 'dedupeMs', label: 'Wiederholungssperre', type: 'seconds', hint: 'Verhindert, dass derselbe Moment (gleiche Art + gleicher Zuschauer) zu kurz hintereinander doppelt einblendet — z.B. bei schnell aufeinanderfolgenden Boss-Treffern.' },
      { key: 'showAvatar', label: 'Profilbild zeigen', type: 'boolean' },
      { key: 'showStats', label: 'Stats zeigen', type: 'boolean' },
      { key: 'soundMode', label: 'Sound', type: 'select', hint: 'Bestimmt, was beim Einblenden abgespielt wird: der zum jeweiligen Moment mitgelieferte Sound, ein fest von dir gewählter Sound für ALLE Momente, oder gar keiner.', options: [
        { value: 'moment', label: 'Passend zum Moment (Standard)' }, { value: 'custom', label: 'Fester Sound (unten wählen)' }, { value: 'off', label: 'Kein Sound' },
      ] },
      { key: 'soundId', label: 'Fester Sound', type: 'sound', hint: 'Spielt bei JEDEM Moment über die App, egal welche Art.', showIf: (p) => p.soundMode === 'custom' },
      ACCENT_FIELD,
    ],
  },
  {
    type: 'quiz-game', label: 'Quiz', desc: 'Chat-Quiz: Zuschauer antworten mit A/B/C/D, Live-Stimmen-Balken, Auflösung mit Gewinner. Starten/Auflösen auf der Live-Seite.',
    w: 420, h: 240, props: { accent: '#7c5cff', showVotes: true },
    fields: [
      { key: 'showVotes', label: 'Live-Stimmen-Balken zeigen', type: 'boolean', hint: 'An: Zuschauer sehen während der Abstimmung, wie die Balken hinter A/B/C/D wachsen. Aus: die Antworten stehen ohne Balken da, erst die Auflösung zeigt den Gewinner — spannender, wenn du keinen Zwischenstand verraten willst.' },
      ACCENT_FIELD,
    ],
  },
  {
    type: 'hangman-game', label: 'Galgenmännchen', desc: 'Chat rät Buchstaben (oder „!guess wort"). Wort-Zeile, Fehlversuche, geratene Buchstaben.',
    w: 400, h: 170, props: { style: 'herzen', accent: '#ff5436' },
    fields: [
      styleField([
        { value: 'herzen', label: 'Herzen (Standard)' },
        { value: 'galgen', label: 'Galgen — die Figur baut sich Stück für Stück auf' },
      ]),
      ACCENT_FIELD,
    ],
  },
  {
    type: 'tic-tac-toe-game', label: 'Tic Tac Toe', desc: '2 Zuschauer duellieren sich aus dem Chat („!join", dann Feld 1–9). 3×3-Gitter, Turn-Anzeige, Gewinnlinie.',
    w: 340, h: 380, props: { accent: '#28e0c4' }, fields: [ACCENT_FIELD],
  },
  {
    type: 'connect-four-game', label: '4 Gewinnt', desc: '2 Zuschauer aus dem Chat („!join", dann Spalte 1–7). 7×6-Raster, fallende Steine, Gewinn-Hervorhebung.',
    w: 420, h: 350, props: { accent: '#ffd23e' }, fields: [ACCENT_FIELD],
  },
  {
    type: 'crew-eidechsen', label: 'Crew-Eidechsen', desc: 'Jeder Twitch-Zuschauer bekommt eine eigene Piraten-Eidechse, die in der Pause über dein Deck läuft, mitredet und sich duelliert. Was im Chat steht, erscheint als Sprechblase über ihrem Kopf — die Box ist das Deck, die Figuren stehen unten.',
    w: 1260, h: 290, props: { groesse: 150 },
    fields: [
      { key: 'groesse', label: 'Größe der Eidechsen (px)', type: 'number', hint: '100–220. Bei vielen Zuschauern werden alle gemeinsam kleiner (bis 100 px), der Rest wartet unter Deck, bis er wieder schreibt.' },
    ],
  },
  {
    type: 'stream-boss', label: 'Stream-Boss', desc: 'Gemeinsamer Boss mit HP-Leiste — Gifts fügen Schaden zu (nach Coins). Top-Schadensliste, Level-Aufstieg, Kill-Moment. Boss-Modus auf der Live-Seite an.',
    w: 440, h: 190, props: { style: 'glas', accent: '#ff3b6b', showDamagers: true },
    fields: [
      { key: 'showDamagers', label: 'Schadensliste zeigen', type: 'boolean', hint: 'Wer wie viel Schaden gemacht hat, unter der Lebensleiste. Aus = nur der Boss.' },
      styleField([
        { value: 'glas', label: 'Glas (Standard)' },
        { value: 'arcade', label: '🕹️ Arcade (LED-Lebensbalken)' },
        { value: 'duester', label: '🩸 Düster (Dark-Fantasy, rot)' },
      ]),
      ACCENT_FIELD,
    ],
  },
  {
    type: 'gift-alert', label: 'Gift-Alert', desc: 'Großer Alert mitten im Bild, wenn ein Gift kommt — mit Gift-Bild und Profilfoto.',
    w: 760, h: 380, props: { style: 'glas', minCoins: 0, durationMs: 5000, soundId: 'botexe-alert.wav' },
    fields: [
      styleField([
        { value: 'glas', label: 'Glas-Karte (Standard)' },
        { value: 'neon', label: 'Neon (freistehend, riesig)' },
        { value: 'banner', label: 'Banner (schmale Leiste unten)' },
      ]),
      { key: 'minCoins', label: 'Erst ab … Coins', type: 'number', hint: 'Kleinere Gifts lösen keinen großen Alert aus. 0 = jedes Gift.' },
      { key: 'durationMs', label: 'Anzeigedauer', type: 'seconds', hint: 'Wie lange der Alert sichtbar bleibt.' },
      { key: 'soundId', label: 'Alert-Sound', type: 'sound', hint: 'Spielt beim Alert über die App (läuft über dein Desktop-Audio in den Stream).' },
      ACCENT_FIELD,
    ],
  },
  {
    type: 'follow-alert', label: 'Follow-Alert', desc: 'Einblendung für Follows, Subs und Shares — in 4 Stilen.',
    w: 460, h: 90, props: { durationMs: 3600, style: 'glas', colorByType: true, events: ['follow', 'sub', 'share'] },
    fields: [
      styleField([
        { value: 'glas', label: 'Glas (edel)' },
        { value: 'neon', label: 'Neon (leuchtende Outline)' },
        { value: 'minimal', label: 'Minimal (schlank, deckt wenig)' },
        { value: 'hype', label: 'Hype (fett, gefüllt)' },
      ]),
      { key: 'durationMs', label: 'Anzeigedauer', type: 'seconds', hint: 'Wie lange jede Einblendung sichtbar bleibt.' },
      { key: 'events', label: 'Bei welchen Ereignissen', type: 'checkboxes', hint: 'Häkchen weg = dieses Ereignis blendet nichts mehr ein. Alle drei aus wäre ein stummes Widget — dann lieber ausblenden statt platzieren.', options: [
        { value: 'follow', label: 'Neuer Follower' },
        { value: 'sub', label: 'Neuer Sub' },
        { value: 'share', label: 'Stream geteilt' },
      ] },
      { key: 'colorByType', label: 'Eigene Farbe pro Typ', type: 'boolean', hint: 'An: Follow türkis, Sub gold, Share rot. Aus: überall deine Akzentfarbe.' },
      ACCENT_FIELD,
    ],
  },
  {
    type: 'follow-wert', label: 'Follow = Wert (Aura, IQ, Level)', desc: 'Ein fester Sticker „∞ FOLLOW = DEINE AURA“ und bei jedem neuen Follower eine kleine Pille mit Profilbild, Name und seinem Wert, der kurz hochzählt („ROMY · 1.337 AURA“). Mit einem Schalter wechselst du zwischen Aura, IQ, Infinite-Level oder deinem eigenen Text. Sticker und Pille ändern sich dabei zusammen. Jeder Follower behält seine Zahl, wer zweimal kommt, bekommt dieselbe. Der Sticker steht unten links in der Box, die Pille oben rechts. Zieh die Box also so groß, dass sie beide Stellen abdeckt.',
    w: 1080, h: 580, props: { art: 'aura', teile: 'beides', ausrichtung: 'mitte', stickerText: 'Dein Alter', anzeigeText: '{wert} Jahre', wertMin: 0, wertMax: 0, dauerMs: 4500, plattform: 'alle', stil: 'glas', followGross: false, zeichen: true, stupsSek: 0, fontFamily: '', fontScale: 1, textColor: '' },
    fields: [
      { key: 'art', label: 'Was zeigt der Follow?', type: 'select', hint: 'Sticker und Anzeige wechseln zusammen. Jede Art hat ihre eigene passende Zahlenspanne.', options: [
        { value: 'aura', label: '🔮 Deine Aura (100 bis 9.999)' },
        { value: 'iq', label: '🧠 Dein IQ (60 bis 160)' },
        { value: 'level', label: '∞ Dein Infinite-Level (1 bis 999)' },
        { value: 'eigen', label: '✏️ Eigener Text' },
      ] },
      { key: 'stickerText', label: 'Sticker-Text', type: 'text', hint: 'Steht nach „FOLLOW =“. Beginnt er mit „Dein“ oder „Deine“, leuchtet der Rest im Verlauf.', showIf: (p) => p.art === 'eigen' },
      { key: 'anzeigeText', label: 'Anzeige-Text', type: 'text', hint: 'Steht unter dem Namen. {wert} wird durch die Zahl ersetzt, z.B. „{wert} Jahre“ oder „Rang {wert}“.', showIf: (p) => p.art === 'eigen' },
      { key: 'wertMin', label: 'Kleinster Wert', type: 'number', hint: 'Lass beide Felder auf 0, dann gilt die passende Spanne der gewählten Art.' },
      { key: 'wertMax', label: 'Größter Wert', type: 'number', hint: 'Muss größer sein als der kleinste Wert, sonst gilt die Standard-Spanne.' },
      { key: 'teile', label: 'Was ist zu sehen?', type: 'select', hint: 'Für freie Platzierung: Widget zweimal anlegen, einmal „Nur der Sticker“, einmal „Nur die Anzeige bei Follows“. Dann füllt jeder Teil seine Box – verschieben und an den Ecken größer ziehen. Die Anzeige steht im Editor dauerhaft da, damit du siehst, wo sie erscheint.', options: [
        { value: 'beides', label: 'Sticker + Anzeige' },
        { value: 'sticker', label: 'Nur der Sticker' },
        { value: 'anzeige', label: 'Nur die Anzeige bei Follows' },
      ] },
      { key: 'ausrichtung', label: 'Anzeige ausrichten', type: 'select', hint: 'Wo in ihrer Box die Anzeige steht. „Rechts“ passt an den rechten Rand: Lange Namen wachsen dann nach links statt aus dem Bild.', showIf: (p) => p.teile === 'anzeige', options: [
        { value: 'mitte', label: 'Mittig' },
        { value: 'rechts', label: 'Rechtsbündig' },
        { value: 'links', label: 'Linksbündig' },
      ] },
      { key: 'stil', label: 'Sticker-Look', type: 'select', hint: '„Kräftig“ fällt beim Durchwischen auf: weißer Leuchtrand, „+“-Knopf vorn, Schrift mit Kontur und das Schlüsselwort (z.B. IQ) groß und leuchtend.', showIf: (p) => p.teile !== 'anzeige', options: [
        { value: 'glas', label: 'Glas (dezent)' },
        { value: 'kraeftig', label: 'Kräftig (fällt auf)' },
      ] },
      { key: 'followGross', label: '„FOLLOW“ groß schreiben', type: 'boolean', hint: '„FOLLOW =“ wird so groß wie „DEIN“. Der Sticker wird dadurch breiter, zieh die Box also etwas auf.', showIf: (p) => p.teile !== 'anzeige' && p.stil === 'kraeftig' },
      { key: 'zeichen', label: '∞-Zeichen im Sticker', type: 'boolean', hint: 'Das Unendlich-Zeichen vor dem Text. Aus, wenn es nicht zur gewählten Art passt.', showIf: (p) => p.teile !== 'anzeige' },
      { key: 'stupsSek', label: 'Sticker hüpft alle … Sekunden', type: 'number', hint: 'Der Sticker wird kurz größer und wackelt (gut 1 Sekunde), damit das Auge beim Durchwischen hängen bleibt. 0 = aus, sonst 5 bis 300.', showIf: (p) => p.teile !== 'anzeige' },
      { key: 'dauerMs', label: 'Anzeigedauer', type: 'seconds', hint: 'So lange bleibt die Pille stehen. Kommen viele Follows auf einmal, wird sie automatisch kürzer.' },
      { key: 'plattform', label: 'Plattform', type: 'select', hint: 'Wessen Follows angezeigt werden.', options: [
        { value: 'alle', label: 'Alle Plattformen' }, { value: 'tiktok', label: 'Nur TikTok' }, { value: 'twitch', label: 'Nur Twitch' },
      ] },
      ...STYLE_FIELDS,
    ],
  },
  {
    type: 'outro', label: 'Outro (3D-Abspann)', desc: 'Der große Abschied: ein 3D-Kameraflug durch Portale, der deine Leute mit Bild und Namen feiert. Neue Follower, meiste Likes, Kommentare und Shares, längste Serie, größtes Geschenk und die Top 3, alles mit den echten Zahlen des Streams. Startet per Stream Deck oder Regel; was es nicht gab, wird übersprungen.',
    w: 1080, h: 1920, props: { gruss: '', soundId: '', bleibtSek: 120 },
    fields: [
      { key: 'gruss', label: 'Dein Name am Schluss', type: 'text', hint: 'Steht unter „Bis zum nächsten Mal“, am besten dein @Name. Deine eigenen Chat-Zeilen zählen dann nicht bei „Meiste Kommentare“.' },
      { key: 'soundId', label: 'Musik/Sound', type: 'sound', hint: 'Läuft ab dem Start mit. Leer = stumm.' },
      { key: 'bleibtSek', label: 'Schlussbild bleibt stehen (Sekunden)', type: 'number', hint: '10 bis 600. Danach blendet sich das Outro von selbst aus.' },
    ],
  },
  {
    type: 'herz-alarm', label: 'Herz-Alarm', desc: 'Große Vollbild-Animation über dem Bild — klassisch bei Teamherz (oder anderem Auslöser), oder im Modus „Ereignisse" für alle großen Momente: Level-Up, Superfan, Truhe, VIP, LIVE-Ziel. Mit Name + Profilbild, nacheinander statt durcheinander.',
    w: 1080, h: 1920, props: {
      modus: 'klassisch',
      motiv: 'rotation', event: 'teamherz', minLevel: 0, sound: 'original', soundId: '', showUser: true, userText: '💜 {name} ist Teil des Teams', accent: '#ff4d8d',
      ereignisse: [...EA_STANDARD_ARTEN], minLevelUp: 0, superfanVerlaengert: true, minVip: 20, qualitaet: 'voll',
      orakelChance: 137500, orakelGlueck: 1000, orakelGroesse: 75, orakelToken: '', orakelKiste: '', piratenGroesse: 75,
      ...ereignisStandardProps(),
    },
    fields: [
      { key: 'modus', label: 'Modus', type: 'select', hint: '„Klassisch" = eine Animation bei einem Auslöser (wie bisher). „Ereignisse" = ein Screen für alle großen Momente: jedes Ereignis mit eigener Animation und eigenem Ton, sie laufen nacheinander (bis zu 10 warten).', options: [
        { value: 'klassisch', label: '💜 Klassisch (ein Auslöser)' },
        { value: 'ereignisse', label: '🎬 Ereignisse (Level-Up, Superfan, Truhe …)' },
      ] },
      { key: 'motiv', label: 'Motiv', type: 'select', hint: '„Alle abwechselnd" zeigt bei jedem Auslöser das nächste Motiv der Reihe nach. Oder ein festes wählen. (Weitere Motive lassen sich später als Zusatz-Pack laden.)', showIf: istKlassisch, options: [
        { value: 'rotation', label: '🔀 Alle abwechselnd (Standard)' },
        ...HERZ_MOTIV_OPTIONEN,
      ] },
      { key: 'event', label: 'Auslöser', type: 'select', hint: 'Worauf die Animation reagiert. Standard ist Teamherz (Fanclub-Beitritt oder Teamherz-Geschenk).', showIf: istKlassisch, options: [
        { value: 'teamherz', label: '💜 Teamherz (Standard)' },
        { value: 'gift', label: '🎁 Jedes Geschenk' },
        { value: 'follow', label: '➕ Neuer Follower' },
        { value: 'sub', label: '⭐ Neuer Sub' },
      ] },
      { key: 'minLevel', label: 'Erst ab Teamherz-Stufe', type: 'number', hint: '0 = jede Stufe löst aus. Höher = nur ab dieser Teamherz-Stufe. Gilt nur beim Auslöser Teamherz.', showIf: (p) => (istKlassisch(p) ? (p.event ?? 'teamherz') === 'teamherz' : eaArtAn('teamherz')(p)) },
      { key: 'sound', label: 'Sound', type: 'select', hint: '„Original" = der Ton, der in der Animation steckt (kommt über die Browserquelle in den Stream). „Eigener" = dein Sound über die App. „Aus" = stumm.', showIf: istKlassisch, options: [
        { value: 'original', label: '🔊 Original-Sound' },
        { value: 'custom', label: '🎵 Eigener Sound' },
        { value: 'off', label: '🔇 Aus' },
      ] },
      { key: 'soundId', label: 'Eigener Sound', type: 'sound', hint: 'Spielt beim Auslösen über die App.', showIf: (p) => istKlassisch(p) && p.sound === 'custom' },
      { key: 'ereignisse', label: 'Bei welchen Ereignissen', type: 'checkboxes', hint: 'Häkchen = dieses Ereignis bekommt eine große Animation. „Superfan betritt" und „VIP betritt" sind aus, weil sie bei vielen Stammgästen oft kommen.', showIf: istEreignisse, options: [
        { value: 'teamherz', label: '💜 Teamherz' },
        { value: 'level_team', label: '⬆️ Teamherz-Level-Up' },
        { value: 'level_gifter', label: '🏅 Geschenke-Level-Up' },
        { value: 'superfan', label: '⭐ Superfan-Abo (neu/verlängert)' },
        { value: 'superfan_betritt', label: '⭐ Superfan betritt das Live' },
        { value: 'truhe', label: '🎁 Truhe' },
        { value: 'vip', label: '👑 VIP betritt das Live' },
        { value: 'ziel', label: '🎯 LIVE-Ziel erreicht' },
        { value: 'follow', label: '🏴‍☠️ Neuer Follower (Piraten-Orakel)' },
        { value: 'twitch_sub', label: '⚓ Twitch: Sub / Resub / Geschenk-Abos' },
        { value: 'cheer', label: '💰 Twitch: Bits' },
        { value: 'raid', label: '⛵ Twitch: Raid' },
      ] },
      { key: 'minLevelUp', label: 'Level-Up erst ab Stufe', type: 'number', hint: '0 = jeder Aufstieg bekommt eine Animation. Z.B. 10 = erst ab Stufe 10 — dann feiert der Screen nur die großen Sprünge.', showIf: (p) => eaArtAn('level_team')(p) || eaArtAn('level_gifter')(p) },
      { key: 'superfanVerlaengert', label: 'Auch Superfan-Verlängerungen', type: 'boolean', hint: 'An: auch wer sein Superfan-Abo verlängert, bekommt die Animation („SUPERFAN VERLÄNGERT"). Aus: nur neue Superfans.', showIf: eaArtAn('superfan') },
      { key: 'minVip', label: 'VIP ab Geschenke-Stufe', type: 'number', hint: 'Ab welcher Geschenke-Stufe ein Zuschauer beim Betreten als VIP gefeiert wird. Je Zuschauer höchstens einmal pro Stream.', showIf: eaArtAn('vip') },
      ...ereignisFelder('teamherz', 'Teamherz', []),
      ...ereignisFelder('level_team', 'Teamherz-Level-Up', EA_LEVEL_ANIM),
      ...ereignisFelder('level_gifter', 'Geschenke-Level-Up', EA_LEVEL_ANIM),
      ...ereignisFelder('superfan', 'Superfan-Abo', [{ value: 'superfan-premium', label: '⭐ Superfan Premium' }]),
      ...ereignisFelder('superfan_betritt', 'Superfan betritt', [{ value: 'superfan-premium', label: '⭐ Superfan Premium' }]),
      ...ereignisFelder('truhe', 'Truhe', [{ value: 'truhe-premium', label: '🎁 Truhe Premium' }]),
      ...ereignisFelder('vip', 'VIP betritt', [{ value: 'vip-gold', label: '👑 VIP Gold' }, { value: 'superfan-premium', label: '⭐ Superfan Premium' }]),
      ...ereignisFelder('ziel', 'LIVE-Ziel', [{ value: 'ziel-erreicht', label: '🎯 Ziel erreicht (Neon)' }]),
      ...ereignisFelder('follow', 'Follow', [{ value: 'piraten-orakel', label: '🏴‍☠️ Piraten-Orakel' }]),
      { key: 'orakelToken', label: 'Orakel · Token-Bild', type: 'media', hint: 'Das Token, das aus der Kiste steigt (PNG mit transparentem Hintergrund). Ohne Bild erscheint eine gezeichnete Goldmünze. Bei Bits steht es auch als große Münze im Zähler.', showIf: (p) => (eaArtAn('follow')(p) && (p.anim_follow ?? 'piraten-orakel') === 'piraten-orakel') || eaArtAn('cheer')(p) },
      { key: 'orakelKiste', label: 'Orakel · Kisten-Bild', type: 'media', hint: 'Die Kiste, die herunterfällt und aufplatzt (PNG mit transparentem Hintergrund). Ohne Bild erscheint eine gezeichnete Truhe.', showIf: (p) => eaArtAn('follow')(p) && (p.anim_follow ?? 'piraten-orakel') === 'piraten-orakel' },
      { key: 'orakelChance', label: 'Orakel · Chance 1 zu …', type: 'number', hint: 'Wie selten das Token pro Kiste ist. 137.500 ist der Wert aus dem Spiel. Danach wird jedem Follower „seine" Kistennummer ausgewürfelt — im Schnitt etwa so hoch wie diese Zahl. Gilt nur für TikTok-Follows — bei Twitch-Follows würfelt die App, dort gilt der Wert aus Einstellungen → Piraten-Orakel.', showIf: eaArtAn('follow') },
      { key: 'orakelGlueck', label: 'Orakel · Glückspilz bis Kiste', type: 'number', hint: 'Liegt die gewürfelte Kiste bei oder unter dieser Zahl, gibt es „GLÜCKSPILZ!" mit Münzregen. Bei 1.000 passiert das etwa bei jedem 140. Follower. Gilt nur für TikTok-Follows — bei Twitch-Follows würfelt die App, dort gilt der Wert aus Einstellungen → Piraten-Orakel.', showIf: eaArtAn('follow') },
      ...ereignisFelder('twitch_sub', 'Twitch-Sub', [{ value: 'piraten-sub', label: '⚓ Piraten-Crew' }]),
      ...ereignisFelder('cheer', 'Bits', [{ value: 'piraten-bits', label: '💰 Piraten-Schatz' }]),
      ...ereignisFelder('raid', 'Raid', [{ value: 'piraten-raid', label: '⛵ Piraten-Entern' }]),
      { key: 'piratenGroesse', label: 'Twitch-Piraten · Größe (%)', type: 'number', hint: 'Wie groß die Sub-, Bits- und Raid-Animation im Bild ist. 100 = ganzer Screen, 75 = Standard. Erlaubt: 40 bis 100. Bei Bits zeigt der Zähler dein Token-Bild als Münze, wenn du eins hochgeladen hast.', showIf: eaPiratAn },
      { key: 'orakelGroesse', label: 'Orakel · Größe (%)', type: 'number', hint: 'Wie groß die Animation im Bild ist. 100 = ganzer Screen, 75 = Standard, kleiner = mehr Platz drumherum. Erlaubt: 40 bis 100.', showIf: eaArtAn('follow') },
      { key: 'qualitaet', label: 'Qualität', type: 'select', hint: '„Voll" = volle Auflösung, jedes Bild. „Leicht" = halbe Auflösung und höchstens 30 Bilder/s — für schwache Stream-PCs, wenn die Live-Animationen ruckeln.', showIf: istEreignisse, options: [
        { value: 'voll', label: '✨ Voll (Standard)' },
        { value: 'leicht', label: '🪶 Leicht (für schwache PCs)' },
      ] },
      { key: 'showUser', label: 'Name + Profilbild zeigen', type: 'boolean', hint: 'Blendet unten ein, wer es ausgelöst hat — mit rundem Profilbild. Im Modus „Ereignisse" gilt das für Herz-Motive und eigene Dateien; die Live-Animationen zeigen Name und Bild selbst.' },
      { key: 'userText', label: 'Text', type: 'text', hint: 'Der Platzhalter {name} wird durch den Namen ersetzt. Beispiele: „💜 {name} ist Teil des Teams", „{name} lässt ein Teamherz da". Im Modus „Ereignisse" für das Teamherz.', showIf: (p) => p.showUser !== false && (istKlassisch(p) || eaArtAn('teamherz')(p)) },
      ACCENT_FIELD,
    ],
  },
  {
    type: 'einblender', label: 'Einblender', desc: 'Ein kurzer Werbe-Spot, der reinwischt und wieder verschwindet: „Ihr wollt supporten?" → Tippen, Teilen, Folgen. Läuft nach Zeitplan, per Regel oder von allein, wenn kaum jemand liked.',
    w: 1080, h: 560, props: { look: 'neon', szenen: ['tippen', 'teilen', 'folgen'], intro: 'IHR WOLLT SUPPORTEN?', abschluss: 'DANKE', handle: '', intervallMin: 0, auto: false, autoMinZuschauer: 5, autoMinuten: 3, autoLikesUnter: 50, autoPauseMin: 10, sound: 'standard', soundId: '' },
    fields: [
      { key: 'look', label: 'Look', type: 'select', hint: 'Die Farbwelt des Spots. Neon leuchtet pink und türkis, Gold glänzt edel auf Violett.', options: [
        { value: 'neon', label: '💗 Neon (Standard)' },
        { value: 'gold', label: '✨ Gold' },
      ] },
      { key: 'szenen', label: 'Szenen', type: 'checkboxes', hint: 'Welche Bitten der Spot zeigt. Weniger Häkchen = kürzerer Spot (jede Szene gut 1,4 Sekunden). Der Ton läuft dann über das Ende hinaus ein Stück weiter.', options: [
        { value: 'tippen', label: '💗 Tippen (Herzen aufs Display)' },
        { value: 'teilen', label: '↗️ Teilen' },
        { value: 'folgen', label: '➕ Folgen' },
      ] },
      { key: 'intro', label: 'Einstiegs-Text', type: 'text', hint: 'Das letzte Wort steht groß und leuchtend, der Rest klein darüber. Beispiel: „IHR WOLLT SUPPORTEN?".' },
      { key: 'abschluss', label: 'Schluss-Wort', type: 'text', hint: 'Das große Wort am Ende, bevor der Spot rauswischt.' },
      { key: 'handle', label: 'Dein TikTok-Name', type: 'text', hint: 'Steht unter dem Schluss-Wort, z.B. dotexe_97 (das @ setzt der Spot selbst). Leer = keine Namenszeile.' },
      { key: 'intervallMin', label: 'Alle … Minuten zeigen', type: 'number', hint: '0 = kein Zeitplan. Sonst läuft der Spot regelmäßig, z.B. alle 15 Minuten. Per Regel („Overlay-Alert" auf dieses Widget) geht es immer zusätzlich.' },
      { key: 'auto', label: 'Von allein bei Like-Flaute', type: 'boolean', uncheckedDefault: false, hint: 'Schauen genug Leute zu, aber kaum jemand liked, erinnert der Spot von selbst ans Tippen. Die Grenzen stellst du darunter ein.' },
      { key: 'autoMinZuschauer', label: 'Ab so vielen Zuschauern', type: 'number', hint: 'Unter dieser Zahl bleibt der Spot still — bei drei Leuten im Raum wirkt er eher verzweifelt.', showIf: (p) => p.auto === true },
      { key: 'autoMinuten', label: 'Likes zählen über … Minuten', type: 'number', hint: 'Das Zeitfenster, in dem die Likes zusammengezählt werden. Nach dem Verbinden wartet der Spot mindestens so lange, bevor er von allein kommt.', showIf: (p) => p.auto === true },
      { key: 'autoLikesUnter', label: 'Flaute heißt: weniger als … Likes', type: 'number', hint: 'Kommen im Zeitfenster weniger Likes als hier, gilt es als Flaute.', showIf: (p) => p.auto === true },
      { key: 'autoPauseMin', label: 'Danach mindestens … Minuten Ruhe', type: 'number', hint: 'So lange kommt der Spot nach dem letzten Mal nicht von allein — egal wie ruhig es ist.', showIf: (p) => p.auto === true },
      { key: 'sound', label: 'Sound', type: 'select', hint: '„Standard" ist der passend zum Spot geschnittene Ton. „Eigener" = dein Sound über die App. „Aus" = stumm.', options: [
        { value: 'standard', label: '🔊 Standard (passend zum Spot)' },
        { value: 'custom', label: '🎵 Eigener Sound' },
        { value: 'off', label: '🔇 Aus' },
      ] },
      { key: 'soundId', label: 'Eigener Sound', type: 'sound', hint: 'Spielt beim Start des Spots über die App.', showIf: (p) => p.sound === 'custom' },
    ],
  },
  {
    type: 'hype-train', label: 'Hype-Train', desc: 'Ein Hype-Balken, den Geschenke & Likes füllen: Stufe für Stufe steigt das Level, die Farben werden wilder, beim Aufstieg gibt es einen Sound. Perfekt, um den Chat anzuheizen.',
    w: 560, h: 150, props: { style: 'zug', coinsPerPoint: 1, likesPerPoint: 10, levelStep: 200, maxLevels: 5, windowSec: 30, title: 'Hype-Train', levelSoundId: 'botexe-gewinn.wav', accent: '#ff4d2e' },
    fields: [
      styleField([
        { value: 'zug', label: '🚂 Zug (Standard)' },
        { value: 'rakete', label: '🚀 Rakete (Boost mit Flammen)' },
        { value: 'led', label: '📟 LED-Anzeigetafel' },
      ]),
      { key: 'levelStep', label: 'Punkte pro Level', type: 'number', hint: 'Wie viele Punkte ein Level kostet. Punkte = Coins (÷ Coins/Punkt) + Likes (÷ Likes/Punkt).' },
      { key: 'maxLevels', label: 'Max. Level', type: 'number', hint: '2–6. Bei MAX flippt der Zug auf Feuer-Modus.' },
      { key: 'windowSec', label: 'Zeitfenster (Sek.)', type: 'number', hint: 'So lange darf zwischen zwei Beiträgen vergehen, sonst endet der Zug. Jeder Beitrag verlängert.' },
      { key: 'coinsPerPoint', label: 'Coins pro Punkt', type: 'number', hint: '1 = jeder Coin ein Punkt. Höher = Coins zählen weniger.' },
      { key: 'likesPerPoint', label: 'Likes pro Punkt', type: 'number', hint: 'z.B. 10 = 10 Likes ein Punkt.' },
      { key: 'title', label: 'Titel', type: 'text' },
      { key: 'levelSoundId', label: 'Level-Up-Sound', type: 'sound', hint: 'Spielt über die App bei jedem neuen Level.' },
      ACCENT_FIELD,
      THEME_FIELD,
    ],
  },
  {
    type: 'subathon', label: 'Subathon-Timer', desc: 'Ein Countdown, den deine Zuschauer verlängern: Jedes Geschenk und jeder neue Follower gibt Extra-Zeit — dein Publikum hält den Stream am Leben.',
    w: 440, h: 200, props: { style: 'glas', startMinutes: 30, secondsPerCoin: 2, secondsPerFollow: 30, secondsPerLike: 0, maxMinutes: 600, title: 'Subathon', addSoundId: 'botexe-gewinn.wav', accent: '#28e0c4' },
    fields: [
      styleField([
        { value: 'glas', label: 'Glas (Standard)' },
        { value: 'bombe', label: '🧨 Zeitbombe (Comic)' },
        { value: 'led', label: '📟 LED-Anzeigetafel' },
      ]),
      { key: 'startMinutes', label: 'Startzeit (Min.)', type: 'number', hint: 'Womit der Timer startet (beim Laden).' },
      { key: 'secondsPerCoin', label: 'Sek. pro Coin', type: 'number', hint: 'Jeder Gift-Coin verlängert um so viele Sekunden.' },
      { key: 'secondsPerFollow', label: 'Sek. pro Follower', type: 'number', hint: 'Wie viele Sekunden ein neuer Follower dem Timer hinzufügt. 0 = Follower verlängern nicht.' },
      { key: 'secondsPerLike', label: 'Sek. pro Like', type: 'number', hint: '0 = Likes verlängern nicht (sonst läuft der Timer nie ab).' },
      { key: 'maxMinutes', label: 'Max. Minuten', type: 'number', hint: 'Obergrenze, damit der Timer nicht ins Unendliche wächst.' },
      { key: 'title', label: 'Titel', type: 'text' },
      { key: 'addSoundId', label: 'Verlängerungs-Sound', type: 'sound' },
      ACCENT_FIELD,
      THEME_FIELD,
    ],
  },
  {
    type: 'goal-bar', label: 'Goal-Bar', desc: 'Fortschrittsbalken Richtung Session-Ziel.',
    w: 560, h: 80, props: { style: 'glas', metric: 'coins', target: 1000, label: '', einheit: '', fontFamily: '', fontScale: 1, textColor: '' },
    fields: GOAL_BAR_FIELDS,
  },
  {
    type: 'goal-bar', label: 'Affiliate-Schatzkarte (Twitch)', desc: 'Dein Weg zum Twitch-Affiliate als Seekarte: Ein Piratenschiff segelt mit jedem neuen Follower die gepunktete Route entlang, am Ende wartet die Truhe auf dem X. Groß daneben der Stand „23 / 50". Jeder Follow lässt das Schiff einen Satz machen, beim Ziel springt die Truhe auf — Münzen, Konfetti, „ZIEL ERREICHT!". Der Stand kommt direkt von Twitch und steht nach einem Neuladen sofort wieder da.',
    w: 640, h: 110, props: { style: 'schatzkarte', metric: 'twitch_follower', target: 50, label: 'Auf dem Weg zum Affiliate', einheit: 'Follower', fontFamily: '', fontScale: 1, textColor: '' },
    fields: GOAL_BAR_FIELDS,
  },
  {
    type: 'goal-countdown', label: 'Ziel-Countdown (Text)', desc: 'Cooler Text-Countdown wie „Noch 50.000 Likes bis zum Ziel!" — pro Metrik, zählt automatisch das nächste Ziel hoch.',
    w: 760, h: 130, props: { metric: 'likes', target: 1000, label: '', template: 'Noch {n} {label} bis zum Ziel!', doneText: 'Ziel erreicht! 🎉', onReach: 'raise', accent: '#ff5436', fontFamily: '', fontScale: 1, textColor: '' },
    fields: [
      { key: 'metric', label: 'Metrik', type: 'select', hint: 'Was gezählt wird. Die Zahlen kommen aus der laufenden Sitzung und werden beim Stream-Ende zurückgesetzt.', options: [
        { value: 'likes', label: 'Likes' }, { value: 'follows', label: 'Follower' },
        { value: 'shares', label: 'Shares' }, { value: 'gifts', label: 'Geschenke' },
        { value: 'coins', label: 'Coins' }, { value: 'viewers', label: 'Zuschauer (aktuell)' },
        { value: 'uniqueViewers', label: 'Zuschauer gesamt (verschiedene)' },
      ] },
      { key: 'target', label: 'Ziel', type: 'number', hint: 'Erstes Ziel. Bei „weiterzählen" steigt es danach in dieser Schrittweite (1000 → 2000 → …).' },
      { key: 'label', label: 'Eigenes Wort für die Einheit', type: 'text', hint: 'Wird im Text für {label} eingesetzt. Leer = „Coins" / „Likes" / „Follower" je nach Ziel.' },
      { key: 'template', label: 'Text', type: 'text', hint: 'Platzhalter: {n} = verbleibend, {label} = Metrik, {target} = Ziel. Z.B. „Noch {n} {label} bis zum Ziel!".' },
      { key: 'doneText', label: 'Bei Erreichen', type: 'text', hint: 'Text, wenn das Ziel erreicht ist (im Modus „stehenbleiben").' },
      { key: 'onReach', label: 'Bei Ziel', type: 'select', options: [
        { value: 'raise', label: 'Weiterzählen (nächstes Ziel)' },
        { value: 'keep', label: 'Stehenbleiben („erreicht")' },
      ], hint: 'Weiterzählen = das Ziel wächst automatisch mit.' },
      ACCENT_FIELD,
      ...STYLE_FIELDS,
    ],
  },
  {
    type: 'milestone-confetti', label: 'Meilenstein-Konfetti', desc: 'Feiert erreichte Marken (z.B. alle 100 Follower) mit Konfetti-Burst + Glow-Banner.',
    w: 520, h: 320, props: { style: 'konfetti', metric: 'follows', step: 100, milestones: '', label: '', message: 'Meilenstein! 🎉', soundId: 'botexe-gewinn.wav', accent: '#ffd23e', theme: 'glas' },
    fields: [
      styleField([
        { value: 'konfetti', label: '🎊 Konfetti-Regen (Standard)' },
        { value: 'feuerwerk', label: '🎆 Funken steigen auf' },
        { value: 'pow', label: '💥 Comic-POW (Sticker-Explosion)' },
      ]),
      { key: 'metric', label: 'Metrik', type: 'select', hint: 'Was gezählt wird. Die Zahlen kommen aus der laufenden Sitzung und werden beim Stream-Ende zurückgesetzt.', options: [
        { value: 'follows', label: 'Follower' }, { value: 'coins', label: 'Coins' },
        { value: 'likes', label: 'Likes' }, { value: 'gifts', label: 'Gifts' },
      ] },
      { key: 'step', label: 'Schritt', type: 'number', hint: 'Alle N Einheiten feiern (z.B. 100 = bei 100, 200, 300 …). Wird ignoriert, wenn unten eine Liste steht.' },
      { key: 'milestones', label: 'Feste Marken', type: 'text', hint: 'Optional: eigene Schwellen, mit Komma (z.B. „1000, 5000, 10000"). Überschreibt den Schritt.' },
      { key: 'label', label: 'Eigener Titel', type: 'text', hint: 'Leer = automatisch (z.B. „Follower").' },
      { key: 'message', label: 'Botschaft', type: 'text', hint: 'Untertitel im Banner, z.B. „Danke euch! 🎉".' },
      { key: 'soundId', label: 'Feier-Sound', type: 'sound', hint: 'Spielt über die App beim Erreichen einer Marke.' },
      ACCENT_FIELD,
      THEME_FIELD,
    ],
  },
  {
    type: 'leaderboard', label: 'Top Gifter', desc: 'Die größten Gift-Supporter — mit Avataren + Kronen oder Box.',
    w: 760, h: 180, props: { source: 'gifts', limit: 5, title: '', style: 'arcade', showPic: true, fontFamily: '', fontScale: 1, textColor: '' },
    fields: [
      { key: 'source', label: 'Quelle', type: 'select', hint: 'Wonach die Liste sortiert: „Gifts" nach ausgegebenen Coins, „Likes" nach gedrückten Herzen, „Twitch-Supporter" nach Bits und Subs auf Twitch (1 Bit = 1 Punkt, 1 Sub = 500 Punkte, verschenkte Subs zählen beim Schenkenden). Verschiedene Bestenlisten — leg dir ruhig mehrere nebeneinander.', options: [
        { value: 'gifts', label: 'Gifts (Coins)' }, { value: 'likes', label: 'Likes' }, { value: 'twitch', label: 'Twitch-Supporter (Bits + Subs)' },
      ] },
      styleField([
        { value: 'arcade', label: 'Arcade (Avatare + Kronen)' },
        { value: 'glas', label: 'Glas (Panel)' },
        { value: 'neon', label: 'Neon (durchscheinend)' },
        { value: 'bars', label: 'Balken (minimal)' },
        { value: 'podium', label: 'Podium (Siegertreppchen Top 3)' },
        { value: 'pills', label: 'Bunte Pillen' },
        { value: 'royal', label: 'Royal (Gold & Samt, edel)' },
        { value: 'treppe', label: 'Treppe (Staffelung nach Rang)' },
        { value: 'nummern', label: 'Nummern (groß, typografisch)' },
        { value: 'schatz', label: 'Schatz (Gold & Lila, Piraten)' },
      ]),
      { key: 'limit', label: 'Plätze', type: 'number', hint: 'Wie viele Zuschauer angezeigt werden (1–10).' },
      { key: 'title', label: 'Titel', type: 'text', hint: 'Leer = automatisch („Top Gifter", „Top Likes", „Top Supporter"; beim Stil Schatz „Top Piraten").' },
      { key: 'showPic', label: 'Profilbilder zeigen', type: 'boolean', hint: 'Avatare der Zuschauer anzeigen.' },
      ACCENT_FIELD,
      ...STYLE_FIELDS,
    ],
  },
  {
    type: 'leaderboard', label: 'Like-Liste', desc: 'Wer am fleißigsten liked — mit Avataren + Kronen oder Box.',
    w: 760, h: 180, props: { source: 'likes', limit: 5, title: '', style: 'arcade', showPic: true, fontFamily: '', fontScale: 1, textColor: '' },
    fields: [
      { key: 'source', label: 'Quelle', type: 'select', hint: 'Wonach die Liste sortiert: „Gifts" nach ausgegebenen Coins, „Likes" nach gedrückten Herzen, „Twitch-Supporter" nach Bits und Subs auf Twitch (1 Bit = 1 Punkt, 1 Sub = 500 Punkte, verschenkte Subs zählen beim Schenkenden). Verschiedene Bestenlisten — leg dir ruhig mehrere nebeneinander.', options: [
        { value: 'gifts', label: 'Gifts (Coins)' }, { value: 'likes', label: 'Likes' }, { value: 'twitch', label: 'Twitch-Supporter (Bits + Subs)' },
      ] },
      styleField([
        { value: 'arcade', label: 'Arcade (Avatare + Kronen)' },
        { value: 'glas', label: 'Glas (Panel)' },
        { value: 'neon', label: 'Neon (durchscheinend)' },
        { value: 'bars', label: 'Balken (minimal)' },
        { value: 'podium', label: 'Podium (Siegertreppchen Top 3)' },
        { value: 'pills', label: 'Bunte Pillen' },
        { value: 'royal', label: 'Royal (Gold & Samt, edel)' },
        { value: 'treppe', label: 'Treppe (Staffelung nach Rang)' },
        { value: 'nummern', label: 'Nummern (groß, typografisch)' },
        { value: 'schatz', label: 'Schatz (Gold & Lila, Piraten)' },
      ]),
      { key: 'limit', label: 'Plätze', type: 'number', hint: 'Wie viele Zuschauer angezeigt werden (1–10).' },
      { key: 'title', label: 'Titel', type: 'text', hint: 'Leer = automatisch („Top Likes", „Top Gifter", „Top Supporter"; beim Stil Schatz „Top Piraten").' },
      { key: 'showPic', label: 'Profilbilder zeigen', type: 'boolean', hint: 'Avatare der Zuschauer anzeigen.' },
      ACCENT_FIELD,
      ...STYLE_FIELDS,
    ],
  },
  {
    type: 'leaderboard', label: 'Top Piraten (Twitch)', desc: 'Deine größten Twitch-Supporter als goldenes Piraten-Podest: Platz 1 mit Krone in der Mitte, Silber und Bronze daneben — Bits und Subs zählen.',
    w: 420, h: 190, props: { source: 'twitch', limit: 5, title: '', style: 'schatz', showPic: true, fontFamily: '', fontScale: 1, textColor: '' },
    fields: [
      { key: 'source', label: 'Quelle', type: 'select', hint: 'Wonach die Liste sortiert: „Gifts" nach ausgegebenen Coins, „Likes" nach gedrückten Herzen, „Twitch-Supporter" nach Bits und Subs auf Twitch (1 Bit = 1 Punkt, 1 Sub = 500 Punkte, verschenkte Subs zählen beim Schenkenden). Verschiedene Bestenlisten — leg dir ruhig mehrere nebeneinander.', options: [
        { value: 'gifts', label: 'Gifts (Coins)' }, { value: 'likes', label: 'Likes' }, { value: 'twitch', label: 'Twitch-Supporter (Bits + Subs)' },
      ] },
      styleField([
        { value: 'arcade', label: 'Arcade (Avatare + Kronen)' },
        { value: 'glas', label: 'Glas (Panel)' },
        { value: 'neon', label: 'Neon (durchscheinend)' },
        { value: 'bars', label: 'Balken (minimal)' },
        { value: 'podium', label: 'Podium (Siegertreppchen Top 3)' },
        { value: 'pills', label: 'Bunte Pillen' },
        { value: 'royal', label: 'Royal (Gold & Samt, edel)' },
        { value: 'treppe', label: 'Treppe (Staffelung nach Rang)' },
        { value: 'nummern', label: 'Nummern (groß, typografisch)' },
        { value: 'schatz', label: 'Schatz (Gold & Lila, Piraten)' },
      ]),
      { key: 'limit', label: 'Plätze', type: 'number', hint: 'Wie viele Zuschauer angezeigt werden (1–10).' },
      { key: 'title', label: 'Titel', type: 'text', hint: 'Leer = automatisch („Top Likes", „Top Gifter", „Top Supporter"; beim Stil Schatz „Top Piraten").' },
      { key: 'showPic', label: 'Profilbilder zeigen', type: 'boolean', hint: 'Avatare der Zuschauer anzeigen.' },
      ACCENT_FIELD,
      ...STYLE_FIELDS,
    ],
  },
  {
    type: 'top-rotator', label: 'Bestenliste (Wechsel)', desc: 'Zeigt abwechselnd Top Gifter, Top Likes, Top Punkte — smooth übergeblendet, untereinander. Ideal fürs Hochformat.',
    w: 460, h: 360, props: { sources: 'gifts,likes', interval: 5, limit: 5, style: 'glas', accent: '', showPic: true, fontFamily: '', fontScale: 1, textColor: '' },
    fields: [
      styleField([
        { value: 'glas', label: 'Glas (Panel)' },
        { value: 'neon', label: 'Neon (freistehend)' },
        { value: 'pills', label: 'Bunte Pillen' },
        { value: 'banner', label: '🎬 Bauchbinde (TV-Unterzeile)' },
        { value: 'karte', label: '🃏 Karte (Kontaktkarten)' },
        { value: 'siegel', label: '🏅 Siegel (rundes Wappen)' },
        { value: 'kassette', label: '📼 Kassette (Retro-Tape)' },
      ]),
      { key: 'sources', label: 'Welche Listen', type: 'text', hint: 'Reihenfolge, kommagetrennt: gifts, likes, points, wins (Spiel-Siege).' },
      { key: 'interval', label: 'Sekunden pro Liste', type: 'number', hint: 'Wie lange jede Liste gezeigt wird, bevor gewechselt wird.' },
      { key: 'limit', label: 'Plätze', type: 'number', hint: 'Wie viele Zuschauer pro Liste (1–8).' },
      { key: 'showPic', label: 'Profilbilder zeigen', type: 'boolean', hint: 'Avatare der Zuschauer anzeigen.' },
      ACCENT_FIELD,
      ...STYLE_FIELDS,
    ],
  },
  {
    type: 'points-board', label: 'Punkte-Bestenliste', desc: 'All-Time Top-Supporter nach gesammelten Loyalty-Punkten (über alle Streams).',
    w: 360, h: 300, props: { source: 'points', limit: 5, title: '', style: 'glas', accent: '#7c5cff', fontFamily: '', fontScale: 1, textColor: '' },
    fields: [
      styleField([
        { value: 'glas', label: 'Glas (Panel)' },
        { value: 'neon', label: 'Neon (freistehend)' },
        { value: 'pills', label: 'Bunte Pillen' },
        { value: 'bon', label: '🧾 Kassenbon (Papier, Perforation)' },
        { value: 'highscore', label: '🕹️ Highscore (Arcade, Pixelschrift)' },
      ]),
      { key: 'limit', label: 'Plätze', type: 'number', hint: 'Wie viele Top-Supporter (1–10).' },
      { key: 'title', label: 'Titel', type: 'text', hint: 'Leer = automatisch („Top Punkte").' },
      ACCENT_FIELD,
      ...STYLE_FIELDS,
    ],
  },
  {
    type: 'countdown', label: 'Countdown', desc: 'Zähler nach unten — z.B. „Stream startet in" oder Pausen-Timer.',
    w: 460, h: 200, props: { style: 'glas', minutes: 5, label: 'Countdown', doneText: 'LOS!', fontFamily: '', fontScale: 1, textColor: '' },
    fields: [
      styleField([
        { value: 'glas', label: 'Glas-Kapsel (Standard)' },
        { value: 'neon', label: 'Neon (freistehend, groß)' },
        { value: 'led', label: 'LED-Anzeigetafel' },
      ]),
      { key: 'minutes', label: 'Startzeit (Minuten)', type: 'number', hint: 'Von hier zählt der Timer runter (beim Laden der Quelle).' },
      { key: 'label', label: 'Beschriftung', type: 'text', hint: 'Text über dem Timer, z.B. „Stream-Start in".' },
      { key: 'doneText', label: 'Text bei 0', type: 'text', hint: 'Was angezeigt wird, wenn der Timer abläuft.' },
      ACCENT_FIELD,
      ...STYLE_FIELDS,
    ],
  },
  {
    type: 'bingo', label: 'Stream-Bingo', desc: 'Bingo-Brett (3×3 bis 5×5) mit Auto-Zielen — Zellen haken sich live ab (Gifts, Like-/Coin-Meilensteine), Reihen geben BINGO mit Animation + Sound. Volles Brett = neue Runde.',
    w: 480, h: 540, props: { size: 3, gifts: 'Rose,Finger Heart,GG', likeStep: 2000, coinStep: 200, followStep: 5, autoNewRound: true, cellSoundId: 'botexe-alert.wav', bingoSoundId: 'botexe-gewinn.wav', title: 'Stream-Bingo' },
    fields: [
      { key: 'size', label: 'Rastergröße', type: 'select', options: [
        { value: '3', label: '3×3 (9 Ziele)' }, { value: '4', label: '4×4 (16 Ziele)' }, { value: '5', label: '5×5 (25 Ziele)' },
      ], hint: 'Wie groß das Bingo-Brett ist.' },
      { key: 'gifts', label: 'Gift-Felder (welche Gifts lösen aus)', type: 'gift-list', hint: 'Wähle die Gifts, die als Bingo-Felder erscheinen — mit echten Bildern. Leer = Auto (günstige Gifts aus dem Katalog) + Meilensteine.' },
      { key: 'likeStep', label: 'Like-Schritt', type: 'number', hint: 'Meilenstein-Abstand, z.B. 2000 = Zellen für +2K/+4K/+6K Likes (ab Rundenstart). 0 = keine Like-Ziele.' },
      { key: 'coinStep', label: 'Coin-Schritt', type: 'number', hint: 'Wie Like-Schritt, für Coins. 0 = aus.' },
      { key: 'followStep', label: 'Follower-Schritt', type: 'number', hint: 'Wie Like-Schritt, für neue Follower. 0 = aus.' },
      { key: 'autoNewRound', label: 'Auto neue Runde', type: 'boolean', hint: 'Volles Brett → nach kurzer Pause automatisch ein frisches Brett würfeln.' },
      { key: 'cellSoundId', label: 'Treffer-Sound', type: 'sound', hint: 'Spielt, wenn eine Zelle abgehakt wird.' },
      { key: 'bingoSoundId', label: 'Bingo-Sound', type: 'sound', hint: 'Spielt bei einer kompletten Reihe/Spalte/Diagonale.' },
      { key: 'title', label: 'Titel', type: 'text' },
      ACCENT_FIELD,
      THEME_FIELD,
    ],
  },
  {
    type: 'guess-number', label: 'Zahlen-Raten', desc: 'Die App denkt sich eine Zahl aus — Zuschauer raten im Chat. Treffer: Kacheln flippen auf, Gewinner mit Avatar + Konfetti + Sound, dann automatisch neue Runde.',
    w: 420, h: 280, props: { min: 1, max: 10, hints: true, autoNewRound: true, roundDelayMs: 6000, winSoundId: 'botexe-gewinn.wav', title: 'Zahl erraten!' },
    fields: [
      { key: 'min', label: 'Von', type: 'number', hint: 'Kleinste mögliche Zahl.' },
      { key: 'max', label: 'Bis', type: 'number', hint: 'Größte mögliche Zahl — z.B. 9 (einstellig), 10 oder 100.' },
      { key: 'hints', label: 'Höher/Niedriger-Tipps', type: 'boolean', hint: 'An: falsche Versuche zeigen ▲ höher / ▼ niedriger — macht es interaktiver.' },
      { key: 'autoNewRound', label: 'Auto neue Runde', type: 'boolean', hint: 'Nach einem Gewinner startet automatisch die nächste Runde.' },
      { key: 'roundDelayMs', label: 'Pause zwischen Runden', type: 'seconds', hint: 'Wie lange der Gewinner gefeiert wird, bevor es weitergeht.' },
      { key: 'winSoundId', label: 'Gewinn-Sound', type: 'sound', hint: 'Spielt, wenn jemand die Zahl trifft.' },
      { key: 'title', label: 'Titel', type: 'text' },
      ACCENT_FIELD,
      THEME_FIELD,
    ],
  },
  {
    type: 'counter', label: 'Counter', desc: 'Manueller Zähler („Tode: 7") — hoch/runter per Panel-Klick, Hotkey oder Chat-Befehl. Wert überlebt Overlay-Reloads.',
    w: 320, h: 160, props: { style: 'glas', label: 'Tode', start: 0, accent: '#ff5436', fontFamily: '', fontScale: 1, textColor: '' },
    fields: [
      styleField([
        { value: 'glas', label: 'Glas (Standard)' },
        { value: 'led', label: '📟 LED-Score (Arcade)' },
        { value: 'sticker', label: '🏷️ Sticker (Comic, weiß)' },
      ]),
      { key: 'label', label: 'Beschriftung', type: 'text', hint: 'Was gezählt wird, z.B. „Tode", „Wins", „Schreie".' },
      { key: 'start', label: 'Startwert', type: 'number', hint: 'Nur beim allerersten Laden — danach merkt sich der Counter seinen Stand.' },
      ACCENT_FIELD,
      ...STYLE_FIELDS,
    ],
  },
  {
    type: 'piraten-zaehler', label: 'Piraten-Zähler (Fortnite)', desc: 'Deine Victory Royales und Kills als zwei Piraten-Tafeln mit Messingrahmen: Krone und gekreuzte Säbel im Goldmedaillon, die Zahl als Klappziffer, die bei jeder Änderung umschlägt. Ein Victory Royale lässt die Krone strahlen, Münzen und Konfetti fliegen und „VICTORY ROYALE!" einschlagen. Hochzählen per Stream Deck, Hotkey oder Chat-Befehl — der Stand übersteht ein Neuladen.',
    w: 360, h: 110, props: { labelSiege: 'Victory Royales', labelKills: 'Kills', standardZaehler: 'kills', zuruecksetzen: true, fontFamily: '', fontScale: 1, textColor: '' },
    fields: [
      { key: 'labelSiege', label: 'Beschriftung links', type: 'text', hint: 'Steht auf der Plakette über der Krone, z.B. „Victory Royales" oder „Siege".' },
      { key: 'labelKills', label: 'Beschriftung rechts', type: 'text', hint: 'Steht auf der Plakette über den Säbeln, z.B. „Kills".' },
      { key: 'standardZaehler', label: 'Zähler-Knopf zählt', type: 'select', hint: 'Welche Tafel ein Panel-Knopf „Counter ±" oder eine Regel mit der Aktion „Zähler" ändert. „Overlay-Alert" auf dieses Widget zählt immer einen Victory Royale. Per Stream Deck geht beides direkt: POST /api/zaehler?zaehler=kills (oder vr)&aktion=plus|minus|reset (siehe docs/api.md).', options: [
        { value: 'kills', label: '⚔️ Kills' }, { value: 'siege', label: '👑 Victory Royales' },
      ] },
      { key: 'zuruecksetzen', label: 'Bei neuem Stream auf 0', type: 'boolean', hint: 'Startet jeden Stream wieder bei 0 : 0. Aus = der Stand läuft über mehrere Streams weiter.' },
      ...STYLE_FIELDS,
    ],
  },
  {
    type: 'neuer-pirat', label: 'Neuer Pirat an Bord! (Erst-Chatter)', desc: 'Begrüßt jeden, der zum allerersten Mal in deinen Chat schreibt: Ein Holzschild schwingt an zwei Tauen herein — Goldplakette „NEUER PIRAT AN BORD!", das Profilbild im Goldring mit Dreispitz und groß der Name, dazu eine Möwe und Goldfunken. Nach ein paar Sekunden wird es wieder hochgezogen; kommen mehrere Neue, sind sie nacheinander dran. Bots wie Nightbot bleiben draußen.',
    w: 520, h: 130, props: { plattform: 'twitch', ignorieren: 'StreamElements,Nightbot,Moobot', dauerMs: 5000, titel: 'NEUER PIRAT AN BORD!', fontFamily: '', fontScale: 1, textColor: '' },
    fields: [
      { key: 'plattform', label: 'Plattform', type: 'select', hint: 'Wessen Erst-Nachrichten begrüßt werden. Test-Knöpfe zählen immer.', options: [
        { value: 'twitch', label: 'Nur Twitch' }, { value: 'tiktok', label: 'Nur TikTok' }, { value: 'alle', label: 'Alle Plattformen' },
      ] },
      { key: 'ignorieren', label: 'Nicht begrüßen', type: 'list', separator: ',', textPlaceholder: 'Name, z.B. Nightbot', addLabel: 'Name hinzufügen', hint: 'Bots und Namen, die nie ein Schild bekommen (Anzeigename oder Login, Groß-/Kleinschreibung egal). Der Streamer selbst und anonyme Twitch-Geschenke sind immer ausgenommen.' },
      { key: 'dauerMs', label: 'Anzeigedauer', type: 'seconds', hint: 'So lange hängt das Schild im Bild, bevor es wieder hochgezogen wird.' },
      { key: 'titel', label: 'Text auf der Plakette', type: 'text', hint: 'Steht auf der Goldplakette über dem Namen.' },
      ...STYLE_FIELDS,
    ],
  },
  {
    type: 'activity-feed', label: 'Activity-Feed', desc: 'Alle Events gemischt (Follow, Sub, Share, Gift) als Live-Ticker.',
    w: 420, h: 320, props: { style: 'glas', max: 6, ttlMs: 60000, fontFamily: '', fontScale: 1, textColor: '' },
    fields: [
      styleField([
        { value: 'glas', label: 'Glas (Standard)' },
        { value: 'timeline', label: '⏱️ Zeitstrahl (Linie mit Punkten)' },
        { value: 'bubbles', label: '💬 Sprechblasen (versetzt)' },
      ]),
      { key: 'max', label: 'Max. Einträge', type: 'number', hint: 'So viele Events bleiben gleichzeitig sichtbar.' },
      { key: 'ttlMs', label: 'Verschwinden nach', type: 'seconds', hint: 'Wie lange ein Eintrag stehen bleibt (0 = nie).' },
      ACCENT_FIELD,
      ...STYLE_FIELDS,
    ],
  },
  {
    type: 'wheel', label: 'Glücksrad', desc: 'Dreht bei einer Trigger-Aktion (z.B. !spin gegen Punkte) und zeigt den Gewinn. Preise frei wählbar.',
    w: 480, h: 560, props: { style: 'classic', segments: '100 Coins|Nichts|VIP-Tag|Shoutout|50 Punkte|Joker|Doppelt|Pech', source: 'liste', spinMs: WIDGET_TIMING_DEFAULTS.WHEEL_SPIN_MS, accent: '#ff5436', autoShow: true, showTrigger: true, title: 'Glücksrad', spinSoundId: 'botexe-rad.wav', resultSoundId: 'botexe-gewinn.wav', spinGift: '', autoFire: false },
    fields: [
      styleField([
        { value: 'classic', label: '🎡 Bunt (Standard)' },
        { value: 'casino', label: '🎰 Casino (Gold & Rot-Schwarz)' },
        { value: 'neon', label: '⚡ Neon-Arcade (freistehend, Glow)' },
      ]),
      { key: 'source', label: 'Woher kommen die Felder', type: 'select', options: [
        { value: 'liste', label: 'Meine Liste unten' },
        { value: 'trigger', label: 'Automatisch aus meinen Geschenk-Triggern' },
      ], hint: 'Automatisch: das Rad nimmt deine Geschenk-Trigger als Felder und bleibt von allein aktuell.' },
      { key: 'segments', label: 'Preise', type: 'list', separator: '|', textPlaceholder: 'Preis, z.B. 100 Coins', addLabel: 'Preis hinzufügen', hint: 'Jede Zeile ist ein Feld auf dem Rad. Frei änderbar — hinzufügen, entfernen, sortieren.', showIf: (p) => (p.source ?? 'liste') === 'liste' },
      { key: 'title', label: 'Titel', type: 'text', hint: 'Überschrift über dem Rad.' },
      { key: 'spinMs', label: 'Drehdauer', type: 'seconds', hint: 'Wie lange das Rad dreht, bis es stoppt.' },
      { key: 'autoShow', label: 'Auto ein-/ausblenden', type: 'boolean', hint: 'An: Rad erscheint beim Spin und verschwindet nach dem Ergebnis (deckt sonst nichts zu). Aus: dauerhaft sichtbar.' },
      { key: 'showTrigger', label: 'Dreher-Banner', type: 'boolean', hint: 'Zeigt beim Start kurz, wer (womit) gedreht hat — freistehend. Lichter-Kette am Rand ist immer an.' },
      { key: 'spinSoundId', label: 'Dreh-Sound', type: 'sound', hint: 'Spielt beim Start des Spins über die App.' },
      { key: 'resultSoundId', label: 'Gewinn-Sound', type: 'sound', hint: 'Spielt, wenn das Rad stehen bleibt.' },
      { key: 'spinGift', label: 'Bei welchem Geschenk drehen?', type: 'gift',
        hint: 'Wähle ein Geschenk — schickt das jemand, dreht das Rad automatisch. Leer = nur manuell/über eigene Trigger.' },
      { key: 'autoFire', label: 'Aktion automatisch ausführen', type: 'boolean',
        showIf: (p) => (p.source ?? 'liste') === 'trigger',
        hint: 'An: das ausgeloste Geschenk feuert seine Aktion von selbst (Sound/Effekt), sobald das Rad stehen bleibt. Aus: das Rad zeigt nur an.' },
      ACCENT_FIELD,
    ],
  },
  {
    type: 'slot-machine', label: 'Gambling-Automat', desc: 'Spielautomat: ein Geschenk lässt die Walzen drehen — mit einstellbarer Gewinnchance wird zufällig eins deiner Geschenke gezogen und ausgelöst.',
    w: 640, h: 480, props: { source: 'trigger', items: '', title: 'Gambling-Automat', style: 'neon', accent: '#ff5e8a', spinGift: '', winChance: 60, spinMs: WIDGET_TIMING_DEFAULTS.SLOT_SPIN_MS },
    fields: [
      { key: 'source', label: 'Woher kommen die Symbole', type: 'select', options: [
        { value: 'trigger', label: 'Automatisch aus meinen Geschenk-Triggern' },
        { value: 'liste', label: 'Meine Liste unten' },
      ], hint: 'Die Walzen zeigen deine Geschenke/Challenges. Automatisch: bleibt von allein aktuell, wenn du deine Trigger änderst.' },
      { key: 'items', label: 'Geschenke auf den Walzen', type: 'gift-command-list', textPlaceholder: 'Was löst es aus?', hint: 'Pro Zeile ein Geschenk wählen und dazuschreiben, was es auslöst. Bild kommt automatisch dazu. (Wird bei „Automatisch aus meinen Geschenk-Triggern" nicht benutzt.)', showIf: (p) => p.source === 'liste' },
      { key: 'title', label: 'Titel', type: 'text', hint: 'Überschrift über den Walzen.' },
      { key: 'spinGift', label: 'Bei welchem Geschenk drehen?', type: 'gift', hint: 'Schickt das jemand, drehen die Walzen. Leer = nur manuell.', showIf: (p) => (p.source ?? 'trigger') === 'trigger' },
      { key: 'winChance', label: 'Gewinnchance (%)', type: 'number', hint: '0 = nie ein Gewinn, 100 = immer. Bestimmt, wie oft 3 Gleiche fallen.', showIf: (p) => (p.source ?? 'trigger') === 'trigger' },
      { key: 'spinMs', label: 'Dreh-Dauer', type: 'seconds', hint: 'Wie lange die Walzen drehen, bis sie stoppen. Bestimmt auch, wann bei Gewinn die Aktion feuert (gleichzeitig mit dem Stopp).', showIf: (p) => (p.source ?? 'trigger') === 'trigger' },
      ACCENT_FIELD,
      styleField([
        { value: 'neon', label: '⚡ Neon (Standard)' },
        { value: 'classic', label: '🎡 Klassisch' },
        { value: 'casino', label: '🎰 Casino (Gold & Rot-Schwarz)' },
      ]),
    ],
  },
  {
    type: 'giveaway', label: 'Giveaway / Verlosung', desc: 'Verlosung: Zuschauer schreiben !join in den Chat und sind im Lostopf. Auf Knopfdruck zieht das Widget spannend animiert einen Gewinner.',
    w: 760, h: 240, props: { style: 'strip', title: 'Giveaway', soundId: '', winSoundId: 'botexe-gewinn.wav', accent: '#ff5436', theme: 'glas' },
    fields: [
      { key: 'title', label: 'Titel', type: 'text' },
      styleField([
        { value: 'strip', label: 'Streifen (Case-Opening-Style)' },
        { value: 'spotlight', label: 'Spotlight (Flacker-Reveal)' },
      ]),
      { key: 'soundId', label: 'Zieh-Sound', type: 'sound', hint: 'Spielt beim Start der Ziehung.' },
      { key: 'winSoundId', label: 'Gewinner-Sound', type: 'sound', hint: 'Spielt beim Reveal des Gewinners.' },
      ACCENT_FIELD,
      THEME_FIELD,
    ],
  },
  {
    type: 'gift-battle', label: 'Geschenk-Schlacht', desc: 'Zwei Teams im Tauziehen — jedes Team ist Gifts zugeordnet, Zuschauer pushen ihr Team. Rundentimer, Sieger-Blitz, optional Auto-Runde. (Zwei Designs)',
    w: 620, h: 220, props: { style: 'tug', teamA: 'Team Rosa', teamB: 'Team Blau', giftsA: 'rose', giftsB: 'heart', metric: 'coins', durationSec: 60, autoNewRound: true, roundDelayMs: 6000, winSoundId: 'botexe-gewinn.wav', accent: '#ff5436', theme: 'glas' },
    fields: [
      styleField([
        { value: 'tug', label: 'Tauziehen (Balken)' },
        { value: 'versus', label: 'Versus (zwei Säulen)' },
      ]),
      { key: 'teamA', label: 'Name Team A', type: 'text' },
      { key: 'teamB', label: 'Name Team B', type: 'text' },
      { key: 'giftsA', label: 'Gifts Team A', type: 'gift-list', hint: 'Gifts für Team A — durchsuchbar auswählen. Leer + Team B leer = Auto-Split (günstig=A, teuer=B).' },
      { key: 'giftsB', label: 'Gifts Team B', type: 'gift-list', hint: 'Gifts für Team B — durchsuchbar auswählen.' },
      { key: 'metric', label: 'Wertung', type: 'select', options: [
        { value: 'coins', label: 'Coins (Wert der Gifts)' },
        { value: 'count', label: 'Anzahl (jedes Gift = 1)' },
      ], hint: 'Womit gezogen wird.' },
      { key: 'durationSec', label: 'Rundenlänge (Sek.)', type: 'number', hint: 'Wie lange eine Schlacht dauert.' },
      { key: 'autoNewRound', label: 'Auto neue Runde', type: 'boolean', hint: 'Nach dem Sieger automatisch eine frische Runde starten.' },
      { key: 'roundDelayMs', label: 'Pause bis zur neuen Runde', type: 'seconds', hint: 'Wie lange der Sieger gefeiert wird, bevor die nächste Runde startet.' },
      { key: 'winSoundId', label: 'Sieger-Sound', type: 'sound', hint: 'Spielt über die App, wenn ein Team gewinnt.' },
      ACCENT_FIELD, THEME_FIELD,
    ],
  },
  {
    type: 'live-poll', label: 'Live-Umfrage', desc: 'Frage + 2–4 Optionen. Zuschauer stimmen per Chat ab (Zahl tippen, z.B. „1") — eine Stimme pro Person. Balken füllen sich live, am Ende Sieger-Reveal. (Zwei Designs)',
    // autoNewRound: true — muss mit live-poll.js übereinstimmen (dort macht
    // `props.autoNewRound !== false` ein FEHLENDES Prop zu true, wie bei
    // bingo/guess-number/gift-battle; vorher stand hier fälschlich false,
    // während ein Layout ohne den Schlüssel trotzdem automatisch neue Runden
    // startete — siehe widget-defaults-parity.test.ts).
    w: 480, h: 280, props: { style: 'bars', question: 'Was sollen wir spielen?', options: 'Fortnite, Just Chatting, Zuschauer-Games', durationSec: 45, autoNewRound: true, roundDelayMs: 6000, revealSoundId: 'botexe-gewinn.wav', accent: '#7c5cff', theme: 'glas' },
    fields: [
      styleField([
        { value: 'bars', label: 'Balken (untereinander)' },
        { value: 'cards', label: 'Karten (nebeneinander)' },
      ]),
      { key: 'question', label: 'Frage', type: 'text' },
      { key: 'options', label: 'Optionen', type: 'list', separator: ',', maxItems: 4, textPlaceholder: 'Antwort, z.B. Fortnite', addLabel: 'Antwort hinzufügen', hint: 'Bis zu 4 Antworten. Zuschauer tippen die Zahl (1, 2, …) in den Chat.' },
      { key: 'durationSec', label: 'Abstimmdauer (Sek.)', type: 'number', hint: 'Wie lange abgestimmt werden kann, bis der Sieger enthüllt wird.' },
      { key: 'autoNewRound', label: 'Auto neue Runde', type: 'boolean', hint: 'Nach dem Reveal automatisch wieder offen für Stimmen.' },
      { key: 'roundDelayMs', label: 'Pause bis zur neuen Runde', type: 'seconds', hint: 'Wie lange das Ergebnis stehen bleibt, bevor neu abgestimmt wird.' },
      { key: 'revealSoundId', label: 'Reveal-Sound', type: 'sound', hint: 'Spielt über die App beim Enthüllen des Siegers.' },
      ACCENT_FIELD, THEME_FIELD,
    ],
  },
  {
    type: 'top-gift', label: 'Top-Gift', desc: 'Highlight des größten Einzel-Gifts der Session — Gift-Bild, Spender-Avatar, Bounce bei Rekord.',
    w: 320, h: 320, props: { title: '', style: 'glas', accent: '#ffd23e', fontFamily: '', fontScale: 1, textColor: '' },
    fields: [
      { key: 'title', label: 'Titel', type: 'text', hint: 'Überschrift, leer = „Größtes Gift".' },
      styleField([
        { value: 'glas', label: 'Glas (Panel)' },
        { value: 'sticker', label: 'Sticker (freistehend, ohne Panel)' },
        { value: 'podest', label: 'Podest — das Gift auf einer goldenen Siegertreppe im Spotlight-Kegel' },
        { value: 'vitrine', label: 'Vitrine — hinter Glas im Schaukasten, mit graviertem Messingschild' },
        { value: 'neonschild', label: 'Neonschild — Leuchtreklame mit doppelter Neonröhre' },
      ]),
      ACCENT_FIELD, ...STYLE_FIELDS,
    ],
  },
  {
    type: 'top-streak', label: 'Top-Streak', desc: 'Höchste Combo der Session (z.B. „50x Rose") — Gift-Bild, Spender-Avatar und die Streak-Zahl groß.',
    w: 340, h: 320, props: { title: '', style: 'glas', accent: '#ff5e8a', fontFamily: '', fontScale: 1, textColor: '' },
    fields: [
      { key: 'title', label: 'Titel', type: 'text', hint: 'Überschrift, leer = „Höchste Combo".' },
      styleField([
        { value: 'glas', label: 'Glas (Panel)' },
        { value: 'sticker', label: 'Sticker (freistehend, ohne Panel)' },
        { value: 'flamme', label: 'Flammensäule — brennt mit jeder Combo-Stufe höher' },
        { value: 'bon', label: 'Quittung — Kassenbon mit Zackenkante und Barcode' },
        { value: 'comic', label: 'Comic-Knall — die Combo in einem gezackten Explosionsstern' },
      ]),
      ACCENT_FIELD, ...STYLE_FIELDS,
    ],
  },
  {
    type: 'media', label: 'Bild / Video', desc: 'Eigenes Bild oder Video einblenden — dauerhaft (Logo/Banner) oder per Trigger (z.B. Begrüßungsvideo bei einem Superfan).',
    w: 600, h: 400, props: { fadeStyle: 'schwung', fadeInMs: 460, fadeOutMs: 380, mediaId: '', mode: 'trigger', fit: 'contain', durationMs: 6000, frame: false, loop: true, muted: true },
    fields: [
      { key: 'fadeStyle', label: 'Ein-/Ausblenden', type: 'select', options: [
        { value: 'schwung', label: 'Mit Schwung — kommt leicht herangezoomt (Standard)' },
        { value: 'sanft', label: 'Sanft — blendet nur weich auf, ohne Bewegung' },
        { value: 'hart', label: 'Hart — erscheint und verschwindet sofort' },
      ], hint: 'Wie das Medium auftaucht und wieder geht. Läuft bei dir oft etwas hintereinander, ist „sanft" ruhiger.' },
      { key: 'fadeInMs', label: 'Einblenden (ms)', type: 'number', hint: 'Wie lange das Auftauchen dauert. 0 = sofort da.' },
      { key: 'fadeOutMs', label: 'Ausblenden (ms)', type: 'number', hint: 'Wie lange das Verschwinden dauert.' },
      { key: 'mediaId', label: 'Medium', type: 'media', hint: 'Bild/Video wählen oder neues importieren (PNG, JPG, GIF, WEBP, MP4, WEBM).' },
      { key: 'mode', label: 'Modus', type: 'select', options: [
        { value: 'trigger', label: 'Per Trigger (blendet sich ein/aus)' },
        { value: 'static', label: 'Dauerhaft sichtbar' },
      ], hint: 'Trigger: erscheint nur wenn eine Regel „Medium abspielen" auslöst (z.B. Superfan-Begrüßung). Dauerhaft: immer sichtbar (Logo/Banner).' },
      { key: 'fit', label: 'Anpassung', type: 'select', options: [
        { value: 'contain', label: 'Ganz zeigen (Letterbox)' },
        { value: 'cover', label: 'Fläche füllen (Zuschnitt)' },
      ], hint: 'Ganz zeigen = nichts abgeschnitten. Füllen = randlos, schneidet ggf. zu.' },
      { key: 'durationMs', label: 'Bild-Anzeigedauer', type: 'seconds', hint: 'Nur für Bilder im Trigger-Modus (Videos enden von selbst).' },
      { key: 'frame', label: 'Rahmen & Schatten', type: 'boolean', hint: 'Abgerundeter Glas-Rahmen mit Akzent-Glow um das Medium.' },
      { key: 'muted', label: 'Video stumm', type: 'boolean', hint: 'An lassen — Overlay-Ton ist im TikTok-Studio unzuverlässig, Sound besser als Sound-Trigger.' },
      { key: 'loop', label: 'Video looped (dauerhaft)', type: 'boolean', hint: 'Nur im Dauerhaft-Modus: Video endlos wiederholen.' },
      ACCENT_FIELD,
    ],
  },
  {
    type: 'heart-rain', label: 'Like-Herzen', desc: 'Likes als bunte Herzen + Profilbilder, über die ganze Breite aufsteigend, sanft schwingend — auf Wunsch mit dem Namen des Likers unter seiner Scheibe.',
    w: 1080, h: 1100, props: { emojis: '❤️,💖,💕,✨,🔥', maxPerBurst: 16, mode: 'fountain', avatars: true, showName: false, tempo: 1, groesse: 1 },
    fields: [
      { key: 'mode', label: 'Stil', type: 'select', options: [
        { value: 'fountain', label: 'Dicht (viele kleine Herzen)' },
        { value: 'rain', label: 'Locker (größere Herzen)' },
      ], hint: 'Beide steigen über die ganze Breite auf — „Dicht" wirft mehr kleinere Herzen, „Locker" weniger, größere.' },
      { key: 'avatars', label: 'Profilbilder zeigen', type: 'boolean', hint: 'Ab und zu steigt das echte Profilbild des Likers mit auf.' },
      { key: 'showName', label: 'Name unter dem Profilbild', type: 'boolean', showIf: (p) => p.avatars !== false, hint: 'Schreibt den Namen des Likers klein unter seine Scheibe — so sieht man, wer gerade Likes wirft.' },
      { key: 'emojis', label: 'Emojis', type: 'text', hint: 'Eigene Symbole, kommagetrennt (z.B. ❤️,💖,🔥). Leer/Default = edle bunte SVG-Herzen.' },
      { key: 'maxPerBurst', label: 'Max. pro Like-Schub', type: 'number', hint: 'Begrenzt, wie viele bei einer Like-Welle gleichzeitig kommen.' },
      { key: 'tempo', label: 'Tempo', type: 'select', options: [
        { value: '0.7', label: 'Gemütlich' },
        { value: '1', label: 'Normal' },
        { value: '1.4', label: 'Flott' },
        { value: '2', label: 'Sehr schnell' },
      ], hint: 'Wie schnell die Herzen nach oben steigen.' },
      { key: 'groesse', label: 'Größe', type: 'select', options: [
        { value: '0.7', label: 'Klein' },
        { value: '1', label: 'Normal' },
        { value: '1.4', label: 'Groß' },
        { value: '2', label: 'Riesig' },
      ], hint: 'Skaliert Herzen und Profilbild-Scheiben.' },
      ACCENT_FIELD,
    ],
  },
  {
    type: 'text-label', label: 'Text / Schrift', desc: 'Eigener fester Text in schöner Schrift — z.B. „Follow = Lizzard". Farbe, dicke Kontur, optional animiert. Größe = Box ziehen.',
    w: 760, h: 120, props: { text: 'Dein Text hier', animation: 'none', outline: true, accent: '#ff5436', fontFamily: 'lilita', fontScale: 1, textColor: '' },
    fields: [
      { key: 'text', label: 'Text', type: 'text', hint: 'Was angezeigt wird. Zeilenumbruch mit Enter möglich.' },
      { key: 'animation', label: 'Animation', type: 'select', hint: 'Dauerbewegung des Textes. „Keine" ist am ruhigsten und kostet am wenigsten Leistung — bei einem Text, der die ganze Sendung steht, meist die bessere Wahl.', options: [
        { value: 'none', label: 'Keine' }, { value: 'pulse', label: 'Pulsieren' },
        { value: 'bounce', label: 'Hüpfen' }, { value: 'float', label: 'Schweben' },
        { value: 'glow', label: 'Leuchten' }, { value: 'rainbow', label: 'Regenbogen' },
        { value: 'shimmer', label: 'Glanz-Sweep' },
      ] },
      { key: 'outline', label: 'Dicke Kontur', type: 'boolean', hint: 'Schwarze Outline . Aus = clean.' },
      ACCENT_FIELD,
    ],
  },
  {
    type: 'piraten-banner', label: 'Piraten-Banner', desc: 'Goldene Plakette für deinen Follow-Gag: „FOLLOW = KISTEN BIS ZUM TOKEN". Das Token dreht sich, ein Glanz läuft drüber, und bei jedem Follow blitzt das Banner auf. Token- und Kistenbild lädst du selbst hoch.',
    w: 900, h: 170, props: { titel: 'FOLLOW = KISTEN BIS ZUM TOKEN', unterzeile: 'Folge und erfahre, in welcher Kiste dein Piraten-Token liegt', chance: 137500, zeigeChance: true, tokenId: '', kisteId: '', fontFamily: 'lilita', fontScale: 1 },
    fields: [
      { key: 'titel', label: 'Überschrift', type: 'text', hint: 'Der große Text. Alles vor dem „=" erscheint als pinke Pille, der Rest in Gold.' },
      { key: 'unterzeile', label: 'Unterzeile', type: 'text', hint: 'Kleine Zeile darunter. Leer lassen, wenn du sie nicht willst.' },
      { key: 'zeigeChance', label: 'Chance anzeigen', type: 'boolean', hint: 'Zeigt „CHANCE 1 : 137.500 PRO KISTE" unter dem Text.' },
      { key: 'chance', label: 'Chance 1 zu …', type: 'number', hint: 'Wie selten das Token ist. 137.500 ist der Wert aus dem Spiel.' },
      { key: 'tokenId', label: 'Token-Bild', type: 'media', hint: 'Dein Token-Bild (PNG mit transparentem Hintergrund). Ohne Bild zeigt das Banner eine Goldmünze.' },
      { key: 'kisteId', label: 'Kisten-Bild', type: 'media', hint: 'Optional: eine Kiste rechts im Banner, die leicht hin und her wippt.' },
    ],
  },
  {
    type: 'piraten-infoleiste', label: 'Piraten-Infoleiste (Letzter …)', desc: 'Die Leiste unten im Bild wie bei den großen Twitch-Streamern — nur als Piraten-Schilder: Letzter Follower, letztes Abo, letzter Cheer, letzter Raid (und auf Wunsch das letzte TikTok-Geschenk). Jedes Schild hängt an Tauen, trägt ein Goldmedaillon und schwingt bei einem neuen Eintrag wie im Wind, mit Goldblitz, Münzen und „NEU"-Band. Nach einem Neuladen stehen die letzten Namen sofort wieder da.',
    w: 1600, h: 84, props: { slots: ['follow', 'sub', 'cheer', 'raid'], plattform: 'alle', anordnung: 'reihe', einblenden: true, fontFamily: '', fontScale: 1, textColor: '' },
    fields: [
      { key: 'slots', label: 'Schilder', type: 'checkboxes', hint: 'Welche Schilder in der Leiste hängen. Sie stehen in der Reihenfolge, in der du sie anhakst — zum Umsortieren abhaken und neu anhaken.', options: [
        { value: 'follow', label: '⚓ Letzter Follower' },
        { value: 'sub', label: '⭐ Letztes Abo (Twitch, auch verschenkte)' },
        { value: 'cheer', label: '🪙 Letzter Cheer (Bits)' },
        { value: 'raid', label: '⛵ Letzter Raid (Zuschauer)' },
        { value: 'gift', label: '🎁 Letztes Geschenk (TikTok, Coins)' },
      ] },
      { key: 'plattform', label: 'Plattform', type: 'select', hint: 'Von wo die Namen kommen. Test-Knöpfe zählen immer. Das Overlay selbst kann zusätzlich auf eine Plattform gestellt sein — dann gilt das ohnehin.', options: [
        { value: 'alle', label: 'Alle Plattformen' }, { value: 'twitch', label: 'Nur Twitch' }, { value: 'tiktok', label: 'Nur TikTok' },
      ] },
      { key: 'anordnung', label: 'Anordnung', type: 'select', hint: '„Reihe" = nebeneinander als Leiste (z.B. 1600×84 unten im Bild). „Stapel" = untereinander, z.B. 360×300 am Rand.', options: [
        { value: 'reihe', label: 'Reihe (nebeneinander)' }, { value: 'stapel', label: 'Stapel (untereinander)' },
      ] },
      { key: 'einblenden', label: 'Beim Laden einschweben', type: 'boolean', hint: 'Wenn das Overlay lädt, schweben die Schilder eins nach dem anderen von unten herein.' },
    ],
  },
  {
    type: 'text-ticker', label: 'Lauftext-Banner', desc: 'Scrollender Streifen für Socials/Ansagen — dünn, deckt kaum zu. 3 Stile.',
    w: 760, h: 56, props: { messages: 'Folge mir! | Discord in der Bio | Danke fürs Zuschauen ❤️', speed: 18, style: 'glas', fontFamily: '', fontScale: 1, textColor: '' },
    fields: [
      { key: 'messages', label: 'Nachrichten', type: 'list', separator: '|', textPlaceholder: 'Nachricht, z.B. Folge mir!', addLabel: 'Nachricht hinzufügen', hint: 'Jede Zeile läuft nacheinander durchs Band.' },
      styleField([
        { value: 'glas', label: 'Glas' },
        { value: 'solid', label: 'Gefüllt' },
        { value: 'neon', label: 'Neon' },
      ]),
      { key: 'speed', label: 'Tempo (Sek/Runde)', type: 'number', hint: 'Kleiner = schneller. Sekunden für einen Durchlauf.' },
      ACCENT_FIELD,
      ...STYLE_FIELDS,
    ],
  },
  {
    type: 'social-rotator', label: 'Social-Media-Rotator', desc: 'Rotierende Follow-Pille, die nacheinander deine Kanäle bewirbt — mit echtem Plattform-Branding (TikTok/Insta/YouTube/Discord/Twitch/X/Kick).',
    w: 540, h: 120, props: { channels: 'tiktok:dein_name | instagram:dein_name | discord:Link in Bio', intervalMs: 6000, follow: 'Folgen', style: 'pill', accent: '#ff5436', theme: 'glas' },
    fields: [
      { key: 'channels', label: 'Kanäle', type: 'text', hint: 'Format „plattform:Name", mit | trennen. Plattformen: tiktok, instagram, youtube, discord, twitch, x, kick, snapchat, facebook.' },
      styleField([
        { value: 'pill', label: 'Pille (hell, freistehend)' },
        { value: 'glas', label: 'Glas' },
        { value: 'neon', label: 'Neon' },
      ]),
      { key: 'intervalMs', label: 'Anzeigedauer', type: 'seconds', hint: 'Wie lange jeder Kanal gezeigt wird.' },
      { key: 'follow', label: 'Button-Text', type: 'text', hint: 'Text auf dem Follow-Button (z.B. „Folgen").' },
      ACCENT_FIELD,
      THEME_FIELD,
    ],
  },
  {
    type: 'emojify', label: 'Emojify (Chat-Emojis)', desc: 'Jedes Emoji, das Zuschauer in den Chat schreiben, fliegt animiert über den Bildschirm.',
    w: 1080, h: 900, props: { style: 'float', max: 6, size: 52, accent: '#ff5436' },
    fields: [
      ACCENT_FIELD,
      styleField([
        { value: 'float', label: 'Aufsteigen (mit Drift)' },
        { value: 'cross', label: 'Quer fliegen' },
        { value: 'fall', label: 'Herabregnen' },
      ]),
      { key: 'size', label: 'Größe (px)', type: 'number', hint: 'Wie groß die Emojis fliegen.' },
      { key: 'max', label: 'Max. pro Nachricht', type: 'number', hint: 'Wie viele Emojis aus EINER Chat-Nachricht fliegen (Spam-Schutz).' },
    ],
  },
  {
    type: 'gift-menu', label: 'Geschenk-Menü', desc: 'Die Preistafel deines Streams: zeigt, welches Geschenk was auslöst — entweder eins nach dem anderen groß eingeblendet oder als durchlaufendes Band. Mit echtem Gift-Bild und Coin-Preis. Kann die Einträge automatisch aus deinen Triggern lesen, dann pflegst du nichts doppelt.',
    w: 420, h: 520,
    props: { mode: 'rotation', items: '', tile: 'breit', banner: 'schimmer', source: 'liste', title: 'Geschenke & was sie auslösen', showTitle: true, showCoins: true, intervalMs: 6000, speed: 26, style: 'karte', timerStyle: 'balken', timerPlacement: 'prominent', accent: '#ff5e8a', theme: 'glas', nameScale: 100, aktionScale: 130, coinsScale: 100, luckyMode: false, luckyGift: '', luckyChance: 60, luckyDrawMs: 3000, luckyCommand: '' },
    fields: [
      { key: 'mode', label: 'Darstellung', type: 'select', options: [
        { value: 'rotation', label: 'Eins nach dem anderen' },
        { value: 'leiste', label: 'Laufband' },
      ], hint: 'Eins nach dem anderen blendet jedes Geschenk groß ein — gut für schmale, hohe Ecken. Das Laufband lässt alle Einträge durchlaufen und braucht nur einen flachen Streifen.' },
      { key: 'tile', label: 'Kachelform im Laufband', type: 'select', showIf: (p) => p.mode === 'leiste', options: [
        { value: 'breit', label: 'Breit — Geschenk links, Name und Wirkung daneben' },
        { value: 'quadrat', label: 'Quadrat — kleine Vierecke, Preis in der Ecke (die meisten Einträge)' },
        { value: 'etikett', label: 'Etikett — Wirkung groß, Name und Preis auf dem Bild' },
        { value: 'ablage', label: 'Ablage — nur Geschenk und Preis, wie die TikTok-Geschenkablage' },
        { value: 'ueberlagert', label: 'Überlagert (Wucht) — kantige Arcade-Kachel, Wirkung in fetten Versalien, Auslöser mit Druckwelle' },
        { value: 'vitrine', label: 'Vitrine (edel) — schwarzer Schaukasten mit Goldlinie und Lichtkegel, Auslöser als weiches Aufleuchten' },
        { value: 'aufkleber', label: 'Aufkleber (verspielt) — ausgestanzter Sticker, leicht schief, Auslöser hüpft und wirft Konfetti' },
        { value: 'untertitel', label: 'Untertitel — farbige Bauchbinde unten, Geschenk ragt darüber' },
        { value: 'banderole', label: 'Banderole — schräges Band quer über dem Geschenk' },
      ], hint: 'Nur beim Laufband. Bei „Überlagert", „Untertitel" und „Banderole" liegt die Schrift ALS EBENE über dem Geschenkbild und darf es anschneiden — dadurch wird die Wirkung groß und ist auch auf dem Handy lesbar. „Ablage" zeigt bewusst NICHT, was das Geschenk auslöst.' },
      { key: 'banner', label: 'Hintergrund des Laufbands', type: 'select', showIf: (p) => p.mode === 'leiste', options: [
        { value: 'schimmer', label: 'Schimmer — ruhig, ein Lichtstreif wandert darüber' },
        { value: 'welle', label: 'Welle — Farbverlauf wandert langsam durch' },
        { value: 'streifen', label: 'Streifen — schräge Streifen laufen mit' },
        { value: 'aurora', label: 'Aurora — zwei weiche Farbwolken driften' },
      ], hint: 'Nur beim Laufband. Alle vier sind animiert und laufen dauerhaft — gerechnet wird nur mit Farbverläufen, das kostet auch im schwachen Browser von TikTok Live Studio kaum Leistung.' },
      { key: 'source', label: 'Woher kommen die Einträge', type: 'select', options: [
        { value: 'liste', label: 'Meine Liste unten' },
        { value: 'trigger', label: 'Automatisch aus meinen Triggern' },
      ], hint: 'Automatisch: die Tafel liest deine Geschenk-Trigger und bleibt von allein aktuell, wenn du dort etwas änderst.' },
      { key: 'items', label: 'Geschenke + was sie auslösen', type: 'gift-command-list', textPlaceholder: 'Was löst es aus?', hint: 'Pro Zeile ein Geschenk wählen und dazuschreiben, was es auslöst. Bild und Coin-Preis kommen automatisch dazu. Die Reihenfolge bestimmt, wie die Tafel durchwechselt. Minuten eintragen ⇒ Countdown läuft: dann läuft bei diesem Geschenk ein Countdown im Overlay. (Wird bei „Automatisch aus meinen Triggern" nicht benutzt.)' },
      { key: 'timerPlacement', label: 'Timer-Platzierung', type: 'select', options: [
        { value: 'prominent', label: 'Prominent — großer Countdown im Vordergrund' },
        { value: 'kompakt', label: 'Kompakt — kleines Ziffernblatt in der Ecke' },
      ], hint: 'Prominent übernimmt den getroffenen Eintrag komplett: große Zeit mittig, Bild abgedunkelt dahinter — gut, wenn die Challenge im Fokus stehen soll. Kompakt zeigt nur ein kleines Ziffernblatt in der Ecke bzw. im Laufband-Chip, der Rest bleibt wie gewohnt sichtbar.' },
      { key: 'timerStyle', label: 'Timer-Optik', type: 'select', options: [
        { value: 'einfach', label: 'Einfach — nur die Restzeit' },
        { value: 'balken', label: 'Balken — schrumpfender Streifen + Zeit' },
        { value: 'ring', label: 'Ring — Kreis, der sich leert' },
      ], hint: 'Wie der Countdown auf einem Geschenk mit Dauer angezeigt wird.' },
      // Stil (Sammelkarte/Preistafel/Leuchtreklame) nur im Rotations-Modus:
      // im Laufband bestimmt die Kachelform das Aussehen, „Stil" wäre dort
      // fast wirkungslos (Audit-Befund A2).
      { ...styleField([
        { value: 'karte', label: 'Sammelkarte — Innenrahmen, Hologramm-Glanz, geprägter Gold-Preis' },
        { value: 'tafel', label: 'Preistafel — Kreidetafel im Holzrahmen, Preis rechts wie auf der Speisekarte' },
        { value: 'neon', label: 'Leuchtreklame — doppelte Neonröhre mit glühender Schrift' },
      ]), showIf: (p) => (p.mode ?? 'rotation') === 'rotation' },
      { key: 'title', label: 'Überschrift', type: 'text' },
      { key: 'showTitle', label: 'Überschrift zeigen', type: 'boolean' },
      { key: 'showCoins', label: 'Coin-Preis zeigen', type: 'boolean' },
      { key: 'intervalMs', label: 'Wie lange ein Geschenk stehen bleibt', type: 'seconds', showIf: (p) => (p.mode ?? 'rotation') === 'rotation', hint: 'Wie lange jedes Geschenk groß eingeblendet bleibt.' },
      { key: 'speed', label: 'Tempo des Laufbands', type: 'number', showIf: (p) => p.mode === 'leiste', hint: 'Sekunden pro Durchlauf — größer = langsamer.' },
      { key: 'aktionScale', label: 'Wirkung — Schriftgröße (%)', type: 'number', hint: 'Der Text, der sagt, WAS das Geschenk auslöst — die eigentliche Botschaft der Tafel. Steht ab Werk auf 130 %, weil er vorher das Kleinste im Widget war. 100 = wie der Rest, 200 = doppelt so groß. Wirkt in jeder Kachelform.' },
      { key: 'nameScale', label: 'Geschenkname — Schriftgröße (%)', type: 'number', hint: 'Nur der Name des Geschenks („Rose"). Kleiner stellen schafft Platz für die Wirkung.' },
      { key: 'coinsScale', label: 'Coin-Preis — Schriftgröße (%)', type: 'number', showIf: (p) => p.showCoins !== false, hint: 'Nur die Coin-Zahl. 50 bis 300 % sind möglich.' },
      { key: 'luckyMode', label: 'Lucky-Draw aktivieren', type: 'boolean', hint: 'Statt fest zuzuordnen: EIN Geschenk shuffelt erst durch alle Karten und landet dann per Zufall auf einer — nur bei Gewinn löst die Karte aus (Glücksrad-Gefühl statt Preistafel).' },
      { key: 'luckyGift', label: 'Bei welchem Geschenk ziehen?', type: 'gift', hint: 'Schickt das jemand, shuffeln die Karten. Leer = nie.', showIf: (p) => p.luckyMode === true },
      { key: 'luckyChance', label: 'Gewinnchance (%)', type: 'number', hint: '0 = nie ein Gewinn, 100 = immer. Bestimmt, wie oft die gezogene Karte tatsächlich auslöst.', showIf: (p) => p.luckyMode === true },
      { key: 'luckyDrawMs', label: 'Ziehungsdauer', type: 'seconds', hint: 'Wie lange die Karten shuffeln, bevor die gezogene Karte stehen bleibt. Kürzer = schneller zur Auflösung, länger = mehr Spannung.', showIf: (p) => p.luckyMode === true },
      { key: 'luckyCommand', label: 'Chat-Befehl (optional)', type: 'text', hint: 'z.B. !lucky — schreibt das jemand, läuft die Ziehung. Leer = nur per Geschenk.', showIf: (p) => p.luckyMode === true },
      ACCENT_FIELD,
      THEME_FIELD,
    ],
  },
  {
    type: 'command-carousel', label: 'Befehl-Karussell', desc: 'Durchlaufende Sticker-Leiste, die Zuschauern zeigt, welches GESCHENK welche Aktion auslöst (TikTok-Sticker-Look mit Gift-Bildern).',
    w: 900, h: 90, props: { items: 'rose::!feuer | heart::Liebe | gg::GG', speed: 26, style: 'sticker', accent: '#ff5436', theme: 'glas' },
    fields: [
      { key: 'items', label: 'Geschenke + Text', type: 'gift-command-list', hint: 'Pro Zeile ein Geschenk wählen + den Text dazu (was es auslöst). Das echte Gift-Bild läuft mit durch.' },
      styleField([
        { value: 'sticker', label: 'Sticker (bunt, TikTok-Look)' },
        { value: 'glas', label: 'Glas' },
        { value: 'neon', label: 'Neon' },
      ]),
      { key: 'speed', label: 'Tempo (Sek/Runde)', type: 'number', hint: 'Kleiner = schneller.' },
      ACCENT_FIELD,
      THEME_FIELD,
    ],
  },
  {
    type: 'gift-cannon', label: 'Geschenke-Kanone', desc: 'Bei Gifts fliegen die Profilbilder der Zuschauer (mit Gift-Icon) ins Bild und sammeln sich unten — Combos feuern mehrere Bälle.',
    w: 1080, h: 900, props: { style: 'cannon', position: 'left', minCoins: 0, maxBalls: 28, soundId: '' },
    fields: [
      styleField([
        { value: 'cannon', label: 'Kanone (schräg, mit Rohr)' },
        { value: 'fountain', label: 'Fontäne (gerade nach oben)' },
        { value: 'rain', label: 'Regen (von oben)' },
      ]),
      { key: 'position', label: 'Position', type: 'select', options: [
        { value: 'left', label: 'Unten links' },
        { value: 'center', label: 'Unten Mitte' },
        { value: 'right', label: 'Unten rechts' },
      ], hint: 'Wo die Kanone/Quelle steht (bei „Regen" egal).' },
      { key: 'minCoins', label: 'Mindest-Coins', type: 'number', hint: 'Erst ab diesem Gift-Wert auslösen (0 = immer).' },
      { key: 'maxBalls', label: 'Max. Bälle', type: 'number', hint: 'Wie viele Bälle gleichzeitig im Bild bleiben (TTLS-schonend).' },
      { key: 'soundId', label: 'Schuss-Sound', type: 'sound', hint: 'Spielt beim Abschuss über die App.' },
      ACCENT_FIELD,
    ],
  },
  {
    type: 'gift-jar', label: 'Coin-Glas', desc: 'Behälter, der sich mit den Geschenken füllt — jedes Gift ein Ball mit Bild, größer bei mehr Coins. Wahlweise auch als reines Teamherz-Glas. Als Glas, Herz, Pokal, Schatztruhe oder im TikFinity-Original-Look.',
    w: 440, h: 520, props: { target: 2000, label: '', quelle: 'coins', shape: 'glas', showToast: true, accent: '#ffd23e' },
    fields: [
      { key: 'quelle', label: 'Was füllt den Behälter', type: 'select', hint: '„Alle Geschenke" zählt Coins — ein großes Geschenk füllt viel, ein kleines wenig. „Nur Teamherzen" zählt Stück: jedes Teamherz ist ein Ball, egal was es kostet. Das Ziel unten meint dann Teamherzen statt Coins.', options: [
        { value: 'coins', label: '🎁 Alle Geschenke (nach Coins)' },
        { value: 'teamherz', label: '💗 Nur Teamherzen (nach Stück)' },
      ] },
      { key: 'shape', label: 'Form', type: 'select', options: [
        { value: 'glas', label: '🫙 Bonbon-Glas (Standard)' },
        { value: 'tikfinity', label: '🫙 Mason-Glas (TikFinity-Original)' },
        { value: 'herz', label: '💜 Herz' },
        { value: 'pokal', label: '🏆 Pokal (Gold-Henkel)' },
        { value: 'truhe', label: '🪙 Schatztruhe' },
      ], hint: 'In welchen Behälter die Geschenke fallen.' },
      { key: 'target', label: 'Ziel', type: 'number', hint: 'Bei diesem Wert ist der Behälter voll — Coins oder Teamherzen, je nach der Einstellung darüber. Für Teamherzen ist 2000 viel zu hoch; 20 bis 50 passen eher.' },
      { key: 'label', label: 'Eigener Titel', type: 'text', hint: 'Text über dem Glas, leer = „Coin-Glas".' },
      { key: 'showToast', label: 'Donation-Toasts', type: 'boolean', hint: 'Zeigt bei jedem Gift kurz „Name schickt Gift ×N" .' },
      ACCENT_FIELD,
    ],
  },
  {
    type: 'gift-counter', label: 'Geschenkzähler', desc: 'Zählt ein bestimmtes Gift (oder alle) Richtung Ziel — großes animiertes Gift-Icon, „aktuell / Ziel", Aktion bei Erreichen.',
    w: 340, h: 360, props: { style: 'glas', giftSlug: '', target: 15, label: 'Geschenk-Ziel', onReach: 'raise', showTitle: true, showCount: true, showRing: true, accent: '#ffd23e', theme: 'glas' },
    fields: [
      styleField([
        { value: 'glas', label: 'Glas (Standard)' },
        { value: 'aufladung', label: '🔋 Aufladung (füllt sich)' },
        { value: 'arcade', label: '👾 Arcade (Segmente)' },
        { value: 'studio', label: '💎 Studio (Produktfoto, 3D)' },
        { value: 'museum', label: '🔦 Museum (Scheinwerfer)' },
        { value: 'karte-voll', label: '🖼 Vollbild-Karte (Schrift auf dem Bild)' },
        { value: 'karte-schraeg', label: '🔷 Schräge Karte (moderne Kanten)' },
        { value: 'zeile', label: '📊 Zeile (quer, Text rechts)' },
        { value: 'fokus', label: '🔢 Zahl im Fokus (Zahl groß)' },
        { value: 'davor', label: '🎯 Davor (Zahl vor dem Geschenk)' },
      ]),
      { key: 'giftSlug', label: 'Gift zählen', type: 'gift', hint: 'Welches Gift gezählt wird — durchsuchbar auswählen (leer = ALLE Gifts).' },
      { key: 'target', label: 'Ziel', type: 'number', hint: 'Wie viele bis zum Ziel.' },
      { key: 'onReach', label: 'Bei Zielerreichung', type: 'select', hint: '„Ziel erhöhen" macht aus 15 dann 30, 45 … — gut für einen Abend, der weiterlaufen soll. „Zurück auf 0" startet dieselbe Runde neu. „Nichts" zählt einfach über das Ziel hinaus.', options: [
        { value: 'raise', label: 'Ziel erhöhen (weiterzählen)' },
        { value: 'reset', label: 'Zähler auf 0 zurück' },
        { value: 'keep', label: 'Nichts (drüber zählen)' },
      ] },
      { key: 'showTitle', label: 'Titel zeigen', type: 'boolean', hint: 'Aus: die Textzeile über dem Zähler verschwindet.' },
      { key: 'label', label: 'Titel', type: 'text', hint: 'Über dem Zähler, z.B. „Du bist gut genug!".', showIf: (p) => p.showTitle !== false },
      { key: 'showCount', label: 'Zählerstand zeigen', type: 'boolean', hint: 'Aus: die Zahl „6 / 15" unter dem Geschenk verschwindet. Gezählt wird weiter — der Fortschritt steht dann nur noch im Ring.' },
      { key: 'showRing', label: 'Fortschrittsring zeigen', type: 'boolean', hint: 'Der farbige Ring um das Geschenk, der sich mit jedem Eingang füllt. Aus: nur das Geschenk. Sind Titel, Zählerstand und Ring alle aus, bleibt das Geschenk-Bild allein übrig und füllt die ganze Box.' },
      ACCENT_FIELD,
      THEME_FIELD,
    ],
  },
  {
    type: 'gift-fireworks', label: 'Gift-Feuerwerk', desc: 'Jedes Gift steigt als Rakete auf und explodiert — bei Combos (z.B. 10x Rose) fächert es in mehrere Raketen. Wahlweise als ruhige Boden-Fontäne, mit Name und Profilbild des Schenkenden.',
    w: 900, h: 1200, props: { stil: 'klassisch', typ: 'rakete', shape: 'kreis', minCoins: 0, maxRockets: 12, comboMode: 'fan', burstScale: 1.5, showName: true, showPb: false, dichte: 1, soundId: 'botexe-boom.wav', whistleSoundId: 'botexe-pfeife.wav', accent: '#ff5436' },
    fields: [
      { key: 'stil', label: 'Optik', type: 'select', options: [
        { value: 'klassisch', label: 'Klassisch (wie bisher)' },
        { value: 'pro', label: '✨ Pro — Druckwelle, Weiden-Bögen, Knistern' },
      ], hint: '„Pro" legt drei Dinge obendrauf: eine Druckwelle im Knall, lange golden herabfallende Trauerweiden-Bögen und ein Knistern kurz nach der Explosion. „Klassisch" bleibt exakt wie bisher — damit sich dein eingerichtetes Overlay durch ein Update nie von selbst verändert.' },
      { key: 'typ', label: 'Was aufsteigt', type: 'select', options: [
        { value: 'rakete', label: '🚀 Rakete (Standard)' },
        { value: 'fontaene', label: '⛲ Boden-Fontäne (ruhig, ohne Knall)' },
        { value: 'beides', label: '🎇 Beides zusammen' },
      ], hint: 'Die Fontäne sprüht vom unteren Rand einen Funkenkegel nach oben, der wieder herabfällt — ruhiger als Raketen und ohne Explosion.' },
      { key: 'shape', label: 'Burst-Form', type: 'select', options: [
        { value: 'kreis', label: '🎆 Kugel (Standard)' },
        { value: 'herz', label: '💜 Herz-Explosion' },
        { value: 'stern', label: '⭐ Stern-Explosion' },
        { value: 'spirale', label: '🌀 Spirale (Galaxie)' },
        { value: 'blume', label: '🌸 Blume (Blütenblätter)' },
      ], hint: 'In welcher Form die Rakete am Himmel explodiert.' },
      { key: 'minCoins', label: 'Erst ab … Coins', type: 'number', hint: 'Feuerwerk nur für Gifts ab diesem Wert. 0 = jedes.' },
      { key: 'showName', label: 'Name im Burst (freistehend)', type: 'boolean', hint: 'Zeigt den Namen des Schenkenden als leuchtenden Neon-Schriftzug im Explosionszentrum.' },
      { key: 'showPb', label: 'Profilbild dazu', type: 'boolean', hint: 'Zeigt zusätzlich das Profilbild des Schenkenden als runde Scheibe neben dem Namen. Schickt TikTok kein Bild mit, erscheint die Initiale auf farbigem Grund statt einer leeren Scheibe.' },
      { key: 'dichte', label: 'Funken-Dichte', type: 'select', options: [
        { value: '0.6', label: 'Sparsam (schont schwache Rechner)' },
        { value: '1', label: 'Normal' },
        { value: '1.5', label: 'Dicht' },
        { value: '2', label: 'Sehr dicht' },
      ], hint: 'Wie viele Funken je Explosion fliegen. Auf schwachen Rechnern (oder wenn OBS ruckelt) runterstellen.' },
      ACCENT_FIELD,
      { key: 'comboMode', label: 'Bei Combos (z.B. 10x Rose)', type: 'select', options: [
        { value: 'fan', label: 'Auffächern — eine Rakete pro Gift' },
        { value: 'single', label: 'Eine große Rakete (Größe = Gesamtwert)' },
      ], hint: '„Auffächern": 10x Rose = 10er-Raketen-Volley. „Eine große": ein einzelner, großer Burst.' },
      { key: 'maxRockets', label: 'Max. Raketen pro Combo', type: 'number', hint: 'Obergrenze beim Auffächern — z.B. 150x Rose wird auf so viele Raketen gedeckelt (Default 12).' },
      { key: 'burstScale', label: 'Burst-Größe', type: 'select', options: [
        { value: '0.6', label: 'Klein' },
        { value: '1', label: 'Normal' },
        { value: '1.5', label: 'Groß' },
        { value: '2', label: 'Riesig' },
      ], hint: 'Skaliert die Größe jeder Explosion. Große Raketen brechen oben in bunte Verbund-Bursts.' },
      { key: 'whistleSoundId', label: 'Aufstiegs-Pfeife', type: 'sound', hint: 'Spielt, während die Rakete aufsteigt (Default: synthetisches Pfeifen).' },
      { key: 'soundId', label: 'Boom-Sound', type: 'sound', hint: 'Spielt bei der Explosion oben — getimt zur Animation (Default: synthetischer Boom).' },
    ],
  },
  {
    type: 'sport-ticker', label: 'Sport-Liveticker', desc: 'Aktuelle Fußballspiele (WM, Bundesliga, …) mit Wappen + Spielstand — aktualisiert live, blitzt bei jedem Tor auf.',
    w: 460, h: 320, props: { provider: 'openligadb', competition: 'bl1', title: 'Liveticker', view: 'matches', maxMatches: 5, tableRows: 8, slideSec: 8, team: '', refreshSec: 30, goalSoundId: 'botexe-gewinn.wav', goalBanner: true, goalText: 'GOOOAAALLL', accent: '#28e0c4' },
    fields: [
      { key: 'provider', label: 'Datenquelle', type: 'select', options: [
        { value: 'football-data', label: 'football-data.org (WM + Ligen, braucht Key)' },
        { value: 'openligadb', label: 'OpenLigaDB (deutsche Ligen, kein Key)' },
      ], hint: 'football-data deckt WM/CL/Top-Ligen ab (kostenloser Key in den Einstellungen → Sport). OpenLigaDB braucht keinen Key.' },
      { key: 'competition', label: 'Wettbewerb', type: 'text', hint: 'football-data: ID (WM=2000, Bundesliga=2002, Premier League=2021, CL=2001). OpenLigaDB: Kürzel (bl1, bl2, dfb).' },
      { key: 'view', label: 'Anzeige', type: 'select', options: [
        { value: 'matches', label: 'Nur Spiele' },
        { value: 'table', label: 'Nur Tabelle' },
        { value: 'both', label: 'Beides (Slider: Spiele ↔ Tabelle)' },
      ], hint: 'Spiele, die aktuelle Tabelle, oder beides abwechselnd als Slider.' },
      { key: 'team', label: 'Nur dieses Team', type: 'text', hint: 'Optional: nur Spiele dieses Teams zeigen (Name-Teil reicht, z.B. „Bayern"). In der Tabelle wird das Team hervorgehoben. Leer = alle.' },
      { key: 'title', label: 'Titel', type: 'text' },
      { key: 'maxMatches', label: 'Max. Spiele', type: 'number', hint: 'Wie viele Spiele gleichzeitig (Live zuerst). 1 = nur das wichtigste Spiel.' },
      { key: 'tableRows', label: 'Tabellen-Plätze', type: 'number', hint: 'Wie viele Tabellen-Plätze gezeigt werden (3–24).' },
      { key: 'slideSec', label: 'Slider-Wechsel (Sek.)', type: 'number', hint: 'Nur bei „Beides": Sekunden pro Seite, bevor zwischen Spiele/Tabelle gewechselt wird.' },
      { key: 'refreshSec', label: 'Aktualisieren alle … Sek.', type: 'number', hint: 'Mind. 15s. football-data Free erlaubt 10 Abrufe/Min.' },
      { key: 'goalSoundId', label: 'Tor-Sound', type: 'sound', hint: 'Spielt über die App, wenn ein Tor fällt.' },
      { key: 'goalBanner', label: 'Tor-Feier (freistehend)', type: 'boolean', hint: 'Bei einem Tor läuft ein großer Text quer durch + das ganze Widget leuchtet grün.' },
      { key: 'goalText', label: 'Tor-Text', type: 'text', hint: 'Was bei einem Tor durchläuft (Standard: GOOOAAALLL).' },
      ACCENT_FIELD,
      THEME_FIELD,
    ],
  },
  {
    type: 'gift-feed', label: 'Gift-Feed', desc: 'Ticker der letzten Gifts mit Gift-Bildern.',
    w: 380, h: 240, props: { style: 'glas', max: 5, ttlMs: 25000, fontFamily: '', fontScale: 1, textColor: '' },
    fields: [
      styleField([
        { value: 'glas', label: 'Glas-Zeilen (Standard)' },
        { value: 'neon', label: 'Neon (freistehend)' },
        { value: 'pills', label: 'Bunte Pillen' },
      ]),
      { key: 'max', label: 'Max. Einträge', type: 'number', hint: 'So viele letzte Gifts bleiben sichtbar.' },
      { key: 'ttlMs', label: 'Verschwinden nach', type: 'seconds', hint: 'Wie lange ein Gift im Ticker bleibt.' },
      ACCENT_FIELD,
      ...STYLE_FIELDS,
    ],
  },
  {
    type: 'stat-chips', label: 'Live-Zähler', desc: 'Kompakte Chips für Viewer, Likes, Follower & Co. — mit Puls bei jeder Änderung.',
    w: 540, h: 60, props: { style: 'glas', metrics: 'viewers,likes,follows', fontFamily: '', fontScale: 1, textColor: '' },
    fields: [
      styleField([
        { value: 'glas', label: 'Glas-Chips (Standard)' },
        { value: 'badges', label: 'Badges (schräg, satt)' },
        { value: 'minimal', label: 'Minimal (ohne Hintergrund)' },
      ]),
      { key: 'metrics', label: 'Welche Zähler', type: 'text', hint: 'Kommagetrennt, Reihenfolge zählt: viewers, uniqueViewers (gesamt dabei), likes, follows, coins, gifts, shares.' },
      ACCENT_FIELD,
      ...STYLE_FIELDS,
    ],
  },
  {
    type: 'spotify-now-playing', label: 'Spotify — Läuft gerade', desc: 'Zeigt den aktuell laufenden Spotify-Song (Cover, Titel, Künstler, Fortschritt). Braucht eine verbundene Spotify-App (Einstellungen → Spotify).',
    w: 560, h: 140, props: { accent: '#1db954', theme: 'glas' },
    fields: [ ACCENT_FIELD, THEME_FIELD ],
  },
  {
    type: 'chat-box', label: 'Chat-Box', desc: 'Der Live-Chat direkt im Overlay.',
    w: 420, h: 360, props: { style: 'glas', max: 8, hideAfterMs: 0, plattformZeichen: false, emojiBilder: 'auto', kistenTitel: 'CHAT AN DECK', accent: '#ff5436', fontFamily: '', fontScale: 1, textColor: '' , allePlattformen: false, geschenke: false, zuschauer: false},
    fields: [
      styleField([
        { value: 'glas', label: 'Glas-Bubbles (Standard)' },
        { value: 'clean', label: 'Clean (nur Text, Gamer-Look)' },
        { value: 'sticker', label: 'Sticker (helle Comic-Bubbles)' },
        { value: 'piraten', label: 'Piraten (Gold & Lila)' },
        { value: 'schatzkiste', label: 'Schatzkiste (Fortnite-Insel)' },
      ]),
      { key: 'kistenTitel', label: 'Titel auf der Kiste', type: 'text', hint: 'Steht auf der goldenen Plakette am Deckel. Leer = „CHAT AN DECK“.', showIf: (p) => p.style === 'schatzkiste' },
      { key: 'max', label: 'Max. Nachrichten', type: 'number', hint: 'So viele Chat-Zeilen bleiben gleichzeitig sichtbar.' },
      { key: 'hideAfterMs', label: 'Ausblenden nach', type: 'seconds', hint: 'Einzelne Nachrichten verschwinden danach. 0 = bleiben.' },
      { key: 'plattformZeichen', label: 'Plattform-Zeichen vor dem Namen', type: 'boolean', uncheckedDefault: false, hint: 'Zeigt vor jedem Namen ein kleines Zeichen, ob die Nachricht von TikTok oder Twitch kommt. Praktisch, wenn ein Overlay beide Chats gemischt zeigt.' },
      { key: 'allePlattformen', label: 'Chat von allen Plattformen', type: 'boolean', uncheckedDefault: false, hint: 'Zeigt in diesem Overlay auch den Chat der anderen Plattform, z.B. im Twitch-Overlay zusätzlich den TikTok-Chat. Nur diese Chat-Box bekommt das, alle anderen Widgets im Overlay bleiben bei ihrer Plattform. Am besten zusammen mit „Plattform-Zeichen vor dem Namen“.' },
      { key: 'geschenke', label: 'Geschenke im Chat', type: 'boolean', uncheckedDefault: false, hint: 'Zeigt TikTok-Geschenke, Twitch-Bits und Raids als goldene Zeile im Chat, z.B. „Romy 🎁 schickt 5× Rose“.' },
      { key: 'zuschauer', label: 'TikTok-Zuschauer anzeigen', type: 'boolean', uncheckedDefault: false, hint: 'Kleine Anzeige oben rechts in der Box: wie viele gerade auf TikTok zuschauen. Im Twitch-Overlay geht das nur zusammen mit „Chat von allen Plattformen“.' },
      { key: 'emojiBilder', label: 'Emojis als Bilder', type: 'select', hint: 'Zeigt Emojis als scharfe Bildchen statt über die Schrift — dann erscheint z.B. die Piratenflagge auch in OBS unter Windows als eine Flagge statt als einzelnes Kreuz. „Automatisch" = an beim Piraten- und Schatzkisten-Stil, sonst aus.', options: [
        { value: 'auto', label: 'Automatisch (je nach Stil)' }, { value: 'an', label: 'An' }, { value: 'aus', label: 'Aus' },
      ] },
      ACCENT_FIELD,
      ...STYLE_FIELDS,
    ],
  },
];
