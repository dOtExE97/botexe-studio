# Crew-Eidechsen Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Twitch-Zuschauer bekommen in Start/Pause/Ende je eine persistente Piraten-Eidechse mit Sprechblasen, Duellen, Boss-Kampf, Level und Perks – als neues „Spiel“ in botexe-studio.

**Architecture:** Reine Logik-Module unter `apps/desktop/src/main/services/crew/` (Regeln, Speicher, Kampf, Boss) plus ein `CrewService`, der Chat-Ereignisse, OBS-Szene und Zeit verarbeitet und über den vorhandenen Overlay-Kanal (`game-state`/`game-event`, `gameKind: 'crew'`) sendet. Ein Vanilla-Widget `packages/widget-kit/crew-eidechsen.js` rendert und animiert nur; Kampfausgänge werden im Main-Prozess vorab berechnet und vom Widget abgespielt.

**Tech Stack:** TypeScript (Electron-Main, `node:test`), Vanilla-ES-Modul-Widget (SVG + CSS-Animationen), React-Karte im Renderer, obs-websocket-js.

**Spec:** `docs/superpowers/specs/2026-11-22-crew-eidechsen-design.md` (Optik-Referenz: `docs/superpowers/specs/2026-11-22-crew-eidechsen-assets/crew-eidechsen-prototyp.src.html`)

## Global Constraints

- Branch `feature/twitch` im Worktree `~/repos/botexe-studio-twitch`. Kein Push auf `main`, kein Release, kein Tag. Commits lokal; Push von `feature/twitch` nur für den CI-Artefakt-Build (Task 10).
- Node 24. Verifikation nur per Exit-Code: `npm run lint`, `npm run typecheck`, `npm test`, `npm run widget-check` – alle 0. Nach jeder `.js`-Änderung in `packages/widget-kit/`: `node --check <datei>`.
- Nur Twitch: Crew verarbeitet nur Ereignisse mit `e.plattform === 'twitch'`, nie `e.synthetic`, nie `istPlatzhalterNutzer(user.id)`, und `user.isBroadcaster` bekommt keine Figur/Blase.
- Sichtbare Texte: Deutsch. Verboten in jedem sichtbaren Text (Widget, Chat-Antwort, App-Karte): **Gewinn, Chance, Preis, Verlosung, Los, Einsatz, Glückspilz** (auch als Wortteil, z. B. „gewinnt“ → „siegt“).
- Bestehende Overlays dürfen sich nicht verändern; bestehender Geschenke-Boss (`services/boss.ts`, API `start_boss`) bleibt unberührt.
- Logging nur über `log`, `log.einmal`, `log.gedrosselt` aus `core/logger.ts`; jede Ablehnung/jedes Verwerfen bekommt eine (gedrosselte) Zeile. Keine Tokens/URLs mit Query ins Log.
- Widgets: nur `transform`/`opacity`/`filter` animieren; `ctx.preview === true` zeigt Demo-Crew; Sperren fallen auch im Fehlerfall; nichts zeichnen ohne vermessene Box.
- Zahlenwerte stehen EINMAL in `crew-regeln.ts` (Tabelle) – kein anderer Ort enthält Balance-Zahlen.

## Review Focus

1. **Overlay neu geladen / OBS-Browserquelle später gestartet** → das Widget muss den aktuellen Stand (Figuren, laufender Boss) sofort zeigen. Test in Task 7 (Mount-Nachreichung über `lastGameStates`, `onGameState` vor jedem Event) + Task 6 (`zustand()` enthält laufenden Boss inkl. Restzeit).
2. **Sehr viele Chatter (30+)** → Deck läuft nicht über: Größe schrumpft bis min. 100 px, Rest „unter Deck“. Test in Task 7 (`deckPlaetze(boxBreite, n)`).
3. **Nachrichten mit nur Emotes, nur Leerzeichen, 500 Zeichen, `@` ohne Namen, Befehl in Großbuchstaben (`!KAMPF @x`)** → kein Wurf, kurze Blase bzw. Emote-Hüpfen, Befehle groß/klein egal. Tests in Task 5 (`befehlLesen`) und Task 7 (`blasenText`).
4. **Kampfgegner verlässt den Chat / wird nie mit `!ja` bestätigt / fordert sich selbst / fordert Alex** → sauber abgelehnt bzw. nach 30 s verfallen, Warteschlange läuft weiter. Tests in Task 5.
5. **App-Neustart mitten im Stream / kaputte `crew.json`** → Daten bleiben, kaputte Datei wird beiseitegelegt statt alles zu verlieren. Test in Task 2.

---

### Task 1: Regeln & Tabellen (`crew-regeln.ts`)

**Files:**
- Create: `apps/desktop/src/main/services/crew/crew-regeln.ts`
- Test: `apps/desktop/src/main/services/crew/crew-regeln.test.ts`
- Modify: `apps/desktop/package.json` – im `test`-Skript `src/main/services/crew/*.test.ts` ergänzen. **Achtung:** Das Skript erfasst Unterordner nicht von selbst (`services/games/*.test.ts` läuft heute bei `npm test` gar nicht mit – nicht Teil dieses Plans, nur nicht nachmachen).

