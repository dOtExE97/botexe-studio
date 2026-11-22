# Crew-Eidechsen – Design

Stand 22.11.2026 · Branch `feature/twitch` · Auftraggeber: Alex (dotexe_97)

## Worum es geht und warum

Alex streamt Fortnite auf Twitch, hat wenige Zuschauer und will jeden halten. In der **Pause** (und auf Start/Ende-Bildschirm) passiert für Zuschauer nichts – der Chat schläft ein. Die Crew-Eidechsen sind ein **eigenes Gimmick** in botexe-studio (neuer Punkt neben den Chat-Spielen, kein Teil eines bestehenden Spiels):

- Jeder Zuschauer bekommt eine **niedliche Piraten-Eidechse**, die unten durchs Bild läuft.
- Was er in den Chat schreibt, erscheint als **Sprechblase** über seiner Eidechse; Emotes lassen sie hüpfen.
- Zuschauer können sich per Chat **duellieren**; Alex kann einen **Boss-Kampf** starten, bei dem alle gegen seine Käpt'n-Eidechse antreten.
- Der Charakter **bleibt** (Farbe, Hut, Level, Perks, Siege) – wer wiederkommt, hat „seine“ Eidechse wieder. Das ist der Grund, warum man wiederkommt.

Ziel: Der Chat bleibt in Pausen aktiv, Stammzuschauer bauen etwas auf, Neue können sofort mitmachen.

## Ziele / Nicht-Ziele / Anti-Ziele

**Ziele**
- Hochwertiger Look („darf nicht billig aussehen“): runde, glänzende Chibi-Eidechsen im Stil des Prototyps (siehe unten), flüssige Animationen.
- Sprechblasen und Kämpfe mit „Game-Feel“: Aufpoppen mit Nachfedern, Funken, Schadenszahlen, Bildwackeln bei Krit, K.o.-Sterne, Häutung beim Level-Aufstieg.
- Persistenter Charakter mit Level, Perks und freischaltbaren Hüten/Farben.
- Funktioniert in der **Quer-** und der **Hochformat**-Ausgabe.
- Erst nur für Twitch und nur als **private Testversion auf Alex' Stream-PC** (Artefakt-Build von `feature/twitch`, kein öffentliches Release).

**Nicht-Ziele (vorerst)**
- Kein Einsatz von Kanalpunkten (Alex ist noch kein Affiliate → gibt es nicht).
- Keine Anzeige während des Fortnite-Spiels (nur Pause/Start/Ende). XP sammelt sich aber den ganzen Stream über.
- Kein TikTok-Start (die Architektur darf es aber nicht verbauen: Nutzer-IDs sind plattformneutral wie im Rest der App).

**Anti-Ziele (wäre ein Fehlschlag, selbst wenn es technisch läuft)**
- **Glücksspiel-Anmutung**: kein Einsatz, kein Wetten, nichts zu „gewinnen“. Wörter Gewinn/Chance/Preis/Verlosung/Los/Einsatz/Glückspilz kommen in keinem sichtbaren Text vor (gleiche Regel wie beim Orakel). Belohnung = XP, Level, Abzeichen, Ehre.
- Billiger Look (Pixel-Klone, steife Sprites, abgeschnittene Blasen).
- Spam: Chat wird mit Bot-Antworten zugemüllt, oder ein Zuschauer kann mit Dauerkämpfen alles blockieren.
- Neue Zuschauer haben gegen Stammzuschauer keine Chance (→ Underdog-Bonus, XP auch für Verlierer).
- Stilles Versagen: Befehl tut nichts und niemand merkt es (→ Log-Zeile + kurze Chat-Antwort bei Ablehnung, siehe „Rückmeldungen“).

## Vorhandenes in botexe-studio, auf dem aufgebaut wird