**Interfaces:**
- Produces:
  - `type Farbe = 'gruen'|'blau'|'gold'|'rosa'|'lila'`; `type Hut = 'keiner'|'kopftuch'|'augenklappe'|'dreispitz'|'krone'`; `type PerkId = 'tarnung'|'peitsche'|'zunge'|'sonnenbad'|'panzer'`
  - `const REGELN` mit genau diesen Werten (aus der Spec):
    `xp: { chat: 2, chatSperreMs: 60_000, dabei: 1, dabeiTaktMs: 300_000, dabeiFensterMs: 600_000, duellSieg: 40, duellNiederlage: 15, bossSieg: 60, bossNiederlage: 20, spielSieg: 25 }`,
    `duell: { lebenBasis: 60, lebenProLevel: 5, schadenMin: 10, schadenMax: 16, kritAnteil: 0.10, kritFaktor: 2, underdogProLevel: 0.06, underdogMax: 0.30, abklingMs: 120_000, annehmenMs: 30_000, schlangeMax: 3 }`,
    `boss: { dauerMs: 90_000, lebenBasis: 250, lebenProTeilnehmer: 120, angriffSperreMs: 3_000, schlagTaktMs: 6_000, koMs: 10_000 }`,
    `chat: { botAbstandMs: 5_000, gleicheAblehnungMs: 60_000, deckVerlassenMs: 900_000, textMax: 120 }`,
    `perkLevel: [5,10,15,20,25]`
  - `const PERKS: Record<PerkId, { name: string; text: string; wert: number }>` – tarnung 0.15 (Ausweichen), peitsche 0.15 (Doppeltreffer), zunge {wert 0.25, Heilanteil 0.5}, sonnenbad (einmal, +0.25 Leben unter 0.30), panzer 0.15 (weniger Schaden). Anzeigenamen: „🦎 Chamäleon-Tarnung“, „🌀 Schwanzpeitsche“, „👅 Zungenschnapper“, „☀️ Sonnenbad“, „🛡️ Panzerschuppen“; `text` ohne verbotene Wörter („weicht manchmal aus“ usw.).
  - `const FREISCHALTUNG: { hut: Record<Hut, number>; farbe: Record<Farbe, number> }` = Hüte keiner 1, kopftuch 3, augenklappe 7, dreispitz 12, krone 25; Farben gruen/blau/rosa 1, gold 10, lila 15.
  - `xpFuerNaechstes(level: number): number` = `Math.round(50 * level ** 1.4)`
  - `levelAusXp(xpGesamt: number): { level: number; xpImLevel: number; xpBisNaechstes: number }`
  - `titel(level: number): string` – 1 Leichtmatrose, 5 Matrose, 10 Bootsmann, 20 Steuermann, 30 Käpt'n
  - `freigeschaltet(level: number): { huete: Hut[]; farben: Farbe[] }`
  - `const VERBOTENE_WOERTER = ['gewinn','chance','preis','verlosung','los','einsatz','glückspilz']` (für Wächter-Tests der anderen Tasks; „los“ nur als ganzes Wort prüfen)

- [ ] **Step 1: Failing tests** – `xpFuerNaechstes(1) === 50`, `xpFuerNaechstes(5) === 476`, `xpFuerNaechstes(10) === 1256`; `levelAusXp(0).level === 1`, `levelAusXp(50).level === 2`, `levelAusXp(49).xpBisNaechstes === 1`; `titel(1)==='Leichtmatrose'`, `titel(9)==='Matrose'`, `titel(30)==="Käpt'n"`; `freigeschaltet(3).huete` enthält `'kopftuch'` aber nicht `'augenklappe'`; `freigeschaltet(10).farben` enthält `'gold'`; Wächter: kein `PERKS[*].name/text` enthält ein Wort aus `VERBOTENE_WOERTER` (Regex `\b…\b`, case-insensitive).
- [ ] **Step 2:** `cd apps/desktop && node --import tsx --test src/main/services/crew/crew-regeln.test.ts` → FAIL (Modul fehlt). Gleiches Muster für alle Crew-Tests; Widget-Tests: `cd packages/widget-kit && node --import tsx --test crew-eidechsen.test.ts`.
- [ ] **Step 3:** Implementieren wie oben.
- [ ] **Step 4:** Test → PASS.
- [ ] **Step 5:** Commit `feat(crew): Regeln, Level-Kurve, Perks, Freischaltungen`.

### Task 2: Speicher (`crew-store.ts`)

**Files:**
- Create: `apps/desktop/src/main/services/crew/crew-store.ts`
- Test: `apps/desktop/src/main/services/crew/crew-store.test.ts`

**Interfaces:**
- Consumes: Typen aus Task 1; `schreibeAtomar` aus `../../core/atomar-schreiben`; `log`.
- Produces:
  - `const CREW_SCHEMA_VERSION = 1`
  - `interface Matrose { id: string; nickname: string; farbe: Farbe; hut: Hut; xp: number; perks: PerkId[]; perkAngebot?: PerkId[]; siege: number; niederlagen: number; bossSiege: number; abzeichen: string[]; zuletztGesehen: number }` (Level wird immer aus `xp` berechnet, nie gespeichert)
  - `class CrewStore { constructor(dir: string, opts?: { now?: () => number; speicherVerzoegerungMs?: number }); holen(id: string): Matrose | undefined; holenOderAnlegen(id: string, nickname: string, zufall: () => number): { m: Matrose; neu: boolean }; aendern(id: string, f: (m: Matrose) => void): void; alle(): Matrose[]; loeschen(id: string): boolean; jetztSpeichern(): void; dispose(): void }`
  - Datei `crew.json` in `dir`: `{ schemaVersion, matrosen: Record<id, Matrose> }`. Neue Figur: zufällige Farbe aus `freigeschaltet(1).farben`, `hut: 'keiner'`.