- Chat-Ereignisse kommen plattformneutral als `StudioEvent` (`type: 'chat'`) in `studio.ts` an (Twitch über `adapters/twitch-normalize.ts`); dort werden u. a. `games.handleChat(e)`, Befehle, Punkte verarbeitet (`studio.ts` ~Z. 781).
- `GameService` (`services/game-service.ts`) + Spiel-Klassen in `services/games/` (reine Logik, getestet) + Widgets in `packages/widget-kit/*-game.js`. Muster: State im Main-Prozess, Overlay rendert nur, Broadcast `game-state`/`game-event`.
- `points-store.ts`: persistenter Zuschauer-Speicher (JSON, `schemaVersion`, atomarer Write) – Vorbild für den Crew-Speicher. `istPlatzhalterNutzer()` (anonyme Twitch-ID) gilt auch hier: Platzhalter bekommt keine Eidechse.
- `boss.ts` = bestehender **Geschenke-Boss** (TikTok, Schaden durch Gifts). **Wird nicht angefasst**; der Crew-Boss ist ein eigener Ablauf innerhalb des Crew-Moduls (Namen nicht verwechseln: `CrewBoss`).
- Chat senden auf Twitch: `twitch-chat.ts` (Helix `chat/messages`) über `studio.sendChat()`.
- Overlay-Layouts (auf dem Stream-PC): `layout-twitch-szenen` (Start/Pause/Ende, 1920×1080) und `layout-twitch-hoch` (1080×1920) – beide als Browserquelle in OBS eingebunden.

## Ansätze (besprochen)

1. **Eigenes Modul in botexe-studio** – *gewählt*. Neuer Service + Widget neben den Spielen; nutzt Chat-Anbindung, Speicher-Muster und Overlay-Engine der App. Alex: „kannst die Eidechse ruhig mit in das botexe-studio bauen … ein neues Spiel in Anführungsstrichen“.
2. Im Cockpit (`obsclaude/cockpit`, Node + Browserquelle) – schneller iterierbar, aber doppelte Chat-Anbindung, nur Twitch. Verworfen.
3. Gemischt (Figuren im Cockpit, Spiele in der App) – zwei Systeme müssten sich abstimmen, genau die Fehlerklasse „Push ohne Pull“/„doppeltes Wissen“ aus `docs/fehlerklassen.md`. Verworfen.

## Gestaltung (vom Prototyp abgenommen)

Referenz-Prototyp (Wegwerf-Code, nur Optik/Ablauf): `crew-eidechsen-prototyp.html` und `platz.png` aus der Brainstorming-Sitzung; Kopie liegt in `docs/superpowers/specs/2026-11-22-crew-eidechsen-assets/`.

**Figur** – SVG, aus Teilen aufgebaut, damit Teile animierbar sind:
- Großer runder Kopf (~55 % der Höhe), große Glanzaugen (Iris-Verlauf, 2 Lichtpunkte), Bäckchen, kleines Lächeln, Nasenlöcher, runde Rückenzacken, Bauch heller, ein paar Punkte auf dem Rücken, Ringelschwanz, 2 Füße mit je 3 Zehenballen, weicher Bodenschatten.
- Farbe = 4-Ton-Palette (hell, mittel, dunkel/Kontur, Bauch). Start-Paletten: grün, blau, gold, rosa, lila; weitere werden freigeschaltet.
- Animierbare Gruppen: `schwanz` (wedeln), `augen` (blinzeln), `xaugen` (K.o.), Füße vorn/hinten (Schritt), `zunge` (Zungenschnapper-Angriff), ganze Hülle (hopsen, atmen, Treffer, Ausfall, Wirbel, Jubel, Häutung).
- Hüte/Zubehör als SVG-Ebene: keiner, Kopftuch, Dreispitz, Krone, Augenklappe (+ später mehr).
- Namensschild (Pille, Name + Level in Gold) unter einer dünnen XP-Leiste, die nur bei XP-Gewinn kurz sichtbar wird.

**Bewegung**: läuft zu zufälligen Zielen innerhalb des Decks (Tempo leicht zufällig), dreht sich in Laufrichtung, atmet im Stand. Bei `@name` dreht sie sich zur angesprochenen Eidechse.