- [ ] **Step 1: Failing tests** – (a) anlegen → `jetztSpeichern()` → neuer Store auf demselben Ordner liefert gleiche Daten; (b) `aendern` plant Speichern verzögert (`speicherVerzoegerungMs: 3000`, Fake-Timer) und schreibt einmal, nicht pro Änderung; (c) **kaputte Datei** (`"{kaputt"`) → Store startet leer, alte Datei existiert danach als `crew.json.kaputt-<zeit>`; (d) unbekannte `schemaVersion` (z. B. 99) → wird nicht überschrieben, Store arbeitet nur im Speicher und loggt einmal; (e) `holenOderAnlegen` aktualisiert `nickname` bei Namenswechsel.
- [ ] **Step 2:** Test → FAIL.
- [ ] **Step 3:** Implementieren nach Muster `points-store.ts` (Laden mit try/catch, atomar schreiben, debounced).
- [ ] **Step 4:** Test → PASS.
- [ ] **Step 5:** Commit `feat(crew): persistenter Crew-Speicher`.

### Task 3: Duell-Berechnung (`crew-kampf.ts`)

**Files:**
- Create: `apps/desktop/src/main/services/crew/crew-kampf.ts`
- Test: `apps/desktop/src/main/services/crew/crew-kampf.test.ts`

**Interfaces:**
- Consumes: `REGELN`, `PERKS`, `levelAusXp` (Task 1).
- Produces:
  - `interface Kaempfer { id: string; level: number; perks: PerkId[] }`
  - `type KampfSchritt = { art: 'treffer'|'krit'; von: string; an: string; wert: number; lebenAn: number } | { art: 'ausweichen'; von: string; an: string; perk: 'tarnung' } | { art: 'perk'; wer: string; perk: PerkId } | { art: 'heilung'; wer: string; wert: number; leben: number } | { art: 'ko'; wer: string }`
  - `interface DuellErgebnis { lebenStart: Record<string, number>; underdog?: { id: string; bonus: number }; schritte: KampfSchritt[]; sieger: string; verlierer: string }`
  - `berechneDuell(a: Kaempfer, b: Kaempfer, zufall: () => number): DuellErgebnis`
  - Regeln: Leben = 60 + 5×Level; A beginnt; abwechselnd; Schaden = ganzzahlig zufällig 10–16, Krit 10 % ×2; Underdog: Niedrigerer +6 % je Level Unterschied, max. 30 %; Perks: tarnung 15 % Ausweichen des Ziels (Schritt `perk` dann `ausweichen`), peitsche 15 % zweiter Treffer im selben Zug, zunge 25 % Heilung = 50 % des Schadens, sonnenbad einmal je Kampf sofort nach dem Treffer, der unter 30 % bringt (+25 % des Startlebens), panzer −15 % erlittener Schaden (abrunden, min. 1). Jeder ausgelöste Perk erzeugt vorher einen `perk`-Schritt. Sicherheitsdeckel: nach 60 Schritten gewinnt, wer prozentual mehr Leben hat.

- [ ] **Step 1: Failing tests** (mit festem RNG, z. B. Folge-Generator):
  - Gleiche Level, `zufall = () => 0.5` → endet mit genau einem `ko`, Sieger hat Leben > 0, `lebenAn` nie negativ.
  - `underdog` gesetzt für Level 5 vs. 12 mit `bonus === 0.30`; Level 10 vs. 12 → `bonus` ≈ 0.12.
  - `zufall = () => 0` (alles löst aus) mit Perks `['tarnung']` beim Ziel → erster Angriff ergibt `perk` + `ausweichen`.
  - `panzer`: Schaden nie < 1.
  - `sonnenbad` löst höchstens einmal pro Kämpfer aus.
  - Deterministisch: zweimal gleicher Seed → identische `schritte`.
  - 1000 Zufallsduelle (Level 1–30, beliebige Perks, `Math.random`) → jedes endet, ≤ 60 Schritte, genau ein `ko` oder Deckel-Entscheid.
- [ ] **Step 2:** FAIL. **Step 3:** implementieren. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(crew): Duell-Berechnung mit Perks und Underdog`.

### Task 4: Boss-Kampf (`crew-boss.ts`)

**Files:**
- Create: `apps/desktop/src/main/services/crew/crew-boss.ts`
- Test: `apps/desktop/src/main/services/crew/crew-boss.test.ts`

**Interfaces:**
- Consumes: `REGELN.boss`, `REGELN.duell` (Schaden/Krit), `PERKS` (Task 1).
- Produces:
  - `type BossEreignis = { art: 'start'; endeUm: number; lebenMax: number } | { art: 'treffer'; von: string; wert: number; krit: boolean; perk?: PerkId; lebenProzent: number } | { art: 'schlag'; angriff: 'kanonensalve'|'flutwelle'|'schwanzfeger'; ziele: string[] } | { art: 'ko'; wer: string; bisUm: number } | { art: 'ende'; besiegt: boolean; teilnehmer: string[]; meisterSchaden?: { id: string; schaden: number } }`
  - `class CrewBoss { constructor(now: () => number, zufall: () => number); laeuft(): boolean; start(): BossEreignis[]; angriff(t: { id: string; level: number; perks: PerkId[] }): BossEreignis[]; tick(): BossEreignis[]; zustand(): { lebenProzent: number; endeUm: number; teilnehmer: string[]; ko: Record<string, number> } | null; abbrechen(): void }`
  - Regeln: Leben = 250 + 120 × Teilnehmer (wächst beim ersten Angriff eines neuen Teilnehmers um 120, Prozentanzeige bleibt stetig); Angriff je Person höchstens alle 3 s, k.o.-Personen können bis `bisUm` nicht angreifen; `tick()` alle ~250 ms vom Service: Boss-Schlag alle 6 s rotierend kanonensalve → flutwelle → schwanzfeger; kanonensalve = bis 3 zufällige Teilnehmer, flutwelle = alle, schwanzfeger = die 2 zuletzt aktiven; jeder Getroffene geht k.o. mit Wahrscheinlichkeit = 25 % (Salve) / 10 % (Flut) / 20 % (Feger) (das Widget zeigt Treffer, k.o. für 10 s). Ende bei Leben 0 (`besiegt: true`) oder Zeit 90 s (`false`); `meisterSchaden` = meiste Summe.

- [ ] **Step 1: Failing tests** (Fake-`now`, fester RNG): Start liefert `start` mit `endeUm = now+90_000`; zwei Angriffe derselben Person innerhalb 3 s → zweiter liefert `[]`; neuer Teilnehmer erhöht `lebenMax` um 120; nach 6 s `tick()` → genau ein `schlag`; Zeit abgelaufen → `ende` mit `besiegt:false` und danach `laeuft()===false`; genug Schaden → `ende` `besiegt:true` mit `meisterSchaden`; k.o.-Person kann bis `bisUm` nicht angreifen; `zustand()` ist `null` wenn nicht laufend.
- [ ] **Step 2:** FAIL. **Step 3:** implementieren. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(crew): Boss-Kampf-Logik (Käpt'n ExE)`.