**Sprechblasen**
- Erst Tipp-Pünktchen (~0,4 s), dann Text; Aufpoppen mit Überschwingen; Blasenschwanz zeigt auf den Kopf; Blase kippt nach links, wenn die Figur nah am rechten Rand steht (darf nie abgeschnitten werden).
- Neue Nachricht schiebt ältere nach oben (verkleinert, halbtransparent), ältere verschwinden schnell. Standzeit ≈ 1,8 s + 70 ms × Zeichen, max. ~8 s.
- Varianten: GROSSBUCHSTABEN → gelbe „Schrei“-Blase mit Zittern; Frage (`?` am Ende) → gestrichelter Rand; **nur Emotes** → keine Blase, Emojis hüpfen einzeln aus dem Kopf, Figur springt. `@name` farbig hervorgehoben. Text auf ~120 Zeichen kürzen (…). Twitch-Emotes (Bilder) werden wie im Chat-Widget als Bild dargestellt, falls die App sie schon auflöst; sonst Text.
- Befehle (`!…`) erscheinen nicht als Blase, außer `!kampf @x` (als Ansage).

**Kampf-Effekte**: Banner „A Lvl x ⚔️ B Lvl y“ (+ Underdog-Hinweis), beide laufen aufeinander zu, HP-Leisten mit weißem „Nachlauf“-Balken, Ausfallschritt, Sternfunke, Comic-Wort (ZACK!/BAM!/WUMM!), Schadenszahl (Krit größer, gelb, Bildwackeln), Treffer-Aufblitzen, Perk-Schild (farbige Pille mit Name), Ausweichen (halbtransparent zur Seite), Heilung (grüne +Zahl), K.o. (umkippen, X-Augen, kreisende Sterne), Sieger jubelt, „+XP“, Level-Aufstieg = **Häutung** (Lichtblitz, Ring, Hautsplitter fliegen weg, Banner „LEVEL n – Häutung! ✨ Neuer Perk frei: !perk“). Verlierer steht nach ein paar Sekunden wieder auf.

## Platz in den Overlays

Gemessen an den echten OBS-Szenen (Stream-PC, 22.11.):

**Quer (`layout-twitch-szenen`, 1920×1080)** – Pause: Spielbild 886–1826 × 118–658, Cam 1340–1820 × 688–958, Chat-Box 900–1300 × 668–968, Rangliste 120–480 × 822–960.
- **Deck** = x 40–1300, Boden bei y ≈ 1060, Figurgröße 150 px; Platz für ~8 Figuren. Bei mehr Figuren gemeinsam verkleinern bis min. 100 px; darüber hinaus: zuletzt aktive bleiben an Deck, die übrigen gehen „unter Deck“ (ausgeblendet), bis sie wieder schreiben.
- **Chat-Box** wird aus `layout-twitch-szenen` entfernt (Sprechblasen ersetzen sie; gilt damit für Start/Pause/Ende).
- **Rangliste** rückt hoch auf ca. 120,640.
- Der Satz „Lust auf mehr? Folgen nicht vergessen.“ im Szenen-Hintergrund (`obsclaude/szenen/szene.html`) muss nach oben bzw. darf vom Deck überlaufen werden → beim Einbau anpassen.
- Boss: steht rechts im Deck (vor der Cam-Grenze), Boss-Leiste oben über dem Spielbild (y ≈ 20–80).

**Hochformat (`layout-twitch-hoch`, 1080×1920)** – Pause: Spielbild/Rahmen ~400–962, Chat ab ~1378.
- **Deck** = x 20–1060, Boden bei y ≈ 1370, Figurgröße 170 px, ~5–6 Figuren; Chat bleibt.
- Boss-Leiste oben im freien Bereich unter dem Pause-Titel.

Das Widget hat einen Einstellwert für Deck-Rechteck und Figurgröße je Layout (keine festen Zahlen im Code).