### Task 5: CrewService (Befehle, XP, Duell-Ablauf, Boss-Ablauf, Antworten)

**Files:**
- Create: `apps/desktop/src/main/services/crew/crew-service.ts`
- Create: `apps/desktop/src/main/services/crew/crew-befehle.ts` (Befehle lesen)
- Test: `apps/desktop/src/main/services/crew/crew-service.test.ts`, `apps/desktop/src/main/services/crew/crew-befehle.test.ts`

**Interfaces:**
- Consumes: Tasks 1–4; `StudioEvent` aus `@botexe/trigger-engine`; `istPlatzhalterNutzer` aus `../points-store`.
- Produces:
  - `interface CrewConfig { enabled: boolean; befehle: { crew: string; farbe: string; hut: string; kampf: string; ja: string; nein: string; perk: string; stats: string; boss: string }; szenenWoerter: string[] }`
  - `const DEFAULT_CREW_CONFIG: CrewConfig` = enabled true; Befehle `crew, farbe, hut, kampf, ja, nein, perk, stats, boss` (ohne `!`); `szenenWoerter: ['start', 'gleich geht', 'pause', 'ende']`
  - `befehlLesen(text: string, cfg: CrewConfig['befehle']): { befehl: keyof CrewConfig['befehle']; arg: string } | null` – `!` + Name, groß/klein egal, `arg` = Rest getrimmt; `@` am Arg-Anfang entfernt.
  - `type CrewBroadcast = (msg: { kind: 'game-state'; gameKind: 'crew'; state: CrewZustand } | { kind: 'game-event'; gameKind: 'crew'; event: CrewEventArt; payload: unknown }) => void`
  - `type CrewEventArt = 'sag'|'emote'|'herausforderung'|'kampf'|'kampf-ende'|'xp'|'levelup'|'boss'|'weg'`
  - `interface FigurInfo { id: string; name: string; level: number; titel: string; farbe: Farbe; hut: Hut }`
  - `interface CrewZustand { aktiv: boolean; figuren: FigurInfo[]; boss: (ReturnType<CrewBoss['zustand']> & { teilnehmerInfo: FigurInfo[] }) | null; kampf: { a: string; b: string } | null }`
  - `class CrewService { constructor(deps: { store: CrewStore; broadcast: CrewBroadcast; antworten: (text: string) => void; getConfig: () => CrewConfig; now?: () => number; zufall?: () => number }); handleChat(e: StudioEvent): void; szeneGewechselt(name: string | null): void; spielSieg(userId: string): void; bossStarten(quelle: 'chat'|'app'|'api'): { ok: boolean; grund?: string }; testCrew(): void; zustand(): CrewZustand; tick(): void; dispose(): void }`
  - Payloads: `sag` `{ id, text, sticker?: { bild: string; index: number }[], art: 'normal'|'schrei'|'frage', an?: string }`; `emote` `{ id, bilder: string[], zeichen: string[] }`; `kampf` `{ a, b, ergebnis: DuellErgebnis, figuren: FigurInfo[] }`; `kampf-ende` `{ sieger, verlierer, xp: Record<string, number> }`; `xp` `{ id, plus, xp, xpBisNaechstes }`; `levelup` `{ id, level, titel, perkAngebot?: PerkId[], neueSachen: string[] }`; `boss` `{ ereignisse: BossEreignis[] }`; `weg` `{ id }`.