## Chat-Befehle

| Befehl | Wirkung |
|---|---|
| `!crew` | Eidechse an Deck holen (legt Charakter beim ersten Mal an: zufällige Start-Farbe, kein Hut). Wer im Chat schreibt, kommt auch ohne `!crew` an Deck. |
| `!farbe <name>` | Farbe wechseln (nur freigeschaltete). Ohne Name: Liste. |
| `!hut <name>` | Hut wechseln (nur freigeschaltete). Ohne Name: Liste. |
| `!kampf @name` | Duell anfragen. |
| `!ja` / `!nein` | Duell annehmen/ablehnen (30 s Zeit). |
| `!perk` / `!perk 1-3` | Offene Perk-Wahl anzeigen / wählen. |
| `!stats` | Kurze Chat-Antwort: Level, XP bis zum nächsten, Siege, Perks. |
| `!boss` | Nur Alex/Mods: Boss-Kampf starten (auch per Knopf in der App/Deck). |

Befehlsnamen sind in den Einstellungen änderbar wie bei den anderen Chat-Spielen.

## Fortschritt (XP, Level, Perks, Freischaltungen)

- **XP-Quellen**: Chat-Nachricht +2 (max. 1× pro 60 s je Person zählt), dabei sein (Zuschauer, der in den letzten 10 Min geschrieben hat) +1 pro 5 Min, Duell gewonnen +40 / verloren +15, Boss besiegt +60 (alle Teilnehmer) / nicht besiegt +20, Sieg in einem anderen Chat-Spiel (4 Gewinnt usw.) +25.
- **XP sammeln sich den ganzen Stream**, auch während Fortnite (nur die Figuren sind dann unsichtbar).
- **Level-Kurve**: XP für Level n→n+1 = `50 × n^1.4` (gerundet). Startlevel 1.
- **Titel** (im Namensschild-Tooltip/`!stats`): Leichtmatrose (1), Matrose (5), Bootsmann (10), Steuermann (20), Käpt'n (30).
- **Perks**: bei Level 5, 10, 15, 20, 25 je eine Wahl aus 3 zufällig angebotenen (aus dem Pool, ohne schon gewählte). Bis zur Wahl bleibt das Angebot offen.
  - 🦎 Chamäleon-Tarnung – 15 % Ausweichen
  - 🌀 Schwanzpeitsche – 15 % Doppeltreffer
  - 👅 Zungenschnapper – 25 % Chance, 50 % des Schadens als Leben zurück
  - ☀️ Sonnenbad – einmal pro Kampf +25 % Leben, wenn unter 30 %
  - 🛡️ Panzerschuppen – −15 % erlittener Schaden
  - (Pool erweiterbar; Werte zentral in einer Tabelle)
  - *Hinweis Wortwahl:* „Chance“ steht nur intern im Code, nie im sichtbaren Text (dort „manchmal“).
- **Freischaltungen** nach Level: Kopftuch (3), Augenklappe (7), Dreispitz (12), Krone (25); Farben gold (10), lila (15), weitere später. Bossbezwinger-Abzeichen nach erstem Boss-Sieg.

## Duell-Logik

- Ablauf: `!kampf @B` → Banner + Chat-Antwort „@B, Rocco fordert dich heraus! !ja oder !nein (30 s)“ → bei `!ja` Kampf. Nur wenn beide an Deck sind (sonst werden sie geholt).
- Abklingzeit: 2 Min pro Person nach einem Kampf; nur **ein** Kampf gleichzeitig, weitere Anfragen warten in einer kurzen Schlange (max. 3).
- Werte: Leben = 60 + 5 × Level; Grundschaden 10–16 (zufällig); Krit 10 % ×2.
- **Underdog-Bonus**: der Niedrigere macht +6 % Schaden pro Level Unterschied, max. +30 %.
- Runden abwechselnd, bis einer bei 0 ist; Kampf dauert sichtbar ~8–15 s. Der Ausgang wird **vorab im Main-Prozess komplett berechnet** (Liste von Ereignissen: Treffer, Krit, Perk, Ausweichen, Heilung, K.o.), das Widget spielt sie nur ab → Overlay-Neuladen ändert nichts am Ergebnis, Tests sind deterministisch (Zufall über injizierbaren RNG).

## Boss-Kampf

- Start: Alex/Mods per `!boss`, App-Knopf oder Deck-Taste (gleicher Aufruf). Nur wenn keine Duell läuft; laufendes Duell wird zu Ende gespielt.
- **Käpt'n ExE** stapft rein: eigene, große (≈2,4×) Eidechse mit Kapitänsmantel, Dreispitz, bösen Augenbrauen – fies, aber niedlich. Boss-Leiste oben mit Countdown (90 s).
- Anmeldung: jeder, der während des Kampfs schreibt, macht mit (kein extra Befehl nötig).
- **Jede Chat-Nachricht = ein Angriff** (max. 1 pro 3 s pro Person); Schaden wie im Duell inkl. Perks/Krit; Underdog entfällt.
- **Boss-Leben** = 250 + 120 × Teilnehmer (wächst, wenn neue dazukommen; Anzeige in %).
- Boss-Angriffe alle ~6 s, abwechselnd: **Kanonensalve** (3 zufällige Eidechsen, je 25 % ihres Lebens), **Flutwelle** (alle −10 %, werden zurückgeschoben), **Schwanzfeger** (vordere Reihe). K.o. = 10 s Pause, dann wieder auf.
- Ende: Boss bei 0 → Explosion/Konfetti, alle Teilnehmer +60 XP, Abzeichen „Bossbezwinger“, Ehrenplatz-Banner für den meisten Schaden. Zeit um → Boss lacht („Hahaha, ihr Landratten!“), +20 XP für alle.
- Chat-Antwort am Ende (eine Nachricht, Zusammenfassung).

## Rückmeldungen und Spam-Schutz

- Bot-Antworten im Chat sparsam: nur bei Duell-Anfrage, Ablehnung mit Grund (Abklingzeit, Gegner nicht da, Hut nicht freigeschaltet), Level-Aufstieg mit Perk-Wahl, Boss-Ende. Höchstens 1 Bot-Nachricht pro 5 s, gleiche Ablehnung pro Person max. 1× pro Minute.
- Jede Ablehnung/jeder Fehler landet zusätzlich als Log-Zeile (bestehender Logger), damit „hat nichts gemacht“ nachvollziehbar ist.
- Alex (`dotexe_97`) bekommt keine normale Eidechse (er ist der Boss).

## Sichtbarkeit

- Das Widget liegt nur in den Layouts `layout-twitch-szenen` und `layout-twitch-hoch`. Im Hochformat ist das Layout auch während Fortnite aktiv → das Widget blendet sich aus, solange OBS nicht in Start/Pause/Ende ist (Szene über den vorhandenen OBS-Status der App oder per Einstellung „nur in Szenen: …“). *Builder klärt, welcher Weg im Code vorhanden ist.*
- Figuren, die 15 Min nichts geschrieben haben, verlassen das Deck (winken, laufen raus).

## Speicher

- Eigene Datei `crew.json` im App-Datenordner, Muster wie `points-store.ts` (schemaVersion, atomares Schreiben, schreibt gebündelt höchstens alle paar Sekunden).
- Pro Nutzer: `id`, `nickname` (zuletzt gesehen), `farbe`, `hut`, `freigeschaltet[]`, `xp`, `level`, `perks[]`, `perkAngebot?`, `siege`, `niederlagen`, `bossSiege`, `abzeichen[]`, `zuletztGesehen`.
- Reset/Bearbeiten einzelner Zuschauer in der App (wie Punkte-Liste) – einfache Liste reicht für den Anfang.

## Einstellungen (App)