- Verhalten (Werte aus `REGELN`):
  - Filter: nur `type==='chat'`, `plattform==='twitch'`, nicht `synthetic`, nicht Platzhalter; `isBroadcaster` → nur `!boss`-Befehl auswerten, sonst nichts. `!boss` dürfen nur `isBroadcaster` oder `isMod`; andere bekommen keine Antwort (nur `log.gedrosselt`). `enabled:false` → nichts.
  - Jede gezählte Nachricht: Figur holen/anlegen, `zuletztGesehen`, XP +2 (höchstens 1×/60 s je Person), bei `aktiv` und Nicht-Befehl Ereignis `sag` (Text auf 120 Zeichen + „…“, Art schrei = ≥5 Zeichen und alle Buchstaben groß, frage = endet mit `?`; nur Emotes/Sticker → `emote` statt `sag`; `@name` → `an` = ID der Figur mit diesem Namen, falls an Deck).
  - „Dabei“-XP: `tick()` vergibt alle 5 Min +1 an alle, die in den letzten 10 Min geschrieben haben. Figuren ohne Nachricht seit 15 Min → `weg` und aus `figuren`.
  - `aktiv` = `szeneGewechselt`-Name enthält (case-insensitive) eines der `szenenWoerter`; Name `null` (OBS unbekannt) → `aktiv = true` und `log.einmal('crew:obs-unbekannt', …)`.
  - Nicht aktiv: `!kampf`, `!ja`, `!boss` → Antwort „⚓ Kämpfe gibt's in der Pause!“ (höchstens 1×/Min je Person), sonst nichts; XP läuft weiter.
  - Duell: `!kampf @B` → Prüfungen (B bekannt und in den letzten 15 Min aktiv; nicht man selbst; nicht Alex; beide nicht in Abklingzeit; kein laufender Kampf sonst Schlange ≤3 → Antwort „Du bist auf Platz n der Kampf-Schlange.“) → Event `herausforderung` + Antwort „⚔️ @B, @A fordert dich heraus! !ja oder !nein (30 s)“. `!ja` von B innerhalb 30 s → `berechneDuell` → Event `kampf`; nach `schritte.length × 1100 + 3000` ms → XP (Sieg 40 / Niederlage 15), Siege/Niederlagen zählen, Event `kampf-ende`, ggf. `levelup`, Abklingzeit 2 Min für beide, nächster aus der Schlange. `!nein` oder Ablauf → Antwort, nächster aus der Schlange.
  - Level-Aufstieg (überall, wo XP vergeben wird): Event `levelup`; erreicht Level aus `perkLevel` → `perkAngebot` = 3 zufällige ungewählte Perks + Antwort „✨ @A ist jetzt Level n (Titel)! Wähle deinen Perk: !perk 1 … 2 … 3 …“; neue Hüte/Farben in `neueSachen`.
  - `!perk n` wählt aus `perkAngebot`; `!perk` ohne Zahl wiederholt das Angebot (oder „Kein Perk offen – nächster bei Level x“).
  - `!farbe`/`!hut` ohne Arg → Liste der freigeschalteten; mit gesperrtem Wert → „🔒 Krone gibt's ab Level 25“; gültig → Zustand neu senden.
  - `!stats` → „🦎 @A: Level n (Titel) · x/y XP · Siege s · Perks …“.
  - Boss: `bossStarten` nur wenn `aktiv` und kein Boss läuft (laufendes Duell darf zu Ende laufen; Boss startet erst danach – `grund: 'kampf-laeuft'` wird nach Kampfende automatisch nachgeholt). Während Boss: jede Twitch-Chat-Nachricht eines Nicht-Alex = `angriff`; `tick()` treibt `CrewBoss.tick()`; Ereignisse als `boss` senden; Ende → XP 60/20 an alle Teilnehmer, Abzeichen `bossbezwinger` bei Sieg, eine Antwort-Zusammenfassung („🏴‍☠️ Käpt'n ExE ist besiegt! 7 Piraten, meister Schaden: @A“ bzw. „😈 Käpt'n ExE lacht – nächstes Mal, Landratten!“).
  - `spielSieg(userId)` → +25 XP (Siege in 4 Gewinnt usw.), nur wenn Figur existiert.
  - Antwort-Drossel: höchstens 1 Antwort/5 s (überzählige verworfen + `log.gedrosselt`), gleiche Ablehnung je Person 1×/Min.
  - `testCrew()`: 5 Fake-Figuren (IDs `test:1..5`, nicht gespeichert) mit Beispiel-Chat über ~20 s und einem Testduell, nur wenn `aktiv`; verändert `crew.json` nicht.

- [ ] **Step 1: Failing tests `crew-befehle.test.ts`** – `befehlLesen('!KAMPF @Rocco', cfg)` → `{befehl:'kampf', arg:'Rocco'}`; `'!kampf'` → arg `''`; `'kampf @x'` → `null`; `'!kämpfen'` → `null`; `'!crew   '` → `{befehl:'crew', arg:''}`.
- [ ] **Step 2: Failing tests `crew-service.test.ts`** (Fake-`now`, fester `zufall`, In-Memory-Store auf Temp-Ordner, `broadcast`/`antworten` als Sammler):
  - TikTok-Event (`plattform:'tiktok'`) → kein Broadcast, keine Figur. `synthetic` → nichts. `isBroadcaster` mit normalem Text → nichts.
  - Erste Twitch-Nachricht → Figur angelegt, `sag`-Event, XP +2; zweite Nachricht nach 10 s → keine XP; nach 61 s → XP.
  - Nur-Emote-Nachricht (`text:''`, `sticker:[…]`) → `emote` statt `sag`. 500-Zeichen-Text → `sag.text.length <= 121`. Leerer Text ohne Sticker → kein Event.
  - Szene „🎮 Fortnite“ → `!kampf @B` liefert Antwort mit „in der Pause“ und kein `herausforderung`; Szene „☕ Pause“ → `herausforderung`.
  - Duell komplett: `!kampf @B`, B `!ja` → `kampf`-Event; Zeit vorspulen + `tick()` → `kampf-ende`, XP 40/15 gutgeschrieben; erneutes `!kampf` innerhalb 2 Min → Ablehnung „Abklingzeit“.
  - Herausforderung verfällt nach 30 s → Antwort, kein `kampf`. Selbst herausfordern / Alex herausfordern / unbekannter Name → Ablehnung, kein Wurf.
  - Schlange: 4 Herausforderungen während laufendem Kampf → 4. abgelehnt („Schlange voll“).
  - Level 4 → 5 durch XP → `levelup` mit `perkAngebot` (3 Einträge), `!perk 2` → Perk gespeichert, Angebot weg.
  - `!hut krone` auf Level 3 → Antwort enthält „Level 25“; `!hut kopftuch` → Zustand mit `hut:'kopftuch'`.
  - Boss: `bossStarten('app')` in Pause → `boss`-Event mit `start`; Chat-Nachricht → `treffer`; 90 s vorspulen → `ende`, XP +20 für Teilnehmer; in Fortnite-Szene → `{ok:false}`.
  - Antwort-Drossel: 3 Ablehnungen in 1 s → nur 1 Antwort.
  - Wächter: alle Strings, die `antworten` in diesen Tests bekommt, enthalten kein Wort aus `VERBOTENE_WOERTER`.