Eigene Karte „Crew-Eidechsen“ neben den Spielen: an/aus, Befehlsnamen, Deck-Rechteck + Figurgröße je Layout, Boss-Dauer, Abklingzeiten, Knopf „Boss starten“, Knopf „Test-Crew“ (5 Fake-Eidechsen mit Beispiel-Chat zum Ausprobieren ohne Stream).

## Testen und Ausliefern

- Logik (Fortschritt, Duell, Boss, Befehle, Spam-Grenzen, Speicher) als reine Module mit Unit-Tests wie die anderen Spiele (`node:test`), RNG injizierbar.
- Widget: Smoke-Test im bestehenden Widget-Test-Muster (fake-dom) + Screenshot-Kontrolle über `run-smoke.sh`.
- Vor Commit: lint + typecheck + test (Exit-Code prüfen), CI-Lauf prüfen (siehe Release-Checkliste im Repo/Memory).
- Auslieferung: **CI-Artefakt von `feature/twitch`** → auf Stream-PC nach `botexe-test\` (wie bisher, `umschalten.ps1`). Kein Release, kein Push auf main.
- Abnahme mit Alex: Test-Crew in der Pause-Szene quer + hoch ansehen, dann echter Stream.

## Entscheidungen nach Builder-Check (Claude, von Alex gegenzulesen)

- **Außerhalb von Start/Pause/Ende** (also während Fortnite): XP läuft weiter; `!kampf`, `!ja`, `!boss` werden **nicht** ausgeführt, sondern höchstens 1× pro Minute je Person mit „⚓ Kämpfe gibt's in der Pause!“ beantwortet; Sprechblasen entfallen. → Der **Main-Prozess muss die aktuelle OBS-Szene kennen**: `obs-service.ts` bekommt ein Abo auf `CurrentProgramSceneChanged` (obs-websocket), die Szenennamen für „Crew aktiv“ sind einstellbar (Vorgabe: `⏳ Start`/„Gleich geht's los“, `☕ Pause`, `👋 Ende`). Damit ist die frühere offene Frage „Einstellung oder OBS-Dienst“ entschieden: OBS-Dienst.
- **Änderungen außerhalb des Repos** (Chat-Box aus `layout-twitch-szenen` entfernen, Rangliste hochrücken, Satz in `obsclaude/szenen/szene.html` versetzen, Widget in beide Layouts einfügen) macht Claude **direkt auf dem Stream-PC**, jeweils mit Sicherungskopie vorher (`…\backups\<layout>.vor-crew.json`, `szene.html.vor-crew`). Die App liefert dafür keine Migration.
- **Nur Twitch (Alex, 22.11.)**: Alex ist später wieder parallel auf TikTok und Twitch live, die Eidechsen sollen aber erst mal **nur für Twitch-Zuschauer** sein. Das Crew-Modul filtert daher ausdrücklich auf Twitch-Ereignisse. `StudioEvent` trägt dafür schon `plattform?: 'twitch' | …` (gesetzt vom Twitch-Adapter, in `studio.ts` bereits so genutzt) → Filter `e.plattform === 'twitch'`; Alex selbst ist an `user.isBroadcaster` erkennbar. TikTok-Chat erzeugt keine Figur, keine XP und keinen Eintrag in `crew.json`. Die Daten bleiben trotzdem plattformneutral aufgebaut (späteres Freischalten für TikTok = Filter lockern).
- **Alex' eigene Nachrichten** erzeugen außerhalb des Boss-Kampfs keine Blase (Bot-Antworten laufen über dasselbe Konto und wären nicht unterscheidbar). Im Boss-Kampf spricht der Boss nur feste, eigene Sprüche.

## Offen für den Builder

- (erledigt, siehe oben) OBS-Szene.
- Ob Twitch-Emotes schon als Bild-URLs im `StudioEvent` stecken (dann in Blasen nutzen).
- Genaue Balance-Werte dürfen nach dem ersten Test angepasst werden (zentral in einer Tabelle).