- [ ] **Step 3:** Tests → FAIL.
- [ ] **Step 4:** Implementieren (Timer nur über `tick()` + `now()`, kein eigenes `setTimeout` in der Klasse – so bleiben Tests deterministisch; `studio.ts` ruft `tick()` alle 250 ms).
- [ ] **Step 5:** Tests → PASS.
- [ ] **Step 6:** Commit `feat(crew): CrewService – Befehle, XP, Duell- und Boss-Ablauf`.

### Task 6: Einbau in die App (Studio, OBS-Szene, Einstellungen, API, IPC, App-Karte)

**Files:**
- Modify: `apps/desktop/src/main/services/obs-service.ts` (Szenen-Abo)
- Modify: `apps/desktop/src/main/services/settings-store.ts` (Feld `crew: CrewConfig`, Default `DEFAULT_CREW_CONFIG`) + `settings-allowlist.test.ts` falls die Allowlist neue Felder aufzählt
- Modify: `apps/desktop/src/main/services/studio.ts` (Instanz, Chat-Weiterleitung ~Z. 781, `recordGameWin` → `crew.spielSieg`, OBS-Szene → `crew.szeneGewechselt`, 250-ms-Takt, `dispose`, API-Fälle)
- Modify: `apps/desktop/src/main/services/api-actions.ts` (`{ kind: 'start_crew_boss' }`, `{ kind: 'crew_test' }` + in die Liste der erlaubten Arten)
- Modify: `apps/desktop/src/shared/constants.ts` (`IPC.CREW_BOSS_START`, `IPC.CREW_TEST`, `IPC.CREW_LISTE`, `IPC.CREW_LOESCHEN`), `apps/desktop/src/preload.ts`, `apps/desktop/src/main.ts` (Handler)
- Create: `apps/desktop/src/renderer/components/CrewCard.tsx` und Einbindung dort, wo `GamesCard` gerendert wird
- Test: `apps/desktop/src/main/services/api-actions.test.ts` (neue Arten), `ipc-wiring.test.ts` (falls es IPC-Konstanten gegen Handler prüft), neuer `obs-szene.test.ts` nur falls `ObsService` ohne echte Verbindung testbar ist (sonst manueller Check in Task 10)

**Interfaces:**
- Consumes: `CrewService`, `CrewStore`, `DEFAULT_CREW_CONFIG`, `CrewConfig` (Task 5).
- Produces:
  - `ObsService.onSzene(cb: (name: string | null) => void): () => void` – bei Verbindung `GetCurrentProgramScene`, danach Ereignis `CurrentProgramSceneChanged`; bei Trennung `cb(null)`.
  - Studio-Methoden: `startCrewBoss(): { ok: boolean; grund?: string }`, `crewTest(): { ok: true }`, `crewListe(): Array<FigurInfo & { xp: number; siege: number }>`, `crewLoeschen(id: string): boolean`.
  - API-Arten `start_crew_boss`, `crew_test` (für Stream-Deck/Cockpit).
- Details:
  - `CrewStore` mit `paths.userDataDir` (wie `PointsStore`), `antworten` = `(text) => this.twitchChat.senden(text)`, `broadcast` = `this.server.broadcast`.
  - Chat-Weiterleitung direkt neben `this.games.handleChat(e)`: `this.crew.handleChat(e)`.
  - `CrewCard`: Schalter an/aus, Knopf „☠️ Boss starten“, Knopf „🦎 Test-Crew“, Statuszeile („Aktiv in: Start/Pause/Ende – gerade: ☕ Pause“ bzw. „OBS nicht verbunden – Eidechsen laufen immer“), einfache Liste (Name, Level, XP, Siege) mit Löschen-Knopf, Befehlsnamen-Felder. Texte in Erzähler-Form, ohne verbotene Wörter.
  - Neues `crew`-Feld ist kein Geheimnis (nicht in `SECRET_TOP_LEVEL_FIELDS`).

- [ ] **Step 1: Failing tests** – `api-actions.test.ts`: `start_crew_boss` und `crew_test` werden als gültig erkannt, Unbekanntes weiter abgelehnt; Settings-Test: geladene alte Einstellungen ohne `crew` bekommen `DEFAULT_CREW_CONFIG`.
- [ ] **Step 2:** FAIL. **Step 3:** Implementieren (Studio, OBS, Settings, API, IPC, Karte). **Step 4:** PASS.
- [ ] **Step 5:** `npm run lint`, `npm run typecheck`, `npm test` → alle Exit 0.
- [ ] **Step 6:** Commit `feat(crew): Einbau in Studio, OBS-Szene, API, App-Karte`.

### Task 7: Widget `crew-eidechsen.js` – Figuren, Laufen, Sprechblasen

**Files:**
- Create: `packages/widget-kit/crew-eidechsen.js`
- Modify: `apps/desktop/src/renderer/pages/widget-types.ts` (Eintrag + Liste in Z. ~257), `apps/desktop/src/renderer/pages/palette-gruppen.ts` (`'crew-eidechsen': 'spiele'`)
- Test: `packages/widget-kit/crew-eidechsen.test.ts` (fake-dom-Muster wie `chat-box.test.ts`)

**Interfaces:**
- Consumes: Nachrichten aus Task 5 über `onGameState({gameKind:'crew', state})` und `onGameEvent({gameKind:'crew', event, payload})`.
- Produces (exportierte Hilfsfunktionen für Tests): `export function deckPlaetze(boxBreite: number, anzahl: number, groesse: number): { groesse: number; sichtbar: number }` (schrumpft bis min. 100 px, dann `sichtbar < anzahl`); `export function blasenText(text: string): { text: string; art: 'normal'|'schrei'|'frage' }` (Kürzung wie Service, falls Payload ohne Art kommt); `export function eidechseSvg(farbe, hut, id): string`.
- Widget-Registrierung: `type: 'crew-eidechsen'`, `label: 'Crew-Eidechsen'`, `desc` (Erzähler-Form, z. B. „Jeder Twitch-Zuschauer bekommt eine eigene Piraten-Eidechse, die in der Pause über dein Deck läuft, mitredet und sich duelliert.“), Standardgröße `w: 1260, h: 290`, props `{ groesse: 150 }`, fields: Zahl „Größe der Eidechsen (px)“ 100–220.
- Optik/Animation: 1:1 nach Prototyp (`…-assets/crew-eidechsen-prototyp.src.html`): SVG-Aufbau mit Gruppen `schwanz`, `augen`, `xaugen`, `fv`/`fh`, `zunge` (unsichtbar bis Angriff); Paletten-Tabelle; Hüte; Laufen/Hopsen/Atmen/Blinzeln/Wedeln; Namensschild + XP-Leiste; Sprechblasen mit Tipp-Pünktchen, Aufpoppen, Hochschieben, Schrei/Frage-Variante, Emote-Hüpfen, `@`-Hervorhebung und Hindrehen; Blase kippt nach links im rechten Viertel der Box und bleibt immer innerhalb der Box. Sticker-Bilder als `<img>` (Höhe 1.2em) an ihrer `index`-Position. Schrift über `var(--bx-font-display, 'Baloo 2', …)`.
- Box = Deck: Figuren stehen unten in der Box, Blasen nutzen die Höhe darüber; `aktiv:false` → ganze Crew blendet weich aus (opacity), keine Laufschleife.
- Laufschleife per `setTimeout` (nicht rAF), Rumpf in try/catch; ohne vermessene Box nichts spawnen.

- [ ] **Step 1: Failing tests** – `deckPlaetze(1260, 5, 150)` → `{groesse:150, sichtbar:5}`; `deckPlaetze(1260, 30, 150)` → `groesse === 100`, `sichtbar < 30`; `blasenText('HALLO LEUTE').art==='schrei'`, `blasenText('wann?').art==='frage'`, `blasenText('x'.repeat(500)).text.length <= 121`; Widget mit fake-dom: `onGameState` mit 3 Figuren → 3 `.crew-fig`; `onGameEvent('sag')` für unbekannte ID → kein Wurf; nach `destroy()` → `onGameEvent` wirft nicht; `ctx.preview` → ≥ 3 Figuren ohne Daten.
- [ ] **Step 2:** FAIL. **Step 3:** Implementieren. `node --check packages/widget-kit/crew-eidechsen.js`. **Step 4:** PASS.
- [ ] **Step 5:** Screenshot-Kontrolle (AGENTS.md: kein `--disable-gpu`, `--enable-unsafe-swiftshader`) der Vorschau quer 1260×290 und hoch 1040×400; ansehen, ob Blasen nie abgeschnitten sind.
- [ ] **Step 6:** `npm run widget-check` → 0. Commit `feat(crew): Widget Crew-Eidechsen – Figuren und Sprechblasen`.

### Task 8: Widget – Duell- und Boss-Darstellung

**Files:**
- Modify: `packages/widget-kit/crew-eidechsen.js`
- Modify: `packages/widget-kit/crew-eidechsen.test.ts`

**Interfaces:**
- Consumes: Payloads `herausforderung`, `kampf`, `kampf-ende`, `xp`, `levelup`, `boss` (Task 5); `DuellErgebnis`, `BossEreignis` (Tasks 3/4).
- Produces: `export function kampfZeitplan(schritte): Array<{ beiMs: number; schritt }>` – 1100 ms je Schritt ab 1500 ms (Anlauf), damit Widget und `kampf-ende`-Zeit im Service übereinstimmen (`schritte.length × 1100 + 3000`).
- Optik nach Prototyp: Banner „A Lvl x ⚔️ B Lvl y“ (+ „Underdog-Bonus +n % 💪“), Aufeinanderzulaufen, HP-Leisten mit Nachlauf-Balken, Ausfallschritt, Sternfunke, Comic-Wort, Schadenszahl (Krit groß/gelb + Bildwackeln nur innerhalb der Box), Perk-Pille (Farben je Perk), Ausweichen, Heilung grün, K.o. (umkippen, X-Augen, Sterne), Jubel, „+XP“, Häutung bei `levelup` (Blitz, Ring, Splitter, Banner „✨ LEVEL n – Häutung! ✨ / Neuer Perk frei: !perk“ falls `perkAngebot`).
- Boss: große Käpt'n-ExE-Eidechse (≈2,4× `groesse`, lila Palette, Dreispitz + Mantel + böse Augenbrauen als eigene SVG-Ebene), läuft von rechts ein; Boss-Leiste oben in der Box mit Prozent und Countdown (aus `endeUm`, also nach Overlay-Neuladen korrekt); Treffer der Teilnehmer = kleiner Ausfall + Zahl am Boss; `schlag` = Kanonensalve (Kugeln auf Ziele), Flutwelle (Welle über das Deck, alle wackeln), Schwanzfeger (Boss dreht sich); `ko` = Figur liegt bis `bisUm`; `ende` = Konfetti + Banner „☠️ Käpt'n ExE besiegt!“ und Ehrenplatz-Banner, sonst Boss lacht („Hahaha, ihr Landratten!“).
- Alle Abspiel-Sperren (`kampfLaeuft`, `bossLaeuft`) fallen auch im Fehlerfall (try/catch + Endzeit-Notbremse).

- [ ] **Step 1: Failing tests** – `kampfZeitplan` von 4 Schritten → letzter `beiMs === 1500 + 3*1100`; `kampf`-Event mit einem Schritt, dessen `an` unbekannt ist → kein Wurf, Sperre danach frei; `boss` mit `ende` ohne vorheriges `start` → kein Wurf; nach `onGameState` mit laufendem Boss (`boss.endeUm` in der Zukunft) ist die Boss-Leiste sofort sichtbar (Mount-Nachreichung).
- [ ] **Step 2:** FAIL. **Step 3:** Implementieren, `node --check`. **Step 4:** PASS.
- [ ] **Step 5:** Screenshot-Kontrolle eines eingefrorenen Kampf- und Boss-Moments (negatives `animation-delay` + `paused`), ansehen.
- [ ] **Step 6:** `npm run widget-check` → 0, `npm test` → 0. Commit `feat(crew): Duell- und Boss-Darstellung im Widget`.

### Task 9: Gesamtprüfung im Repo

**Files:** keine neuen; ggf. `docs/widgets.md` (generiert), `CHANGELOG.md` (Eintrag „Unveröffentlicht: Crew-Eidechsen“)

- [ ] **Step 1:** `npm run lint`, `npm run typecheck`, `npm test`, `npm run widget-check` → je Exit 0 (Exit-Code notieren).
- [ ] **Step 2:** `npm run widget-belastung` → Exit 0 (prüft u. a. nackte Ereignisse und Ereignis nach `destroy()`).
- [ ] **Step 3:** `npm run galerie` (aktualisiert `docs/widgets.md`), `scripts/run-smoke.sh` → Exit 0.
- [ ] **Step 4:** Verbotene-Wörter-Gegenprobe über alle neuen Dateien: `grep -niE '\b(gewinn|chance|preis|verlosung|los|einsatz|glückspilz)' packages/widget-kit/crew-eidechsen.js apps/desktop/src/renderer/components/CrewCard.tsx` → nur Treffer in Code-Bezeichnern/Kommentaren, keine in sichtbaren Strings.
- [ ] **Step 5:** Commit `chore(crew): Galerie, Changelog`.

### Task 10: Auf dem Stream-PC einbauen und mit Alex abnehmen

**Files (außerhalb des Repos, Stream-PC `AlexH@192.168.178.146`):**
- `%APPDATA%\bOtExE Studio\layouts\layout-twitch-szenen.json`, `…\layout-twitch-hoch.json` (vorher Sicherung nach `…\backups\<name>.vor-crew.json`)
- `C:\Users\AlexH\obsclaude\szenen\szene.html` (vorher `szene.html.vor-crew`)
- Testbau in `C:\Users\AlexH\botexe-test\` (vorher vorhandenen nach `botexe-test-alt` wie bisher)

- [ ] **Step 1:** `git push origin feature/twitch`, CI-Lauf abwarten, `gh run view <id> --json conclusion` → `success`; Artefakt laden.
- [ ] **Step 2:** Auf dem Stream-PC (App beendet): Sicherungen anlegen; Testbau einspielen; mit `umschalten.ps1` starten.
- [ ] **Step 3:** Layouts anpassen (App beendet oder über die App selbst): in `layout-twitch-szenen` Chat-Box-Ebene entfernen, Leaderboard auf `x:120, y:640`, neue Ebene `crew-eidechsen` `x:40, y:780, w:1260, h:290`; in `layout-twitch-hoch` neue Ebene `crew-eidechsen` `x:20, y:990, w:1040, h:400`, props `groesse: 170`. In `szene.html` den Satz „Lust auf mehr? Folgen nicht vergessen.“ über den Deck-Bereich verlegen (y < 780).
- [ ] **Step 4:** In der App prüfen: OBS-Verbindung in den Einstellungen an (sonst Hinweis in der Crew-Karte „OBS nicht verbunden“) → Statuszeile zeigt aktuelle Szene.
- [ ] **Step 5:** Offline-Abnahme: OBS auf ☕ Pause, „Test-Crew“ drücken → Screenshot quer und hoch per obs-websocket `GetSourceScreenshot` der Szenen „☕ Pause“ und „📱 Hochformat“; Alex die Bilder zeigen. Boss-Knopf testen. Auf 🎮 Fortnite wechseln → Crew ausgeblendet.
- [ ] **Step 6:** Doku-Pflicht: `KI Home Wissen/TASKBOARD.md` T271 (Stand, Pfade, Rückweg über `.vor-crew`-Sicherungen), `CURRENT-STATE.md` Zeile „Crew-Eidechsen (Testbau)“, `runbooks/stream-system.md` Abschnitt Crew (Befehle, Deck-Positionen, Rückweg). Commit im Wissens-Repo.
- [ ] **Step 7:** Echter Stream: Alex probiert mit Zuschauern; Balance-Werte nur in `crew-regeln.ts` anpassen.
