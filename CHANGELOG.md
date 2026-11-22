# Changelog

Alle nennenswerten Änderungen. Format orientiert an [Keep a Changelog](https://keepachangelog.com/de/),
Versionierung nach [SemVer](https://semver.org/lang/de/).

## Unveröffentlicht

### Neu: Twitch

Die App spricht jetzt auch mit **Twitch** — getrennt von TikTok, jeder Kanal mit
eigenem Overlay und eigenem Chat:

- **Twitch verbinden** (Einstellungen → Twitch): eigene Client-ID eintragen,
  „Mit Twitch verbinden", Code im Browser bestätigen. Danach verbindet die App
  beim Start von allein. Follows, Chat (mit Emotes), Subs, Bits und Raids
  kommen als ganz normale Ereignisse an — deine Regeln greifen auch für Twitch.
- **7TV-, BTTV- und FFZ-Emotes** erscheinen im Overlay-Chat als Bild (globale
  Sets und die deines Kanals, alle 30 Minuten aktualisiert). Bisher stand dort
  nur das Wort, z. B. „catJAM".
- **GIFs aus dem Twitch-Chat** stehen in der Chat-Box in eigener Zeile und gut
  sichtbar, statt auf Emote-Größe geschrumpft.
- Jeder eingehende Twitch-Follow wird im Log vermerkt („Follow erhalten: …").
- **Streamer-Aktionen für Twitch** über die lokale Steuer-Schnittstelle (z. B.
  per Stream Deck): Clip erstellen, Marker setzen, Werbung starten, Shoutout
  (ohne Namen an den letzten Raider) und Chat-Modi umschalten (Emote-Only,
  Langsam, Nur Follower). Dafür braucht die App mehr Twitch-Rechte — wer schon
  verbunden war, muss sich **einmal neu mit Twitch verbinden**.
- **Chat-Box: neuer Stil „Piraten“** — Nachrichten als lila Glaskarten mit Goldkante,
  Namen in eigener Farbe je Zuschauer, Abzeichen für Streamer (Krone), Mods (Säbel)
  und Subs (Stern), Twitch-Emotes in der Zeile. Alle Chat-Stile zeigen Emoji wie 🏴‍☠️
  jetzt vollständig an.
- **Plattform je Overlay**: Im Overlay-Editor steht neben dem Profilnamen jetzt
  „Alle Plattformen / Nur TikTok / Nur Twitch". Ein Overlay „Nur TikTok" zeigt
  keine Twitch-Nachrichten und keine Twitch-Alarme, und umgekehrt. Bestehende
  Overlays stehen auf „Alle" und verhalten sich genau wie vorher.
- **Twitch-Overlay (Querformat) anlegen**: ein Knopf, und es steht ein fertiges
  1920×1080-Overlay nur für Twitch da — Chat rechts, Piraten-Banner oben links,
  in der Mitte der Herz-Alarm mit Piraten-Orakel bei jedem Follow und den
  Piraten-Animationen für Sub, Bits und Raid. Die Bildmitte bleibt fürs Spiel
  frei. (Ein eigener Sub-Alert ist nicht mehr dabei — er hätte jeden Sub ein
  zweites Mal gefeiert.)
- **Piraten-Animationen für Sub, Bits und Raid** im Herz-Alarm (Modus
  „Ereignisse", drei neue Häkchen, standardmäßig aus): **Sub** — ein goldenes
  Anker-Medaillon mit Steuerrad schlägt ein, „NEUE CREW!", bei Resubs
  „14 MONATE AN BORD!", bei verschenkten Abos „25 × CREW VERSCHENKT!" mit
  Münzschwall. **Bits** — Münzen regnen auf einen Schatzhaufen, ein goldener
  Zähler läuft bis „1.500 BITS" hoch, die Jubel-Nachricht steht darunter (ohne
  Cheermotes, gekürzt); ab 100 Bits mehr Münzen, ab 1.000 funkeln Edelsteine.
  **Raid** — ein Piratenschiff segelt im Mondlicht herein, feuert drei Kanonen,
  „ENTERN!" und „42 PIRATEN VON …". Größe einstellbar (40–100 %, Standard 75 %),
  läuft auch im Querformat randlos. Ein TikTok-Sub (Superfan-Abo) löst die
  Twitch-Sub-Animation nie aus.
- **Chat-Box**: neuer Schalter „Plattform-Zeichen vor dem Namen" (Standard aus)
  zeigt ein kleines TikTok- oder Twitch-Zeichen vor jedem Namen — für Overlays,
  die beide Chats gemischt zeigen.
- **Chat-Box: Emojis als Bilder** — OBS unter Windows zeigte die Piratenflagge
  🏴‍☠️ trotz Emoji-Schrift nur als einzelnes Kreuz (die Flagge ist aus drei
  Zeichen zusammengesetzt, und die Browserquelle setzt sie nicht zusammen).
  Jetzt kommen Emojis in Text und Namen als scharfe Twemoji-Bildchen; lädt
  eins nicht, steht wieder das Zeichen da. Neue Einstellung „Emojis als Bilder"
  (Automatisch / An / Aus): „Automatisch" schaltet sie beim Piraten- und
  Schatzkisten-Stil ein — bestehende Chat-Boxen in den alten Stilen sehen
  genau aus wie vorher.
- **Chat-Box: neuer Stil „Schatzkiste (Fortnite-Insel)“** — der ganze Chat ist
  eine Schatzkiste im Fortnite-Look: gemaserte Holzkiste mit Messingbändern,
  Eckkappen und Nieten, gewölbter Deckel einen Spalt offen (Goldlicht und
  Münzen quellen heraus), Schloss und glänzende Plakette mit gravierter
  Schrift „CHAT AN DECK“ (Text frei wählbar: „Titel auf der Kiste“). Die
  Nachrichten liegen als Piraten-Karten in einer Samtmulde, unten eine Insel
  mit Dünen, Palmen, Krebs und Brandung. Die Kiste lebt: Licht pulsiert aus
  dem Spalt, Goldstaub steigt auf, Glanz wischt über Messing und Plakette,
  Palmen wiegen sich, Wellen und Lichtnetz laufen. Bei jeder neuen Nachricht
  hüpft der Deckel, Licht blitzt und Münzen springen heraus. Alles gezeichnet,
  keine Bilddateien; skaliert mit der Box und dem Textgrößen-Regler.
  „Bewegung reduzieren“ (System) und der Sparmodus stellen alles still.
- **Piraten-Chat-Befehle (Vorlagen)** — im Reiter „Befehle“ holt der Knopf
  „Piraten-Vorlagen“ fertige Befehle dazu: `!kiste` (in welcher Orakel-Kiste
  liegt mein Token?), `!song`/`!musik` (Spotify), `!uptime`, `!discord`,
  `!tiktok`, `!insta`, `!socials`, `!lurk`, `!ziel` („23 von 50“ zum
  Affiliate), `!top`, `!befehle`, `!hug @name` und `!sr <Song>` (Song-Wunsch in
  die Spotify-Warteschlange). Antwort im Chat, aus dem der Befehl kam; neue
  Pause je Zuschauer gegen Spam. Neue Platzhalter `{song}` `{uptime}` `{kiste}`
  `{follower}` `{ziel}` `{top}` `{ziel_user}` `{discord}` `{tiktok}` `{insta}`
  `{befehle}`. Damit `!kiste` funktioniert, würfelt bei **Twitch-Follows** jetzt
  die App die Orakel-Kiste (einmal je Zuschauer und Stream, alle Overlays
  zeigen dieselbe Zahl; Chance/Glück unter Einstellungen → „Piraten-Orakel &
  Befehls-Links“ — die Felder „Chance“/„Glückspilz“ im Herz-Alarm gelten dann
  nur noch für TikTok, beide Stellen sagen das jetzt dazu). TikTok-Follows
  würfelt der Herz-Alarm wie bisher selbst. Ein neuer Twitch-Stream wird an
  seiner Stream-ID erkannt — auch wenn das „Stream beendet“ davor nie ankam
  (Leitung tot, PC im Ruhezustand): Kisten werden neu gewürfelt, `{uptime}`
  zählt ab Twitchs Startzeit. `!sr` überspringt Explicit-Songs (Schalter
  „Keine Explicit-Songs“ am Befehl, Standard an) und sagt im Chat Bescheid,
  wenn es nur Explicit-Treffer gab. Bot-Antworten nach Twitch beginnen nie
  mit `/` oder `.`, sind einzeilig und höchstens 500 Zeichen lang;
  Platzhalter werden genau einmal aufgelöst (ein Zuschauer, der `{text}`
  schreibt, vervielfacht nichts).
- **Bestenliste „Twitch-Supporter“** — das Widget „Top Gifter“ hat eine neue
  Quelle: wer auf Twitch am meisten unterstützt. 1 Bit = 1 Punkt, jeder Sub
  (auch Resub) = 500 Punkte, verschenkte Subs zählen beim Schenkenden
  (Anzahl × 500); anonyme Cheers und Geschenke zählen nicht. Die Zeile zeigt,
  was jemand gegeben hat („1.500 Bits“, „3 Subs“, „2 Subs + 300 Bits“). Die
  Liste übersteht wie die übrige Statistik einen Neustart der App; TikTok-
  Zahlen und die Stream-Historie bleiben davon unberührt.
- **Bestenliste: neuer Stil „Schatz“ (Piraten-Podest)** — kompakt: Samtpanel im
  Holzrahmen mit Messingnieten, oben ein Holzbalken mit gravierter Goldplakette
  „TOP PIRATEN“. Darunter das Podest: Platz 1 groß in der Mitte mit Krone und
  Goldrand, links Platz 2 (Silber), rechts Platz 3 (Bronze) — Profilbild im
  Medaillon, Name darunter, Wert als Pille. Platz 4 und 5 erscheinen als kleine
  Chips, wenn die Box hoch genug ist. Glanz wischt über die Medaillons, die
  Krone blitzt, wer aufsteigt, ploppt mit Lichtausbruch auf. Leer steht dort
  „Noch keine Schätze – sei der Erste!“. Mit „Rahmen ausblenden“ bleibt nur
  das Podest. Neu in der Palette: **„Top Piraten (Twitch)“** — fertig
  eingestellt (Twitch-Supporter, Stil Schatz, 420×190).
- **Neues Widget „Piraten-Infoleiste (Letzter …)“** (Stats & Zähler) — die
  Leiste unten im Bild wie bei großen Twitch-Streamern, als Reihe einzelner
  Piraten-Schilder: Letzter Follower, letztes Abo (auch verschenkte: „Planke ·
  5 verschenkt“), letzter Cheer („· 500 Bits“), letzter Raid („· 42 Piraten“),
  auf Wunsch das letzte TikTok-Geschenk („· 1.000 Coins“). Jedes Schild ist ein
  gemasertes Holzbrett mit Messingrahmen und Nieten, hängt an zwei Tauen und
  trägt links ein Goldmedaillon mit Anker, Stern, Münzen, Schiff oder Geschenk.
  Bei einem neuen Eintrag schwingt das Schild wie im Wind, Goldblitz, Münzen
  springen, der Name gleitet herein und ein rotes „NEU“-Band hängt 4 Sekunden
  an der Ecke. In Ruhe läuft ein Glanz Schild für Schild durch, die Medaillons
  wippen, die Taue pendeln. Leere Schilder zeigen „Noch keiner – sei der
  Erste!“. Nach einem Neuladen der Browserquelle stehen die letzten Namen sofort
  wieder da (ohne Feier). Einstellbar: welche Schilder in welcher Reihenfolge,
  Plattform (Alle / Nur Twitch / Nur TikTok), Reihe oder Stapel, Einschweben
  beim Laden. Standardgröße 1600×84; „Bewegung reduzieren“ und Sparmodus
  stellen alles still.
- **Goal-Bar: Stil „Schatzkarte“ und Metrik „Twitch-Follower“** — neu in der
  Palette als **„Affiliate-Schatzkarte (Twitch)“** (640×110, auch schön in
  900×120): ein Pergament-Streifen mit Seekarte im Holzrahmen mit
  Messingkappen, groß der Stand „23 / 50 Follower“ unter „Auf dem Weg zum
  Affiliate“. Ein kleines Piratenschiff segelt mit dem Fortschritt die
  gepunktete Route entlang (der gefahrene Weg wird rot), am Ende steht die
  Truhe auf dem roten X. Jeder neue Twitch-Follower: das Schiff macht einen
  Satz, Gischt und Gold spritzen, die Zahl hüpft. Ziel erreicht: die Truhe
  springt auf, Münzen und Konfetti fliegen, „ZIEL ERREICHT!“ schlägt als Band
  ein; danach bleibt sie offen und leuchtet. Der Stand ist der echte
  Follower-Stand des Kanals und steht nach einem Neuladen der Browserquelle
  sofort wieder da (ohne Feier). Ziel, Titel und Einheit sind frei; der Stil
  geht auch mit Coins, Likes oder dem TikTok-LIVE-Ziel. Bestehende Goal-Bars
  bleiben unverändert.
- **Neues Widget „Piraten-Zähler (Fortnite)“** (Stats & Zähler, 360×110) —
  Victory Royales und Kills als zwei Holztafeln mit Messingrahmen, gravierter
  Goldplakette, Krone bzw. gekreuzten Säbeln im Goldmedaillon und einer
  Klappziffer, die bei jeder Änderung umschlägt. Ein Victory Royale: die Krone
  springt und strahlt, Münzen und Konfetti fliegen, „VICTORY ROYALE!“ schlägt
  als Band ein. Steuern per Stream Deck über die lokale Schnittstelle
  (`POST /api/zaehler?zaehler=kills|vr&aktion=plus|minus|reset|setzen`, siehe
  `docs/api.md`) oder ohne API: Panel-Knopf/Regel „Counter ±“ zählt Kills,
  „Overlay-Alert“ einen Victory Royale (z.B. Chat-Befehl „!vr“ für Mods). Der
  Stand übersteht ein Neuladen der Browserquelle und startet bei einem neuen
  Stream wieder bei 0 (abschaltbar).
- **Neues Widget „Neuer Pirat an Bord! (Erst-Chatter)“** (Alerts, 520×130) —
  schreibt jemand zum allerersten Mal in den Chat, schwingt ein Holzschild an
  zwei Tauen herein: Goldplakette „NEUER PIRAT AN BORD!“ (Text frei wählbar),
  Profilbild im Goldring mit Dreispitz (ohne Bild der Anfangsbuchstabe), groß
  der Name; eine Möwe segelt vorbei, Münzen springen, Goldfunken glitzern.
  Nach 5 Sekunden (einstellbar) wird es wieder hochgezogen, mehrere Neue
  kommen nacheinander, dieselbe Person nie doppelt. Standard: nur Twitch;
  Bots aus einer Liste (StreamElements, Nightbot, Moobot), der anonyme
  Twitch-Stellvertreter, der Streamer selbst und Wiederholungen nach dem
  Neuladen bekommen kein Schild.

Einrichten in drei Zeilen: Client-ID auf dev.twitch.tv/console holen (Kategorie
Application Integration, Client-Typ Öffentlich) → in der App verbinden →
„Twitch-Overlay (Querformat) anlegen" und den Link in OBS als Browserquelle
einfügen. Die ausführliche Anleitung steht in `docs/twitch.md`.

### Neu: Crew-Eidechsen (Twitch-Mitmach-Spiel)

Jeder, der in deinem Twitch-Chat schreibt, bekommt eine kleine Eidechse mit Hut
auf dem Schiffsdeck — das neue Widget „Crew-Eidechsen“. Wer schreibt, dessen
Figur zeigt eine Sprechblase mit dem Text. Bei sehr vielen Zuschauern werden die
Figuren kleiner, der Rest bleibt „unter Deck“. Der Streamer selbst, bekannte
Chat-Bots (Nightbot, StreamElements, Moobot u. a.) und Test-Ereignisse bekommen
keine Figur.

- **Chat-Befehle** (Namen lassen sich in der App umbenennen, Groß/klein egal):
  `!crew` (eigene Figur), `!farbe`, `!hut`, `!perk`, `!stats`, `!kampf @name`
  (Duell, der andere bestätigt mit `!ja` oder lehnt mit `!nein` ab — ohne Antwort
  verfällt die Forderung nach 30 Sekunden) und `!boss` (gemeinsamer Bosskampf).
- **Neue Karte „Crew-Eidechsen“** in der App: Befehle, Einstellungen und Stand.
- Der Spielstand bleibt über App-Neustarts erhalten; eine beschädigte Datei wird
  beiseitegelegt, statt alles zu verlieren. Ein später geladenes Overlay oder eine
  neu gestartete OBS-Browserquelle zeigt sofort den aktuellen Stand samt laufendem Boss.
- **Vorerst nur Twitch.** TikTok-Zuschauer bekommen keine Figur. Der bestehende
  Geschenke-Boss und alle bisherigen Overlays bleiben unverändert.

### Neu: Piraten-Orakel und Piraten-Banner (Follow-Gag)

Für den Gag „Follow = Kisten bis zum Token" (Fortnite-Piraten-Token, Chance
etwa 1 : 137.500 pro Kiste):

- **Piraten-Banner** (neues Widget, Deko): goldene Plakette mit
  „FOLLOW = KISTEN BIS ZUM TOKEN", drehendem Token, Glanz-Sweep und optionaler
  wippender Kiste. Bei jedem Follow blitzt das Banner auf und das Token wirbelt.
  Überschrift, Unterzeile und Chance sind einstellbar. Token- und Kistenbild
  lädt man selbst hoch; ohne Bild erscheint eine eigene Goldmünze. Im
  Hochkant-Format stellt sich das Banner automatisch untereinander.
- **Piraten-Orakel** im Herz-Alarm (Modus „Ereignisse", neues Häkchen
  „Neuer Follower", standardmäßig aus): Kiste fällt, glüht auf, platzt, das
  Token steigt heraus, und die Kistennummer läuft über Walzen ein. Die Nummer
  wird mit der echten Chance gewürfelt (geometrisch verteilt, im Schnitt so hoch
  wie die Chance), je Zuschauer einmal pro Stream, und steht schon beim
  Eintreffen fest — auch wenn der Alarm in der Warteschlange wartet. Niedrige
  Nummern feiern einen „Glückspilz" mit Münzregen. Einstellbar: Token- und
  Kistenbild (Upload), Chance, Glückspilz-Grenze und Größe (40–100 %,
  Standard 75 %).

### Neu: Herz-Alarm im Modus „Ereignisse" — ein Screen für alle großen Momente

Im Live vom 08.11. wurde jemand Superfan — und **nichts passierte**. Die Ursache
lag tiefer als eine fehlende Regel: Was die App bisher „Superfan" nannte, war
eulerstreams Kurzname `superFan`, und der heißt in Wahrheit **„ein Superfan
betritt das Live"**. Die drei Meldungen vom 08.11. waren also sehr
wahrscheinlich Eintritte. Der echte Super Fan ist TikToks **bezahltes
LIVE-Abo** — und das kam sehr wahrscheinlich als Banner an, den die App bis
jetzt ungelesen weggeworfen hat — das erste Live mit diesem Update zeigt es
sicher. Genauso verloren gingen Teamherz-Level-Ups und Geschenke-Stufen.
Schatztruhen kamen zwar an, hatten aber keinen Alarm — jetzt bekommen sie ihre
eigene Animation.

Der Herz-Alarm hat dafür einen zweiten Modus „Ereignisse" (bestehende Overlays
bleiben unverändert auf „Klassisch"):

- **Teamherz**, **Teamherz-Level-Up**, **Geschenke-Stufe-Level-Up**,
  **Superfan-Abo** (neu: „NEUER SUPERFAN – Willkommen im Superfan-Club",
  verlängert: „SUPERFAN VERLÄNGERT"), **Superfan betritt das Live**,
  **Schatztruhe** (mit Coins und Profilbild des Absenders, auch die
  Superfan-Truhe), **VIP betritt das Live** (ab einstellbarer Geschenke-Stufe,
  je Zuschauer einmal pro Stream) und **LIVE-Ziel erreicht**.
- Jede Art hat ihre **eigene Animation** mit Name, Profilbild und Zahlen
  (oder ein Herz-Motiv, oder deine eigene Datei) und ihren **eigenen Ton**.
- Ereignisse laufen **nacheinander** statt sich gegenseitig abzubrechen; bis
  zu zehn warten. Was darüber hinaus kommt, wird verworfen und gemeldet.
- „Qualität: Leicht" halbiert die Auflösung für schwache Stream-PCs.

### Neu: Einblender — kurze Werbe-Spots

„Ihr wollt supporten?" → Tippen, Teilen, Folgen: ein kurzer Spot wischt rein
und ist wieder weg. Läuft nach Zeitplan, per Trigger-Regel — oder von allein,
wenn im Live gerade **kaum jemand liked** (Like-Flaute, mit Mindest-Zuschauern
und Pause dazwischen).

### Neu: Ziel-Leiste folgt dem TikTok-LIVE-Ziel

Die Ziel-Leiste hat die Metrik „TikTok-LIVE-Ziel (automatisch)": Sie zeigt
Fortschritt, Ziel und Geschenk des Ziels, das du in TikTok gesetzt hast — und
steht nach einem OBS-Neuladen sofort wieder richtig.

### Neu: Trigger-Ereignisse Level-Up, LIVE-Ziel und VIP

Regeln können jetzt auf **Level-Up** (Teamherz oder Geschenke-Stufe, mit
Mindeststufe), **TikTok-LIVE-Ziel** (auf Wunsch nur in dem Moment, in dem das
Ziel erreicht wird — einmal je Ziel, nicht bei jedem weiteren Beitrag) und
**VIP betritt das Live** reagieren.

### Besser lesbares Log für Banner und Truhen

Banner-Ereignisse und Truhen stehen jetzt in Alltagssprache im Log
(„Teamherz-Level-Up: Mia → Stufe 12", „Schatztruhe von Mia: 500 Coins, 3 Leute
(Art 1, ID …)"). Für Banner- und Truhen-Arten, die die App noch nicht kennt,
steht einmal je Verbindung, **welche Felder** TikTok mitschickt (nur die Namen,
nie die Inhalte) — damit lässt sich nach dem nächsten Live klären, was z. B.
die Geschenktüte ist.

### Bewusst geändertes Verhalten

- **Superfan-Meldungen werden je Zuschauer zusammengefasst**: TikTok schickt
  dasselbe teils doppelt (Kurzname und Banner in derselben Millisekunde).
  „Superfan betritt" zählt innerhalb von 5 Sekunden, ein Superfan-Abo
  innerhalb von 60 Sekunden nur einmal. Wer bisher auf jede einzelne
  `superFan`/`superFanJoin`-Meldung reagiert hat, sieht weniger Auslöser.
- **Teamherz-Level-Up kann in einem Grenzfall doppelt kommen**: Steigt die
  Teamherz-Stufe sichtbar am Abzeichen, meldet die App das Level-Up sofort.
  Schickt TikTok den passenden Banner erst **mehr als 60 Sekunden** später,
  gilt er als neues Ereignis.
- **„Superfan betritt das Live" zählt nicht mehr als Verlängerung**: Bisher
  stand jeder Eintritt eines Superfans in der Auswertung als
  Superfan-Verlängerung, und die Trigger-Bedingung „Nur Verlängerungen
  (Treue)" feuerte bei jedem Eintritt. Jetzt zählen und feuern nur echte Abos
  (neu oder verlängert).

## [0.59.1] - 2026-09-12

### Behoben: Der Herz-Alarm blieb schwarz

Das Teamherz wurde erkannt, das Widget startete auch — aber das Video kam nie
an: Die Anfrage ging **ohne Sicherheitsschlüssel** an den Overlay-Server, und
der wies sie ab. Im Log stand dazu nur „Anfrage mit falschem Schlüssel
abgewiesen (/herz-anim/royal.webm)" samt dem irreführenden Hinweis auf einen
alten OBS-Link — daran lag es nicht.

Damit hat der Herz-Alarm seit seiner Einführung (0.57.0) **nie** funktioniert.
Wer ihn eingerichtet hat, muss nichts ändern: Er läuft ab jetzt einfach.

## [0.59.0] - 2026-09-11

### Feuerwerk und Like-Herzen: neue Optik „Pro", Fontäne, Name + Profilbild

Das Gift-Feuerwerk zeichnete jeden Funken als weiche runde Scheibe — im Stream
sah das eher nach bunten Punkten aus als nach Feuerwerk. Die neue Optik „Pro"
zeichnet stattdessen echte Funkenbahnen.

- **Optik „Pro"** (Gift-Feuerwerk): Funken sind Striche in Flugrichtung mit
  heißem, fast weißem Kopf und ziehen eine **nachglühende Spur** hinter sich.
  Dazu eine Druckwelle im Knall, lange golden herabfallende Trauerweiden-Bögen
  und ein Knistern kurz nach der Explosion.
- **Erzeugte Farben:** Jede Rakete bekommt eine eigene, zufällig erzeugte
  Farbharmonie (benachbarte Töne oder Komplementärfarben) statt einer von fünf
  festen Paletten — kein Burst sieht aus wie der vorige.
- **Boden-Fontäne**: sprüht vom unteren Rand einen Funkenkegel nach oben, der
  wieder herabfällt. Ruhig und ohne Knall; wahlweise statt der Rakete oder
  zusätzlich.
- **Name + Profilbild des Schenkenden** erscheinen im Feuerwerk (einzeln
  abschaltbar). Schickt TikTok kein Bild mit, steht die Initiale auf farbigem
  Grund statt einer leeren Scheibe.
- **Like-Herzen**: der Name des Likers steht jetzt auf Wunsch unter seiner
  Scheibe; dazu Regler für Tempo und Größe.
- **Funken-Dichte** in vier Stufen — auf schwachen Rechnern runterstellen, wenn
  OBS ruckelt.

Alle Neuerungen sind **standardmäßig aus**: Optik bleibt „Klassisch", Profilbild
und Liker-Name bleiben abgeschaltet. Ein eingerichtetes Overlay verändert sich
durch das Update also nicht von selbst — du stellst bewusst um.

## [0.58.0] - 2026-09-11

### Mehrere TikTok-Keys mit automatischem Wechsel

Wer mehrere gratis eulerstream-Keys (aus getrennten Accounts) hinterlegt, dessen
Stream steht nicht mehr still, wenn ein Key sein Tageskontingent erreicht oder
abgelehnt wird — die App wechselt automatisch zum nächsten.

- **Ausweich-Keys** in Einstellungen → TikTok-Verbindung: ein Key je Zeile. Der
  Wechsel greift ab zwei verschiedenen Keys; mit nur einem Key bleibt alles wie
  bisher.
- **Klug beim Wechseln:** Ein abgelehnter Key (4401/4403) löst sofort den
  Wechsel aus; ein mehrdeutiges „Server-Problem" (Code 1011 — kann auch nur
  „Streamer gerade offline" heißen) erst, wenn es am selben Key hängen bleibt.
  So brennt ein „nicht live" nicht sinnlos alle Keys durch. Sind alle Keys
  erschöpft, sagt die App das klar, statt es endlos zu versuchen.
- Hinweis: Das Gratis-Kontingent gilt **pro eulerstream-Account** — mehrere Keys
  helfen nur mit **getrennten** Accounts.

## [0.57.0] - 2026-09-11

### Neues Widget: Herz-Alarm

Große 3D-Herz-Animationen, die formatfüllend und transparent über dem Videobild
laufen — für den Moment, in dem jemand ein Teamherz dalässt.

- **9 Motive**: 3 sind mit der App dabei (Royal Boss, Kiss Flight, Angel
  Crown), 6 weitere (Signature DJ, Cyber Gamer, Solar Hero, Rockstar, Galaxy
  Rider, Golden Jackpot) lädt ein Knopf im Widget einmalig von GitHub nach — die
  „Ultimate Pro Polish"-Fassung mit aufwändigeren Animationen und neuen Sounds.
- **Standard „Alle abwechselnd"** — bei jedem Auslöser das nächste Motiv der
  Reihe nach, nur über die tatsächlich vorhandenen. Oder ein festes wählen.
- **Auslöser** Teamherz (fängt beide Wege ab: Fanclub-Beitritt und
  Teamherz-Geschenk), optional erst ab einer Mindeststufe. Umstellbar auf
  Geschenk, Follower oder Sub.
- **Sound**: Original (steckt im Video), eigener Sound über die App, oder aus.
- **Name + Profilbild** des Gebers werden unten eingeblendet, mit frei
  einstellbarem Text (Platzhalter `{name}`), z. B. „💜 {name} ist Teil des
  Teams".

Technisch: transparente WebM (VP9 + Alpha) — im Overlay echt transparent, kein
schwarzer Kasten. Das Zusatzpaket wird wie die Geschenk-Bilder von einem
GitHub-Release geladen und lokal entpackt (nur github.com-Adressen erlaubt,
strenge Namensprüfung gegen Ausbruch aus dem Ordner).

## [0.56.0] — 2026-08-30

Ein Release mit zwei Schwerpunkten: **Widgets finden** und **der
Geschenkzähler**. Dazu ein Vorlese-Fehler, den man im Live hört, und ein halbes
Dutzend Wächter, damit das alles so bleibt.

### Widget-Katalog — alle Widgets auf einem Schirm

Die schmale Leiste am Rand zeigt immer nur EINE Kategorie. Wer nicht weiß, in
welchem Reiter etwas liegt, findet es nicht — und wer den Namen nicht kennt,
kann auch nicht danach suchen.

Der Knopf **Alle Widgets** öffnet jetzt ein Fenster über der ganzen App: volle
Breite, vier bis fünf echte Vorschauen nebeneinander, Kategorien als
Sprungleiste links (mit Anzahl, wandert beim Scrollen mit), Suche oben. Ein
Klick legt das Widget an und schließt; Escape oder ein Klick daneben bricht ab.

### Die Suche findet jetzt auch, was anders heißt

Eine Zuschauerin suchte „geschenk" und bekam vier von elf Geschenk-Widgets — der
Rest heißt englisch („Gift-Alert", „Gift-Feed", „Coin-Glas"). Die Suche kennt
jetzt sinnverwandte Wörter (geschenk↔gift, uhr↔timer, musik↔spotify,
alarm↔alert, spiel↔game, herz↔like …) und durchsucht zusätzlich den
Kategorienamen. Der wörtliche Treffer steht dabei immer vorn.

Gemessen am echten Katalog: „geschenk" 9 → 21 Treffer, „spiel" 3 → 14,
„alarm" 0 → 6, „musik" und „uhr" von 0 auf die richtigen Widgets. Und trotz
mehr Arbeit ist sie **schneller als vorher** (im Geschenke-Auswähler mit 5726
Einträgen: „rose" 23,2 → 22,0 ms).

### Drei Widgets lagen im falschen Reiter

**Countdown** und **Subathon-Timer** standen unter „Gifts & Ziele" — wer eine Uhr
sucht, sucht sie nicht bei den Geschenken. Jetzt „Stats & Zähler".
**Meilenstein-Konfetti** zeigt keinen Stand an, es feiert einen Moment → „Alerts".
Der **Geschenkzähler** lag als Variante hinter der Goal-Bar und war in der
schmalen Leiste gar nicht zu sehen.

### Geschenkzähler: neun neue Designs, Titel und Zähler abschaltbar

Der Zähler hatte drei Designs, die sich kaum unterschieden. Jetzt sind es zehn,
und jedes steht für eine andere **Form**, nicht nur für andere Farben:

- **Glas** — der schlichte Standard, unverändert.
- **🔋 Aufladung** — die Farbe steigt hinter dem Geschenk hoch, das Geschenk
  selbst wird mit dem Fortschritt satter. Der Stand ist ohne Zahl ablesbar.
- **👾 Arcade** — der Ring zerfällt in Segmente wie eine Boss-Leiste, dazu ein
  eckiges Gehäuse mit Rasterlinien.
- **🎯 Davor** — die Ansage steht groß VOR dem Geschenk.
- **🖼 Vollbild-Karte** — das Geschenk füllt die ganze Karte, die Ansage liegt
  darauf, die Zahl sitzt als Marke oben rechts.
- **🔷 Schräge Karte** — abgeschnittene Ecken, Holo-Band, schräger Namensbalken.
- **💎 Studio** — das Geschenk als Ausstellungsstück mit Tiefe, Standlicht,
  Kontaktschatten und Bodenspiegelung.
- **🔦 Museum** — dunkler Raum, ein Scheinwerferkegel mit wanderndem Staub.
- **📊 Zeile** — quer statt hoch, für die flache Leiste über oder unter dem
  Stream.
- **🔢 Zahl im Fokus** — die Zahl ist das Bild, das Geschenk sitzt als Marke
  darauf.

Der Trick hinter Studio, Museum und den Karten: Aus dem **flachen** Geschenkbild
wird ein Körper, indem dasselbe Bild zwölfmal übereinander liegt — jede Kopie
ein Stück weiter hinten und dunkler. Dazu ein Lichtstreif, der in der FORM des
Geschenks darüberwandert, und ein Kontaktschatten, damit es steht statt zu
schweben. Alles rechnet sich aus der Boxgröße und deiner Akzentfarbe, kein
vorgerendertes Bild — deshalb funktioniert es mit allen 5726 Geschenken aus
TikToks Katalog.

Dazu drei Schalter: **Titel**, **Zählerstand** und **Fortschrittsring** lassen
sich einzeln ausblenden. Sind Titel und Zähler aus, füllt das Geschenk die Box.
Und „Rahmen ausblenden" gibt es für den Zähler überhaupt erstmals — bei Studio
und Museum fällt damit nur die Fläche weg, Licht, Schatten und Spiegelung
bleiben.

### Namen mit Schmuckschrift werden endlich normal vorgelesen

Viele Zuschauer schreiben ihren Namen in Zierschriften — 𝓐𝓵𝓮𝔁, 𝔸𝕝𝕖𝕩, ᴀʟᴇx,
Ａｌｅｘ, 🅐🅛🅔🅧. Das sind keine Schriftarten, sondern eigene Zeichen. Für dich
sieht es aus wie „Alex", für die Sprachausgabe ist es etwas völlig anderes: Sie
buchstabiert, spricht Zeichennamen aus oder überspringt den Namen wortlos.

Vor dem Vorlesen werden diese Zeichen jetzt auf normale Buchstaben
zurückgeführt. Deutsche Umlaute bleiben dabei unangetastet (der naheliegende Weg
macht aus „Grüße für München" ein „Grusse fur Munchen"), zusammengesetzte Emojis
bleiben heil (🐈‍⬛ zerfiel im ersten Anlauf in Katze + schwarzes Quadrat — an
einem echten Live-Mitschnitt gefunden), und wer kyrillisch oder japanisch heißt,
wird weiter so vorgelesen. Besteht ein Name nur aus Emojis, sagt die Stimme
„Jemand" statt mitten im Satz zu verstummen.

Im **Chat** bleibt der Name unverändert — dort soll dastehen, wie jemand heißt.

### Teamherz-Glas

Das Coin-Glas hat eine neue Einstellung: **Was füllt den Behälter.** „Alle
Geschenke (nach Coins)" wie bisher, oder **„Nur Teamherzen (nach Stück)"** —
jedes Teamherz ein Ball, egal was es kostet. Nach Coins gezählt käme so ein Glas
nie vom Fleck: ein Teamherz kostet einen einzigen Coin.

### Behoben

- **Sticker-Bilder** werden am Inhalt erkannt, nicht an der Adresse. Kanaleigene
  Sticker haben keine Dateiendung in der Adresse und landeten als PNG unter
  `.webp`.
- Der **Geschenkzähler hörte nach dem ersten Geschenk auf zu pulsieren** — die
  Treffer-Animation ersetzt die Ruhebewegung und wurde nie wieder abgenommen.
- Der Stil **„Neon" des Geschenkzählers war ein Blindgänger**: Seine Regeln
  gestalteten Klassen, die es in dem Widget nie gab — er sah Pixel für Pixel aus
  wie „Glas". (Der Stil ist beim Aufräumen entfallen, der Fehler steckte aber
  auch in der Medaille.)
- Der **Gift-Alert im Neon-Stil** ragte in jeder Größe rund 25px über seine Box
  hinaus.
- **Drei Felder standen beim ersten Öffnen leer da**, obwohl das Widget längst
  mit einem Wert arbeitete (Titel des Gambling-Automaten, Einheit des
  Ziel-Countdowns, Profilbilder der Bestenlisten).
- **Zehn Auswahl- und Zahlenfelder hatten keine Erklärung** — „Metrik",
  „Quelle", „Design", „Animation", „Bei Zielerreichung", „Sek. pro Follower".
- Doppelte Bezeichner in der Widget-Palette („Top Gifter" und „Like-Liste" sind
  derselbe Widget-Typ).
- Sechs tote CSS-Regeln entfernt (Geschenk-Menü, Giveaway).

### Neue Prüfungen — damit das so bleibt

Sieben Wächter und ein neues Werkzeug, jeder gegengeprobt (Fehler absichtlich
wieder eingebaut, geschaut ob der Test fällt):

| Prüfung | Was sie verhindert |
|---|---|
| Stile im Überlauf-Prüfer | 92 Designs waren **nie** vermessen — fand sofort zwei Altlasten |
| Keine toten CSS-Klassen | Ein Design, das nichts tut (der Neon-Fall) |
| Jede Animation hat ihre Definition | Eine Bewegung ohne `@keyframes` ist im CSS kein Fehler — der Browser tut still nichts |
| Kein Backtick im CSS eines Widgets | Widget wird lautlos leer, `node --check` merkt nichts |
| Jede Einstellung hat einen Standardwert | Felder, die leer dastehen |
| Standardwert steht in seiner Liste | Feld zeigt etwas, das es nicht gibt |
| Auswahl- und Zahlenfelder erklären sich | Raten im Live |
| `npm run widget-belastung` | Jedes der 45 Widgets bekommt jede Ereignisart, auch NACKT (im Stream der Normalfall, TikTok lässt Felder weg), dazu leere Zahlen und ein Ereignis nach dem Aufräumen |

Der Smoke-Test öffnet außerdem den Katalog in der echten App und prüft Breite,
Kategorien, Kachelzahl, Suche und Escape.

## [0.55.2] — 2026-08-21

### Sticker-Bilder und Teamherz-Stufe funktionieren jetzt auch im Cloud-Modus

Zwei Sachen aus dem letzten Live, die beide **dieselbe** Ursache hatten:

- Die Sticker-Seite zeigte sechs erkannte Sticker mit **leeren Kacheln**.
- „Nur Teamherz ab Stufe 3 vorlesen" las 26 Minuten lang **niemanden** vor.

Der Grund: TikTok schickt über den **Cloud-Weg** (der Standard) eine ältere
Fassung der Daten als über den Direkt-Weg — und dort heißen mehrere Sachen
anders. Beim Sticker ist die Bildadresse ein einzelner Link statt einer Liste,
und die Stufen-Abzeichen liegen unter einem anderen Namen. Die App las nur die
neuere Fassung und fand deshalb nichts.

Nachgeprüft an einem echten fremden Live: Über den Direkt-Weg funktionierte
beides einwandfrei (sieben von neun Schreibern mit erkannter Teamherz-Stufe,
Sticker-Bild gefunden) — der Unterschied lag also nie am Sticker selbst,
sondern am Übertragungsweg.

Beide Fassungen werden jetzt gelesen. Der Unterschied ist außerdem in
`docs/tiktok-datenquellen.md` festgehalten, damit die nächste Funktion nicht
wieder in dieselbe Falle läuft.

## [0.55.1] — 2026-08-21

### Die App sagt jetzt, ob sie ein Teamherz sieht

Im ersten Live mit 0.55.0 hat die Einstellung „nur Teamherz ab Stufe 3
vorlesen" 26 Minuten lang niemanden vorgelesen. Der Filter selbst arbeitet
korrekt — die Stufe kam einfach nie an. **Warum**, ließ sich am Log nicht
erkennen, und daran waren zwei Dinge schuld:

- **Teamherz war die einzige Rolle ohne Meldung.** Mods, gegenseitiges Folgen,
  frühere Geschenke, Superfan, Geschenke-Stufe — alles steht im Log. Teamherz
  nicht. Man konnte also nicht unterscheiden zwischen „hat niemand" und „sieht
  die App nicht". Jetzt steht dort: *Teamherz erkannt: Name → Stufe 3*.
- **Der Diagnose-Modus schnitt die Antwort ab.** Er zeigte pro Zuschauer nur die
  ersten zwölf Angaben und dahinter „+60 weitere" — ausgerechnet die
  Teamherz-Angabe lag in diesen 60. Die entscheidenden Angaben werden jetzt
  immer gezeigt, egal an welcher Stelle sie stehen. (Die Sticker gehören dazu,
  das hilft bei der offenen Sticker-Frage gleich mit.)

Damit klärt der nächste Live mit Diagnose-Modus beide offenen Punkte auf einmal.

### Superfan und Teamherz nicht mehr verwechselt

Die Meldung „Superfan erkannt" schrieb die **Teamherz**-Stufe als
Superfan-Stufe hin — dabei hat das bezahlte Abo gar kein Stufensystem. Steht
jetzt richtig da.

## [0.55.0] — 2026-08-20

### Vor der Veröffentlichung noch gefunden

Eine gründliche Durchsicht kurz vor dem Release hat mehrere Sachen aufgedeckt,
die sonst erst im Stream aufgefallen wären:

- **Sticker-Regeln hätten gar nicht funktioniert.** Der Prüfer, der jede Regel
  beim Speichern durchsieht, kannte die Ereignisart „Sticker" nicht und hätte
  die ganze Regel verworfen. Dasselbe galt — schon länger — für **Superfan**-
  Regeln: Auch die wurden beim Speichern stillschweigend weggeworfen.
- **„Neue begrüßen" hätte aufgehört zu funktionieren.** Seit auch der Beitritt
  erfasst wird, kannte die App den Zuschauer schon, bevor er das erste Mal
  schrieb — die Begrüßung für neue Leute wäre nie wieder ausgelöst worden.
- **Die Suche in der Geschenke-Galerie war weiter unsortiert.** Die neue
  Relevanz-Reihenfolge wurde zwei Zeilen später von der gewählten Sortierung
  wieder überschrieben.
- **Sticker wurden doppelt gezählt** („2× gesehen" für ein einziges Mal), und
  die Herkunfts-Adresse eines Sticker-Bildes wurde durch die eigene ersetzt —
  ein einmal gelöschtes Bild wäre für immer weg gewesen.
- **Zuschauzeit-Punkte** hätten auch die bekommen, die nur kurz hereinschauen
  und sofort wieder gehen.
- **Die Zuschauer-Sortierung** wirkte nur auf die 200 mit den meisten Punkten —
  wer am längsten folgt, aber wenig Punkte hat, tauchte nie auf.
- Der Sticker-Katalog wurde beim Beenden nicht gesichert: Wer einen Sticker
  umbenannte und die App gleich schloss, verlor den Namen.

Eine zweite Durchsicht der Reparaturen fand dann noch drei Nachwirkungen:

- **„Neue begrüßen" hätte einmal alle erwischt.** Der Zähler für Kommentare
  gibt es erst seit Juni; ältere Einträge haben ihn nicht. Sie wären nach dem
  Update als „hat noch nie geschrieben" gelesen worden — jeder langjährige
  Stammgast wäre einmal als Neuling begrüßt worden. (In einer echten
  Zuschauer-Datei betraf das 10 von 10 Einträgen.)
- Die Zuschauer-Sortierung **nach Namen** schnitt weiterhin nach Punkten ab.
- Im aufgeklappten Widget-Modus fehlte der Sport-Ticker — ausgerechnet in der
  Ansicht, die „alle Widgets" verspricht.

### Sticker aus dem Chat werden sichtbar — und können einen Sound auslösen

Schickt jemand einen Sticker (Fanclub-Sticker, Superfan-Emote), **verschwand
seine Nachricht bisher spurlos** aus dem Chat-Widget. Nicht als leere Zeile —
komplett. Eine reine Sticker-Nachricht trägt als Text nur ein Leerzeichen, und
das Widget warf jede Nachricht ohne Text weg.

Wie groß das war, wurde gemessen statt geschätzt: In 90 Sekunden aus einem
fremden Live trugen **8 von 21 Chat-Nachrichten Sticker — 38 %**.

Neu:

- Sticker erscheinen im Chat-Widget an ihrer Stelle im Text.
- Eine neue Seite **Sticker** zeigt alle, die im Stream durchgekommen sind, und
  lässt jedem einen Sound zuweisen. Daraus wird eine ganz normale Trigger-Regel
  — auf der Trigger-Seite kann sie um Video, Overlay oder Bedingungen erweitert
  werden.
- Eigene Namen für Sticker (TikTok liefert keine mit, nur Nummern).
- Bilder werden lokal abgelegt, weil TikToks Adressen ablaufen.

**Warum die Sticker-Liste erst mit der Zeit voll wird:** TikTok gibt die Sticker
eines Kanals nicht vorab heraus. Das wurde untersucht und ausgeschlossen — die
Raum-Antwort führt sie nicht, das eulerstream-SDK kennt nur Geschenk-Abrufe, und
über TikToks Weboberfläche ist der Abruf nicht auffindbar (dort lassen sich
Sticker nicht einmal senden). Wer nicht warten will, schickt sie einmal selbst
per Handy in den eigenen Live.

**Achtung bei der Auswertung:** Der Zähler „Emotes" zählte bisher nur die
seltenen reinen Sticker-Nachrichten — im Mitschnitt waren das null. Jetzt zählt
er die Sticker aus dem Chat mit und **springt deutlich nach oben**. Das ist
richtig so, aber der Vergleich mit Streams von vorher hinkt ab hier.

Und: Eine Chat-Nachricht mit Sticker löst ab jetzt **beides** aus — deine
Chat-Regeln und deine Sticker-Regeln.

### Die Widget-Liste lässt sich aufklappen

Bisher war in der Widget-Spalte immer nur **eine** Kategorie sichtbar. Wer nicht
wusste, in welchem der acht Reiter etwas liegt, musste raten — und wer den Namen
nicht kannte, konnte auch nicht suchen. Von 46 Widgets waren ohne Suche nur 33
überhaupt sichtbar.

Neuer Knopf **„Alle zeigen"** über der Liste: Die Spalte klappt auf gut die
halbe Fensterbreite auf und zeigt **alle Kategorien untereinander**, mit
mehreren Kacheln nebeneinander und der Anzahl je Gruppe. „Zuklappen" bringt sie
zurück. Die App merkt sich, wie du sie zuletzt hattest.

Der Vorteil gegenüber einem eigenen Fenster: Die Bühne bleibt sichtbar, und
Widgets lassen sich weiterhin direkt an die richtige Stelle ziehen.

Nebenbei behoben: Der **Gambling-Automat** hatte keine Kategorie und landete
dadurch still in „Ambient & Deko" statt bei den Spielen.

### Die Suche findet endlich das Richtige zuerst

Nervie suchte in der Geschenke-Auswahl nach einem Geschenk und fand es nicht.
Bei den Widgets tippte sie „Geschenk" — und sah die Geschenk-Widgets nicht.

Der Grund war nicht, dass die Suche zu wenig findet. Sie fand zu viel und
sortierte das Gesuchte nach hinten. Gemessen am echten Katalog mit 5034
Geschenken:

- „rose" ergab **49 Treffer** — die Rose stand auf **Platz 22**
- „löwe" ergab **126 Treffer** — der Löwe stand auf **Platz 125**

Und weil der Gift-Auswähler nur die ersten 60 Kacheln zeigt, war der Löwe
schlicht **nicht zu sehen**. Bei den Widgets dasselbe in klein: „Geschenk"
listete den Hype-Train vor dem Geschenk-Menü, weil das Wort in dessen
Beschreibung vorkommt.

Jetzt zählt, wie gut ein Treffer passt: Der Name schlägt die Beschreibung, ein
Wortanfang schlägt „steht irgendwo drin", und Tippfehler-Treffer („Pose" für
„rose") landen ganz unten statt oben. Der deutsche Geschenkname zählt dabei
gleichwertig zum englischen — vorher war er nur Beiwerk, weshalb „löwe" jedes
„Love"-Geschenk vor dem Löwen zeigte.

Nach dem Umbau: Rose auf Platz 1, Löwe auf Platz 1.

Ebenfalls behoben: Der Gift-Auswähler durchsuchte deine **eigenen** Geschenknamen
nicht — wer sein Geschenk in der Galerie „fette Rakete" genannt hat, fand es dort
nur unter „Rocket".

### Was TikTok über deine Zuschauer verrät — und niemand nutzt

An fast jeder Nachricht hängt mit, wie lange dieser Zuschauer dir schon folgt,
wie lange er im Teamherz ist und seit wie vielen Monaten er Superfan ist. Mit
echten Zahlen. Das lag immer an und wurde immer weggeworfen — auch von
TikFinity, in deren Programm die Feldnamen kein einziges Mal vorkommen.

Neu:

- **Zuschauer-Seite**: unter jedem Namen steht jetzt „folgt seit 2,4 Jahren ·
  Teamherz 2,3 Jahren · Superfan 27 Mon. · 678 Follower". Sortierbar nach Treue,
  nach eigener Kanalgröße, nach zuletzt gesehen.
- **Auswertung**: zwei neue Abschnitte — *woher deine Zuschauer kamen* (TikToks
  eigene Angabe, z. B. Startseite oder geteilter Link) und *wie treu dein
  Publikum ist*.
- **Neue Trigger-Bedingungen**: „folgt seit mind. … Tagen", „im Teamherz seit
  mind. … Tagen", „folgt seit HEUTE", „ist Top-Schenker", „hat selbst mind. …
  Follower". Damit wird eine besondere Begrüßung für Langzeit-Fans eine ganz
  normale Regel.

Fehlt eine Angabe, steht dort „—" und keine Null: TikTok schickt die Etiketten
nicht an jeder Nachricht mit, und „unbekannt" ist etwas anderes als „seit null
Tagen". Aus demselben Grund feuert eine Treue-Bedingung bei fehlender Angabe
NICHT — sonst würde die Stammgast-Begrüßung jeden Fremden erwischen.

Nebenbei repariert: Wer nur zuschaute, ohne je zu schreiben, war überhaupt nicht
erfasst — seine Besuche zählten erst ab dem ersten Kommentar.

## [0.54.1] — 2026-08-20

Ein Abend mit Gewitter hat gezeigt, wie die App auf eine wackelige Leitung
reagiert — und dass sie das an vier Stellen schlechter machte, als sie musste.

### Sie gab bei einem Verbindungsabbruch endgültig auf

Der schlimmste Fehler: Riss die Leitung ab (Code 1006, ein gewöhnlicher
Netz-Aussetzer), **verband die App nie wieder** und verlangte einen Sign-Key —
den der Streamer längst hatte und der zehn Minuten vorher noch funktioniert
hatte.

Ursache war ein Eigentor: Die App baut zu diesem Fehler einen hilfreichen
Hinweis, in dem der Anbietername vorkommt. Ihre eigene Fehler-Einordnung suchte
nach genau diesem Wort und schloss daraus „der Anbieter hat abgelehnt" — und
Absagen bedeuten „Wiederholen ist zwecklos". Sie hat sich also an ihrer eigenen
Erklärung verschluckt.

Ein abgerissener WebSocket gilt jetzt nie mehr als Absage. Und die Meldung
behauptet nicht länger „Tageskontingent aufgebraucht", wenn in Wahrheit nur
kurz das Internet weg war.

### Abrisse fallen jetzt in Sekunden auf statt in Minuten

Bricht die Verbindung weg, merkt das bei einem WebSocket zunächst niemand —
beide Seiten sitzen nur da. Die Leitung „steht" und liefert trotzdem nichts.
Bisher fiel das erst auf, wenn fünf Minuten lang gar nichts kam.

An einem Abend passierte das **fünfmal**: 25 Minuten ohne Overlay.

Jetzt tauscht die App alle 30 Sekunden ein Lebenszeichen aus. Bleibt es zweimal
hintereinander aus, wird sofort neu verbunden. Aus fünf Minuten wird eine.

Zwei Sicherungen sind eingebaut, damit die Kur nicht schlimmer wird als die
Krankheit: Jede eingehende Nachricht zählt als Lebenszeichen (eine Leitung mit
laufendem Chat ist offensichtlich am Leben), und die Abriss-Regel greift
überhaupt nur, wenn die Gegenstelle wenigstens einmal geantwortet hat.

### Die Sprachausgabe wartet nicht mehr auf eine tote Leitung

Die App hält eine offene Leitung zur Sprachausgabe — das spart bei jeder Ansage
den Verbindungsaufbau. Fällt sie aus, kostete bisher **jede einzelne Ansage**
bis zu zehn Sekunden Wartezeit, bevor der Ersatzweg überhaupt anfing.

Nach drei Ausfällen in Folge wird sie jetzt drei Minuten übersprungen. Danach
wird sie automatisch wieder versucht. Zusätzlich hält ein Lebenszeichen alle 45
Sekunden den Weg offen, solange die Leitung gebraucht wird.

### Kein nachgeplapperter Chat mehr

Nach einem Neuverbinden schickt TikTok den verpassten Chat nach. Die App las
alles vor — an einem Abend sechsmal je sechs Nachrichten auf einen Schlag. Das
sind gut 30 Sekunden Rückstand, in denen man Chat von vor fünf Minuten hört,
während im Stream längst etwas anderes läuft.

Diese Nachlieferung wird nicht mehr vorgelesen. Trigger, Zähler und Widgets
bekommen sie unverändert.

## [0.54.0] — 2026-08-17

Diese Fassung räumt beim Vorlesen auf. Auslöser war eine einzige Rückfrage —
„Teamherz und Superfan sind doch was anderes?" — und die war berechtigt.

### Teamherz und Superfan sind zwei Dinge, endlich auch in der App

Sie standen als **ein** Häkchen da, und die Mindeststufe hing darunter. Nur:

- **Superfan** ist das bezahlte Abo. Es hat keine Stufen.
- **Teamherz** ist der gratis Fanclub. *Der* hat die Stufen.

Wer „erst ab Teamherz-Stufe 3 vorlesen" einstellte, verlangte damit
unbeabsichtigt, dass jemand **beides** ist — Abo *und* Fanclub-Stufe 3. Das
trifft fast niemanden, also wirkte die Einstellung wie kaputt.

Jetzt sind es zwei Häkchen, und die Stufe hängt beim Teamherz. Bestehende
Einstellungen ziehen automatisch um; im Log steht eine Zeile, die es erklärt.

### Zwei stille Fallen beim „Wer wird vorgelesen"

Beide sorgten dafür, dass man im Kreis lief:

- **Häkchen bei „Alle Zuschauer" drin?** Dann wirkt die Teamherz-Stufe daneben
  **nicht** — „Alle" schließt jeden ein. Die Stufe stand da und tat nichts.
- **Gar kein Häkchen gesetzt?** Dann wird **niemand** mehr vorgelesen, nur die
  eigenen ★VIPs. Begründet war das bisher nur auf der Debug-Ebene — also für
  niemanden.

Beides steht jetzt als farbiger Hinweis direkt an der Einstellung. Man nimmt
das eine Häkchen weg, es wird still, und diesmal sagt die App warum.

### Neu: Reine Zahlen überspringen

Läuft ein Zahlenraten, besteht der Chat minutenlang aus „42", „7", „100" —
jede Zahl einzeln vorgelesen. Ein Häkchen stellt das ab.

Bewusst eng gefasst: `42` und `1.000` fliegen raus, `42!` und „ich sage 42"
bleiben. Wer einen Satz schreibt, will vorgelesen werden. Und die Regel gilt
**auch für Trigger-Ansagen** — dort fehlte sie zuerst, weshalb Zahlen trotz
Häkchen weiter vorgelesen worden wären.

### Neu: Emojis weglassen — Text und Name getrennt

Zwei Häkchen, weil es zwei verschiedene Ärgernisse sind:

- **Im Text**: Stimmen sprechen Emojis aus („Sonne mit Gesicht, rotes Herz")
  oder stolpern darüber.
- **Im Namen**: Aus „☀️Sarüüüh❤️✨☀️" wird „Sarüüüh". Gilt auch für Follower-,
  Gift- und Stammgast-Ansagen.

Mit entfernt wird das Unsichtbare drumherum — Hautfarben, Variantenwähler, die
Klebezeichen zusammengesetzter Emojis. Bleiben die stehen, hat man unsichtbaren
Müll im Text, an dem manche Stimmen hängenbleiben.

Besteht ein Name **nur** aus Emojis, bleibt er wie er ist: „ sagt: hallo" wäre
schlimmer als ein paar vorgelesene Bildzeichen.

### Geschenke-Menü: Schriftgrößen einzeln einstellbar

Drei Regler für **Wirkung**, **Geschenkname** und **Coin-Preis**, je 50–300 %.
Sie greifen in allen Kachelformen.

Die Wirkung — der Text, der sagt, was das Geschenk auslöst — steht ab Werk auf
**130 %**. Sie war bisher das Kleinste im Widget, obwohl sie die eigentliche
Botschaft der Tafel ist.

Damit das nicht nach hinten losgeht, wächst die Textspalte mit: Sonst hätte die
größere Schrift genau die Information abgeschnitten, die man größer sehen
wollte („Ich mache 10 Liegestü…").

### Der PK-Kampf weiß jetzt, welche Seite deine ist

Im Log stand „4200 : 3100" — ohne zu sagen, welche Zahl die eigene war. Der
Punktestand kommt als Objekt, dessen Schlüssel die Streamer-Nummern sind, und
die eigene Nummer kannte die App nicht.

Sie kam die ganze Zeit mit, im selben Datensatz wie Name und Profilbild. Jetzt
wird sie gelesen:

```
PK-Stand: 4200 : 3100 — du führst mit 1100
```

Kein Zusatzabruf, kein Bezahlplan.

## [0.53.0] — 2026-08-17

Kein neues Feature. Diese Fassung räumt auf: an Schaltern, die man übersah, an
Meldungen, die in die Irre führten, und an zwei Timern, die niemals abliefen.
Ausgelöst hat es eine Nutzerin, bei der „TTS nur teilweise ging" — und eine
Durchsicht des Codes durch ein zweites Werkzeug.

### Die Schalter sieht man jetzt

Auf der Stimme-Seite gab es **einen** auffälligen Schalter und **drei**
unauffällige. „Chat vorlesen", „Follower ansagen" und „Gifts ansagen" waren
13-Pixel-Kästchen am Rand einer Kopfzeile — und die Einstellungen darunter
sahen immer gleich aus, ob der Schalter nun an war oder aus.

Bei einer Nutzerin lief genau das schief: Oben stand „TTS AKTIV", darunter
standen Stimme, Format und Filter fertig eingerichtet. Nur das Kästchen war
leer. Der Chat blieb stumm, während Follower-Ansagen kamen — von außen sieht
das aus wie ein halb kaputtes Programm.

Jetzt hat jeder dieser drei einen **richtigen Schieber** mit dem Zustand als
Wort daneben (**An** / **Aus**, nicht nur als Farbe — Farbe allein hilft
rot-grün-blinden Augen nicht). Ist er aus, wird alles darunter **gedämpft und
unbedienbar**: Man stellt keine Stimme mehr ein, die nie zum Einsatz kommt.

Und im Aus-Zustand steht dort der Satz, der die Verwirrung auflöst:

> Follower- und Gift-Ansagen laufen weiter — die hängen an ihren eigenen
> Schaltern oben, nicht an diesem.

### Zwei Timer, die nie abgeräumt wurden

Beim Nachgehen einer Kleinigkeit — der Testlauf dauerte auffällig lange — kamen
zwei echte Fehler zum Vorschein. Beide kosten keine Funktion. Sie sorgen nur
dafür, dass das Programm nie zur Ruhe kommt:

- **Der Zeitriegel um die Sprachsynthese lief bei ERFOLG weiter.** Nach jeder
  gelungenen Ansage blieb bis zu 25 Sekunden lang ein Wecker stehen, der nichts
  mehr zu tun hatte — einer pro Ansage.
- **Der Notfall-Wecker für „hat sich das Audio zurückgemeldet?"** hielt den
  Prozess offen, statt ihn ziehen zu lassen.

Nebenbei ist der Testlauf dadurch von rund vier Minuten auf **zwölf Sekunden**
gefallen. Das war der Anlass, nicht der Zweck.

### Meldungen, die nicht mehr in die Irre führen

- **Die Geschenke-Galerie meldete einen Fehler als „leer".** Kam vom Abruf eine
  Fehlerantwort zurück, las die App darin nach Geschenken, fand keine und
  schrieb „enthielt keine erkennbaren Einträge". Das klingt nach einem Streamer
  ohne Galerie statt nach einem gescheiterten Abruf — und schickt die
  Fehlersuche in die falsche Richtung. Jetzt steht der Grund da. Freitext aus
  fremden Fehlermeldungen läuft dabei durch den Geheimnis-Filter: Solche
  Meldungen zitieren gern die aufgerufene Adresse samt Schlüssel, und
  Logdateien gibt man weiter.
- **Ansagen aus Trigger-Regeln hinterließen bei Erfolg keine Spur.** Im Log
  stand „Regel X → TTS-Ansage" und danach nichts. Ob die Ansage tatsächlich
  rausging oder unterwegs verworfen wurde, war nicht zu unterscheiden. Jetzt
  steht der Ausgang dort.
- **„Der Chat wird nicht vorgelesen"** sagt jetzt dazu, dass Follower-, Gift-
  und Trigger-Ansagen davon *nicht* betroffen sind.
- Die PK-Meldung versprach „steht ab jetzt im Log **und im Cockpit**". Im
  Cockpit stand er nie. Jetzt verspricht sie nur noch, was sie hält.

### Unter der Haube

- Zwei Rückrufe für PK-Kämpfe und angepinnte Nachrichten sind **entfernt**. Sie
  sahen aus wie eine Leitung ins Cockpit und waren nie eine — niemand hat sie
  je übergeben. Erkennung und Log bleiben unverändert; sobald es ein PK-Overlay
  oder ein Pin-Widget gibt, kommen sie zusammen mit dem Empfänger zurück.
- Ein neuer Wächter-Test hält fest, dass Geschenk-Bilder **vor** dem Versand ans
  Overlay nachgetragen werden. Diese Reihenfolge stand bisher nirgends
  geschrieben; wer sie versehentlich umdreht, lässt zehn Widgets lautlos wieder
  Platzhalter zeigen.

## [0.52.0] — 2026-08-06

Ein echter PK-Kampf und zwei angepinnte Nachrichten haben gereicht, um drei
Dinge zu bauen, die vorher nur Vermutung waren.

### Neu: PK-Kämpfe ⚔️
Zwei Streamer treten gegeneinander an, die Zuschauer schenken, und wessen Seite
mehr Punkte hat, gewinnt. Für viele Streamer der wichtigste Moment des Abends —
die App hat davon **gar nichts** mitbekommen.

```
PK-Kampf gestartet gegen 1 Gegner · 5 Minuten.
PK-Stand: 4200 : 3100 — du führst mit 1100
PK-Kampf beendet.
```

Ausgelesen werden Punktestand beider Seiten, wer führt, wer welches Geschenk
beisteuert, Start, Dauer und Ergebnis. **Die eigene Zahl steht immer vorn** —
„4200 : 3100" allein sagt nichts, wenn man nicht weiß, welche die eigene ist.

Der Punktestand kommt rund **62×** pro Kampf; ins Log geht er nur, wenn er sich
wirklich geändert hat. Sonst wäre das Log nach einem Kampf unlesbar.

### Neu: Angepinnte Nachrichten 📌
Was der Streamer oben festhält, sieht bisher nur, wer in der TikTok-App
zuschaut. Jetzt steht es im Log — und die Daten reichen für ein Overlay-Widget:

```
Chat-Nachricht angepinnt von Noni: „Heute nur Chill-Zocken"
Geschenk angepinnt von marie_x: Löwe ×3
Angepinnte Nachricht wieder gelöst.
```

Alle fünf Sorten werden unterschieden (Chat, Geschenk, Beitritt, Social, Like),
und das **Lösen** ist mit dabei — ohne das bliebe ein Pin für den Rest des
Abends stehen.

### Behoben: Das Profilbild des Streamers
Es fehlte weiterhin, obwohl Name und Titel längst ankamen. Der Grund war klein
und typisch: Im `roomInfo`-Rahmen ist `avatarUrl` eine **fertige Adresse als
Text**, in der Live-Ansage dagegen ein **Objekt** mit `urlList`. Die Funktion
kannte nur die Objekt-Form.

Damit kommen aus demselben Rahmen jetzt auch die **Follower-Zahl** und die
**echte Stream-Startzeit** — ohne zusätzlichen Abruf, sie lagen die ganze Zeit
im Live-Strom.

### Behoben: Der Diagnose-Modus verschwieg Varianten
Feldlisten wurden **einmal je Nachrichtenart** ausgegeben. Eine Art kann aber
je nach Anlass ganz verschieden aussehen: Beim Anpinnen eines Geschenks steht
etwas anderes drin als beim Anpinnen einer Chat-Nachricht.

Genau das ist passiert — im Log stand nur die Geschenk-Form, die Chat-Form
wurde stillschweigend verschluckt. Ein daraus gebautes Widget wäre bei jeder
gepinnten Chat-Nachricht leer geblieben, ohne Fehlermeldung. Jetzt werden die
ersten **drei** Formen je Art gezeigt, mit Kennzeichnung.

## [0.51.1] — 2026-08-05

Zwei Korrekturen an der Bilanz aus v0.49.0 — beide aufgedeckt vom ersten
vollständigen Log, das eine enthielt.

### Behoben: Die Bilanz zählte falsch
`roomInfo`, `tiktok.connect` und die Live-Ansage standen unter **VERWORFEN**,
obwohl die App sie sehr wohl verarbeitet — daraus kommen der Name des Streamers
und das Verbindungssignal. Gezählt wurde nur, was als Ereignis auf den Bus geht.

Das war nicht bloß ein Schönheitsfehler: Aus „`roomInfo` steht unter verworfen
und taucht sonst nirgends auf" wurde geschlossen, es käme überhaupt nicht an.
Tatsächlich kommt es **einmal je Verbindung**. Eine Bilanz, die das Falsche
behauptet, schickt beim Suchen in die falsche Richtung.

### Behoben: Die Sonderfälle waren im Diagnose-Modus blind
Für `roomInfo` und `tiktok.connect` gab es nie eine Feldliste — die Anzeige galt
nur für Arten aus der Zuordnungstabelle und für unbekannte. Deshalb war bis
heute nicht feststellbar, was in `roomInfo` überhaupt drinsteht. Jetzt zeigen
auch sie ihre Felder (im Diagnose-Modus, nur die Namen, nie die Werte).

## [0.51.0] — 2026-08-05

Die Auswertungsseite ist neu — und zwei Angaben, auf die sie wartet, kamen bis
heute überhaupt nicht an.

### Behoben: Name und Profilbild des Streamers fehlten immer 👤
Die App wartete auf eine Nachricht namens `roomInfo`. In einem echten Stream mit
eingeschaltetem Diagnose-Modus kam die **kein einziges Mal** — eulerstream
schickt sie schlicht nicht. Name und Bild blieben deshalb dauerhaft leer, ohne
dass irgendwo ein Fehler stand.

Beides steckt in `WebcastLiveIntroMessage`, die die App bis jetzt weggeworfen
hat. Dazu kamen zwei weitere Fehlannahmen im selben Stück Code: gesucht wurde
nach `owner` statt `host` und nach `avatarThumb` statt `profilePicture`. Drei
geratene Pfade, keiner davon je belegt. Alle drei repariert — und der **Livetitel**
kommt jetzt mit dazu, den die App vorher gar nicht kannte.

### Neu: Die echte Stream-Startzeit und deine Follower-Zahl 📡
Ein HTTP-Abruf, den die App nie genutzt hat, liefert beides. Die Startzeit ist
mehr als Kosmetik: Bisher rechnete die Dauer ab dem ersten Ereignis, **das die
App gesehen hat** — wer sie eine Stunde nach dem Livegang startet, bekam eine um
eine Stunde zu kurze Dauer in die Auswertung geschrieben.

Der Abruf teilt sich die Hilfsverbindung mit der Geschenke-Galerie: eine statt
zwei, halber Verbrauch am Tageskontingent.

### Neu: Die Auswertungsseite 📊
Sie beantwortet jetzt zuerst **„war das gut?"** — als Satz in Schlagzeilengröße,
und die Zahlen belegen ihn. Vorher stand diese Antwort klein neben einer großen
Zahl, also ein Zehntel so groß wie ihr eigener Beleg, und darüber lagen 14 gleich
große Kacheln, in denen alles gleich wichtig aussah.

Was neu ist:
- **Der Verlauf deines Abends** als Kurve zum Drüberfahren — wann war was los.
  Umschaltbar zwischen Coins, Kommentaren, Likes und Zuschauern.
- **Rekorde**: was an diesem Abend besser war als je zuvor.
- **Deine Abende zum Anklicken** — erstmals kommst du zu einem einzelnen Abend.
- **Wann es bei dir läuft**: Wochentag gegen Uhrzeit, als Feld. Die Achse läuft
  von 12 bis 12 Uhr, nicht von 0 bis 24 — sonst zerschneidet sie jeden Stream
  über Mitternacht, und genau dann sind TikTok-Streamer live.
- **Woher die Coins kamen**: ein Ring, der zeigt, ob der Abend an einem einzigen
  Menschen hing.
- **Deine Leute** auf einem Podest.
- Die 14 Kacheln sind zu vier benannten Gruppen geworden: Einnahmen, Publikum,
  Chat, Treue. Zeilen mit 0 fallen weg.

**Für kleine Kanäle gebaut, nicht für große.** Bei einem Coin gegen drei steht
dort „2 weniger als sonst" statt „−67 %" — eine Prozentzahl täuscht bei so
kleinen Werten eine Genauigkeit vor, die sie nicht hat. Und gemessen wird an
Kommentaren statt an Coins, wenn Geschenke bei dir selten sind; sonst stünde da
jeden Abend eine 1 in leuchtendem Gold.

### Neu: Schalter für die Bewegung ⚙️
Einstellungen → **„Bewegung in der App"**. Zahlen zählen hoch, Kurven zeichnen
sich, Balken wachsen — das zeigt, was sich verändert hat, kostet auf einem
älteren Rechner aber Leistung. Ohne Haken steht alles sofort. Betrifft nur die
App; **die Overlays im Stream bleiben unberührt**.

### Neu: Der Verlauf eines Abends wird aufgezeichnet
Ein Messpunkt pro Minute, fünf Zahlen, harte Obergrenze. Bisher kannte die App
nur Endstände: 4.200 Coins an einem Abend — aber nicht, ob sie gleichmäßig kamen
oder in einer einzigen Minute.

### Behoben: Zwei Tests liefen nie mit
`src/renderer/pages/*.test.ts` stand in keinem Testlauf. Dort lag bereits ein
Wächter, der seit seiner Erstellung nie ausgeführt wurde. Jetzt läuft er mit
(und ist grün).

## [0.50.0] — 2026-08-05

Ein Diagnose-Log aus einem echten Stream hat drei Auswertungen aufgedeckt, die
ins Leere liefen — und drei Angaben, die TikTok immer mitschickt und die die App
weggeworfen hat.

### Behoben: eulerstream schreibt Listen anders — wir haben am falschen Fach gesucht
Bei wiederholten Feldern hängt der Cloud-Weg ein `List` an den Namen: aus
`ranks` wird `ranksList`, aus `pieces` wird `piecesList`. Die App las nur die
kurze Form. Zwei Auswertungen liefen deshalb im Cloud-Modus — dem Standard —
dauerhaft ins Leere, ohne eine einzige Fehlermeldung:

- **TikToks Raum-Bestenliste war immer leer**, obwohl vier bis fünf Plätze in
  jedem Zuschauer-Tick mitkamen.
- **Superfan-Ereignisse kamen ohne Absender an**: keine Punkte, kein Eintrag in
  der Bestenliste, kein Name in der Ansage. Im Log stand dazu nur die
  allgemeine Warnung „Ereignisse ohne erkennbaren Absender" — jeweils eine
  Millisekunde nach dem Superfan-Banner.

Beide Schreibweisen werden jetzt an einer zentralen Stelle behandelt.

### Behoben: Die Teamherz-Stufe war die ganze Zeit da
Im Log stand bei jedem Superfan „(Stufe nicht mitgeliefert)". Sie kam sehr wohl
mit — in einem Feld, in das nie jemand geschaut hat (`fansLevelParam.currentGrade`).

### Behoben: Der Diagnose-Modus ertränkte sein eigenes Log
Von 1672 Zeilen waren **1512 dieselben sieben Feldlisten**, eine davon 522 mal.
Der Diagnose-Modus hob die Regel „sag das genau einmal" für alles auf — auch für
Meldungen, deren Wiederholung nichts Neues sagt. Welche Felder eine
Nachrichtenart mitbringt, ändert sich nicht beim 522. Mal. Wie oft eine Art
ankommt, beantwortet ohnehin die Bilanz am Stream-Ende, und zwar als Zahl.

### Neu: Ihr folgt euch gegenseitig 🤝
TikTok schickt an jeder Chat-Nachricht mit, ob ihr euch **gegenseitig** folgt und
ob dieser Zuschauer dir **schon einmal etwas geschenkt** hat — auch in einem
früheren Stream, den die App nie gesehen hat. Beides landet jetzt am Zuschauer,
steht im Log und ist als Trigger-Bedingung wählbar.

Für einen kleinen Kanal ist das ein Unterschied: „folgt dir" ist Publikum,
„folgt euch gegenseitig" ist Bekanntschaft.

### Neu: Ehrengast betritt den Stream 👑
Beim Betreten markiert TikTok selbst, wer zu den **Top-Supportern** des Streams
gehört — mit Platz und Punktzahl. Das lag an jedem einzelnen Beitritt bei und
wurde verworfen. Jetzt gibt es dafür einen eigenen Auslöser: „Nur Top-Supporter",
wahlweise begrenzt auf die ersten Plätze.

### Neu: TikToks eigener Beliebtheitswert
Kommt in jedem Zuschauer-Tick mit. Die Auswertung merkt sich den Höchststand —
als Gegenprobe zu den selbst gezählten Zahlen.

### Für Entwickler
- `liste(kurz, lang)` in `tiktok-normalize.ts` ist die EINE Stelle für die
  Listen-Schreibweise. Neue Wächter-Tests: `listen-schreibweise`,
  `beziehung-und-ehrengast`.
- `darfMelden()` unterscheidet jetzt zwischen „genau einmal" (auch im
  Diagnose-Modus einmal) und „höchstens alle N Sekunden" (im Diagnose-Modus
  frei). Der Unterschied ist der zwischen einer Tatsache und einem Takt.
- Feldlisten im Diagnose-Modus zeigen zwölf statt vier Unterfelder — bei der
  Coin-Truhe war die Stelle abgeschnitten, an der der Absender stehen müsste.

## [0.49.0] — 2026-08-05

Ein Streamer verlor 45 Minuten Stream, ohne dass die App etwas merkte. Dieses
Update behebt das — und beantwortet die Frage, die dahinter steckte: „Woher weiß
ich eigentlich, dass wir nichts übersehen?"

### Behoben: Die Leitung war tot, die App sagte „verbunden" ☠️
Im Log stand 45 Minuten lang sechsmal dieselbe Zeile — gleiche Zuschauerzahl,
gleiche Like-Zahl, gleiche Chat-Zahl. Nach dem Neuverbinden von Hand waren es
schlagartig **415 Likes mehr**. Die Verbindung war ein Telefonhörer, der noch am
Ohr klebt: kein Fehler, kein Abbruch, nur nichts mehr drin.

Es gab dafür einen Wächter — aber er wurde beim ersten ankommenden Ereignis
abgeblasen und nie wieder aufgezogen. Er bewachte nur die ersten Sekunden nach
dem Verbinden. Jetzt läuft er durchgehend: nach zwei Minuten Stille meldet er
sich, nach fünf verbindet die App **von selbst neu**. Die Zähler laufen dabei
weiter.

### Behoben: Die Geschenke-Galerie las am falschen Fach 🎁
Der Abruf klappte seit v0.48.1, aber die Antwort wurde in `gifts`, `data.gifts`
und `giftList` gesucht — drei geratene Pfade, von denen **keiner existiert**.
Richtig ist `data.normal_gifts`; das steht in der Typdefinition, die im Projekt
liegt. Jetzt kommen damit auch Sponsoren und der Fortschritt zu den
Geschenk-Zielen an.

### Behoben: Ein Handverbinden zerschnitt den laufenden Stream ✂️
Wer „Trennen" und „Verbinden" drückte, bekam „NEUER Stream — Zähler starten bei
null" — obwohl derselbe Stream weiterlief. Aus einem Abend wurden drei Einträge
in der Auswertung. Beim App-Neustart machte die App es längst richtig; jetzt
auch hier.

### Behoben: Zähler liefen nach dem Stream-Ende weiter
Nach einem gescheiterten Verbindungsversuch blieb die alte Verbindung stehen —
die App hielt sich für verbunden und protokollierte noch eine halbe Stunde lang
eingefrorene Zuschauerzahlen. Und die Warnung „stimmt vermutlich der Nutzername
nicht" kommt nur noch, wenn die App mit diesem Namen **noch nie** verbunden war.

### Neu: Am Ende jedes Streams eine Bilanz 📋
```
Bilanz dieses Streams: 4812 Nachrichten in 17 Arten.
AUSGEWERTET (9): WebcastChatMessage ×2103 · WebcastLikeMessage ×1544 · …
VERWORFEN (8): WebcastBarrageMessage ×12 · WebcastGoalUpdateMessage ×3 · …
```
Bisher stand jede Nachrichtenart nur **einmal** im Log, ohne Häufigkeit — wer
wissen wollte, was TikTok schickt, durchsuchte hinterher tausende Zeilen und
zählte von Hand. Jetzt steht es in einer Zeile.

Dazu zwei Löcher gestopft: Acht Arten galten als „harmlos" und blieben **auch im
Diagnose-Modus** stumm — darunter waren schon zweimal Dinge, die sehr wohl
zählten. Und im Direkt-Modus hörte die App nur auf neun Ereignisse; die anderen
52 waren unsichtbar. Sie lauscht jetzt zusätzlich auf dem Mithör-Kanal der
Bibliothek mit, wertet dort aber nichts aus — nur zählen.

### Behoben: PK-Kämpfe waren stummgeschaltet ⚔️
`WebcastLinkMicBattle` und `WebcastLinkMicArmies` standen auf der Liste
„harmlos, nicht melden" — eingetragen in derselben Runde, in der auch die
Ranglisten fälschlich dort landeten. Ein PK-Kampf ist für viele Streamer das
größte Ereignis des Abends. Die Liste ist für Rauschen gedacht, nicht für
„noch nicht gebaut".

### Besser: Sprachausgabe bei schwacher Leitung 🔊
Die beiden Notnägel — lokale Stimme und Google — fallen aus **verschiedenen**
Gründen aus: die eine, wenn der Rechner ausgelastet ist, die andere, wenn das
Netz weg ist. Im Log eines Streamers sprang die lokale Stimme zehnmal ein und
war zehnmal zu langsam; Google lieferte danach zehn von zehn Mal. Jetzt kommt
zuerst dran, wer zuletzt geliefert hat — und es geht zurück, sobald sich das
Blatt wendet.

Dazu bekommt die Verbindung zu Microsoft mehr Luft: Der Aufbau darf acht statt
vier Sekunden dauern (über einen WLAN-Repeater war das schlicht zu knapp), und
die einmal aufgebaute Leitung bleibt zehn statt vier Minuten offen. Der Aufbau
ist auf einer schwachen Leitung der teuerste Teil.

### Für Entwickler
- `docs/tiktok-datenquellen.md` neu geschrieben: von Hand geprüft, jede Zeile
  belegt. `scripts/tiktok-inventar.mjs` schreibt jetzt nach
  `docs/tiktok-inventar-roh.md` — vorher hätte ein `npm run inventar` die
  geprüfte Fassung überschrieben.
- Neue Wächter-Tests: Totmann-Schalter, Galerie-Pfad, Artenbuch,
  Ausnahmeliste des Cloud-Wächters.

## [0.48.1] — 2026-08-04

Nachlese aus drei echten Logs und einem Absturzbericht. Vier der acht Punkte
sind Fehler, die die App selbst gemeldet hat — nur leider falsch.

### Behoben: Die Geschenke-Galerie war nie abrufbar 🎁
Der Abruf aus v0.48.0 scheiterte bei jedem Verbinden mit
`Cannot read properties of undefined (reading 'cookieJar')` — ein Fehler beim
Aufruf, kein fehlender Bezahlplan. Ein Aufruf, der IMMER scheitert, ist
schlimmer als keiner: Er setzt bei jedem Nutzer eine Zeile ins Log, die nach
einem echten Problem aussieht. Jetzt über denselben Weg wie die Gift-Liste.

### Behoben: Zwei Logzeilen behaupteten Unsinn 🙃
- **„Online-Stimme nicht erreichbar (Piper-Timeout)"** — ein Widerspruch in
  sich, neunmal im Log eines Nutzers. Läuft die Online-Sperre, wird zuerst die
  LOKALE Stimme versucht; deren Fehler landete dann in einer Meldung über die
  Online-Stimme.
- **„Rechner ist wieder wach"** ohne je ein „geht schlafen" — neunmal, zweimal
  davon zwei Sekunden auseinander. Windows meldet das Aufwachen auch beim
  modernen Energiesparen, wenn der Rechner gar nicht geschlafen hat. Die App
  unterscheidet das jetzt und sagt es auch so.

### Neu: Namensauflösung mit Gedächtnis 🌐
Im Log eines Nutzers stand `getaddrinfo ENOTFOUND speech.platform.bing.com` —
der Sprachdienst war erreichbar, nur sein NAME gerade nicht. Ein Klassiker bei
WLAN über einen Repeater. Node merkt sich aufgelöste Namen nicht, jeder
Verbindungsaufbau fragt neu. Die App behält die einmal gefundene Adresse und
nutzt sie beim nächsten Aussetzer weiter.

### Neu: Warnung, bevor der Speicher ausgeht 🧠
Ein Absturzbericht zeigte: Die App belegte 97 MB und scheiterte an einer
Anforderung von 320 KB — weil dem SYSTEM der Speicher ausgegangen war
(Windows-Fehler 1455). Aus Sicht des Streamers verschwand die App einfach.
Jetzt steht vorher im Log, dass es eng wird — und dass es nicht an der App
liegt.

### Neu: Die App sagt, ob die Grafikbeschleunigung läuft 🎬
Ohne sie rechnet das App-Fenster in Software: mehr Speicherbedarf, zähere
Anzeige. Die Zeile sagt ausdrücklich mit, dass das Overlay in OBS oder TikTok
Live Studio davon NICHT betroffen ist — dort entscheidet deren Browser.

### Neu: Bestandsliste aller TikTok-Datenquellen 📋
`docs/tiktok-datenquellen.md` beantwortet „was könnte TikTok uns schicken, und
was nutzen wir davon?" — erzeugt aus dem Protokoll-Schema, dem Cloud-Router und
den Abos des Adapters (`npm run inventar`). Ergebnis: **von 72 Nachrichtenarten
nutzt die App 9**; zwölf ungenutzte tragen Felder, die nach etwas aussehen —
angeführt von den PK-Kämpfen.

Ergänzend zeigt der **Diagnose-Modus** jetzt, welche Felder in einem konkreten
Stream tatsächlich ankommen. Nur die Feldnamen, niemals die Werte: In diesen
Nachrichten stecken Raum- und Sitzungsdaten, und Logdateien gibt man weiter.

### Besser: Weniger Speicherausschlag in der Auswertung
Die Balken wuchsen bis zu 40 gleichzeitig auf. Jede laufende Animation braucht
eine eigene Ebene im Speicher — ohne Grafikbeschleunigung im knappen
System-Bereich. Jetzt animieren die letzten acht; bei 40 Balken sieht das
niemand.

## [0.48.0] — 2026-08-02

Entstanden aus zwei weiteren Logs von Chris — und aus einer Frage, die alles
aufgerollt hat: „Was ist eigentlich ein Teamherz?"

### Behoben: „Teamherz" war die ganze Zeit falsch beschriftet 💜
Auf TikTok ist **Teamherz ein Geschenk** (1 Coin, täglich einmal gratis) — die
App nannte so aber das **bezahlte Abo**. Wer „Intro beim Teamherz" einstellte,
wartete deshalb auf etwas, das fast nie kommt, während die Teamherzen im
Sekundentakt eintrudelten. In einem echten Stream: **10 Teamherzen, null
Intros.**

- Neuer Auslöser **„Beim Teamherz-Geschenk"** — erkennt das Geschenk über seine
  Nummer, also sprachunabhängig.
- Das Abo heißt jetzt überall **„Superfan"** — so nennt TikTok es seit dem
  15.09.2025 selbst (die alte „LIVE-Subscription" wurde ersetzt).
- **Bestehende Einstellungen werden umgestellt:** Wer „sub" gespeichert hat, las
  in der App „Beim Teamherz" — niemand hat je bewusst das Abo gewählt. Beim
  nächsten Start steht der Auslöser da, wo er hingehört.

### Behoben: Die Ranglisten waren im Standard-Modus tot 🏆
Die App liest TikToks Ranglisten seit jeher aus — Stunde, Tag, Woche, Spiele,
Newcomer, elf Arten. Im **Cloud-Modus**, also bei praktisch allen Nutzern, kamen
sie aber **nie an**: Der Router kannte die Nachrichtenart nicht. Die Anzeige
„Platz 7" war blind, seit es sie gibt.

Jetzt behält die App **alle** Ranglisten gleichzeitig und zeigt sie im
Live-Cockpit nebeneinander. Das Nebeneinander ist die Aussage: „Platz 3 in der
Stunde, aber 47 am Tag" heißt, dass es *gerade jetzt* außergewöhnlich läuft.

### Neu: Superfans mit allem Drum und Dran ⭐
Neue Superfans, **Verlängerungen** und **wie lange schon** — TikTok liefert das
mit, die App hat es nie gelesen. Als Trigger-Bedingungen: *nur neue Superfans*,
*nur Verlängerungen (Treue)*, *ab X Monaten*. Damit lässt sich „Isa ist seit 14
Monaten dabei!" als Alert bauen.

Neue Superfans werden **je Person einmal** gezählt: Zwei Quellen melden dasselbe
Ereignis, ohne Abgleich stünde derselbe Mensch doppelt in der Auswertung.

### Neu: Die Auswertung begrüßt dich 👋
Oben steht jetzt „Guten Abend, <dein Name>" mit deinem Profilbild — beides aus
TikToks Raum-Daten, die die App bisher komplett weggeworfen hat. Ohne Bild gibt
es einen Kreis mit dem Anfangsbuchstaben statt eines kaputten Symbols.

Dazu: Zahlen zählen beim Erscheinen hoch, Balken wachsen versetzt auf. Wer im
System „Bewegung reduzieren" gewählt hat, bekommt alles sofort fertig.

### Neu in der Auswertung
**Beste Platzierung** (mit Rangliste und Datum) · **Neue Superfans** ·
**Verlängerungen** · **Truhen** samt Coins darin · **Emotes** ·
**Unsichtbar** — wie viele zuschauen, ohne in der Zuschauerzahl aufzutauchen.

### Besser: Das Overlay läuft flüssiger — bei gleicher Optik 🎬
Kein einziger Effekt wurde abgeschaltet. Stattdessen drei stille Kostentreiber:

- **37 Widgets erzwangen bei jedem Ereignis ein vollständiges Layout** — für
  einen Premium-Effekt, der ohne die Premium-Ebene gar keine CSS-Regel hat (alle
  81 hängen daran) und standardmäßig aus ist. Bei 17 Widgets waren das 17
  erzwungene Layouts **pro Geschenk**, für nichts.
- Der **Geschenk-Alarm animierte weiter**, obwohl die Karte längst unsichtbar
  war — stundenlang, unbemerkt.
- Die **Bestenlisten** schrieben viermal pro Sekunde jede Zeile neu, auch wenn
  sich nichts geändert hatte.

Alles pixelgleich: Was vorher unsichtbar war, ist es weiterhin.

### Besser: Sprachausgabe hält eine Leitung offen 🔊
Statt für jede Ansage eine neue Verbindung zu Microsoft aufzubauen, bleibt
**eine** offen — nur die erste Ansage kostet den Aufbau. Mit hartem Zeitlimit
schon für die Aufbauphase (die Bibliothek hat keins und hängt gegen einen toten
Port zwei Minuten), automatischem Neuaufbau nach einem Abriss, und dem
bisherigen Weg als Rückfallebene. Dazu greift die 3-Minuten-Bremse jetzt
wirklich — vorher lief sie ins Leere, sobald zusätzlich die lokale Stimme
streikte.

### Neu: Geschenke-Galerie wird abgerufen 🎁
Der Connector kann das seit 2.4 — wir haben es nie aufgerufen. Ob der Gratis-Key
das darf, zeigt der nächste Stream: Klappt es, füllt sie den Katalog; braucht es
einen Bezahlplan, steht das als Klartext im Log statt eines stummen Fehlschlags.

### Neu: Ein Wächter gegen die Fehlerklasse dahinter
Dreimal ist dasselbe passiert: Ein Ereignis wurde eingebaut, im Cloud-Modus aber
nie zugestellt — und es fiel erst Wochen später auf, weil im Standard-Modus
einfach *nichts geschah*. Ursache: zwei von Hand gepflegte Listen für dieselbe
Sache. Ein neuer Test liest beide aus dem Quelltext und vergleicht sie; künftige
Lücken fallen beim Commit auf, nicht im Stream.

## [0.47.0] — 2026-08-02

Diese Fassung entstand aus zwei echten Stream-Logs. Fast alles darin ist ein
Fehler, der bisher lautlos passiert ist.

### Behoben: „Neuer Sub (Teamherz)" hat NIE funktioniert 💜
In der Trigger-Seite gab es das Ereignis „Neuer Sub" — in der Auswahlliste und
als fertige Ein-Klick-Vorlage mit Danke-Ansage. **Ausgelöst hat es nie etwas.**
Der Test-Knopf funktionierte, im echten Stream blieb es für immer still. Damit
ist auch erklärt, warum **persönliche Intro-Videos nicht kamen**: Deren Auslöser
steht standardmäßig auf „Beim Teamherz" — wer die Einstellung nie umgestellt
hat, konnte nie ein Intro bekommen. Beides läuft jetzt, im Cloud- wie im
Direkt-Modus.

### Behoben: Chat, Likes und Zuschauerzahl im Modus „Direkt" 💬
Dieselbe Falle wie bei den Geschenken in v0.45.1, nur an drei weiteren Stellen:
TikTok hat die Datenfelder umbenannt. Im Direkt-Modus kam **jeder Chat ohne
Text** an — kein Vorlesen, kein Schlüsselwort-Trigger, kein `!befehl`. Ein
Like-Schwall (TikTok bündelt bis zu 15) zählte als **einer**, der
Like-Meilenstein wurde also nie erreicht. Und die Zuschauerzahl kam als Text
statt als Zahl. Besonders ärgerlich, weil die App bei Problemen selbst in den
Direkt-Modus schickt — der Ausweg war eine Sackgasse.

### Neu: Coin-Kisten und Superfan-Truhen 🎁
Wirft jemand eine Truhe in den Stream, weiß die App das jetzt — mit Absender,
Coin-Wert und Anzahl der Gewinner. Im Trigger-Menü steht „Coin-Kiste / Truhe"
mit zwei Bedingungen: *ab X Coins* und *nur die Superfan-Truhe*. Alerts,
Ansagen und Sounds lassen sich damit wie bei jedem anderen Ereignis zusammen-
klicken. Truhen-Coins werden vorerst **getrennt** ausgewiesen und nicht in die
Coin-Summe gerechnet — ob TikTok zusätzlich eine Geschenk-Nachricht schickt,
ist ungeklärt, und doppelt gezählte Coins würden jede Auswertung verderben.

### Sprachausgabe: stabil auch bei schwachem WLAN 🔊
Aus einem 10-Stunden-Log: Die Online-Stimme fiel **85-mal** aus, 28 Ansagen
blieben komplett stumm, und bei 13 % redeten zwei Ansagen übereinander.
Ursachen und Abhilfen:

- **Wiederholte Ansagen gehen gar nicht mehr ins Netz.** Derselbe Name landet
  unter demselben Namen im Zwischenspeicher — beim zweiten Mal sofort da, auch
  wenn die Leitung gerade weg ist.
- **Die nächste Ansage wird geholt, WÄHREND die aktuelle spricht.** Vorher lag
  die Leitung genau in den Sekunden brach, in denen ohnehin nichts zu tun war.
- **Mehr Zeit pro Versuch (7 → 12 s)** und **kein sinnloser zweiter Versuch nach
  einer Zeitüberschreitung** — der verdoppelte nur die Stille.
- **Die lokale Stimme bekommt 25 statt 15 Sekunden.** Sie rechnet auf der CPU;
  auf einem Laptop, der nebenher streamt, reichten 15 Sekunden oft nicht.
- **Eine zweite Online-Stimme als letzte Rettung**, wenn die gewählte Stimme UND
  die lokale versagen. Klanglich ein Rückschritt, aber besser als Stille.
- **Zu alte Ansagen werden übersprungen** statt zwei Minuten verspätet
  vorgelesen.
- **Nach einem Aussetzer nur noch 3 statt 10 Minuten Roboterstimme.**
- Emoji in Namen zählen bei der Längenschätzung jetzt wie gesprochene Wörter.
  Vorher lief die Warteschlange bei Namen wie „Mika🇩🇪⚽️" zu früh weiter, und
  die nächste Ansage redete in die laufende hinein.

### Neu: Die Auswertung beantwortet endlich „war das gut?" 📊
- Ganz oben steht ein **Satz statt einer Zahl**: „Starker Abend — 38 % über
  deinem Schnitt. Platz 3 von 27."
- **Reichweite, Peak-Zuschauer und Geteilt** waren längst gespeichert und wurden
  nie gezeigt. Gerade die Reichweite („wie viele *verschiedene* Menschen waren
  da") ist auf TikTok die Zahl, nach der man eigentlich fragt.
- Neu dazu: **beste Sendezeit**, **Coins pro Stunde**, **Top-Geschenke** und
  **deine Leute**.
- Die App schreibt jetzt **Beginn und Dauer** jedes Streams mit. Das behebt
  nebenbei einen Fehler: Ein Stream, der um 01:30 endete, zählte bisher als
  Samstag statt als Freitagabend.

### Besser: Was sonst noch stumm durchrauschte
- **TikToks eigene Bestenliste** und die Zahl der **unsichtbaren Zuschauer**
  kommen in jedem Zuschauer-Tick mit und wurden komplett weggeworfen.
- Die **Teamherz-Stufe** wird pro Zuschauer dauerhaft gemerkt (nur nach oben,
  damit ein Ereignis ohne Abzeichen eine bekannte Stufe nicht löscht).
- Die **Ranglisten-Anzeige** war im Cloud-Modus tot und wurde in v0.46.0
  versehentlich auch noch stummgeschaltet — die Meldung ist zurück.
- Beim Intro sagt die App jetzt, **warum** nichts lief: Der eingestellte
  Auslöser steht im Start-Log, samt Zahl der Zuschauer mit hinterlegtem Intro.

### Kleinigkeiten
- „Top Gifter" und „Like-Liste" sind intern dasselbe Widget. In der Ebenen-Liste
  hieß deshalb **jede** Bestenliste „Like-Liste" — auch eine Gifter-Liste.
- README: 45 statt 44 Widgets; die Galerie sagt ehrlich, dass vom Slot-Automat
  noch ein Bild fehlt.

## [0.46.0] — 2026-07-31

### Neu: Die App sagt jetzt, warum nichts passiert 🔎
Der häufigste Satz im Stream ist „es passiert nichts" — und bisher schwieg das
Log genau dann am lautesten. Eine Prüfung der ganzen App hat **88 solcher
Stellen** gefunden, an denen etwas bewusst übersprungen, gefiltert, gedrosselt
oder verworfen wurde, ohne dass irgendwo ein Wort dazu stand. Alle 88 sind jetzt
geschlossen, jede in Alltagssprache und mit dem nächsten Handgriff dabei:

- **Verbindung:** Leitung steht, liefert aber nichts · unlesbares Datenformat ·
  unbekannte Nachrichtenart · Combo ohne Abschluss · Close-Codes im Klartext
  (Gratis-Key-Grenzen statt nackter Zahl) · „TikTok hat deinen Live
  UNTERBROCHEN" statt nur „Stream beendet" · Warten auf ein Live, das nie kommt
  (Verdacht: falscher Nutzername) · Live-Check unterscheidet endlich „nicht
  live" von „nicht erreichbar".
- **Trigger:** Regel hätte gepasst, ist aber AUSGESCHALTET · Pause läuft noch ·
  Einlösung/Befehl abgelehnt (Punkte, Pause, Rechte) · Timer-Regel ohne
  Intervall (flutet sonst Overlay und Log) · verworfene Chat-Nachricht.
- **Overlay:** Herkunft jeder Browser-Quelle (Vorschau in der App zählt **nicht**
  als Overlay im Stream) · falsche Adresse aufgerufen · Profil gibt es nicht
  mehr · Quelle eingefroren · Overlay kommt nicht hinterher · Fernsteuerung
  drückt ins Leere · Liveticker ohne Daten.
- **Ton/Ansagen:** stummer Kanal · fehlende Datei · Gerät abgezogen · zu viele
  Sounds gleichzeitig · Gift-Sound-Bremse · Rad ohne Sound · Ansage unter der
  Coin-Schwelle · Sprachausgabe aus, obwohl eine Regel sprechen wollte.
- **Punkte/Daten:** Punkte-System aus · Handvergabe und VIP/Stumm im Log ·
  kaputte Speicherdateien beim Laden **mit Namen** statt anonym · Spiel beendet
  **mit Grund** · Bilder- und Katalog-Probleme.
- **Start/Einstellungen:** eine Startzeile mit Version, System und Daten-Ordner ·
  belegtes Tastenkürzel · OBS/Streamer.bot/Spotify sagen jetzt, warum eine
  Aktion nicht ankam · Spotify-Anmeldung nennt die exakte Redirect-URI.

Alles Häufige ist gedrosselt (einmal je Verbindung bzw. höchstens alle N
Sekunden) — sonst hätte die Kur die Krankheit ersetzt. Geheimnisse bleiben
draußen: Token, Schlüssel und rohe Datenobjekte landen nie im Log.

### Neu: Diagnose-Modus (30 Minuten) 🐞
Einstellungen → „Diagnose-Modus": schreibt zeitlich begrenzt **alles** mit, auch
sonst unterdrückte Wiederholungen. Für Probleme, die man gerade nachstellen
kann. Läuft von allein aus und markiert Anfang und Ende im Log, damit beim Lesen
klar ist, welcher Abschnitt in welchem Modus entstanden ist.

### Neu: Logdateien können nicht mehr entgleisen 📄
Bisher war nur die ANZAHL der Logdateien begrenzt, nicht ihre Größe — eine
einzige durchdrehende Regel konnte in einem langen Stream eine hunderte MB große
Datei schreiben, die weder zu lesen noch zu verschicken war. Jetzt ist bei 20 MB
Schluss, mit einer letzten Zeile, die sagt warum.

### Neu: Geschenk-Vorschläge in der Galerie 🎁
Über der Galerie steht jetzt eine Leiste: „Das schicken deine Zuschauer am
häufigsten — und es passiert nichts damit." Die Prüfung dahinter schaut an allen
Stellen nach, an denen ein Geschenk verdrahtet sein kann (Trigger-Regel,
Geschenk-Menü, Glücksrad, Slot, Ziehung, Karussell) und liest die Widget-Felder
aus der Typdefinition — ein künftiges Widget mit Geschenk-Feld ist damit
automatisch mit erfasst. Ausgeschaltete Regeln und Regeln ohne Aktion zählen
bewusst nicht. Ein Klick auf „Aktion drauf" führt direkt zum Geschenk, das ✕
blendet einen Vorschlag dauerhaft aus.

### Besser: Die Trigger-Seite ist wieder überschaubar 🎛️
- Regeln sind **zugeklappt** und nach Auslöser **gruppiert**; jede Gruppe hat
  einen Schalter „alle an/aus" (praktisch, wenn beim Talk-Stream alle
  Geschenk-Sounds stören sollen). Die Satzzeile „WENN … DANN …" bleibt immer
  sichtbar, Regeln mit einem toten Ziel klappen von selbst auf.
- Aus einem Import übernommene Regeln zeigten „IRGENDEIN Gift", weil TikFinity
  das Geschenk als **Nummer** speichert. Die Nummer wird jetzt in den Namen
  aufgelöst, ist in der Bedingungsliste sichtbar und über denselben
  Geschenk-Auswähler änderbar wie der Name.
- Eine neue Regel bekommt sofort eine Aktion (statt „tut nichts").
- Beim Tippen wird nicht mehr bei jedem Buchstaben die komplette
  Einstellungsdatei neu geschrieben. Beim Verlassen der Seite, beim Schließen
  des Fensters und **vor jedem Regel-Test** geht der Stand zwingend raus — sonst
  hätte man aus einem Tempo-Problem einen Datenverlust gemacht.
- Widget-Ebenen in den Aktionslisten kommen jetzt aus **allen** Overlay-Profilen,
  nicht nur aus dem aktiven.

## [0.45.1] — 2026-07-31

Ergebnis einer Prüfung, bei der zuerst die offiziellen Anleitungen der
eingesetzten Technik nachgelesen und dann der Code dagegengehalten wurde.

### Behoben: Geschenke im Verbindungsmodus „Direkt" 🎁
TikTok hat die Struktur seiner Geschenk-Daten umbenannt, und die App las nur die
alte Schreibweise. Wer den Modus „Direkt" nutzt, bekam dadurch alles falsch:
Combos zählten vielfach, Coins blieben auf 0 (Coin-Glas und Ziel-Balken tot),
jedes Geschenk hieß nur noch „gift" — womit **keine einzige Geschenk-Regel**
mehr griff — und kein Ereignis hatte einen Zuschauer dran (leere Bestenlisten).
Im Standard-Modus „Cloud" war und ist alles korrekt; die App versteht jetzt
beide Schreibweisen und ist damit auch für eine künftige Umstellung gerüstet.

### Behoben: Zweiter App-Start holt das Fenster nach vorn 🪟
Liegt die App im Infobereich, ist ihr Fenster versteckt — ein Klick auf die
Verknüpfung bewirkte dann sichtbar gar nichts.

### Behoben: Feuerwerk, Kanone und Coin-Glas können sich nicht mehr aussperren 🎆
Stolperte eines dieser Widgets ein einziges Mal beim Zeichnen, war es für den
Rest des Streams tot — ohne eine Zeile im Log. Dieselbe Absicherung, die das
Glücksrad seit v0.45.0 hat.

### Behoben: OBS klopft nicht mehr endlos an — und hängt nicht mehr ewig 🔌
Lehnt OBS die Verbindung ab (falsches Passwort, Sitzung beendet), versucht es
die App jetzt im Minutentakt statt alle 8 Sekunden — und findet trotzdem von
selbst zurück, sobald du es in OBS in Ordnung bringst. Antwortet die Gegenstelle
gar nicht, bricht der Versuch nach 12 Sekunden ab, statt für immer auf
„Verbinde…" stehen zu bleiben (OBS wäre sonst den Rest des Streams tot).

### Behoben: Sounds können die Warteschlange nicht mehr blockieren 🔊
Blieb ein Sound beim Laden hängen, wartete die Sprachausgabe ewig auf sein Ende
— ab da blieb es still. Jetzt wird die Warteschlange freigegeben, sobald sich
20 Sekunden lang nichts mehr tut. Außerdem werden Sounds und Ansagen mit
korrekter Längenangabe ausgeliefert, damit die Wiedergabe ihre Dauer kennt.

### Behoben: Einstellungen scheitern nicht mehr stumm ⚙️
Konnte die App deine Einstellungen nicht speichern (z.B. weil ein Virenscanner
oder ein Backup-Programm den Ordner blockiert), wirkten sie im Fenster — und
waren nach dem Neustart spurlos weg. Jetzt sagt die App Bescheid.

### Sicherer: Deine Daten überleben auch einen Stromausfall 💾
Alle Dateien (Einstellungen, Punkte, Layouts, Profile, Statistik) werden jetzt
über einen gemeinsamen Weg gespeichert, der das Betriebssystem anweist, sie
wirklich auf die Platte zu schreiben statt nur in den Zwischenspeicher. Dabei
kam heraus, dass eine der Dateien — welches Profil aktiv ist — als einzige
ungeschützt geschrieben wurde.

### Unter der Haube
Tests und Programmbau laufen jetzt auf derselben Node-Fassung, die auch in der
fertigen App steckt. Vorher prüften sie mit einer älteren Version — Sicherungen,
die es nur in der neueren gibt, wurden dabei stillschweigend übergangen.

## [0.45.0] — 2026-07-31

### Behoben: OBS trennte sich alle 8 Sekunden 🔌
Ein Klick ins URL- oder Passwort-Feld der OBS-Einstellungen genügte — schon riss die Verbindung für den Rest des Streams im Dauertakt kurz ab. In genau diesen Sekundenbruchteilen verpufften Szenenwechsel und Quellen-Schaltungen aus deinen Triggern **stumm**: Das Geschenk kam, im Stream passierte nichts. Ursache: Beim Verbinden schließt OBS zuerst die alte Verbindung, und die App legte daraufhin einen Wiederholungs-Timer, der die frische Verbindung wieder abriss.

### Behoben: Laufendes Quiz/Bingo/Boss verschwand nach jedem Update 🎲
Ein App-Update lädt deine Browser-Quelle automatisch neu — mitten im Stream. Der Spielstand kam danach nicht zurück, weil die App ihn schickt, bevor die Widgets überhaupt da sind. Jetzt wird er nachgereicht.

### Behoben: Trigger beim Overlay-Start liefen ins Leere 🎬
Feuerte ein Trigger genau während des Aufbaus, passierte im Stream nichts — und im Log stand die **falsche** Ursache („liegt in einem anderen Layout"). Aktionen warten jetzt, bis die Widgets stehen. Läuft die Warteschlange über, sagt die App das jetzt, statt still zu verwerfen.

### Behoben: Rad, Coin-Glas und Feuerwerk konnten sich selbst aussperren 🎡
War die Ebene im Overlay ausgeblendet, konnte sich das Glücksrad beim ersten Dreh dauerhaft blockieren: Es drehte nie wieder, die App führte die Gewinn-Aktion aber weiter aus, und im Log stand kein Wort dazu. Gleiches Muster im Coin-Glas (sehr flach gezogen) und im Feuerwerk (nach wenigen Geschenken tot, dazu unnötige Dauerlast). Zusätzlich: Rad und Automat tauschen ihre Felder nicht mehr mitten in der Drehung aus — sie blieben sonst auf einem anderen Feld stehen als dem, das die App ausgelost hatte.

### Behoben: Combos zählten als ein einziges Geschenk 🌹
Eine 50er-Rosen-Combo erhöhte die Coins um 50, den Geschenk-Zähler aber nur um 1. Ein „Geschenk-Ziel 100" füllte sich deshalb praktisch nie, und der Gift-Chip zeigte weniger an als der Geschenkzähler direkt daneben. **Hinweis:** Geschenk-Zahlen ab diesem Update sind nicht mit älteren vergleichbar — Coins und Punkte bleiben unverändert.

### Behoben: Streams standen doppelt in der Analyse 📊
Beim Beenden landete die Session in der Historie — und beim nächsten „Live" noch einmal. Wochen-, Monats- und Jahressummen waren dadurch zu hoch, die Stream-Anzahl auch.

### Behoben: Ein neuer Stream startete mit den alten Zahlen 🔢
Wer die App nach dem Stream schloss und Stunden später neu streamte, begann mit vollem Coin-Glas und halb gefülltem Ziel-Balken — vor allen Zuschauern. Die App unterscheidet jetzt sauber zwischen „Neustart mitten im Stream" (weiterzählen) und „neuer Stream" (bei null anfangen). Und: Ein fertiger Stream kann nicht mehr verloren gehen, egal wie du die App verlässt.

### Behoben: Testereignisse von außen waren gar keine Tests 🧪
Die Schnittstelle `POST /api/test-event` hat Punkte verteilt, Geschenke dauerhaft in deinen Katalog geschrieben (inklusive „Erstsender") und laufende Aufnahmen verunreinigt. Jetzt verhält sie sich wie der Test-Knopf in der App: Trigger, Overlay, Sounds und Zähler reagieren, deine echten Daten bleiben sauber.

### Behoben: Spotify meldete „Verbunden" und spielte trotzdem nichts 🎵
Hattest du der App im Spotify-Konto den Zugriff entzogen, blieb der Status grün, das Widget für immer leer und die Steuerung wirkungslos — ohne einen Hinweis. Jetzt trennt die App sauber und sagt dir, dass du dich neu anmelden musst. Außerdem kann nach dem Abmelden kein alter Song mehr zurückkommen und stehen bleiben.

### Behoben: Karten-Ziehung wurde ausgelöst, ohne dass jemand Karten sah 🎴
Kam ein zweites Auslöser-Geschenk, während die Ziehung noch lief, lehnte das Widget ab — die App führte die Gewinn-Aktion (Sound, Punkte, Challenge) aber trotzdem aus. Beide Seiten entscheiden jetzt nach derselben Regel.

### Behoben: Die Trigger-Seite brauchte 4 Sekunden zum Öffnen ⏳
Wer Streamer.bot mit Authentifizierung nutzt, wartete bei jedem Öffnen — die Seite hing an einer Anfrage, die nie beantwortet wird. Und wird eine Streamer.bot-Aktion ohne Verbindung ausgelöst, steht der Grund jetzt im Log, statt dass einfach nichts passiert.

### Behoben: Verzögerte Aktionen aus dem alten Stream 🔁
Nach „Session zurücksetzen" oder beim Start eines neuen Streams konnte noch ein Alert oder Sound mit dem Namen aus dem vorherigen Stream aufploppen.

### Neu: Die empfohlene Größe der Browser-Quelle steht direkt am Link 📐
Oben neben den Link-Knöpfen, in der Diagnose und in der Startklar-Liste — und in der Meldung beim Kopieren. Diese Größe musst du in OBS (Breite/Höhe) bzw. TikTok Live Studio (benutzerdefinierte Auflösung) von Hand eintragen. Stimmt sie nicht, wird dein Overlay verkleinert und mittig eingepasst, und deine Widgets sitzen nicht mehr dort, wo du sie gebaut hast.

## [0.44.1] — 2026-07-30

### Behoben: Persönliche Intro-Videos liefen nie 🎬
Das Widget für Begrüßungsvideos hat die Aufgabe angenommen und nichts getan — und zwar von Anfang an. In der App stand trotzdem „Intro abgespielt", und der Zuschauer galt danach als erledigt, hätte also auch beim nächsten Betreten keins bekommen. Doppelt unsichtbar.

### Behoben: Karten-Ziehung brach mittendrin ab 🎴
Der Geschenke-Slider lädt seine Daten im Hintergrund nach. Fiel das in eine laufende Ziehung, wurde sie abgeräumt — ohne Gewinner, ohne Niete, ohne Ton. Der Nachbau wartet jetzt, bis die Ziehung durch ist.

### Behoben: Overlay konnte einfrieren 🧊
Ging beim Aufbau eines Layouts etwas schief, verarbeitete das Overlay ab da **gar keine Ereignisse** mehr. Es sah normal aus, reagierte aber auf nichts — kein Geschenk, kein Follow, kein Chat. Nur ein Neuladen der Browser-Quelle half.

### Behoben: Sprachausgabe konnte dauerhaft verstummen 🔇
Stolperte das Vorlesen an einer Stelle, wurde die Warteschlange nie wieder angeschoben. Nachrichten liefen weiter hinein, vorgelesen wurde nichts mehr — bis zum Neustart der App.

### Neu: Die App sagt, wenn etwas ins Leere läuft 🔍
Bisher meldete sie „Aktion ausgeführt", auch wenn im Stream nichts passierte. Jetzt steht im Log, **warum**:

- Widget liegt in einem anderen Layout als dem angezeigten
- Widget ist ausgeblendet
- gar kein Overlay verbunden
- Geschenk steht nicht in der Liste dieses Widgets
- Rad oder Automat drehen schon

Und beim Start listet sie auf, welche Karten-Ziehungen scharf sind und auf welches Geschenk sie warten. Wer eine ausbleibende Animation sucht, sieht die Ursache jetzt in Sekunden statt sie zu raten.

### Unter der Haube
Der Verschlüsselungs-Hinweis im Log nennt auf Windows jetzt „DPAPI" statt „unknown".

## [0.44.0] — 2026-07-30

### Behoben: Bestenliste wurde bei wenigen Einträgen riesig 🔍
Wenn die rotierende Bestenliste auf eine Ansicht mit nur einem oder zwei Einträgen umschaltete — am Stream-Anfang, oder bei „Top Gewinner" mit einem einzigen Gewinner —, blies sich der Inhalt auf ein Vielfaches auf: In einem 420×400-Kästchen wurde das Profilbild **263 statt 33 Pixel** groß, und der Name samt Coins-Zahl flog ganz aus dem Bild. Übrig blieben ein Riesen-Kreis und eine Riesen-Zahl ohne jede Information.

Ursache: Die Zeilen teilten sich die verfügbare Höhe auf. Bei einer Zeile bekam diese eine also alles — und Rang-Kasten, Profilbild und Krone wuchsen ungebremst mit. Jetzt gibt es eine Obergrenze, die sich an der Widget-Höhe orientiert. Bei vielen Einträgen bleibt alles wie vorher.

Nebenbei sind zwei ältere Fehler mitverschwunden: Im „Banner"-Stil ragte der Inhalt bei einem Eintrag 55 Pixel aus dem Kästchen, im „Siegel"-Stil wurde eine Zeile 428 Pixel hoch — in einem 400 Pixel hohen Kästchen.

### Neu: Die App hat ein Gesicht 🎨
bOtExE Studio lief bisher mit dem Electron-Standardsymbol — dem grauen Atom, das jede zweite App hat. Jetzt trägt sie überall ihr eigenes:

- **Programmsymbol** in Taskleiste, Fenster, Startmenü und im Installer
- **Startbild** beim Öffnen, statt ein paar Sekunden „passiert da was?"
- **Symbol im Infobereich** in einer eigenen, vereinfachten Fassung — bei 16 Pixeln übersteht kein Verlauf und kein Schatten die Verkleinerung, deshalb ist es dort bewusst flach und kontraststark gezeichnet

### Neu: Deine Zugangsdaten liegen nicht mehr offen auf der Platte 🔐
Bisher standen dein TikTok-Login, die API-Schlüssel, das OBS-Passwort und die Stimmen-Zugänge im Klartext in `settings.json`. Wer die Datei in die Hände bekam — über ein Backup-Programm, einen Cloud-Ordner oder einen geteilten Rechner — konnte sich damit als **du** bei TikTok ausgeben.

Diese Angaben werden jetzt vom Betriebssystem verschlüsselt (Windows bindet sie an dein Benutzerkonto). Eine kopierte Datei nützt woanders nichts mehr.

Du musst nichts tun: Beim nächsten Speichern zieht die App alles von selbst um. Die harmlosen Einstellungen bleiben lesbar, damit man bei der Fehlersuche weiter hineinschauen kann.

### Neu: Das X schließt nur noch das Fenster 🪟
Das Fenster wegzuklicken hat bisher die ganze App beendet — mitten im Stream waren damit **alle Overlays in OBS** weg, weil der Overlay-Server in diesem Programm läuft.

Jetzt legt sich bOtExE Studio beim Schließen unten rechts neben die Uhr und läuft weiter. Rechtsklick auf das Symbol → *Beenden*, wenn du wirklich Schluss machen willst. Beim ersten Mal erklärt dir ein kurzer Hinweis, wo die App hin ist.

Wer das alte Verhalten lieber mag: Einstellungen → *Beim Schließen weiterlaufen lassen* abschalten.

### Neu: Nach dem Ruhezustand wieder verbunden 😴
Ging der Stream-PC schlafen, sah die App danach „verbunden" aus, bekam aber keine Ereignisse mehr — auffallen tat das erst, wenn das erste Geschenk nicht ankam.

Jetzt wird vor dem Einschlafen sauber getrennt und nach dem Aufwachen automatisch wieder verbunden (mit ein paar Sekunden Vorlauf, bis das WLAN wieder steht). Klappt es nicht, sagt die App Bescheid, statt still zu schweigen.

## [0.43.1] — 2026-07-29

### Behoben: Ebenen-Liste war bei vielen Widgets unbrauchbar
Die neue Liste wuchs über ihren Rahmen hinaus und schob sich über die Einstellungen darunter — Schrift lag auf Schrift, und bedienen ließ sich dort nichts mehr. Ab etwa zehn Widgets trat das auf.

Die Liste ist jetzt sauber begrenzt und scrollt, wenn mehr Widgets da sind als hineinpassen.

### Unter der Haube
Electron und einige Entwickler-Werkzeuge auf den aktuellen Stand gebracht.

## [0.43.0] — 2026-07-29

### Neu: Ebenen-Liste im Overlay-Editor 🎛️
Liegt ein großes Widget über den anderen — ein bildschirmfüllendes Gift-Feuerwerk zum Beispiel —, ließ sich das Darunterliegende nicht mehr anklicken. Und den „Sichtbar"-Haken gab es nur in den Eigenschaften des *ausgewählten* Widgets: Zum Ausblenden musstest du es also erst treffen können.

Die neue Liste in der rechten Spalte ist **immer** da und zeigt alle Widgets:

- **👁 Auge** — aus- und einblenden, ohne das Widget vorher treffen zu müssen
- **🔒 Schloss** — das gesperrte Widget bleibt sichtbar, fängt aber keine Klicks mehr ab. Der Klick geht ans Widget **darunter**. Genau das löst das Feuerwerk-Problem.
- **⌃ ⌄ Pfeile** — Reihenfolge ändern; oben in der Liste heißt oben im Bild
- **🗑** — direkt entfernen

Beim Drüberfahren leuchtet das passende Widget auf der Fläche auf.

### Neu: Eigene Seite „Bilder & Videos"
Der Import lag bisher nur im Overlay-Editor, versteckt in den Eigenschaften eines Medien-Widgets. Wer ein Intro-Video hinzufügen wollte, musste erst ein Widget anlegen — und einen Überblick über seine Dateien gab es gar nicht.

Jetzt eine eigene Seite unter *Medien*: hinzufügen, suchen, Vorschau (Videos spielen beim Drüberfahren), löschen.

**Löschen zeigt vorher, wo die Datei überall hängt** — als Intro welcher Zuschauer, in welchen Widgets, in welchen Trigger-Regeln. Ohne diese Warnung verschwindet ein Intro still und fällt erst im Stream auf.

### Neu: MOV-Dateien — mit ehrlicher Prüfung
MOV ließ sich bisher gar nicht hinzufügen. Jetzt schon, aber mit einem wichtigen Zusatz: Die Endung sagt nichts darüber, ob ein Video wirklich läuft. **MOV mit H.264 spielt, MOV mit HEVC (der iPhone-Standard) oder ProRes nicht.**

Deshalb wird jedes neue Video einmal wirklich angespielt. Klappt es nicht, erklärt ein Hinweis warum und was zu tun ist — statt dass im Stream ein schwarzer Kasten steht.

### Behoben: Die Suche war in der halben App unzuverlässig
Jede Seite hatte ihren eigenen Filter. „Glucksrad" ohne Umlaut fand nichts, „gift jar" nichts, ein Tippfehler nichts — und zwar je nach Seite unterschiedlich.

**Zuschauer, Geschenke, Trigger und Sounds** suchen jetzt genauso tolerant wie die Widget-Palette. Dabei gleich erweitert:

- **Zuschauer** findest du auch über die TikTok-Kennung
- **Trigger** über ihren Klartext-Inhalt: `sound` findet alle Regeln mit Sound, `glücksrad` alle, die das Rad drehen, `rose` alles rund um das Geschenk

### Behoben: Geschenk-Auswähler war unbrauchbar geworden
Beim Auswählen eines Geschenks standen hunderte Fan-Club-Abzeichen **fremder** Streamer ganz oben — über 4000 der 5726 bekannten Geschenke sind solche Abzeichen, alle für 1 Coin, und sortiert wurde nach Preis. Wer die Geldpistole suchte, hat sich durchgescrollt.

Jetzt zuerst deine eigenen Geschenke, dann die bekannten, ganz zuletzt die fremden Abzeichen. Und unter der Liste steht, dass man einfach tippen kann — auch deutsch und mit Tippfehlern.

### Kleinigkeiten
- Die Auswahl eines Bildes im Widget ließ sich zwar entfernen, der Knopf war aber winzig und grau — jetzt ein **X** direkt auf der gewählten Kachel.

## [0.42.0] — 2026-07-29

### Neu: Auswertung deiner Streams
Eine eigene Seite, die deine vergangenen Streams vergleicht: Verlauf als Balken pro Stream, stärkster Stream mit Datum, **starke Wochentage** — und während du live bist: *„4.200 Coins — 38 % über deinem Schnitt"*.

Zwei Dinge macht die Seite bewusst **nicht**: Ein Wochentag zählt erst ab zwei Streams (sonst wäre ein einzelner guter Abend „dein bester Tag"), und Schwankungen unter 10 % gelten als stabil statt als „Trend".

### Neu: Persönliches Intro beim Betreten 🎬
Jedem Zuschauer lässt sich ein eigenes Video oder Bild zuweisen (unter *Zuschauer*) — das läuft jetzt auf Wunsch, **wenn er den Stream betritt**. Pro Stream einmal, auch wenn jemand mehrfach rein- und rausgeht.

Dazu: Vorschau-Knopf zum Ansehen, einstellbares Ein- und Ausblenden (mit Schwung, sanft oder hart), und ein Hinweis, falls kein Medien-Widget im Overlay liegt — vorher passierte in dem Fall einfach nichts.

**Wichtig behoben:** Ein Medien-Widget ohne festes Medium zeigte im Stream dauerhaft „🎬 Kein Medium gewählt". Für Intros ist genau das der Normalfall — der Platzhalter erscheint jetzt nur noch im Editor.

### Neu: Dein Ranglisten-Platz 🏆
TikTok schickt bei jedem Live deinen aktuellen Platz mit — wir haben ihn nie abgeholt. Jetzt steht er auf der Live-Seite, mit Restzeit bis Rundenende. Stehen mehrere Ranglisten an, zeigt die Karte die beste.

### Neu: Verlaufs-Kurven und System-Ampel
Bei Coins und Likes zeigt eine Mini-Kurve den **Zuwachs** der letzten halben Stunde. Der reine Gesamtstand steigt schließlich immer und sieht auch bei totem Stream nach Erfolg aus.

Daneben eine Ampel für **Live · Overlay · Ansagen**. Die wichtigste ist „Overlay": Ist keine Browser-Quelle verbunden, laufen zwar alle Widgets — aber niemand sieht sie.

### Neu: Vorlesen erst ab einer Teamherz-Stufe
Unter *Stimme* neu einstellbar. TikTok liefert die Stufe mit; kommt sie bei einer Nachricht ausnahmsweise nicht mit, wird trotzdem vorgelesen — lieber einmal zu viel, als einen echten Unterstützer stumm zu schalten.

### Behoben und verbessert
- **Sound-Stopp:** Ein versehentlich ausgelöster Dauer-Sound ließ sich bisher nur durch Abwarten beenden. Jetzt gibt es einen **STOPP**-Knopf im Soundboard und oben in der App. Und ein frisch importierter Sound plärrt nicht mehr sofort los.
- **Widgets über den Rand ziehbar:** Ein Widget darf jetzt halb aus dem Bild ragen (ein Rest bleibt greifbar).
- **Widget-Suche:** „Glucksrad" ohne Umlaut fand nichts, „gift jar" auch nicht. Jetzt verzeiht die Suche Schreibweise, Trennzeichen und Tippfehler.
- **Drei fehlende Einstellungen** ergänzt: Schadensliste beim Stream-Boss, eigenes Wort beim Ziel-Countdown, Akzentfarbe bei Emojify.
- **Anleitungen:** Jedes Chat-Spiel hat jetzt ein aufklappbares „So funktioniert's" mit den echten Chat-Befehlen. Die Spotify-Einrichtung ist Schritt für Schritt erklärt, samt der typischen Fehlermeldungen.

### Unter der Haube: Fehler im Overlay sind endlich auffindbar
Stolperte ein Widget, stand im Log nur „onEvent" — bei zwanzig Widgets nicht zuzuordnen. Jetzt steht dort **welches** Widget, mit dem Namen, den du ihm gegeben hast.

Und ein Auffangnetz für Fehler in Animationen: Die liefen bisher an allen Sicherungen vorbei und landeten nur in der Browser-Konsole, die im Stream niemand sieht — eine Animation blieb einfach stehen, ohne jede Spur im Log.

## [0.41.1] — 2026-07-28

### Overlay startet wieder leichtgewichtig
Seit 0.41.0 kennt die App alle 5000+ TikTok-Geschenke — dadurch wurde die Geschenk-Liste, die Widgets beim Start holen, deutlich größer. Fünf Widget-Arten (Geschenk-Menü, Gambling-Automat, Bingo, Geschenk-Zähler, Befehls-Karussell) holten sie **jede für sich**: bei mehreren Widgets in OBS *und* TikTok Live Studio summierte sich das auf mehrere Megabyte, immer mit demselben Inhalt.

Jetzt holen sich alle Widgets eines Overlays die Liste **gemeinsam, einmal**. Nebenbei zuverlässiger: Vorher konnten zwei Widgets unterschiedliche Stände erwischen.

## [0.41.0] — 2026-07-28

### Geschenk-Bilder erscheinen jetzt überall (wichtig)
Ein Geschenk ließ sich in der App mit Bild auswählen — im Stream zeigte dasselbe Geschenk dann ein **graues Platzhalter-Kästchen**. Es sah aus, als sei das Widget kaputt, dabei stimmte die Einstellung.

Der Grund: Die App kennt intern **alle 5726 TikTok-Geschenke samt Bild**, gab dieses Wissen aber nur ihrem eigenen Fenster und nie den Overlay-Widgets. Jetzt sehen beide dasselbe. Ohne Zutun, ohne Klick.

Zusätzlich: Schickt TikTok bei einem Geschenk mal kein Bild mit, wird es nachgeschlagen — davon profitieren **Coin-Glas, Gift-Feuerwerk, Gift-Kanone, Gift-Alert, Activity-Feed** und alle anderen, die das Bild direkt aus dem Ereignis nehmen.

### Behoben: Geschenke wurden an sechs Stellen unterschiedlich erkannt
**Glücksrad, Gambling-Automat, Lucky-Card, Geschenk-Schlacht, Bingo** und **Befehls-Karussell** verglichen Geschenknamen buchstabengenau. Ein Apostroph, ein Bindestrich oder ein doppeltes Leerzeichen — und dasselbe Geschenk passte nicht mehr. Das Rad drehte nicht, obwohl der Sound daneben spielte; die Bingo-Zelle hakte sich nie ab.

Alle sechs vergleichen jetzt so tolerant wie der Rest der App.

### Neu: Deutsche Geschenknamen im Overlay (abschaltbar)
Unter *Einstellungen → Geschenke* neu: **„Deutsche Geschenknamen im Overlay"**. Aus (Standard) sehen deine Zuschauer die Namen wie in ihrer eigenen TikTok-Ansicht (*Finger Heart*); an sehen sie den deutschen Namen (*Fingerherz*) — und **deine eigenen Umbenennungen** aus der Geschenke-Galerie.

Deine Trigger und Zuordnungen bleiben davon unberührt.

### Neu: Geschenk-Bilder-Paket für den Offline-Betrieb
In der Geschenke-Galerie lädt der Knopf **„Bilder laden"** einmalig alle Geschenk-Bilder auf deinen Rechner (36 MB). Nötig ist das nicht mehr — die Bilder kommen jetzt von selbst. Es macht dich nur unabhängig von TikToks Servern. Eigene Bilder werden dabei nie überschrieben.

Wer eigene Bilder hat, kann sie weiterhin selbst ablegen (*Einstellungen → Geschenk-Bilder öffnen*), benannt nach dem Geschenk — Schreibweise egal, führende Nummern wie `0001_Rose.png` werden erkannt.

### Behoben: Kleinigkeiten
- **Drei fehlende Einstellungen ergänzt:** Schadensliste beim Stream-Boss abschaltbar, eigenes Wort für die Einheit beim Ziel-Countdown, Akzentfarbe bei Emojify.
- **Absturzberichte:** Es steht jetzt in den Einstellungen, ob der Melder wirklich läuft — samt Knopf für eine Testmeldung. Vorher war das nicht erkennbar.
- **Log-Rauschen weg:** Die Vorschau in der App meldete eine Warnung, sobald man das Fenster wegklickte. Das ist normal und keine Warnung mehr.
- **Ehrlichere Auskunft**, warum manche Geschenke keine Bilder haben (die vollständige Liste gibt TikTok nur gegen Aufpreis heraus).

### Unter der Haube
Vier neue automatische Prüfungen wachen künftig darüber, dass Fenster und Overlay dasselbe wissen, dass kein Regler ohne Wirkung bleibt und dass keine Einstellung ohne Regler existiert.

## [0.40.0] — 2026-07-28

### Behoben: Laufende Spiele überlebten keinen Overlay-Neustart (wichtig)
Lud deine Browser-Quelle neu, war ein **laufendes Quiz, Bingo oder der Stream-Boss weg** — mitten im Spiel. Besonders ärgerlich: Bei einem App-Update lädt die Quelle automatisch neu. Jetzt holt sich das Overlay den aktuellen Spielstand zurück und macht da weiter, wo es war.

### Behoben: Aktionen konnten still verschwinden
Die Aktionen **Automat drehen**, **Karte ziehen** und **Challenge starten** waren dem internen Prüfer unbekannt — beim Einspielen einer Sicherung konnten sie deshalb kommentarlos aus deinen Regeln entfernt werden. (Gleiche Ursache wie bei den Bedingungen in 0.39.4.)

### Behoben: Weiteres
- **Umfrage-Widget:** Die Einstellung „automatisch neue Runde" zeigte *aus*, das Widget verhielt sich aber wie *an*.
- **Sicherungen werden vollständig geprüft:** Bisher wurden beim Einspielen nur Regeln, Befehle, Einlösungen und Panel-Knöpfe kontrolliert — alle übrigen Einstellungen (Mischpult, Sprachausgabe, Punkte, Verlosung, OBS …) gingen ungeprüft durch.
- **OBS und Streamer.bot** zeigten nach einem Fenster-Neustart „Aus", obwohl sie verbunden waren.
- **Geschenke-Galerie** verglich Geschenk-Namen anders als der Rest der App — dieselbe Ursache wie fehlende Animationen.

### Unter der Haube: weniger Stellen, an denen etwas auseinanderlaufen kann
Ein Großteil der Fehler der letzten Tage hatte dieselbe Wurzel: **dasselbe Wissen wurde an mehreren Stellen gepflegt** und lief dann auseinander. Diese Stellen sind jetzt zusammengeführt (Geschenk-Vergleich, Zeit-Vorgaben, Adressen, Freigabelisten), und **automatische Prüfungen schlagen künftig Alarm**, sobald zwei Seiten nicht mehr zusammenpassen — bevor es jemandem im Stream auffällt.

## [0.39.4] — 2026-07-27

### Behoben: Regeln verloren still ihre Beschränkung (wichtig)
Eine Trigger-Regel, die **nur bei einem bestimmten Geschenk** auslösen sollte, konnte diese Beschränkung beim Importieren oder Prüfen **verlieren** — und danach bei **jedem** Geschenk feuern. Dasselbe betraf Regeln für Like-Meilensteine und für den allerersten Follow. Ohne Fehlermeldung, ohne sichtbare Änderung.

### Behoben: Sicherung konnte deine Schlüssel überschreiben
Beim Erstellen einer Sicherung werden Zugangsschlüssel (z. B. der KI-Schlüssel) korrekt **weggelassen**. Beim **Einspielen** einer Sicherung waren sie aber nicht geschützt — eine fremde oder ältere Datei konnte deine lokalen Schlüssel überschreiben. Beim Import bleiben deine gespeicherten Schlüssel jetzt in jedem Fall erhalten.

### Behoben: Profile vermischten ihre Overlays
Alle Profile teilten sich denselben Ablageort. Nach einem Profilwechsel blieben die Overlays des vorherigen Profils sichtbar — und konnten beim nächsten Speichern **ins falsche Profil geraten**. Jetzt sauber getrennt.

### Behoben: Weiteres
- **„Offline", obwohl der Live-Wächter lief:** Die Statusmeldung ging verloren, bevor die Oberfläche zuhörte. „Verbinden" löste dadurch eine zweite, überflüssige Verbindung aus.
- **Key-Assistent konnte sich selbst sperren:** Zwei gleichzeitige Prüfungen konnten einen veralteten Schlüssel speichern und das Eingabefeld blockieren.
- **Eine defekte Aktion legte mehr lahm als sich selbst:** Ein fehlerhafter Eintrag bei Punkte-Einlösungen oder Panel-Knöpfen konnte die **gesamte** Verarbeitung der betroffenen Chat-Nachricht abbrechen. Solche Einträge werden jetzt beim Speichern und beim Einspielen geprüft.
- **Update-Hinweis verschwand:** War ein Update schon geladen und das Fenster startete neu, kam der Hinweis „Jetzt neu starten" nie wieder — das Update blieb ungenutzt liegen.

### Neu: Einstellungen, die es vorher nur intern gab
- **Quiz:** Live-Stimmenbalken ein-/ausschaltbar
- **Geschenke-Slider:** Zieh-Dauer der Lucky-Card einstellbar
- **Follow-Alert:** auswählbar, worauf reagiert wird (Follow / Abo / Teilen)
- **Aktions-Fenster:** sechs neue Felder für Warteschlange, Wiederholungs-Schutz und Sound

## [0.39.3] — 2026-07-27

### Behoben: App startete manchmal gar nicht mehr (wichtig)
War der Netzwerk-Anschluss belegt, den bOtExE Studio für das Overlay braucht (Port 27415), **startete die App überhaupt nicht** — kein Fenster, keine Fehlermeldung, nichts. Sie hätte eigentlich auf den nächsten freien Anschluss ausweichen sollen, kam aber nie so weit.

Typische Auslöser: ein hängengebliebener Rest der App nach einem Absturz, oder ein anderes Programm, das denselben Anschluss belegt. Jetzt weicht die App wie vorgesehen aus und läuft normal weiter.

**Falls die App bei dir zuletzt „einfach nicht mehr aufging": Das war vermutlich genau das.**

### Neu: Warnung, wenn im Stream nichts vom Overlay ankommt
Drei Situationen, in denen bisher **still gar nichts** zu sehen war, meldet die App jetzt aktiv:
- **Anderer Anschluss als üblich** → deine bereits eingerichtete OBS-Quelle zeigt ins Leere. Mit einem Knopf **„Link neu kopieren"** direkt behoben.
- **Du bist live, aber keine Overlay-Quelle ist verbunden** → im Stream ist nichts vom Overlay zu sehen. (Erst nach drei Minuten, damit kurze Aussetzer nicht nerven.)
- **Der TikTok-Studio-Link antwortet nicht mehr** → kann mitten im Stream passieren (Router, VPN, DNS). Betrifft nur, wer diesen Weg nutzt.

Alle Hinweise lassen sich wegklicken und verschwinden von selbst, sobald das Problem behoben ist.

## [0.39.2] — 2026-07-27

### Behoben: Geschenke-Tafel feierte nicht mehr
Ein Geschenk kam an, der Trigger feuerte (Sound/Ansage) — aber die **Geschenke-Tafel zeigte keine Animation**. Grund: Stand die Tafel auf „Automatisch aus meinen Geschenk-Triggern", wurden **selbst ausgewählte Geschenke stillschweigend verworfen**. Betroffen war vor allem, wer einen Trigger über eine **Coin-Schwelle** laufen lässt (statt über den Geschenk-Namen) — daraus lässt sich kein Geschenk ableiten, der Eintrag verschwand. Jetzt ergänzen deine eigenen Einträge die automatischen, statt ersetzt zu werden.

### Behoben: Overlay im Stream
- **Profilwechsel kam nicht an:** „Als Standard setzen" erreichte eine bereits laufende OBS-/TikTok-Studio-Quelle nicht — sie zeigte still weiter das alte Overlay.
- **Geister-Alerts:** Nach jedem Neustart oder kurzen Verbindungsabbruch wurde das **letzte Geschenk erneut gefeiert**, obwohl es längst durch war.

### Behoben: Sprachausgabe
- **Absturzberichte gingen nie raus** — sie wurden zu spät gestartet, deshalb kam trotz Zustimmung nie eine Meldung an. (Betrifft nur die Fehlersuche, keine persönlichen Daten.)
- **Alles doppelt angesagt:** Hatte ein Geschenk einen eigenen Ansage-Trigger, sagte die automatische Ansage dasselbe noch einmal.
- **Kein langer Anlauf mehr:** Antwortet der Online-Vorlese-Dienst dauerhaft nicht, wird er 10 Minuten übersprungen und sofort die lokale Stimme genutzt — statt bei **jeder** Ansage erneut ~19 Sekunden zu warten.

### Behoben: Widgets & Testen
- **Geschenk-Glas:** Die Münz-Animation lief im Hintergrund weiter, auch nachdem das Widget entfernt war.
- **Like-Herzen:** Eigene Emojis folgten dem Textgrößen-Regler nicht.
- **Geschenke-Slider:** Die eingestellte Zieh-Dauer der Lucky-Card wurde ignoriert (immer 3 Sekunden).
- **Regel testen:** Jeder Test zählte als *neuer* Zuschauer — dadurch stand im Top-Gifter fünfmal „Test-Zuschauer" statt einmal. Außerdem weist die App jetzt darauf hin, wenn beim Testen **kein Overlay verbunden** ist (dann hörst du Sounds, siehst aber keine Animation).

## [0.39.1] — 2026-07-27

### Behoben: Auto-Update ging nicht mehr (dringend)
Mit 0.39.0 schlug die Update-Suche mit „Command failed: 4294967295" fehl — Updates kamen nicht mehr an. Ursache war die in 0.39.0 eingeführte Umstellung auf Delta-Pakete: Der Update-Dienst kommt mit der dadurch veränderten Versionsliste nicht zurecht und verweist auf eine Paketdatei, die es nicht gibt. Die Umstellung ist zurückgenommen — Updates funktionieren wieder wie gewohnt.

**Nur falls die App bei dir noch auf 0.39.0 hängt:** einmal die aktuelle Setup-Datei von der GitHub-Releases-Seite herunterladen und drüber installieren, danach läuft das automatische Update wieder von allein.

*(Updates laden damit vorerst wieder das komplette Paket. Die Ersparnis holen wir später sauber nach — sie darf das Update nicht gefährden.)*

## [0.39.0] — 2026-07-26

### Neu: „Was ist neu?" nach dem Update ✨
Nach einem Update zeigt dir die App jetzt kurz, **was sich geändert hat** — direkt beim Start, aus dieser Änderungsliste. Hast du mehrere Updates übersprungen, siehst du alle Einträge dazwischen. Bei einer frischen Installation bleibt es still (da führt dich die Willkommens-Tour). Zum Nachlesen: **Einstellungen → „Was ist neu?"**.

### Besser: Updates laden nur noch die Änderungen
Bisher hat die App bei **jedem** Update das komplette Paket (~150 MB) heruntergeladen — auch wenn sich kaum etwas geändert hatte. Ab jetzt werden zusätzlich **Delta-Pakete** veröffentlicht, sodass nur noch die tatsächlichen Änderungen geladen werden. Spürbar ab dem nächsten Update.

## [0.38.0] — 2026-07-26

### Behoben: Sprachausgabe bleibt nicht mehr stumm 🔊
Wenn der Online-Vorlese-Dienst hakte, wartete die App bis zu **30 Sekunden** und sagte dann gar nichts — selbst wenn eine **lokale Stimme** längst fertig eingerichtet war. Jetzt:
- **Schneller aufgeben statt hängen** (7 statt 12 Sekunden, 2 statt 3 Versuche).
- **Automatisch auf die lokale Stimme ausweichen**, wenn der Online-Dienst nicht antwortet — die läuft ohne Internet weiter.
- **Klare Meldung statt Stille**, wenn wirklich nichts geht (mit Tipp, eine lokale Stimme vorzubereiten).

### Neu: Feineinstellung je Stimme — endlich wirken die Regler ⚙️
Bisher gab es feste Regler für Tempo und Tonhöhe, die **nur bei den Online-Stimmen** etwas taten — bei einer lokalen Stimme passierte gar nichts. Jetzt zeigt die Stimme-Seite **nur die Regler, die deine gewählte Stimme wirklich kann**, jeweils mit Erklärung und „Auf Standard zurücksetzen":
- **Lokal (Piper):** Tempo, Ausdruck, Aussprache-Variation, Pause zwischen Sätzen
- **Edge (online):** Tempo, Tonhöhe, Lautstärke
- **OpenAI:** Tempo und HD-Qualität · **Amazon Polly:** Neural-Qualität · **ElevenLabs:** Stabilität, Ähnlichkeit, Stil

Die Einstellungen werden **pro Anbieter** gemerkt — du kannst deine lokale und deine Online-Stimme also unterschiedlich einstellen. Bisherige Tempo-/Tonhöhe-Werte werden automatisch übernommen.

### Behoben: Einstellungen, die nach dem Neustart weg waren
Zwei Einstellungen wurden beim Speichern still verworfen und fielen bei jedem Start zurück:
- **Die Mischpult-Regler** (Gesamt- und Kanal-Lautstärken, auch für die Sprachausgabe).
- **Die Zustimmung zu anonymen Absturzberichten** — deshalb kam die Nachfrage nach jedem Neustart erneut, und es wurde nie ein Bericht gesendet.

## [0.37.1] — 2026-07-26

### Behoben: Bedien-Felder wieder in richtiger Breite + Geschenke-Liste repariert
- **Geschenke-Liste im Geschenk-Menü:** Die Einträge-Liste („Geschenke + was sie auslösen") war zerrissen — ein Feld wurde 100 % breit und hat die Zeilen gesprengt. Jetzt fitten die Zeilen wieder sauber ins Panel.
- **Challenge-Timer verständlich:** Die optionale Challenge-Dauer war nur ein kryptisches kleines „Min"-Kästchen. Jetzt eine klar beschriftete Zeile („⏱ Challenge-Timer: \_ Min") mit kurzer Erklärung darunter.
- **~14 Eingabefelder app-weit** (u. a. in Zuschauer, Stimme, Galerie, Trigger) wurden fälschlich in voller Breite gezeigt, obwohl sie schmal sein sollten — Ursache war eine CSS-Ebenen-Reihenfolge, jetzt behoben. Betrifft nur die Bedienoberfläche, nicht die Overlays.

## [0.37.0] — 2026-07-26

### Neu: die Glücks-/Gambling-Familie — Geschenke lösen Spiele aus 🎰
Vier neue Wege, wie ein Geschenk im Stream etwas Zufälliges auslöst — alle mit **echtem Zufall** (zentral entschieden, gleich auf allen Overlay-Quellen, nichts manipuliert):
- **Glücksrad per Geschenk:** Ein gewähltes Geschenk lässt das Rad drehen und lost ein Feld aus. Neu: die Felder können automatisch aus deinen Geschenk-Triggern kommen, und auf Wunsch feuert das ausgeloste Feld seine Aktion von selbst (Häkchen, Standard aus).
- **Challenge-Timer im Geschenke-Slider:** Häng an ein Geschenk eine Challenge mit Dauer (z. B. „1 Min still sein") — kommt das Geschenk, läuft auf dem Eintrag ein animierter Countdown. Mit klassischem `00:00`-Ziffernblatt, drei Optiken (Einfach/Balken/Ring) und wählbarer Platzierung (prominenter Vordergrund oder kompakt in der Ecke). Nachsenden legt Zeit drauf (bis 10 Min).
- **Gambling-Automat (neu):** Ein Spielautomat mit 3 Walzen aus deinen Geschenken. Ein Geschenk lässt die Walzen drehen, mit einstellbarer **Gewinnchance** wird zufällig ein Geschenk gezogen — bei Gewinn wird es ausgelöst (Aktion + Challenge).
- **Lucky-Card im Slider:** Eine animierte Karten-Ziehung direkt im Geschenke-Slider — ausgelöst per Geschenk **oder** Chat-Befehl (z. B. `!lucky`), mit Gewinnchance. Der Gewinn löst die gezogene Karte aus.

### Besser: Bedienoberfläche endlich gut lesbar
- **Auswahl-Felder & Buttons sichtbar:** Selects, Eingabefelder und Buttons hoben sich kaum vom dunklen Hintergrund ab — jetzt mit klar abgehobener Fläche und sichtbarem Rand (app-weit).
- **Einheitliche goldene Section-Überschriften** auf allen Seiten und in den Widget-Menüs.
- **Sekundär-Text kräftiger:** Feld-Labels, Beschreibungen, Nav-Rubriken und Fußzeilen sind deutlich besser lesbar.

Für Entwickler: neue Actions `spin_slot`/`lucky_draw`/`start_gift_challenge`; gemeinsame `itemsFromRules(...).filter(it=>it.text)`-Filterung über Rad/Automat/Slider/Server für Index-Parität; geteilter Zufalls-/Aktivierungs-Pfad (`slot-gift.ts`/`lucky-draw.ts`), Countdown-Kern `gift-countdown.js`.

## [0.36.0] — 2026-07-26

### Besser: Listen-Felder sind jetzt echte Listen (Glücksrad, Laufband, Umfrage)
Felder, in die man früher alle Einträge in **eine** Zeile mit `|` oder `,` getrennt tippen musste, sind jetzt eine richtige Liste — **eine Zeile pro Eintrag**, mit Plus zum Hinzufügen, X zum Entfernen und Pfeilen zum Sortieren. Betrifft die **Glücksrad-Preise**, die **Laufband-Nachrichten** und die **Umfrage-Antworten**. Vorbefüllte Beispiele bleiben, lassen sich aber sofort intuitiv anpassen. Gespeichert wird weiter im alten Format — bestehende Overlays bleiben unberührt.

## [0.35.0] — 2026-07-26

### Neu: anonyme Absturzberichte (Sentry) — mit Zustimmung, ohne Geheimnisse
Stürzt bei dir etwas ab, kann die App jetzt eine anonyme Meldung senden (was, wo, welche Version) — damit Fehler auffallen, die sonst niemand meldet. Wichtig:
- **Nur mit deiner Zustimmung.** Beim ersten Start fragt die App einmal; ohne „Ja" wird das Fehler-System gar nicht erst geladen, es geht nichts raus. Jederzeit unter *Einstellungen → Feedback & Fehler melden* umschaltbar.
- **Keine persönlichen Daten, keine Keys.** Ein Filter entfernt vor dem Senden alles Sensible — Nutzer-Identität, Zugangsdaten und alles, was wie ein Schlüssel aussieht (eulerstream-, Google/Gemini-, OpenAI-Keys, Tokens). Das ist mit festen Tests abgesichert, damit es nie aufweicht.

Für Entwickler: `@sentry/electron`, Haupt- und Renderer-Prozess über einen gemeinsamen Geheimnis-Filter (`scrubEvent`), Zustimmung im Einstellungs-Schema (`telemetry`), gated beim Start.

## [0.34.0] — 2026-07-25

### Neu: Premium-Effekte für jedes Widget (ein Häkchen)
Eine zuschaltbare Gestaltungs-Ebene, die für **alle** Widgets gilt: mehr Tiefe (Lichtkante, weicher farbiger Schein unter Geschenk- und Profilbildern), ruhig atmende Bewegung im Leerlauf und ein deutlicher Effekt in dem Moment, in dem etwas passiert — beim Chat die neue Nachricht, beim Stream-Boss der eintreffende Schaden, beim Ziel das Erreichen. Zahlen laufen tabellarisch und springen beim Hochzählen nicht mehr. Ohne Häkchen ändert sich nichts — bestehende Overlays bleiben unberührt. Im Schnell-Modus schaltet sich die Dauerbewegung automatisch ab.

### Übersichtlicheres Optionen-Panel
Die Einstellungen eines Widgets standen bisher als eine lange Scroll-Wand untereinander, jede mit dauerhaft offenem Erklär-Absatz. Jetzt in drei aufklappbare Blöcke sortiert — **Position & Größe**, **Inhalt & Verhalten**, **Aussehen** (eingeklappt, das sind die selteneren Feineinstellungen). Die Erklärungen liegen hinter einem dezenten **?** und erscheinen erst auf Klick. Kein Feld geht verloren — es wird nur ruhiger.

### Geschenk-Menü: Auslöse-Animation und mehr Kachelformen
Schickt jemand wirklich eines der Geschenke, springt die Tafel auf diesen Eintrag, er ploppt auf, bekommt Leuchtrand und Lichtstreif, und oben erscheint „von <Name>". Vorher war die Tafel ein reiner Aushang. Dazu neue Kachelformen fürs Laufband — von **Breit** über **Quadrat** (kleine Vierecke wie die TikTok-Geschenkablage) bis zu drei Fassungen mit eigener Handschrift und eigenem Auslöse-Effekt: **Wucht**, **Vitrine** (edel) und **Aufkleber** (verspielt).

### Einstellungen aufgeräumt — keine wirkungslosen Regler mehr
- Der **Action-Screen** hatte zweimal „Größe": jetzt „Karten-Format" (die Karte) und „Textgröße" (der Inhalt).
- Beim **Geschenk-Menü** verschwinden Felder, die im aktuellen Modus nichts tun (z.B. „Stil" nur bei Rotation, „Tempo" nur beim Laufband).
- **Ein Lautstärke-Master statt zwei:** der Regler auf der Sounds-Seite und der Mixer-Master waren getrennt und multiplizierten sich („leise trotz vollem Mixer"). Jetzt derselbe Wert — verlustfrei umgestellt, bei niemandem wird es lauter oder leiser.
- Wo ein Widget die Farbe aus Design, Theme oder Spielzustand bezieht (Gold-Zahlen, X/O-Farben, Rad-Segmente), fällt das wirkungslose **Textfarbe**-Feld weg. Größe und Schriftart sind jetzt überall sauber angebunden.
- **Spotify:** der Platzhalter für ein fehlendes Album-Cover war kaputt (unsichtbare Note) — behoben.

### Für Entwickler
- **AGENTS.md** (tool-neutrale Bauanleitung), **CLAUDE.md** und ein projektinterner Skill bündeln die Konventionen und Fallstricke des Projekts.
- Abhängigkeiten aktualisiert (React, ws, tiktok-live-connector, GitHub-Actions); größere Tooling-Upgrades folgen als eigene, geprüfte Migration.

### Drei Kachelformen, bei denen die Schrift ÜBER dem Geschenk liegt
Bisher mussten sich Geschenkbild und Text den Platz teilen — die Wirkung („was löst es aus") blieb dadurch zwangsläufig klein. Neu liegt die Schrift als eigene Ebene über dem Bild und darf es bewusst anschneiden:
- **Überlagert** — die Wirkung groß quer über dem unteren Teil des Geschenks, mit kräftiger Kontur. Name klein oben links, Preis oben rechts.
- **Untertitel** — eine farbige Bauchbinde am unteren Rand wie im Fernsehen; das Geschenk ragt darüber hinaus. Zweizeilig, wenn der Text länger ist.
- **Banderole** — ein schräges Band quer über dem Geschenk, wie ein aufgeklebter Sticker.

Damit ist die Wirkung drei- bis viermal so groß wie vorher und bleibt auch verkleinert auf einem Handy lesbar.

Alle Maße hängen an der Bandhöhe, nicht an der Schriftgröße — sonst wüchsen die Kacheln bei 1,5× Textgröße aus dem Band heraus.

Beim Entwerfen mit **echten TikTok-Geschenkbildern** geprüft (Galaxy, Hat and Mustache, Rose, Doughnut, Lion) und dabei mehrere Fehler gefunden und behoben: Name und Preis-Marke überlappten sich oben, die Bauchbinde kürzte längere Texte statt umzubrechen, das schräge Band ragte über die Kachel hinaus, und bei „Überlagert" wurde „Pumpe wegwerfen" um den letzten Buchstaben gekappt.

Wichtig bei „Überlagert": das **Geschenk bleibt sichtbar**. Der Text sitzt am unteren Rand auf einem weichen Verlauf statt quer über der Bildmitte — er bekommt seinen Kontrast, das obere Zweidrittel des Geschenks bleibt frei.

### Vier animierte Hintergründe fürs Laufband
Wählbar unter *Hintergrund des Laufbands*: **Schimmer** (ruhig, ein Lichtstreif wandert darüber), **Welle** (Farbverlauf wandert durch), **Streifen** (schräge Streifen laufen mit) und **Aurora** (zwei weiche Farbwolken driften gegenläufig).

Bewusst keine Videodatei, sondern reine CSS-Verläufe in Bewegung: nichts muss mitgeliefert werden, und es läuft auch im schwachen Browser von TikTok Live Studio flüssig, weil nur Verlaufsposition und Verschiebung animiert werden.

## [0.33.1] — 2026-07-25

### Vier Kachelformen fürs Geschenk-Laufband
Die Einträge waren auch nach dem letzten Umbau noch breit. Neu wählbar unter *Kachelform im Laufband*:
- **Breit** (Standard, unverändert) — Geschenk links, Name und Wirkung daneben. 4 Einträge gleichzeitig.
- **Quadrat** — kleine Vierecke wie in der TikTok-Geschenkablage: Geschenk, Preis als Eck-Marke, darunter Name und Wirkung. **10 Einträge gleichzeitig.**
- **Etikett** — die Wirkung groß daneben, Name und Preis als Band auf dem Geschenkbild. 6 gleichzeitig, beste Lesbarkeit der Wirkung.
- **Ablage** — nur Geschenk und Preis, sonst nichts. Am kompaktesten, zeigt dafür bewusst **nicht**, was das Geschenk auslöst.

Alle Maße hängen an der Bandhöhe statt an der Schriftgröße — sonst wüchse ein „Quadrat" bei 1,5× Textgröße aus dem Band heraus.

Beim Bauen gemessen statt geschätzt: im Quadrat berührte die Wirkungszeile die Kachelkante (77 px Text in 84 px Kachel, 1 px Überstand unten). Korrigiert. In der Ablage blieb ohne bekannten Coin-Preis eine leere Pille als dunkler Klecks stehen — entfernt.

## [0.33.0] — 2026-07-25

### Die Textgrößen-Einstellung wirkt endlich
Sie war **komplett wirkungslos** — nachgemessen: 52,0 px auf dem Bildschirm bei 0,7×, 1,0× und 1,5×. Der Zoom rendert(e) den Inhalt in umgekehrter Größe und skalierte ihn zurück; seit die Widgets ihre Schrift an ihrer Box messen (v0.32.0), hoben sich beide Effekte exakt auf.

Jetzt ist die Größe ein **Faktor**, den jedes Widget in seine Basisgröße multipliziert — der kann sich nicht selbst aufheben. Umgesetzt in allen 38 Widgets mit Textanteil, beim Glücksrad bis in die gezeichnete Segmentschrift. Beispiel Zähler: 36,4 / 52,0 / 78,0 px statt dreimal 52,0.

Zwei Widgets bekommen den Regler neu, weil sie sehr wohl Text zeigen: **Herz-Regen** (Namen an den Herzen) und **Coin-Glas** (Coin-Anzeige, Zielbalken). Bei Feuerwerk und Kanone bleibt er bewusst weg — deren Text liegt auf Canvas.

Bei 1,5× lief anfangs an zehn Stellen etwas über. Behoben, indem die Widgets weniger zeigen statt abzuschneiden: das **4-Gewinnt**-Brett schrumpft, wenn die Textzeilen wachsen, das **Galgenmännchen** deckelt seine Karte, und der **Stream-Boss** blendet in sehr flachen Kästchen die Schadensliste aus.

### Zoomstufe der App bleibt erhalten
Strg +/− vergrößerte die Oberfläche bisher nur bis zum nächsten Start. Jetzt wird sie gemerkt, in zehn Stufen von 60 % bis 200 %. (Die eingebauten Zoom-Befehle von Electron lösen kein Änderungs-Ereignis aus — über sie wäre nie etwas gespeichert worden, ausgerechnet bei Menü und Tastenkürzel. Deshalb steuert die App die Stufen jetzt selbst.)

### „Rahmen ausblenden" taugt jetzt wirklich etwas
Die Einstellung gab es schon, aber ohne Panel stand heller Text auf hellem Videobild und verschwand. Jedes Widget wurde in diesem Zustand auf hellem Hintergrund geprüft und bekommt dort, wo nötig, eine Textkontur — nur im rahmenlosen Fall, das normale Aussehen ändert sich nicht.

Dabei kam heraus, dass eine globale Regel *alle* Rahmen löschte und damit auch die, die die **Form tragen**: Neonröhre, Kassenbon-Trennlinien, Automatenrahmen. Zurückgeholt. Bei Stilen, bei denen die Fläche die Gestaltung IST (Podest, Vitrine, Neonschild, Flammensäule, Quittung, Comic-Knall, Arcade, Highscore), bleibt „Rahmen ausblenden" bewusst außen vor.

Repariert wurde außerdem, was ohne Panel als Rest stehen blieb: graue Schatten-Kleckse bei Chat, Gift-Feed und Activity-Feed, ein roter Bogen beim Zähler, und beim Galgenmännchen hatte die Einstellung gar keine Wirkung.

### Geschenk-Menü überarbeitet
Die drei Optiken sind jetzt echte Entwürfe statt schlichter Boxen:
- **Sammelkarte** — Kartenblatt mit Innenrahmen, Akzent-Ecken, wanderndem Hologramm-Glanz und geprägtem Gold-Preis.
- **Preistafel** — Kreidetafel im Holzrahmen: Name links, gepunktete Führungslinie, Preis rechts wie auf einer Speisekarte.
- **Leuchtreklame** — dunkle Blende mit doppelter Neonröhre, glühender Schrift und leichtem Flackern.

Das **Laufband** zeigt keine langen Pillen mehr, sondern kompakte Kacheln (Geschenk links, Name und Wirkung zweizeilig rechts) auf einem durchgehenden Banner, über das ein Lichtstreif wandert. Dadurch sind mehrere Einträge gleichzeitig zu sehen statt eineinhalb.

**Neu: eine Auslöse-Animation.** Schickt jemand wirklich eines der Geschenke, springt die Tafel auf diesen Eintrag, er ploppt auf, bekommt Leuchtrand und Lichtstreif, und oben erscheint „von <Name>". Vorher war die Tafel ein reiner Aushang und reagierte gar nicht.

### Bedienung des Geschenk-Menüs
Die Eigenschaften-Spalte ist nur ~230 px breit; Geschenk-Auswahl und Textfeld standen nebeneinander, sodass vom Platzhalter nur „Auslöser/Te" übrig blieb. Jede Zeile hat jetzt zwei Ebenen — Auswahl oben, Text darunter, beide über die volle Breite — plus **Pfeile zum Umsortieren** (die Reihenfolge bestimmt, wie die Tafel durchwechselt) und eine Zeilennummer.

### Neu: Überlauf-Prüfer in der CI
Der Fehler aus v0.32.0 saß in 32 von 43 Widgets und fiel erst im Livestream auf. `npm run widget-check` misst jetzt jedes Widget in sechs Boxgrößen und läuft bei jedem Bau mit (~26 s). Rot wird nur, was sichtbar aus der Box ragt; bauartbedingtes Abschneiden (Laufbänder, einfliegende Alerts) wird nur berichtet. Er fängt auch Syntaxfehler in Widget-Dateien — die rutschten bisher durch Lint und Typecheck hindurch.

### Kleinigkeiten
- **Umfrage:** maß ihre Schrift an der kurzen Seite — Frage 14 px neben fingerdicken Balken. Jetzt 20 px, Antworten 16,5 px.
- **Sport-Ticker, Quiz, Stream-Boss, Spotify:** zu blasse Grautöne und zu kleine Deckel angehoben.
- **Spotify:** der Cover-Platzhalter aus v0.32.0 war kaputt — die Note war unsichtbar, weil das JS den CSS-Verlauf überschrieb.
- **Geschenk-Menü im Laufband:** der Name schrumpfte auf null und war unsichtbar.

## [0.32.0] — 2026-07-25

### Widgets halten sich endlich an ihr Kästchen
Beim Zahlen-Raten fiel auf, dass der Inhalt über das eingestellte Kästchen hinauslief und oben wie unten abgeschnitten wurde. Dahinter steckte ein Fehler, der **32 der 43 Widgets** betraf: fast alle setzen `container-type` auf ihrer Wurzel (richtig für die Kinder darin) und benutzen in derselben Regel die Basis-Schriftgröße in Container-Einheiten — ein Element kann seinen eigenen Container aber nicht abfragen, also maßen diese Einheiten den **Bildschirm** statt der Widget-Box. Beim Zahlen-Raten ergab das eine Basisschrift von 27,6 px statt 15,7 px. Behoben an einer Stelle: die Overlay-Laufzeit zeichnet die Widget-Box jetzt als Container aus.

Dazu ein Messwerkzeug, das jedes Widget in sechs Boxgrößen prüft (winzig bis sehr breit/sehr hoch) und unterscheidet, ob Inhalt sichtbar heraussteht oder weggeschnitten wird. Alle gefundenen Fälle sind behoben:
- **Listen passen ihre Zeilenzahl an die Box an.** Chat, Gift-Feed, Activity-Feed und Sport-Ticker zeigen jetzt so viele Zeilen, wie ganz hineinpassen, statt stur die eingestellte Höchstzahl zu rendern und den Rest anzuschneiden. Im Standardformat 420×360 sind das 6 vollständige Chat-Nachrichten statt 8 angeschnittener; wird das Kästchen größer gezogen, kommen sie zurück.
- **Medien-Widget:** Der Platzhalter „Kein Medium gewählt" lief in *jeder* Größe über — er hatte volle Höhe plus Rahmen plus Innenabstand, aber kein `box-sizing`.
- **Galgenmännchen, 4 Gewinnt, Stream-Boss** ragten in sehr kleinen Kästchen heraus (zu hohe Mindestgrößen), **Bestenliste** und **Sport-Ticker** schnitten Zeilen ab, **Textfeld** wurde in schmal-hohen Kästchen zu groß.

### Neu: Geschenk-Menü
Die Preistafel deines Streams — sie zeigt den Zuschauern, welches Geschenk was auslöst. Zwei Darstellungen: **eins nach dem anderen** groß eingeblendet (mit echtem Gift-Bild, Coin-Preis und Fortschrittspunkten) oder als **durchlaufendes Band**. Drei Optiken, freier Text pro Geschenk.

Der eigentliche Clou: Die Tafel kann sich **automatisch aus deinen Triggern speisen**. Statt alles doppelt zu pflegen, liest sie deine Geschenk-Trigger und zeigt „Rose → Konfetti-Regen, Galaxy → Glücksrad". Änderst du einen Trigger, zieht die Tafel nach. Dafür gibt es eine neue, token-geschützte Route, die bewusst **nur** Regelname, Geschenk-Bedingung und die Art der Aktionen liefert — niemals Aktions-Parameter, in denen Sound-Pfade, OBS-Szenen oder Streamer.bot-IDs stecken. Der Selbsttest prüft das jetzt dauerhaft mit.

Das bestehende **Befehl-Karussell** ist damit die kleine Schwester des Geschenk-Menüs und liegt als dessen Variante in „Gifts & Ziele" statt in „Ambient & Deko".

### Sechs neue Optiken für Top-Gift und Top-Streak
Die beiden waren die letzten Widgets ohne Stil-Auswahl.
- **Top-Gift:** *Podest* (Gift auf goldener Siegertreppe im Spotlight-Kegel), *Vitrine* (hinter Glas im Schaukasten mit graviertem Messingschild), *Neonschild* (Leuchtreklame mit doppelter Neonröhre).
- **Top-Streak:** *Flammensäule* (die Combo brennt höher, je größer sie wird), *Quittung* (Kassenbon mit Zackenkante und Barcode), *Comic-Knall* (Combo in einem gezackten Explosionsstern).

Der bisherige Look bleibt in beiden Fällen Standard — bestehende Overlays verändern sich nicht.

### Sonstiges
- Spotify zeigt einen gezeichneten Platzhalter, wenn kein Album-Cover geladen ist (vorher ein leeres graues Quadrat).
- Die [Widget-Galerie](docs/widgets.md) ist neu aufgenommen: die alten Bilder entstanden noch ohne den korrekten Container und zeigten teils falsche Schriftgrößen.

## [0.31.0] — 2026-07-25

### Widgets passen sich jetzt wirklich ihrer Größe an
Zieht man ein Widget im Overlay größer, blieb die Schrift bisher bei vielen einfach klein — die Karte wurde leer statt größer. Ursache waren feste Pixelgrößen und die Einheit `cqmin`, die an der *kurzen* Seite misst: ein breiter Ziel-Countdown von 760×130 landete dadurch bei ~14 px und ließ 87 % der Fläche ungenutzt. Umgestellt wurden **Zähler, Größtes Gift, Top-Combo, Ziel-Countdown, Ziel-Balken, Geschenkzähler, Coin-Glas, Countdown, Subathon, Hype-Train, Stat-Chips, Bestenliste, Punkte-Board, Wechsler, Chat, Gift-Feed, Activity-Feed, Gift-Alert, Follow-Alert, Verlosung, Coin-Schlacht, Laufband, Befehls-Karussell, Social-Wechsler, Sport-Ticker, Umfrage, Quiz, Zahlen-Raten, TicTacToe, 4 Gewinnt, Galgenmännchen, Spotify und Medien**. Der Ziel-Countdown wächst im Standardformat von 14 auf 46 px.

Bei Laufbändern hängt die Schrift jetzt an der Höhe statt an der kürzeren Seite, bei Spielbrettern bleibt das Feld quadratisch. Drei Widgets (Laufband, Befehls-Karussell, Social-Wechsler) hatten gar keinen Größen-Bezug gesetzt — deren Schrift klebte immer am Minimalwert.

### Profilbilder fallen nicht mehr ins Leere
Fehlte ein Profilbild — im Live oft, weil TikTok keine URL liefert oder das CDN sie blockt —, zeigten **sieben** Widgets einen schwarzen Kreis. Jetzt erscheint der Anfangsbuchstabe auf einer aus dem Namen abgeleiteten Farbe, auch wenn das Laden erst *scheitert*. Betrifft Bestenliste, Punkte-Board, Wechsler, Chat, Gift-Feed, Activity-Feed, Gift-Alert, Stream-Boss, Herz-Regen und Gift-Kanone. Das Spotify-Widget bekommt denselben Schutz für fehlende Album-Cover.

### Behobene Fehler
- **Gift-Kanone und Feuerwerk rechneten die Zeit rückwärts.** Die Zeitdifferenz war nur nach oben begrenzt; durch das Rennen zweier Zeitquellen konnte sie negativ werden. Folge: die Kanone zeigte einen wachsenden gelben Klumpen (der Mündungsblitz wuchs auf einen Radius von ~60.000 px) und die Partikel verglühten nie, sondern liefen rückwärts.
- **Glücksrad:** Die Beschriftungen der linken Radhälfte standen auf dem Kopf.
- **Bingo:** Das Häkchen verdeckte das erfüllte Feld komplett — man sah nicht mehr, *was* erfüllt wurde. Jetzt ein kleiner Eck-Badge, Text bleibt lesbar. Die Gewinnlinie wurde außerdem schräg statt waagerecht gezeichnet, wenn sie während der Neuwürfel-Drehung berechnet wurde.
- **Geschenkzähler:** Der Fortschrittsring war reine Deko ohne Datenanbindung — bei 4 von 15 sah er aus wie voll.
- **Coin-Glas:** Das eingestellte Ziel war toter Code und wurde nirgends angezeigt.
- **Action-Screen:** Die Krone im Titel wurde vom Farbverlauf entfärbt.
- **Stream-Boss:** Die Akzentfarbe wurde von der HP-Ampel überschrieben.
- **Emojis** flogen nach Bildschirm- statt Widget-Maß und wurden in kleinen Boxen sofort abgeschnitten.
- **4 Gewinnt** hatte Spaltennummern in blassem Weiß, auf hellem Video praktisch unsichtbar; gleiches Muster bei Galgenmännchen, Sport-Ticker und Ziel-Balken behoben.

### Keine leeren Kästen mehr im Editor
Wer ein Widget platziert, sah bei vielen nur eine leere Fläche und konnte Größe und Position nicht beurteilen. Am schlimmsten: **Medien-Widget und Hype-Train waren im Editor komplett unsichtbar**. Ergänzt wurden Vorschauen für Sport-Ticker (mit Demo-Spieltag), Medien, Zahlen-Raten, Größtes Gift, Top-Combo, Ziel-Balken, Geschenkzähler, Coin-Glas, Hype-Train, Stat-Chips, Bestenliste, Punkte-Board, Wechsler, Chat, Gift-Feed, Activity-Feed, Follow-Alert, Gift-Kanone, Feuerwerk, Herz-Regen, Emojis, Glücksrad und Bingo.

### Übersichtlichere Widget-Liste
Ein Audit über alle 43 Widgets fand mehrere Gruppen, die sich für den Nutzer kaum unterscheiden. Statt sie zu löschen — das hätte bestehende Overlays zerrissen — zeigt die Palette nur noch den Anführer und klappt die Varianten darunter auf: drei Bestenlisten, zwei Ereignis-Listen, drei Ziel-Anzeigen, Countdown/Subathon, Quiz/Umfrage/Zahlen-Raten, TicTacToe/4 Gewinnt, die beiden Laufbänder und die beiden Effekt-Paare. Der Sport-Ticker liegt unter „Spezialfälle für Fortgeschrittene". **Die Suche findet weiterhin alles.**

### Neu
- **Galgenmännchen** hat einen zweiten Stil: statt Herzen baut sich an einem echten Galgen Stück für Stück die Figur auf (Standard bleibt „Herzen").
- **[Widget-Galerie](docs/widgets.md)** — alle 43 Widgets als Bild, nach Kategorien sortiert.
- Gift-Alert heißt jetzt „Neues Geschenk" statt englisch „Gift Alert"; Activity-Feed sagt „hat abonniert" statt „hat subscribed".

## [0.30.1] — 2026-07-25

### Deutsches Anwendungsmenü
Oben in der Fensterleiste stand bisher Electrons englisches Standard-Menü (*File · Edit · View · Window · Help*) mitten in einer deutschen App. Jetzt heißt es **Datei · Bearbeiten · Ansicht · Hilfe** — mit „Daten-Ordner öffnen", den Zwischenablage-Befehlen (an denen Strg+C/V hängen), Zoom/Vollbild und Direktlinks zu „Fehler melden" und den Neuerungen.

### Zwei gefährliche Klicks abgesichert
- **„Key löschen"** fragt jetzt nach — vorher war die komplette TikTok-Verbindung mit einem einzigen Klick weg, unwiederbringlich.
- **Verlosung zurücksetzen** fragt jetzt mit Teilnehmerzahl nach („12 Teilnehmer verwerfen?") — der Knopf sitzt direkt neben „Gewinner ziehen".

## [0.30.0] — 2026-07-25

### ✨ Starter-Overlay mit einem Klick
Ein leeres Overlay ist der unfreundlichste erste Eindruck, den die App machen kann. Auf dem leeren Canvas steht jetzt ein Knopf **„Starter-Overlay einfügen"**: Er legt in einem Rutsch **sechs sinnvoll platzierte Widgets** an — Live-Zähler, Ziel-Balken, Top-Gifter (in der neuen Treppen-Optik), Follow-Alert, Gift-Alert und Chat. Alles landet **innerhalb der sicheren TikTok-Zone** (nicht unter dem Kopfbereich, nicht in der Chat-Leiste) und ist frei verschiebbar. Funktioniert für Hoch- und Querformat.

### Einstellungen aufgeräumt
Die Einstellungsseite war eine Scrollwüste: 18 Karten untereinander, über 5000 Pixel lang — und dabei blieb auf einem breiten Fenster die halbe Fläche leer. Ab einer Fensterbreite von ~1280 px laufen die Karten jetzt **zweispaltig**: gleiche Inhalte, **halbe Scrollstrecke**, kein verschenkter Platz. Auf schmalen Fenstern bleibt alles wie gehabt einspaltig.

## [0.29.0] — 2026-07-25

### Acht weitere Optiken 🧾🕹️🔋⭕🏅📼⏱️💬
- **Punkte-Bestenliste**: „Kassenbon" (Papierstreifen mit Zackenkante, Schreibmaschinen-Schrift, gestrichelte Trennlinien) und „Highscore" (Spielhallen-Automat, schwarz mit Neon-Grün).
- **Ziel-Balken**: „Akku" (Batterie mit Pluspol, füllt sich in Blöcken, blitzt bei 100%) und „Ring" (kreisförmig mit Prozent in der Mitte — braucht kaum Fläche).
- **Bestenlisten-Wechsler**: „Siegel" (runde Wappen, Platz 1 in Gold) und „Kassette" (Retro-Tape mit Klebeetikett).
- **Activity-Feed** hatte bisher gar keine Stil-Wahl — jetzt „Zeitstrahl" (senkrechte Linie mit Punkten) und „Sprechblasen" (versetzte Blasen mit Zipfel).

### Deutsch statt Denglisch
Die Ereignis-Marken im Live-Feed heißen jetzt **GESCHENK, TEAMHERZ, GETEILT, ZUSCHAUER** statt GIFT/SUB/SHARE/VIEWER, „hat subscribed" wurde zu „hat ein Teamherz vergeben", und das kryptische **„Cooldown (s)"** heißt bei Triggern, Befehlen und Store jetzt einheitlich **„Höchstens alle … Sek."** — dieselbe Formulierung, die die Geschenke-Galerie schon nutzte.

## [0.28.0] — 2026-07-25

### Drei neue Optiken 🎬🃏🌡️
- **Bestenlisten-Wechsler → „Bauchbinde"**: wie eine TV-Unterzeile — farbiger Rangblock links, breiter dunkler Balken, großer Name, Wert als Chip rechts. Schiebt sich seitlich ein.
- **Bestenlisten-Wechsler → „Karte"**: jede Person auf einer eigenen Karte mit abgerundetem Profilbild, Platz 1 bekommt einen goldenen Rand.
- **Ziel-Balken → „Thermometer"**: senkrecht, füllt sich von unten nach oben. Spart Breite und passt damit deutlich besser ins TikTok-Hochformat als ein Querbalken.

## [0.27.0] — 2026-07-25

### Visueller Durchgang: alle 44 Widgets angeschaut — 6 Fixes
Erstmals konnten alle Widgets wirklich *angesehen* werden (auf Greenscreen-Hintergrund, also so wie sie über echtem Video wirken). Ergebnis:

- **Tic Tac Toe war fast unsichtbar** — Felder und Zahlen lagen als schwach durchscheinendes Weiß auf dem Video. Jetzt haben die Felder einen eigenen dunklen Grund und klar lesbare Zahlen.
- **Spotify & Giveaway zeigten im Editor nichts** — beide haben jetzt eine Vorschau-Demo (laufender Song bzw. Teilnehmer-Karten), damit man sie beim Platzieren überhaupt sieht. (Im echten Overlay bleiben sie im Leerlauf weiterhin unsichtbar — das ist so gewollt.)
- **„Rahmen ausblenden" zeigte immer „an"**, obwohl der Rahmen da war. Der Schalter kennt jetzt seinen echten Standard.
- **Gift-Feed und Bestenliste (Arcade)** hatten zu kleine Schrift für den Stream — Namen, Werte und Texte sind jetzt deutlich größer.
- **„Coin-Goal" → „Coin-Ziel"** (auch Like-, Follower- und Geschenk-Ziel) — kein Denglisch mehr im Overlay.
- Im Overlay-Editor heißen die Felder jetzt **„Abstand links/oben", „Breite", „Höhe"** statt `x`, `y`, `w`, `h`.

## [0.26.1] — 2026-07-23

### Fix: Duell-Spiel startete sich endlos neu (aus echtem Stream-Log)
Ein Duell (4 Gewinnt / Tic Tac Toe), das offen rumstand, öffnete alle 2 Minuten eine „frische Runde" — auch wenn nie jemand mitspielte. Über einen langen Stream summierte sich das zu hunderten unnötigen Neustarts (Log-Spam + ständiges Overlay-Reset). Jetzt öffnet ein Duell nur dann automatisch neu, wenn **wirklich jemand mitgespielt** hat (Runde abgebrochen). Ein nie benutztes Brett bleibt einfach sichtbar warten.

### Besser: gefeuerte Trigger landen jetzt auch im Datei-Log
Bisher waren ausgelöste Trigger nur in der Live-Karte sichtbar, nicht im Log. Damit man bei einer späteren Diagnose sieht, ob/welche Trigger live gefeuert haben, wird jede Auslösung jetzt auch ins Datei-Log geschrieben.

## [0.26.0] — 2026-07-23

### Mehr Listen- & Effekt-Designs 🪜🎆
- **Bestenlisten** (Top-Gifter / Top-Likes) haben zwei neue Stile: **Treppe** (jede Platzierung als eingerückter Balken — echte absteigende Treppe, Rang 1 in Gold ganz breit) und **Nummern** (reduziert, riesige Rang-Ziffern, kein Panel).
- **Feuerwerk** hat zwei neue Burst-Formen: **Spirale** (dreht sich wie eine Galaxie auswärts) und **Blume** (6 Blütenblätter) — zusätzlich zu Kugel/Herz/Stern.

## [0.25.0] — 2026-07-22

### Frische, wirklich unterschiedliche Widget-Designs 🎨
Die Themes sahen sich zu ähnlich (fast alle „dunkle Karte, andere Tönung"). Jetzt hat **jedes Theme einen eigenen Charakter** — eigene Form, Rand, Schriftart und Farbwelt statt nur Farbe:
- **Neon** (Cyber-Glow + Bungee), **Synthwave** (Retro-Pink/Lila), **Inferno** (Glut/Orange + Anton), **Terminal** (grün, Pixel-Schrift) — NEU
- **Sticker** (Comic + harte Kontur + Luckiest Guy), **Carbon** (harte schwarze Kante), **Holo** (echt irisierend), **Chrome** (poliertes Metall)
- Helle Themes **Mint, Vapor, Paper (Marker-Schrift), Bubblegum, Frost** — sauber lesbar
- Insgesamt **24 Themes**, jedes klar erkennbar. Im Dropdown mit Emoji + Kurzbeschreibung, dazu die Live-Design-Galerie.

## [0.24.0] — 2026-07-22

### TikFinity-Import: Overlay & Trigger kommen jetzt wirklich rüber 🔧
Zwei echte Probleme beim realen Import behoben:
- **Leeres Overlay nach dem Import:** Das importierte Layout wurde zwar angelegt, aber nicht als *aktiv* gesetzt (`activeLayoutId` zeigte noch aufs alte Profil) → das neue Profil zeigte nichts. Jetzt wird das TikFinity-Overlay direkt aktiviert.
- **Trigger „reagierten nicht sichtbar":** Deine TikFinity-Trigger waren oft *„Gift → zeig diese Animation/dieses Video"*. Die Grafiken sind TikFinity-Eigentum (nicht kopierbar), also gingen die Trigger vorher ihre sichtbare Wirkung verloren — manche fielen ganz weg. Jetzt liefert der Import **immer einen Gift- und Follow-Alert** mit, und solche Trigger feuern **stattdessen unseren Alert** (Gift-Bild + Spender). So macht „Gift → Reaktion" wieder etwas Sichtbares.

## [0.23.1] — 2026-07-22

### Fix: Einfügen ging nur mit Strg+V
Electron liefert von Haus aus **kein Rechtsklick-Menü** — darum ging „Einfügen" in Eingabefeldern nur per Strg+V, nicht per Rechtsklick. Jetzt hat die App ein **app-weites Kontextmenü** (Ausschneiden / Kopieren / Einfügen / Alles auswählen) in allen Feldern. Zusätzlich haben die **Key-Felder** (eulerstream & KI) jetzt einen eigenen **„Einfügen"-Knopf**, der den Key direkt aus der Zwischenablage übernimmt & speichert.

## [0.23.0] — 2026-07-22

### Fix: KI-Assistent lief in einen „Abrechnung"-Fehler 🔧
Google hat das bisherige Standard-Modell `gemini-2.0-flash` aus dem Gratis-Tier genommen (Kontingent = 0 → 429 „billing"-Fehler) und ältere 2.5-Modelle für neue Nutzer gesperrt. Dadurch bekam **jeder** KI-Wunsch diesen Fehler, obwohl der Key gültig war. Jetzt nutzt die App standardmäßig **`gemini-flash-latest`** (Alias aufs jeweils aktuelle Gratis-Flash-Modell), migriert alte gespeicherte Modellwerte automatisch, und zeigt bei Kontingent-Fehlern eine klare Meldung statt des kryptischen Google-Texts.

### Neu: Modell direkt in der App wählen 🤖
Beim Gemini-Assistenten gibt's jetzt ein **Dropdown mit den Modellen, die dein Key wirklich kann** (live abgerufen, auf die Text-Modelle gefiltert, „-latest"-Aliase oben) — kein Abtippen mehr. Standard bleibt **„✨ Automatisch (aktuelles Gratis-Modell)"** für den sorglosen Weg; wer will, wählt gezielt ein anderes.

## [0.22.1] — 2026-07-21

### Fix: 4 Gewinnt / Tic Tac Toe verschwanden nach Inaktivität
Ein Duell-Spiel wurde nach 2 Minuten ohne Eingabe komplett beendet — das Widget verschwand aus dem Overlay und musste **manuell neu gestartet** werden. Jetzt öffnet Inaktivität stattdessen eine **frische Runde**: Das Spiel bleibt sichtbar und offen für neue „!join", ohne Handgriff. Einzelspiele (Galgenmännchen) enden nach Inaktivität wie bisher.

## [0.22.0] — 2026-07-21

### Fokussierter Erst-Bildschirm 🎯
Die Live-Seite war vor dem Verbinden überladen — 7 Null-Statistiken, Chat-Spiele, Giveaway, Stream-Boss standen gleichberechtigt neben dem einen, das zählt: „starte hier". Jetzt sind diese **Live-Werkzeuge offline eingeklappt** (eine Leiste „Werden aktiv, sobald du verbunden bist" — aufklappbar für Neugierige), sodass der **Startklar-Check der Held** ist. Verbunden klappt alles automatisch auf. Der redundante Key-Warn-Absatz ist raus (der Startklar-Check führt eh dorthin). Die Test-Werkzeuge bleiben sichtbar — die laufen auch ohne Live durch die ganze Kette. Ergebnis: klarer „mach zuerst das"-Erst-Eindruck für Umsteiger.

## [0.21.1] — 2026-07-21

### Fix: Geschenke-Galerie „Letztes Live" zeigte alle Gifts
Die „Letztes Live"-Ansicht sammelte über mehrere Streams hinweg an — blieb die App zwischen zwei Lives offen (der neue Stream zählte als Reconnect), wurde die Markierung nie geleert, und irgendwann standen dort *alle* je erhaltenen Gifts. Jetzt hängt der Reset an der **Room-ID** (jeder Live = neuer Raum): Wechselt sie, wird „Letztes Live" geleert — robust gegen Reconnect und App-Neustart (gleicher Raum nach Neustart = Fortsetzung, kein versehentlicher Reset). Der angesammelte Zustand bereinigt sich beim nächsten Verbinden von selbst. Nebenbei: Master-Gift-Namen mit führenden Leerzeichen werden in der Anzeige getrimmt.

## [0.21.0] — 2026-07-21

### Coin-Glas: Bälle stapeln sich jetzt physisch 🪙
Die Geschenk-Bälle fallen nicht mehr an zufällige Stellen, sondern **sammeln sich als echter Haufen am Boden** — über eine Spalten-Höhenkarte, mit leichtem Abpraller beim Landen und Reinrollen in tiefere Lücken. Ergebnis: ein dichter, natürlich geformter Coin-Haufen wie bei TikFinity, aber ohne schwere Physik-Engine (läuft flüssig auch im OBS-/TikTok-Studio-Fenster). Größe pro Ball weiterhin nach Coin-Wert. Gilt für alle Glas-Formen.

## [0.20.0] — 2026-07-21

### Neu: Coin-Glas im TikFinity-Original-Look 🫙 (Umzugs-Welle 1)
Erste Welle „gleiche Optik wie bei TikFinity": Das **Coin-Glas** hat jetzt die Form **„Mason-Glas (TikFinity-Original)"** — originalgetreu nachgezeichnet (nicht ihre Grafik kopiert): breite Gewinde-Mündung, gerade Glaswände, gerundeter Boden, klares neutrales Glas und ihr Marken-Grau `rgba(40,40,40,.8)` als Badge/Toast-Pillen. Umsteiger finden ihr vertrautes Glas wieder — als Vektor sogar schärfer als das Original-PNG.

- Wählbar bei jedem Coin-Glas über **Form → „Mason-Glas (TikFinity-Original)"**.
- Der **TikFinity-Import** setzt diese Form automatisch aufs übernommene Coin-Glas → das importierte Overlay sieht sofort aus wie gewohnt.

Weitere Widgets (Goal-Bar, Chat, Top-Liste, Rad …) folgen Welle für Welle.

## [0.19.0] — 2026-07-21

### TikFinity-Import runderneuert — jetzt mit v4-Dateien & vollem Widget-Design
Der Import war seit TikFinitys neuem Dateiformat (`encVersion 4`) komplett kaputt — **jede aktuell exportierte `.tfc` wurde abgewiesen**. Jetzt geht sie wieder auf, und der Import holt deutlich mehr rüber:

- **v4-Entschlüsselung** ergänzt (v2/v3 laufen weiter). Aktuelle TikFinity-Exports importieren wieder.
- **Volle Widget-Designs statt nur Glücksrad+Social:** TikFinity v4 exportiert die kompletten Widget-Einstellungen — wir übernehmen jetzt **Coin-Glas, Chat-Box (mit deinen Farben & Schrift), angepasste Ziel-Balken (Titel, Ziel, Farben, Theme, Font), Top-Gifter-Liste** und mehr, in einem aufgeräumten Standard-Layout.
- **Gift-Trigger matchen jetzt zuverlässig:** über die stabile Gift-ID statt des lokalisierten Namens („Goldenes Gamepad" hätte nie ausgelöst).
- **Like-Schwellen bleiben erhalten** (TikFinitys „ab X Likes" → unsere `like_count_gte`), ebenso der **Cooldown pro Zuschauer** (`userCooldown`).
- **Eigene Sounds kommen mit:** neben myinstants.com jetzt auch deine auf TikFinitys CDN hochgeladenen Sounds.
- **Ergebnis-Dialog statt flüchtigem Toast:** zeigt übersichtlich, was übernommen wurde und was du manuell nachbauen musst (Lottie-Animationen, Videos) — plus **„Profil jetzt aktivieren"**.
- **Auffindbar gemacht:** eigene „Von TikFinity umziehen"-Karte in den Einstellungen samt Anleitung, wo du die `.tfc`-Datei exportierst.

### Trigger-Engine
- Neue Bedingung **`gift_id_is`** (Gift über die stabile TikTok-ID) und **`userCooldownMs`** (Cooldown pro Zuschauer, drosselt Spam einzelner Nutzer ohne die Regel global zu bremsen).

## [0.18.0] — 2026-07-21

### Neu: ✅ Startklar-Check — die Einrichtung hakt sich selbst ab
Auf der Live-Seite ersetzt eine **echte Checkliste** den alten Hinweis-Text: Key gespeichert? Widgets im Overlay? Browser-Quelle in OBS/Live Studio verbunden? Mit TikTok verbunden? Jeder Schritt **prüft sich alle paar Sekunden selbst** und hakt sich automatisch ab — und jeder offene Schritt hat genau den einen Knopf, der ihn löst (Key-Assistent, Zum Overlay, Link kopieren). Bei 4/4 steht da „✓ Alles startklar!".

### Neu: 🚨 Live-Wächter — „Dein Overlay ist im Stream nicht sichtbar!"
Der häufigste stille Fehler: verbunden und am Streamen, aber **keine Browser-Quelle offen** (z.B. nach PC-Neustart) — Zuschauer sehen keine Alerts, und man merkt es nicht. Jetzt schlägt die Live-Seite rot Alarm, mit „Link kopieren" und „Diagnose öffnen" direkt daneben.

### Neu: 🎮 Spiel-Wächter mit Ein-Klick-Einbau
Quiz, Galgenmännchen, Tic Tac Toe, 4 Gewinnt oder Stream-Boss gestartet, aber das **Widget liegt gar nicht im Overlay**? Warn-Toast mit **„Jetzt einbauen"** — ein Klick legt das passende Widget automatisch ins Overlay (das Spiel läuft dabei weiter).

### Kleinere Schutznetze
- **OBS-/TikTok-Studio-Link kopiert, Overlay aber leer** → Hinweis, dass die Quelle bis zum ersten Widget unsichtbar bleibt (sonst wirkt der Link „kaputt").
- Diagnose kennt jetzt auch die Widgets im aktiven Layout (`activeLayers`/`activeWidgetTypes`) — Grundlage für die Wächter.

## [0.17.0] — 2026-07-21

### Neu: ✨ KI-Trigger — Regeln in normalem Deutsch
Auf der Trigger-Seite: *„wenn jemand eine Rose schickt, spiel den Airhorn-Sound und bedank dich per Ansage"* → **die KI baut die fertige Regel** (nutzt nur deine echten Sounds & Widgets — sie erfindet nichts). Mit „Rückgängig" im Toast.

### Neu: 🎨 Design-Galerie
Im Overlay-Editor bei Widgets mit mehreren Grundformen: **„🎨 Design-Galerie"** (über den Widget-Einstellungen) zeigt **alle Looks als Live-Vorschau nebeneinander** — Coin-Glas als Glas/Herz/Pokal/Truhe, das Glücksrad als Bunt/Casino/Neon … Klick = sofort angewendet, durchprobieren erwünscht.

### Trigger-Feinschliff
- **Der „Test"-Knopf testet jetzt ECHT**: Er schickt ein passendes Test-Event durch die komplette Kette (inklusive Bedingung & Cooldown) — passiert nichts, greift die Regel wirklich nicht. Vorher wurden die Aktionen blind gefeuert.
- **Konflikt-Warnung**: Feuern zwei aktive Regeln aufs selbe Gift, warnt die Karte („⚠ … doppelte Alerts möglich") — die klassische Galerie+Trigger-Doppel-Falle.
- „Vorlagen"-Knopf oben — die 8 Ein-Klick-Vorlagen sind jederzeit erreichbar.

---

## [0.16.0] — 2026-07-21

### Neu: Das Einstellungs-Paket ⚙️
- **Gift-Sound-Bremse** 🌹 (Einstellungen → Gift-Sound-Bremse): Bestimme, wie oft Geschenke denselben Sound auslösen dürfen — 0 = jedes Geschenk (wie bisher), z.B. 10 = höchstens alle 10 Sekunden. Rettet dich beim Rosen-Regen! Zusätzlich in der **Geschenke-Galerie pro Gift** einstellbar („Höchstens alle X Sek.").
- **TTS-Tempo & Tonhöhe** 🗣️ (Stimme-Seite): Sprechgeschwindigkeit (−50%…+50%) und Tonhöhe der Standard-Stimmen regeln.
- **Punkte für Zuschauzeit** ⏱️ (Einstellungen → Loyalty-Punkte → „pro Minute dabei"): belohnt alle, die gerade aktiv im Stream sind, jede Minute automatisch.
- **Tägliches Auto-Backup** 💾 (standardmäßig AN): sichert die Konfiguration 1×/Tag automatisch in den Datenordner (die letzten 7 bleiben) — schützt Punkte, Overlays & Trigger vor Crash/PC-Wechsel.

---

## [0.15.0] — 2026-07-21

### Trigger sind jetzt VIEL einfacher 🪄 (aus Voll-Audit mit 3 Agenten-Teams)
- **8 Ein-Klick-Vorlagen** („Großes Gift feiern", „Rose → Sound", „Erster Follow", „!hype", „Neue begrüßen", „Like-Meilenstein", „Erinnerung alle 10 Min" …) — Klick, fertig eingerichtet, danach anpassbar.
- **Jede Regel zeigt sich als deutscher Satz**: „WENN Gift im Wert von mind. 100 Coins → DANN spiele ‚airhorn' + sage ‚{user} danke'". Auch Fallen werden sichtbar („WENN IRGENDEIN Gift…", „⚠ noch KEINE Aktion").
- **Neu: Like-Meilenstein-Trigger** ❤️ — feuert genau beim Erreichen von z.B. 1000 Likes (nicht bei jedem Like danach).
- Zahlen-Bedingungen starten mit sinnvollen Werten (100 Coins statt 0 = „feuert immer"-Falle).

### Behoben (Audit-Funde)
- **Stream-Boss hatte seine neuen Looks (Arcade/Düster) verloren** — die Stil-Auswahl war versehentlich beim Gift-Alert gelandet (der doppelt eine hatte). Beides korrigiert.
- **Ranglisten-Podium** wurde bei mehr als 3 Plätzen gestaucht.
- **Key-Assistent**: Zwischenablage überschreibt keine manuelle Eingabe mehr.
- **Neon-Glücksrad** hängt nicht mehr oben im Bild (zentriert + größer).
- Update-Banner „Jetzt neu starten" kann nicht mehr von einem späteren Fehl-Check verdrängt werden.
- Standard-Blockliste: „kys" entfernt (traf harmlose Wörter wie „monkys").

### Klarer benannt & besser erklärt
- ✨-Zeile heißt jetzt sichtbar **„KI-Assistent"**; ohne eingerichtete KI führt ein Knopf direkt zur Gratis-Einrichtung.
- **„Grundform / Stil"** vs. **„Farb-Design (Theme)"** — die zwei Design-Ebenen sind jetzt unterscheidbar benannt.
- Onboarding-Tour zeigt jetzt auch KI-Assistent, Design-Vielfalt, Mixer, Vorlagen & Diagnose.

---

## [0.14.0] — 2026-07-21

### Neu: Design-Schwung 3 — 16 radikale Widget-Varianten 🎰🚀💥
Wie beim Coin-Glas: nicht nur andere Farben, sondern **ganz andere Objekte**:
- **Glücksrad** 🎡: **Casino** (Gold-Rand, geriffelte Gold-Nabe, Rot-Schwarz) · **Neon-Arcade** (freistehend, leuchtende Trennlinien, kein Standfuß)
- **Hype-Train** 🚂 → **Rakete** 🚀 (mit Flammen-Schweif und Schub-Balken) oder **LED-Anzeigetafel**
- **Feuerwerk** 🎆 explodiert jetzt wahlweise als **Herz** 💜 oder **Stern** ⭐ am Himmel
- **Meilenstein-Feier**: **Funken steigen auf** (statt Konfetti-Regen) oder **Comic-POW** (Sticker-Explosion mit Zacken)
- **Stream-Boss**: **Arcade** (segmentierter LED-Lebensbalken) · **Düster** (Dark-Fantasy, blutrotes Glühen)
- **Subathon-Timer** → **Zeitbombe** 🧨 (mit Zündschnur!) oder **LED-Tafel**
- **Geschenkzähler**: **Neon** · **Gold-Medaille** 🥇
- **Counter**: **LED-Score** (grüne Arcade-Ziffern) · **Comic-Sticker**

---

## [0.13.1] — 2026-07-21

### Behoben
- **„Nach Updates suchen" wirft keinen Fehler mehr** — der Knopf kollidierte mit dem automatischen Hintergrund-Check bzw. einem bereits fertig geladenen Update (dann meckerte der Updater „läuft schon"). Jetzt: Läuft schon ein Check → einfach Status zeigen; Update schon bereit → direkt „installieren & neu starten" anbieten. Echte Fehler werden freundlich erklärt („die App prüft stündlich automatisch weiter").

---

## [0.13.0] — 2026-07-21

### Neu: ✨ KI-Overlay-Assistent — „Wünsch dir was"
Im Overlay-Editor gibt es jetzt eine ✨-Zeile: Beschreib in normalem Deutsch, was du willst („Goal-Bar oben, Chat unten links, alles in Pink mit dem Herz-Glas") → **die KI baut dein Overlay um.** Mit „Rückgängig", falls es nicht gefällt.
- Die KI nutzt ausschließlich die vorhandenen ~45 Widgets und deren Einstellungen; jedes Ergebnis läuft durch dieselbe Prüfung wie handgebaute Layouts.
- **KI-Anbindung** (Einstellungen → KI-Assistent): **Google Gemini** (kostenloser API-Key, Link in den Einstellungen) oder **Ollama** (läuft komplett lokal). Der Key bleibt auf deinem PC und wandert nie ins Backup.

### Behoben: Updates kamen „nie an"
- Update-Check jetzt **stündlich** statt alle 6 Stunden. Wichtig zu wissen: Ein fertig geladenes Update wird **beim nächsten App-Neustart** installiert (Banner „Jetzt neu starten" erscheint) — durch den Autostart lief die App oft tagelang durch, dadurch wirkte es wie „kein Update". Zusätzlich wird der Download jetzt im Log vermerkt.

---

## [0.12.0] — 2026-07-21

### Neu: Coin-Glas in 4 Formen + 6 neue Design-Themes 🫙💜🏆🪙
- **Coin-Glas**: Die Geschenke fallen jetzt wahlweise ins **Bonbon-Glas**, **Herz** (rosa getönt), einen **Gold-Pokal** (mit Henkeln, Stiel & Fuß) oder eine **Schatztruhe** (Holz, Golddeckel & Schloss). Eigenschaften → „Form".
- **6 neue Themes für ALLE Widgets** (jetzt 23): **Frost** (helles Milchglas ☀️), **Carbon** (Kohlefaser, kantig), **Outline** (nur Kontur — ultraleicht überm Gameplay), **Chrome** (poliertes Metall ☀️), **Sticker** (Comic-Look, weiß mit Kontur ☀️), **Sunset** (warmer Abendhimmel-Verlauf).

---

## [0.11.0] — 2026-07-21

### Neu: Ranglisten-Design-Kollektion 🏆
Die Bestenlisten (das Herzstück vieler Overlays!) haben jetzt deutlich mehr Auswahl:
- **Top Gifter / Like-Liste**: 3 neue Stile — **Podium** (Siegertreppchen: Platz 2·1·3 auf Sockeln mit Avataren obenauf!), **Bunte Pillen** und **Royal** (Gold & Samt, VIP-Lounge-Look). Insgesamt jetzt 7 Stile.
- **Punkte-Bestenliste**: erstmals wählbare Stile — Glas · **Neon** (freistehend) · **Bunte Pillen**.
- **Bestenliste (Wechsel)** (die kombinierte Liker/Coins-Liste): erstmals wählbare Stile — Glas · **Neon** · **Bunte Pillen**.

---

## [0.10.0] — 2026-07-21

### Neu: 12 neue Widget-Designs 🎨
Die sechs sichtbarsten Widgets haben jetzt je **drei wählbare Looks** (Eigenschaften → „Stil"; kombinierbar mit allen 17 Farb-Themes):
- **Gift-Alert**: Glas-Karte · **Neon** (freistehend, riesiger Kontur-Name mit Glow) · **Banner** (schmale Lower-Third-Leiste, slidet von links — für alle, denen der Vollformat-Alert zu viel ist)
- **Chat-Box**: Glas-Bubbles · **Clean** (nur Text mit Schattenkante, klassischer Gamer-Chat) · **Sticker** (helle Comic-Bubbles mit dunkler Schrift, verspielt)
- **Gift-Feed**: Glas-Zeilen · **Neon** (freistehend) · **Bunte Pillen** (satte Akzent-Pillen)
- **Goal-Bar**: Glas · **Arcade** (LED-Segmentblöcke, Retro) · **Slim** (hauchdünne Linie, edel-minimal)
- **Live-Zähler**: Glas-Chips · **Badges** (schräge Esports-Plaketten) · **Minimal** (frei, ohne Hintergrund)
- **Countdown**: Glas-Kapsel · **Neon** (Riesen-Ziffern mit Glow) · **LED-Anzeigetafel** (Stadion-Board mit Scanlines)

---

## [0.9.0] — 2026-07-21

### Widget-Großputz 🧹 (3 Agenten-Audits über alle ~45 Widgets)
**Behoben:**
- **Spiele-Tab zeigt jetzt ALLE Spiele** — Quiz, Galgenmännchen, Tic Tac Toe, 4 Gewinnt und Stream-Boss steckten fälschlich in „Ambient & Deko" (die halbe Spiele-Sammlung war unauffindbar!).
- **Keine Geister-Alerts mehr nach Verbindungs-Blips** — bei jedem Reconnect wurden die letzten Events erneut zugestellt: alte Gift-/Follow-Alerts blitzten auf, Feuerwerk/Kanone/Herzen feuerten erneut, Feeds bekamen doppelte Zeilen und der **Geschenkzähler zählte doppelt** (persistent!). Jetzt sauber unterschieden zwischen Rehydrieren und echten Events.
- **Bingo überlebt jetzt den Stream-Wechsel** — vorher zielten die Meilenstein-Felder nach „neuer Stream" auf die alten Zahlen und hakten sich nie mehr ab.
- **Hype-Train & Subathon können nicht mehr „einfrieren"** (NaN-Schutz bei Gift-Events ohne Coin-Wert).
- **Glücksrad zeigt auf allen Quellen (OBS + TikTok Studio) denselben Gewinner** — vorher würfelte jede Quelle ihr eigenes Ergebnis!
- **Zahlen-Raten bleibt nach einem Reload synchron** (Rundenstand wird gemerkt).
- **Tic-Tac-Toe-Siegesfeier funktioniert jetzt wirklich** (Aufleuchten beim Gewinn — war vorher ein No-Op).
- Geschenke-Glas verliert seinen Füllstand nach Reconnect nicht mehr; Punkte-Liste schneidet bei kleiner Box keine Ränge mehr ab; Countdown startet nach Reload nicht mehr von vorn; Leaderboard-Platzhalter kehrt zurück; viele Widgets reagieren jetzt sauber auf „neuer Stream" (Galgenmännchen, 4 Gewinnt, Giveaway, Subathon, Action-Screen).

**Übersichtlicher & mehr einstellbar:**
- Beschreibungen der Widgets in **klarem Deutsch** (kein „Twitch-Style"/Insider-Sprech mehr).
- **Neue Regler freigeschaltet**: Rundenpause bei Geschenk-Schlacht & Live-Umfrage, Akzentfarbe bei Like-Herzen & Geschenke-Kanone.
- „Beliebt"-Tab: Like-Herzen (sofort-Effekt, null Konfiguration) statt Stream-Boss.

### Key-Beschaffung weiter verbessert 🔑
- **Key-Gesundheitscheck beim App-Start**: Wird dein gespeicherter Key ungültig (z.B. bei eulerstream gelöscht), warnt die App sofort — nicht erst beim kaputten Verbinden.
- **Diagnose-Seite prüft den Key jetzt LIVE** („Key gültig ✓" statt nur „Key gesetzt").

---

## [0.8.0] — 2026-07-21

### Neu: Key-Assistent 🔑 — die Euler-Hürde geführt statt allein
Die Key-Beschaffung war DIE Stolperstelle für neue Streamer. Jetzt gibt es einen geführten Assistenten (öffnet sich über den „Gratis-Key holen"-Knopf auf der Live-Seite, in der Tour und in den Einstellungen):
- **3 klare Schritte** in einem Fenster: Konto anlegen (mit „Habe schon ein Konto → direkt zur Key-Seite") → Key erstellen & kopieren → fertig.
- **Zwischenablage-Automatik**: Sobald der Key auf der eulerstream-Seite kopiert wird, erscheint er automatisch in der App — kein Fenster-Gewechsel, kein Einfügen. (Die App liest die Zwischenablage NUR, solange der Assistent offen ist, und übernimmt ausschließlich Text im euler_-Format.)
- **Sofort-Prüfung**: Der Key wird live gegen die eulerstream-API getestet — „✓ Key funktioniert & ist gespeichert!" sieht man im Assistenten, nicht erst beim fehlgeschlagenen Verbinden. Auch das manuelle Feld in den Einstellungen prüft jetzt sofort.
- Direktlink zur Key-Seite (`dashboard/api-keys`) statt nur zur Registrierung.

---

## [0.7.0] — 2026-07-21

### Behoben (aus Projekt-Audit mit 3 Agenten-Teams)
- **Follows/Shares werden bei Reconnect nicht mehr doppelt gezählt** — nach kurzem Verbindungsabriss sendete der Server die letzten Events erneut → doppelte Punkte + doppelte TTS-Ansage. Jetzt dedupliziert wie Chat/Gifts.
- **Stammgast-Erkennung läuft auch bei deaktiviertem Punkte-System** — „Punkte aus" schaltete heimlich Besuchs-Zähler, Stammgast-Begrüßung und VIP-Karten-Stats mit ab.
- **Zahlen-Raten funktioniert jetzt auch mit Bereichen über 9999** (Tipps wurden vorher bei mehr als 4 Ziffern verworfen).
- **TTS-Ansagen haben Vorrang** — bei viel Sound-Action (4 parallele Sounds) wurde auch mal eine Follow-/Gift-Ansage verschluckt. Ansagen werden nie mehr verworfen.

### Einfacher bedienbar (Verbinden & Key)
- **Ohne Key zeigt die Live-Seite jetzt „🔑 Zuerst Gratis-Key holen →"** statt eines Verbinden-Buttons, der in einen Fehler läuft — ein Klick führt direkt zur Key-Anleitung.
- **Einstellungen umsortiert: TikTok-Verbindung (Key!) ist jetzt die ERSTE Karte** (war Position 8 von 14).
- **Verbindungsfehler auf Deutsch** — statt „requires a Business plan" steht da jetzt, was zu tun ist.
- **„Warte auf Live" auch am Button** — statt verwirrendem „MIT TIKTOK VERBINDEN" steht dort „WARTE AUF LIVE — ABBRECHEN".
- **Trigger entschlackt**: Statt 11 Dropdowns auf einmal nur noch Alert + Sound + Ansage — der Rest hinter „+ Weitere Aktionen". Regeln mit erweiterten Aktionen bleiben automatisch aufgeklappt.
- Erste-Schritte-Banner nennt jetzt Schritt 1: „Gratis-Key holen".

### TTS-Moderation verstärkt 🛡️
- **Auch nackte Domains werden nicht vorgelesen** („spam-seite.com" — bisher nur http://-Links).
- **Blockliste gilt jetzt überall** — auch bei Follow-Ansagen und Stammgast-Begrüßungen (ein Slur im Nickname wurde bisher laut vorgelesen).
- **„Standard-Blockliste laden"** (Einstellungen → Chat-Moderation): kuratierte Liste gängiger Beleidigungen (DE/EN) per Klick.

---

## [0.6.0] — 2026-07-18

### Behoben
- **Zahlen-Raten & Bingo sind jetzt wirklich zufällig** 🎲 — bisher kamen **jeden Stream dieselben Zahlen/Bretter** (feste Berechnung, damit alle Overlay-Quellen synchron sind). Jetzt würfelt jeder Stream neue Werte, weiterhin synchron über OBS + TikTok Live Studio (Server vergibt pro Session einen Zufalls-Seed). *(Danke an die aufmerksamen Follower! 😄)*

### Neu
- **Follow-Trigger „nur beim ersten Mal"** 👻 — neue Bedingung bei Follow-Triggern: löst nur beim **Erst-Follow** aus, nicht bei Re-Follows. Ideal z.B. für einen Jumpscare-Sound. (Zählt jeden Follower, den die App schon einmal live gesehen hat.)
- **Autostart mit Windows** 🖥️ (Einstellungen → TikTok-Verbindung) — bOtExE Studio läuft dann **schon, bevor** du OBS/TikTok Live Studio öffnest. Behebt „Browser-Quelle nach Neustart leer": Der Overlay-Server ist da, wenn die Quelle lädt → **nie wieder neu einfügen.**

---

## [0.5.3] — 2026-07-11

### Geändert (Log-Aufräumung — aus Live-Logs)
- **Stream-Log ist wieder lesbar** 📖 — das häufige `TTS übersprungen (kein „." davor)` (bei aktivem Prefix-Modus praktisch jede Chat-Nachricht → machte ~70% des Logs aus) wandert auf **Debug** und landet nicht mehr in der Logdatei. „Vorgelesen" und Moderations-Skips (stumm/gesperrt) bleiben sichtbar.
- **Kein Fake-`[ERROR]` am Stream-Ende mehr** — „Streamer ist nicht live" beim automatischen Warten aufs Live ist jetzt eine **INFO** (kein alarmierender Fehler). Echte Verbindungsfehler bleiben `ERROR`.
- `debug`-Logs sind ab jetzt generell ephemer (nur Konsole, nicht in der Datei).

---

## [0.5.2] — 2026-07-09

### Behoben
- **`GET /api/status` liefert die Live-Zahlen wieder korrekt** (Zuschauer/Likes/Gifts/Coins/Follows/Kommentare) — sie wurden intern aus dem falschen Objekt gelesen und kamen als `undefined`. (Kein Crash, nur die API-Werte betroffen.)

---

## [0.5.1] — 2026-07-09

### Geändert
- **Widget-Menü aufgeräumt** 🧹 — statt einer langen Liste aller ~37 Widgets auf einmal jetzt **Kategorie-Tabs** oben (⭐ Beliebt · Alerts · Spiele · Gifts · Chat · Stats · Deko · Media). Es ist immer nur **eine** Kategorie sichtbar. „Beliebt" zeigt die wichtigsten Einsteiger-Widgets. Die Suche durchsucht weiterhin alle Kategorien. Kompakt-Ansicht (Live aus) jetzt 2-spaltig.

---

## [0.5.0] — 2026-07-09

### Neu
- **Lokale Steuer-API** 🤖 (für Skripte, Stream-Deck & KI-Agenten): `http://127.0.0.1:27415`, token-geschützt.
  - `GET /api/status` — Live-Zustand lesen (verbunden?, Zuschauer/Likes/Gifts/Coins, laufendes Spiel, Boss) — **ohne Secrets**.
  - `POST /api/action` — validierte Aktion ausführen: `play_sound`, `speak` (TTS), `start_game`/`stop_game`/`reveal_game`, `start_boss`/`stop_boss`. Nur erlaubte Aktionen; alles andere wird abgelehnt.
  - Doku mit curl-Beispielen: `docs/api.md`. Baut auf der bestehenden Stream-Deck-API (`/api/panel`) auf.

### Intern
- **Headless-Smoke-Test** (`npm run smoke` + CI-Job): klickt die komplette App headless durch (alle Seiten + Mixer + API) und fängt Render-Crashes automatisch — bei jedem Push.

---

## [0.4.0] — 2026-07-09

### Neu
- **Mixer** 🎚️ (Menü → Medien → Mixer): jede Sound-Quelle einzeln regeln — **Lautstärke, Stummschalten und ein eigenes Ausgabegerät** pro Kategorie:
  - **Vorlese-Stimme** (TTS) · **Alerts & Gifts** · **Soundboard** · **Spiele** (Quiz, Glücksrad, Feuerwerk, Gewinner)
  - Plus ein **Master-Regler** über alles und ein **Test-Ton** je Kanal.
  - Der Clou: Du kannst z.B. die Vorlese-Stimme auf ein **anderes Ausgabegerät** legen (eigener Rodecaster-/VoiceMeeter-Kanal) und im Stream getrennt mischen — der Rest bleibt auf dem Standard-Gerät.
  - Ducking (andere Sounds leiser, während vorgelesen wird) und der Probehör-Ton laufen bewusst am Mixer vorbei.

---

## [0.3.33] — 2026-07-09

### Behoben (aus externem Codex-Audit)
- **Spiel-Effekte/Sounds lösen wieder aus** — Quiz-Auflösungs-Sound und die Gewinner-Feier bei Tic Tac Toe & Galgenmännchen kamen bisher nicht (Event wurde anders gesendet als die Widgets ihn lasen).
- **Spiele-/Boss-Karte zeigt den echten Zustand** — nach Seitenwechsel wusste die Karte nicht mehr, dass ein Spiel/Boss läuft; ein Klick auf „Boss starten" konnte den laufenden Boss neu spawnen (HP weg). Jetzt lädt sie den echten Stand + Boss-Start ist idempotent.
- **Diagnose-Seite zeigt die TikTok-Verbindung korrekt**, auch wenn man sie erst nach dem Verbinden öffnet.
- **Galgenmännchen** lehnt ein leeres/ungültiges Wort sauber ab.
- **„Punkte zurücksetzen"** klarer benannt („Nur Loyalty-Punkte") + Hinweis, dass Level & Stats bleiben.

---

## [0.3.32] — 2026-07-07

### Neu
- **Diagnose-Seite** 🩺 (Menü → Mehr → Diagnose): „Warum sehe ich mein Overlay nicht?" — auf einen Blick, ob der Overlay-Server läuft, ob eine **Browser-Quelle verbunden** ist (häufigste Ursache!), ob der Key gesetzt ist, ob TikTok verbunden ist. Plus Overlay-Link zum Kopieren und die letzten Overlay-Meldungen. Aktualisiert sich live.
- **Hinweis bei „Chat senden"-Triggern**, dass das den Direkt-Modus + TikTok-Login braucht (im Cloud-Modus kann die App nur empfangen).

---

## [0.3.31] — 2026-07-07

### Verbessert (Bedienbarkeit — aus UX-Audit)
- **„Warte auf Live" ist kein Fehler mehr** — eigener ruhiger Status oben statt „RECONNECT… #4", das wie eine kaputte Verbindungsschleife aussah. Verbindungs-Hinweise werden jetzt angezeigt (Tooltip).
- **Key-Hinweis direkt auf der Live-Seite** — fehlt der eulerstream-Key, steht die Warnung gleich am „Verbinden"-Knopf (nicht erst nach dem Fehlversuch).
- **Onboarding-Tour erklärt den Key** (Schritt 1) — vorher fehlte der wichtigste Erst-Schritt komplett.
- **Menü-Erklärungen** (Tooltips) — „Trigger vs. Befehle vs. Store vs. Panel" endlich verständlich.
- **Overlay-Editor**: neue Widgets landen versetzt (nicht mehr übereinander) + Hinzufügen-Bestätigung + **Rückgängig** beim Löschen.

### Behoben (aus Codex-Audit)
- Beim Stream-Wechsel/Session-Reset laufen **Spiele/Boss nicht mehr weiter**.
- Session-Statistik wird **absturzsicher** gespeichert.
- OBS meldet nicht mehr fälschlich „verbunden", wenn man es währenddessen abschaltet.

---

## [0.3.30] — 2026-07-07

### Behoben (aus 3. Gesamt-Audit)
- **Spiel-Overlays bleiben nicht mehr hängen**, wenn ein Spiel endet/gestoppt wird — vorher blieb die letzte Frage/HP-Leiste/„!join" für immer stehen (und Zuschauer-„!join" liefen ins Leere).
- **Spielwechsel ohne vorher „Stop"** klappt jetzt sauber — vorher konnte ein noch laufendes Auto-Quiz das neu gestartete Spiel Sekunden später „kapern".
- **Likes pro Zuschauer korrekt** — vorher wurde einem Viewer mit 3 Likes der Raum-Gesamtwert (z.B. 48.000) zugeschrieben; betraf die Zahlen auf den Begrüßungskarten.
- **„Punkte zurücksetzen" aktualisiert das Overlay sofort** (vorher blieb die alte Bestenliste sichtbar).
- **Test-/Replay-Events verändern die echten Punkte/Coins nicht mehr** — Ausprobieren bläht die Bestenliste nicht länger auf.

---

## [0.3.29] — 2026-07-07

### Behoben (aus echten Live-Tests)
- **Chat-Spiele: Tic Tac Toe & 4 Gewinnt öffnen nach jeder Runde automatisch neu** — vorher blieben die 2 Plätze der ersten Runde belegt, alle anderen kamen nie rein. Jetzt: Ergebnis kurz anzeigen → frisches Brett, jeder kann per „!join" mitmachen. Abgelehntes „!join" (Tisch voll) gibt jetzt eine Rückmeldung.
- **Galgenmännchen:** Sieg wird jetzt verbucht (Punkte/Level) — und man kann das **ganze Wort direkt tippen** (nicht mehr nur „!guess wort").
- **Quiz läuft endlos** weiter, bis du „Stop" drückst (zieht automatisch neue Fragen).
- **TTS liest Nachrichten nicht mehr doppelt vor** nach Verbindungsabrissen (Reconnect-Replay wird per Nachrichten-ID erkannt).
- **Größere Schrift** in Quiz, Galgenmännchen, Tic Tac Toe, 4 Gewinnt und Stream-Boss — besser lesbar im Stream.
- **Mehr Spiele-Logging** (Start, Beitritt, Sieg, Rundenende, Boss) — Fehler/Ablauf sind jetzt im Log nachvollziehbar.
- **Euler-Key klarer erklärt:** Live-Check des Formats + Hinweis, dass „warte auf Live" normal ist.

---

## [0.3.28] — 2026-06-26

### Robustheit (aus externem Codex-Audit)
- **Klare Warnung statt stiller Schein-Funktion**, falls der Overlay-Server nicht starten kann (z.B. alle Ports belegt) — vorher sah die App heil aus, aber kein Overlay ging.
- **Sound-/Medien-Import** bricht nicht mehr komplett ab, wenn eine einzelne Datei gesperrt/verschwunden ist — die anderen werden trotzdem importiert.
- **Bestenlisten** bei großem Live spürbar schneller (gecacht statt mehrmals/Sekunde komplett neu zu sortieren).
- **Profile** werden jetzt absturzsicher gespeichert (kein halb-kaputtes Profil bei Crash mitten im Speichern).
- Interner Leak-Fix beim Overlay-Server-Startfehler.

---

## [0.3.27] — 2026-06-26

### Neu
- **Open-Source-Lizenzen in der App** 💜 — unter Einstellungen → „Open-Source-Lizenzen" sind jetzt alle genutzten Bibliotheken aufgeführt (mit Lizenz, Autor und Link zum Projekt). bOtExE Studio nutzt viel Open Source (u.a. TikTok-Live-Connector, Electron, React) — alles permissiv lizenziert, jetzt sauber gecreditet, direkt sichtbar in der App.

---

## [0.3.26] — 2026-06-26

### Behoben (wichtig für neue Nutzer)
- **Klarer Hinweis statt „RECONNECT…"-Sackgasse** — wer die App zum ersten Mal ausprobiert (und gerade nicht live ist), bekommt jetzt sofort den Hinweis, dass der kostenlose eulerstream-Key fehlt (Einstellungen → TikTok-Verbindung). Vorher hing die Verbindung scheinbar endlos, ohne den Grund zu nennen. Sobald der Key gesetzt ist, verbindet sich die App automatisch beim Live-Gehen.

---

## [0.3.25] — 2026-06-26

### Sicherheit (P2)
- **Navigations-Schutz** — die App kann nicht mehr zu fremden Seiten „abdriften" oder fremde Fenster öffnen; externe Links öffnen im normalen Browser. Schutz gegen Navigation-Hijacking bei einem evtl. eingeschleusten Link.
- **Dependabot** — automatischer wöchentlicher Check auf veraltete/unsichere Abhängigkeiten.
- (Die strikte Content-Security-Policy fürs App-Fenster war bereits aktiv.)

_Hinweis: Die Overlay-Token-Trennung (lesen/steuern) wurde bewusst zurückgestellt — der Overlay-Server ist rein lokal (127.0.0.1) und die browserbasierten Angriffswege sind bereits durch WS-Origin-Schutz + CSP abgedeckt; der Nutzen stünde in keinem Verhältnis zum Risiko, bestehende OBS-Links zu brechen._

---

## [0.3.24] — 2026-06-26

### Verbessert
- **Profilbild in den Begrüßungskarten** 🖼️ — das Profilbild des Zuschauers wird jetzt groß und schön eingebunden, mit dem Anlass-Icon (👑 VIP, 🏆 Sieg, 💀 Boss …) als kleinem Badge in der Ecke. Falls kein Bild lädt, erscheint automatisch das Icon.
- **5 ausgebaute Karten-Designs** 🎨 — Premium Gold (mit Schimmer-Titel), Arcade XP (Neon-Retro), Clean Stream (hell/minimal), Cute Pop (rosa/verspielt) und Dark Pro Neon. Pro Action-Screen-Widget wählbar (Feld „Design") — so kann z.B. die VIP-Karte in Gold und der Game-Win in Arcade erscheinen.

---

## [0.3.23] — 2026-06-26

### Verbessert
- **VIP-/Stammgast-Begrüßungskarten jetzt mit allen Stats** 👑 — die Karte zeigt beim ersten Chat einer Person jetzt **Besuche, Coins, Likes, Kommentare (gesamt), Punkte, Gifts und Wins** — vorher fehlten Likes & Kommentare.
- **Hübschere Darstellung** — Stats erscheinen als Chips mit Icons (🪙 Coins, 👍 Likes, 💬 Kommentare …) und kompakten Zahlen (z.B. „13,7k" statt „13700").
- Neuer Kommentar-Zähler pro Zuschauer (Gesamt-Kommentare) — überlebt Neustart.

---

## [0.3.22] — 2026-06-26

### Sicherheit & Robustheit
- **WebSocket-Origin-Schutz (CSWSH)** — Overlay-Verbindungen aus fremden Web-Seiten werden abgewiesen; lokale Hosts + OBS-Quellen bleiben erlaubt. Zusätzliche Schutzschicht zum Token.
- **Eingabe-Validierung** — Trigger-Regeln & Chat-Befehle werden beim Backup-Import UND aus der App jetzt streng geprüft (nur bekannte Felder/Typen, Längen-Limits) — ein manipuliertes Backup kann nichts Ungültiges einschleusen.
- **Inaktivitäts-Timeout** — Tic Tac Toe / 4 Gewinnt / Galgenmännchen beenden sich nach 2 Min ohne Eingabe selbst (kein hängendes Widget im Overlay mehr).
- Lint/CI komplett sauber (0 Warnings).

---

## [0.3.21] — 2026-06-26

### Neu
- **Quiz läuft jetzt VOLLAUTOMATISCH** 🧠 — Thema wählen, Start, fertig: Fragen laufen von selbst durch (Frage → Sammelzeit → automatisch auflösen → nächste). Zuschauer antworten per Chat mit **A/B/C/D**, die richtige Antwort + Gewinner werden automatisch gezeigt. Kein manuelles Eintippen/Auflösen mehr.
- **150 eingebaute Quizfragen** in 5 Themen (Fortnite, Gaming, Allgemeinwissen, Musik, Film & Serien) + „Bunt gemischt". Einstellbar: Anzahl Fragen + Sekunden pro Frage.
- **Stream-Boss** 💀 — Boss-Modus an: jedes Gift macht Schaden (nach Coins), HP-Leiste + Top-Schadensliste im Overlay, bei Kill ein Moment + ein stärkerer Boss. Neues „Stream-Boss"-Widget.

---

## [0.3.20] — 2026-06-26

### Behoben (aus adversarialer Code-Review)
- **Quiz:** Doppelklick auf „Auflösen" zählte den Sieg doppelt (doppelte Punkte/Level) — behoben.
- **VIP-/Stammgast-Momente:** Besuchszähler wurde falsch gelesen → Stammgast-Einblender löste nie aus und VIP-Karten zeigten „0 Besuche". Jetzt korrekt.
- **Action-Screen:** drei Robustheits-Fixes (Timer-Leak im Editor, unbegrenzt wachsende Dedupe-Liste, verschluckte Momente nach Verdrängung).

---

## [0.3.19] — 2026-06-26

### Neu (großes Feature-Paket aus dem Gesamtplan)
- **Action-Screen** 🎬 — ein unsichtbares Widget, das kurze Premium-Momente einblendet (VIP-Welcome, Level-Up, …) und danach wieder verschwindet. Mehrere Instanzen per Kanal filterbar, 5 Designs, Prioritäts-Queue. Fundament für viele Features.
- **Spiele-Meister** 🏆 — Level-System (Rookie → Spiele-Meister) aus Game-Siegen; bei Level-Up erscheint ein Moment.
- **VIP-Welcome / Stammgast-Momente** 👑 — beim ersten Chat eines VIPs/Stammgasts (mit Cooldowns).
- **4 Chat-Spiele** 🎮 — **Quiz** (A/B/C/D-Voting + Auflösung), **Galgenmännchen**, **Tic Tac Toe** und **4 Gewinnt** (Zuschauer-Duell per „!join"). Steuerung auf der Live-Seite, eigene Overlay-Widgets, Sieg zählt aufs Level-System.

*Gebaut mit einem Agenten-Team (7 Logik-Module + 4 Widgets, 81 neue Tests). Stream-Boss, Loot & weitere Phasen folgen.*

---

## [0.3.18] — 2026-06-26

### Neu
- **Widget-Übernahme im TikFinity-Import**: dein **Glücksrad** (mit allen Preisen/Segmenten) und der **Social-Media-Rotator** (deine Kanäle) werden jetzt als Overlay mit übernommen. Andere Widget-Typen exportiert TikFinity ohne Ziel-/Bindungsdaten — die legst du bei Bedarf neu an (geht dank Gift-Auswahl jetzt schnell).

---

## [0.3.17] — 2026-06-26

### Neu
- **Profile** 🗂️ — umschaltbare Konfigurations-Sets (Trigger, Befehle, Einlösungen,
  Panel, TTS, Punkte, Overlays). Umschalter oben in der Leiste: Profil anlegen
  (Snapshot des aktuellen Stands), wechseln (sichert immer vorher → kein
  Datenverlust), umbenennen, löschen.
- **TikFinity-Import** 📥 — eine TikFinity-`.tfc`-Profildatei einlesen: wird
  entschlüsselt, übersetzt und als eigenes „TikFinity-Import"-Profil abgelegt
  (dein aktuelles Setup bleibt unangetastet). Übernommen werden Trigger
  (Gift/Coins-Schwelle/Like/Follow/Join/Share/Chat), Chat-Befehle, TTS-Ansagen,
  Chat-Nachrichten und myinstants-Sounds. Nicht unterstützte TikFinity-Eigenheiten
  (Overlay-Animationen, Tastendruck-Aktionen, Punkte-Aktionen) werden im
  Import-Bericht aufgeführt.

---

## [0.3.16] — 2026-06-26

### Verbessert
- **Gift-Auswahl jetzt mit Bildern, echten Coins & deutschen Namen für ALLE
  ~5700 Gifts** — nicht nur die erhaltenen. Quelle ist eine öffentliche,
  vollständige Gift-Liste (echte TikTok-giftIds + Coins + Bild-URLs + offizielle
  deutsche Namen). Damit zeigt der Gift-Auswähler ab sofort für jedes Gift ein
  echtes Vorschaubild und den korrekten Coin-Preis, auch für nie-erhaltene.
- Bilder werden direkt von TikToks CDN geladen (keine Vergrößerung des Downloads).
- Neues Script `scripts/build-gift-master.mjs` aktualisiert die Liste bei Bedarf.

---

## [0.3.15] — 2026-06-25

### Neu
- **Komplette Gift-Auswahl — alle ~5000 aktuellen TikTok-Gifts wählbar**, nicht
  mehr nur die schon erhaltenen. Damit lassen sich auch neue Event-Gifts vorab
  für Zähler/Trigger einstellen, bevor sie zum ersten Mal reinkommen. Bild,
  Coins und echte ID werden beim ersten Empfang automatisch ergänzt.
- **Deutsche Gift-Namen** in der Auswahl (wo bekannt), englischer Name als Fallback.

### Verbessert
- **Tippfehler-tolerante Gift-Suche**: „jolly" findet jetzt „Jollie's Community"
  (vorher 0 Treffer); Coins sichtbar; schon erhaltene Gifts mit Stern markiert.
- **Apostroph-/Schreibweise-tolerantes Matching** in Geschenkzähler UND Triggern
  (`gift_slug_is`): ein vorab gewähltes „Jollie's Community" findet sich beim
  Empfang zuverlässig zusammen, egal wie Apostroph/Leerzeichen geschrieben sind.

---

## [0.3.14] — 2026-06-25

### Neu / Diagnose
- **Jedes Geschenk wird jetzt geloggt** (Name × Anzahl · Coins · Sender). Bisher
  gab es nur die 5-Minuten-Summe — dadurch war nicht nachvollziehbar, ob ein
  bestimmtes Gift (z.B. „Jolly") überhaupt ankommt und unter welchem Namen. Ein
  „⚠ ohne Namen"-Hinweis erscheint, falls nur die Gift-ID ohne Namen geliefert
  wird (dann greifen Zähler/Trigger, die auf den Namen matchen, nicht).

### Behoben
- **Geschenkzähler-Matching robuster**: vergleicht den Gift-Namen jetzt ohne
  unsichtbare Leerzeichen (war eine mögliche Ursache, warum ein Zähler ein Gift
  nicht erkannte).

---

## [0.3.13] — 2026-06-25

### Behoben / Geklärt
- **Vorlese-„Flackern" aufgeklärt — es war kein Bug, sondern das Vorlese-Präfix.**
  Mit gesetztem Präfix (z.B. „.") liest bOtExE nur Nachrichten vor, die mit dem
  Zeichen beginnen — das gilt **auch für Mods/Follower**. Wer ohne Präfix schrieb,
  wurde übersprungen; das sah aus wie zufälliges Flackern. Das Log nannte als Grund
  stur „nicht in gewählter Gruppe", selbst wenn in Wahrheit nur der Punkt fehlte.
- **Log nennt jetzt den echten Grund** beim Überspringen: „kein „." davor" vs.
  „nicht in gewählter Gruppe" — damit führt das Log nie wieder auf die falsche Fährte.
- **Klarere Beschriftung** beim Präfix-Feld (TTS-Einstellungen): weist ausdrücklich
  darauf hin, dass der Präfix auch Mods/Follower betrifft.

### Neu
- **Update-Banner.** Wenn ein Update im Hintergrund geladen wurde, erscheint unten
  rechts ein Banner mit **„Jetzt neu starten"** (installiert sofort & öffnet wieder)
  und **„Später"** — kein manuelles Schließen/Neuöffnen mehr nötig.

### Entfernt
- Das temporäre Diagnose-Logging (Diag-Roles / Filter-Flags) aus v0.3.11/0.3.12 —
  hat seinen Zweck erfüllt.

---

## [0.3.12] — 2026-06-25

### Diagnose
- **Diagnose-Build Runde 2** fürs Vorlese-Flackern. Runde 1 hat bereits viel
  ausgeschlossen (IDs konsistent, Filter-Auswahl unverändert, detectRoles-Logik
  korrekt, Bus klont nicht). Jetzt zeigt das Log die komplette Kette: was
  detectRoles aus den Rohdaten berechnet (`→ detect[...]`) UND die Rollen-Flags
  direkt am TTS-Filter inkl. Gruppen- und Präfix-Status (`[m=.. f=..] grp=.. pfx=..`).
  Damit ist eindeutig sichtbar, an welcher Stelle eine Rolle verloren geht.

---

## [0.3.11] — 2026-06-24

### Diagnose
- **Temporärer Diagnose-Build** fürs verbleibende Vorlese-Flackern (manche
  Follower/Mods werden trotz Rollen-Gedächtnis noch vereinzelt übersprungen).
  Die ersten 80 Chat-Nachrichten eines Streams schreiben ihre rohen TikTok-
  Rollen-/ID-Felder ins Log (`Diag-Roles`) — danach wieder still. Damit lässt
  sich die Ursache eindeutig bestimmen; der eigentliche Fix folgt. Sonst keine
  Änderungen.

---

## [0.3.10] — 2026-06-23

### Fixed
- **Vorlesen endgültig ohne Flackern.** Trotz Rollen-Gedächtnis (v0.3.9) wurde
  dieselbe Person noch vereinzelt übersprungen — weil TikTok für einen Zuschauer
  mal die `uniqueId`, mal nur die `userId` mitschickt und die App ihn dann als
  zwei verschiedene Leute sah. Jetzt werden beide IDs geführt → ein Mod/Follower
  wird unter jeder ID-Variante wiedererkannt und durchgehend korrekt vorgelesen.
- **Freundlicherer Hinweis zur Gift-Liste.** Der Vorab-Abruf der kompletten
  Geschenk-Liste braucht einen kostenpflichtigen Euler-Plan; mit Gratis-Key kam
  bei jedem Verbinden eine alarmierende Warnung. Jetzt nur noch ein dezenter
  Einmal-Hinweis — gesendete Gifts werden ohnehin lokal gespeichert.

---

## [0.3.9] — 2026-06-22

### Fixed
- **Follower/Mods werden beim Vorlesen nicht mehr „flackern".** Vorher wurde ein
  und dieselbe Person mal vorgelesen, mal übersprungen — weil TikTok den Rollen-
  Status nicht in jeder Nachricht mitschickt. Jetzt merkt sich die App: wer einmal
  als Mod/Teamherz/Follower erkannt wurde, gilt für den ganzen Stream als solcher.
- **Geschenk-Bilder vollständig auch im Cloud-Modus.** Die komplette Geschenk-Liste
  des Streams (mit Bildern) wird jetzt auch im Cloud-Modus geladen — vorher fehlten
  seltene/Event-Gifts (z.B. Community-Fest) im Auswahl-Katalog, bis sie mal geschickt
  wurden. (Eine garantiert vollständige Liste *aller* Event-Gifts gibt es technisch
  nirgends — aber jedes real gesendete Gift wird ohnehin lokal gespeichert.)

---

## [0.3.8] — 2026-06-22

### Added
- **„Gesamt dabei" — wie viele verschiedene Leute im Stream waren.** Zählt alle
  unterschiedlichen Zuschauer pro Stream (inkl. derer, die nur beitreten ohne was
  zu tun) — die beste Annäherung an TikToks „Views". Sichtbar bei den Live-Stats
  und als Overlay-Widget nutzbar (Live-Zähler & Ziel-Countdown, Metrik „Zuschauer
  gesamt"). Überlebt Neustart/Update.
- **Mehr Einblick im Log** (alles dezent/gedrosselt): erkannte Mods/Teamherz,
  wer vorgelesen oder übersprungen wird (mit Grund), ausgelöste Ansagen, und alle
  5 Min eine Stream-Zusammenfassung. Hilft beim Nachvollziehen, was live passiert
  — z.B. ob im Cloud-Modus Mods erkannt werden.

### Fixed
- **Geschenk-Auswahl verzieht nicht mehr das Eigenschaften-Panel.** Das Auswahl-
  Menü war zu breit fürs schmale rechte Panel und lief über → Panel „verbugt".
  Jetzt passt es sauber ins Panel (volle Breite, 3 Spalten).
- Log-Zeile beim Verbinden zeigt jetzt „Verbunden mit @name" statt „Room: ?".
- Klarere Hinweise zur Hochformat-Browserquelle in TTLS (benutzerdefinierte
  Auflösung 1080×1920 + Workaround, falls TTLS die Größe nach Neustart vergisst —
  das ist ein TTLS-Verhalten, kein App-Fehler).

---

## [0.3.7] — 2026-06-21

**TTS-Update** — Vorlesen funktioniert jetzt richtig und ist viel feiner einstellbar.

### Fixed
- **Mods, Teamherz & Follower werden jetzt zuverlässig erkannt.** Vorher wurde
  z.B. ein Moderator beim Filter „nur Mods/Follower" übersprungen, weil TikTok
  die Rolle nicht immer mitschickt. Jetzt mehrgleisig erkannt — plus ein
  **Live-Follower-Gedächtnis**: Wer während des Streams folgt, gilt ab dann als
  Follower (auch wenn seine Chat-Nachrichten das nicht verraten).

### Added
- **Mehrere Gruppen gleichzeitig ankreuzen**, wer vorgelesen wird (Mods + Teamherz
  + Follower + VIP …) statt nur einer Stufe. Deine alte Einstellung wird übernommen.
- **Ansagen** (neuer Bereich, unabhängig vom Chat-Vorlesen):
  - **Neue Follower ansagen** — eigener Text + eigene Stimme.
  - **Große Gifts ansagen** — ab einstellbarer Coin-Schwelle, eigener Text + Stimme.

---

## [0.3.6] — 2026-06-20

Großes **Performance-Update** — die App läuft jetzt deutlich sparsamer, gerade
wenn du nebenbei zockst und streamst. Optik bleibt gleich. (Nach gründlichem
Mehr-Agenten-Audit + Recherche zu Electron/Overlay-Best-Practices.)

### Changed
- **Overlay auf 60 fps gedeckelt.** Das Overlay lief auf schnellen Monitoren mit
  ~174 fps und hat unnötig CPU/GPU gefressen — für ein Overlay sind 60 fps
  verlustfrei (Animationen sehen identisch aus). Spart spürbar Leistung fürs Spiel.
- **Editor-Vorschau-fps-Bug behoben:** lief seit v0.3.5 bei ~30 statt 60 fps.
- **Glas-Blur im echten Overlay aus** (optisch neutral): Der Weichzeichner hat
  über dem transparenten Hintergrund nichts gebracht, kostete aber pro Bild
  GPU. Das Glas-Aussehen bleibt unverändert.
- **Like-Fontäne & Effekte laufen GPU-schonender** (Compositing statt teurem
  Neu-Berechnen): Herzen, Spotify-Equalizer, Glanz-Effekte, Konfetti, Emojis.
- **Spotify fragt nur noch nach Songs, wenn nötig** (Overlay offen + Widget
  vorhanden) statt dauerhaft alle 4 Sekunden im Hintergrund.
- **Editor reagiert flüssiger:** Tippen in Feldern lädt das Overlay nicht mehr
  bei jedem Buchstaben neu (kein Flackern); Verschieben/Größe-Ändern ruckelt
  weniger; Widget-Vorschauen in der Liste laufen nur noch sichtbar.

### Fixed
- **Weniger Last bei Geschenk-/Like-Flut:** Nachrichten ans Overlay werden nur
  noch einmal statt pro Fenster aufbereitet; Statistiken & Layouts werden
  zwischengespeichert statt bei jedem Event neu berechnet/von der Platte gelesen.
- **Geschenk-Bilder laden gedrosselt** (max. 5 gleichzeitig) statt alle auf
  einmal beim Verbinden.
- **App bricht nicht mehr ein, wenn ein Spiel im Vollbild sie verdeckt.**
- Timer-/Subathon-/Hype-Train-Widgets laufen im Leerlauf nicht mehr unnötig.
- Die `~60 fps`-Logmeldung steht jetzt als Info da, nicht mehr als Warnung.

### Sicherheit
Nach einem zweiten Audit (Codex GPT, gegengeprüft):
- **TikTok-Bibliothek auf stabile Version aktualisiert** (raus aus der Beta) —
  behebt eine kritische + zwei hohe DoS-Lücken in einer Unter-Abhängigkeit.
  Produkt-Audit jetzt: **0 Schwachstellen**.
- **Sound-Import (MyInstants) gegen SSRF abgesichert** — lädt nur noch echte
  myinstants.com-MP3s über HTTPS, folgt keinen Weiterleitungen mehr.
- CI baut jetzt reproduzierbar (`npm ci`).

---

## [0.3.5] — 2026-06-19

### Added
- **🎵 Spotify-Integration (komplett).** Verbinde dein Spotify (Einstellungen → Spotify, Login per Browser).
  - **Now-Playing-Widget:** zeigt live Cover, Titel, Künstler und Fortschrittsbalken im Overlay.
  - **Steuerung:** Play/Pause/Weiter/Zurück direkt aus der App.
  - **Zuschauer-Song-Requests:** per Chat-Befehl oder Geschenk einen Song in deine Warteschlange (Trigger-Aktion „Spotify Song-Request"). Mit Drossel gegen Spam und klaren Hinweisen (Spotify Premium + aktives Gerät nötig).
- **✍️ Neues Widget „Schrift / Text".** Einfacher Standtext (z.B. „Folge für mehr!") mit schönen Schriftarten, Farben, Umrandung und optionaler Animation (Puls, Hüpfen, Schweben, Glühen, Regenbogen, Schimmer).
- **Schriftart & Größe jetzt ÜBERALL einstellbar** — bei jedem Widget kannst du Schriftart, Größe und Textfarbe anpassen.
- **10 neue gebündelte Schriftarten** zur Auswahl (Bebas Neue, Anton, Bungee, Luckiest Guy, Fredoka, Permanent Marker, Pacifico, Russo One, Press Start 2P, Righteous) — funktionieren offline, keine externen Schriften nötig.
- **🔴 Auto-Live-Erkennung (wie TikFinity):** Die App merkt von selbst, wenn du auf TikTok live gehst, und verbindet sich automatisch — kein manuelles „Verbinden" mehr nötig. Abschaltbar in den Einstellungen.

### Changed
- **Like-Fontäne steigt höher & über die volle Widget-Höhe** (vorher nur 1–2 cm) — mehr Herzen, schönerer Effekt.
- **Editor-Vorschau auf ~60 fps gedeckelt** — spart Strom/CPU, das echte Overlay (OBS/TTLS) bleibt unverändert flüssig.

### Fixed
- **Sicherheits-Härtung (Mehr-Agenten-Audit):** Backups können keine fremden Geheimnisse mehr unterschieben (Spotify-/TikTok-Tokens, Steuer-Token, OBS-Passwort werden beim Import hart entfernt). Spotify-Login-Seite HTML-escaped. Live-Check mit Timeout, damit ein Hänger die Auto-Erkennung nicht einschläfert.

---

## [0.3.4] — 2026-06-18

### Added
- **Neues Widget „Ziel-Countdown (Text)"** im TikFinity-Stil: cooler Text-Countdown wie „Noch 50.000 Likes bis zum Ziel!" — pro Metrik (Likes/Follower/Shares/Geschenke/Coins/Zuschauer), auf Deutsch, frei betextbar. Zählt das nächste Ziel automatisch hoch oder bleibt bei „erreicht".
- **Gift-Bilder werden lokal gespeichert.** Beim Verbinden lädt die App jedes Gift-Bild einmalig herunter → überlebt ablaufende TikTok-CDN-Links, Bilder laden auch **offline** (Editor-Vorschau, Test ohne Live), und es ist schneller. Neuer Button **Einstellungen → „Geschenk-Bilder öffnen"**.

### Fixed
- **Gift-Zähler zeigt das gewählte Gift sofort** (Bild aus dem Katalog vorgeladen) — auch bei seltenen/teuren Gifts wie Galaxy, statt erst nach dem ersten Eingang ein generisches Icon.

---

## [0.3.3] — 2026-06-17

Stabilitäts-Build nach gründlichem Mehr-Agenten-Audit — behebt mehrere echte Fehler aus v0.3.2.

### Fixed
- **Follower-Zahl + Gift-Summen bleiben jetzt wirklich erhalten** nach Update/Neustart — der Wiederherstell-Mechanismus wurde vorher beim ersten erneuten Verbinden sofort wieder gelöscht.
- **Galerie „Letztes Live"** verliert nicht mehr bei jedem kurzen Verbindungsabriss die bereits erhaltenen Geschenke.
- **„Rahmen ausblenden" behält die Profilbild- und Ranglisten-Ringe** (Gold/Silber/Bronze im Arcade-Leaderboard) — die waren vorher fälschlich mit verschwunden. Gift-Alert-Restrahmen und Sport-„Mein Team"-Markierung im Frameless ebenfalls korrigiert.
- **Gift-Feed-Text** ist auf hellen Designs wieder lesbar.
- **Cloud-Verbindung robuster:** keine Geister-Trennungen mehr, sauberes Schließen alter Verbindungen, schonenderer Umgang mit dem Gratis-Kontingent, und Likes/Viewer-Zahlen fallen nicht mehr auf 0, falls der Cloud-Dienst Felder anders benennt. Klare Meldung, dass Chat-Senden im Cloud-Modus nicht geht.
- **Befehl-Karussell-Editor** verträgt jetzt Sonderzeichen im Text ohne die Liste zu zerschießen; die Editor-Vorschau lädt nicht mehr mitten im Bearbeiten neu.
- Sicherheits-Härtung des internen Sound-Vorhör-Proxys (SSRF/Redirect-Schutz, Größenlimit, Timeout).

### Added
- **Empfohlene Browserquellen-Größe** (z.B. 1080×1920) wird jetzt am Profil angezeigt und beim Link-Kopieren mitgesagt — inkl. kurzer Schritt-Anleitung für TikTok Live Studio.

---

## [0.3.2] — 2026-06-17

### Added
- **Auto-Reload der Overlay-Browser-Quelle bei Updates:** Nach einem App-Update lädt sich das Overlay in TikTok Live Studio / OBS künftig **von selbst neu** und holt den frischen Code — kein manuelles Neu-Einfügen der Quelle mehr nötig.
- **Like-Fontäne im TikFinity-Stil** 💖: Herzen steigen jetzt **über die ganze Breite verteilt** auf, **bunt**, höher & länger, sanft schwingend — und ab und zu mit dem **echten Profilbild** des Likers.
- **Sound-Vorhören ohne Download:** In der MyInstants-Suche spielt **„Anhören"** einen Treffer kurz vor, ohne ihn in die Bibliothek zu importieren.
- **Befehl-Karussell mit Geschenken:** zeigt jetzt, welches **Geschenk** welche Aktion auslöst — mit echtem Gift-Bild + Text, statt Emojis.
- **Durchsuchbare Gift-Auswahl** beim Gift-Zähler und Gift-Battle (kein Namen-Auswendiglernen mehr).

### Fixed
- **„Rahmen ausblenden" entfernt jetzt wirklich alles** — auch den Milchglas-Blur, die Gradient-Randlinie und feine Eigen-Ränder einzelner Widgets. Nur noch der Inhalt.
- **Galerie „Letztes Live"** zeigt nur noch die **tatsächlich erhaltenen** Geschenke, nicht den ganzen Room-Katalog.
- **Follower-Zahl + Gift-Summen überleben App-Neustart/Update** — die Goal-Bars fallen nicht mehr auf 0 zurück (laufende Session-Stats werden persistiert).
- **Widgets skalieren sauber beim Verkleinern** (Leaderboard, Goal-Bar, Gift-Feed, Chat-Box) — Inhalt wird nicht mehr abgeschnitten, sondern schrumpft mit (Container-Queries).

---

## [0.3.1] — 2026-06-17

### Fixed
- **„Rahmen ausblenden" entfernt jetzt wirklich den Kasten.** Der Schalter nullte nur Hintergrund + Schatten — der sichtbare Milchglas-Kasten kam aber zusätzlich vom Blur (`backdrop-filter`) und der Gradient-Randlinie, die stehen blieben. Jetzt verschwindet beides → nur noch der Inhalt.
- **Sport-Ticker robuster:** transiente „fetch failed"-Aussetzer (z.B. WM-Abruf) werden mit Timeout + einer automatischen Wiederholung abgefangen, statt im Log zu landen.

### Changed
- **Herzregen (Likes):** deutlich **mehr Herzen** pro Like und **schöneres Aufsteigen** — sie steigen höher hinaus, schwingen sanft und faden erst ganz oben aus (vorher spärlich und früh verschwunden).

---

## [0.3.0] — 2026-06-17

**Highlight: Verbinden ist jetzt kostenlos.** TikTok-Live lässt sich ohne Bezahl-Plan verbinden — über Eulers gratis Cloud-WebSocket mit einem kostenlosen Community-Key.

### Added
- **Gratis-Verbindung über Eulers Cloud-WebSocket** (neuer Standard): Eulerstream hat das Selbst-Signieren hinter den Business-Plan gelegt („requires a Business plan"); der **Cloud-WebSocket** ist dagegen im kostenlosen Community-Plan enthalten und verbindet mit dem **Gratis-Key**. Empfängt Chat/Geschenke/Likes/Follows. Eingebaute 8-Stunden-Reconnect-Logik (Zähler/Bestenlisten überstehen den Reconnect).
- **Verbindungs-Modus-Umschalter** in den Einstellungen: **Cloud (gratis, Standard)** vs. **Direkt** (selbst signieren, kann zusätzlich Chat senden, braucht aber einen kostenpflichtigen Business-Key).
- **Onboarding für den Key**: klare 3-Schritt-Anleitung + Button **„Gratis-Key holen"**, der direkt `eulerstream.com/register` öffnet.
- **Sport-Ticker-Ausbau**: Datumsfilter (behebt das WM-„fetch failed"-Timeout), **Tabelle/Standings**, **Mannschaftsfilter**, Ansicht Matches / Tabelle / Beides (als Slider) und mehr Optionen für die Anzahl angezeigter Spiele.
- **„Rahmen ausblenden" für alle Widgets**: universeller Schalter — nur der Inhalt, ohne Glas-Rahmen/Schatten (wie bei der Like-Liste), damit Overlays den Bildschirm nicht zu stark zudecken.

### Changed
- **Sign-/API-Key-Feld** in einen eigenen, prominenten Abschnitt „TikTok-Verbindung" verschoben, mit **„gesetzt"-Status** — der Key ist jetzt fürs Verbinden nötig, nicht nur fürs Senden.

### Fixed
- **Key wird nicht mehr versehentlich gelöscht**, wenn man das leere Feld anklickt und wieder verlässt (Speichern nur bei nicht-leerem Wert).
- **Klare Fehlermeldung statt Retry-Spam**, wenn der Sign-Server (eulerstream) die Verbindung ablehnt.

---

## [Unreleased] — MVP „Pur-Kern"

### Added
- **TikTok-Adapter** auf v2-API (`TikTokLiveConnection`): Chat, Gift (+Combo), Follow, Sub*, Like, Share, Viewer-Count; Reconnect mit Epoch-Token — keine Doppel-Connections/Doppel-Events (Audit K1/K2)
- **Trigger-Engine**: „Wenn Event (+Bedingung) → Aktion" — Bedingungen (Gift ≥ Coins, Combo ≥ N, Gift-Name, Chat-Keyword, Viewer ≥ N), Cooldown pro Regel, deterministisch über Event-Zeit
- **Overlay-Engine**: Layout-DSL mit ajv-Validierung vor Save **und** Load (K3), Schema-Version + Migrationspfad, Hochformat (1080×1920, TikTok-Default) & Querformat, TikTok-UI-SafeZones
- **Overlay-Server**: EIN Link für TikTok Live Studio, WebSocket mit Heartbeat (H8), ein persistenter Bus-Listener, Backpressure bei Gift-Bombing (H6), 127.0.0.1 + Token-Auth, `POST /api/test-event`
- **9 Widgets** (Neo-Arcade Broadcast): Gift-Alert (Profilfoto + Gift-Bild), Follow-/Sub-/Share-Alert, Goal-Bar, Top Gifter, **Like-Liste** (Usernamen + Profilbilder), Gift-Feed, Chat-Box, **Geschenke-Glas** (echte Gift-Bilder stapeln sich als Kugeln), **Gift-Feuerwerk** (Raketen = Gift-Bilder, Burst skaliert mit Coins), **Live-Zähler**
- **Akzentfarbe pro Widget** im Editor (Color-Picker)
- **Sounds lokal**: Wiedergabe in der App (→ Mischpult), nie im Overlay; Import per Datei-Dialog + **MyInstants-Suche** mit Direkt-Import
- **Event-Replay**: Stream aufnehmen (JSONL) und ohne Live wieder abspielen; Test-Event-Buttons
- **App-Shell**: Live-Cockpit, Overlay-Editor (Drag/Resize, SafeZone-Guides), Trigger-Editor, Sound-Verwaltung
- **Qualität**: 72 Tests (node:test, ohne Electron lauffähig), CI-Gate (Lint + Typecheck + Test), E2E-Screenshot-Tour via CDP

*Sub-Events: tiktok-live-connector v2 emittiert kein dediziertes subscribe-Event mehr — wird beim Live-Test verifiziert.

- **TTS (Baustein-4-Schnitt):** Chat-Vorlesen wie TikFinity (an/aus, Vorlese-Format, Befehle überspringen) mit **eigener stabiler Stimme pro Zuschauer** oder fester Stimme; 16 kuratierte Edge-TTS-Stimmen (DE/AT/EN, gratis); Trigger-Aktion „Ansage sprechen" mit Platzhaltern ({user}, {gift}, {coins}, …); Troll-Schutz (Links raus, Emoji-/Zeichen-Spam eingedampft, Längen-Cap, Queue-Cap bei Fluten); Wiedergabe lokal über die App

- **TTS-Provider-Auswahl:** Edge (online, beste Qualität) · **Piper (100% lokal/offline**, 8 Stimmen DE/EN, einmaliger Download ~25–80 MB, Synthese <0,5s auf CPU) · Google-Robo (inoffiziell, Meme-Klassiker). Stimmen-Dropdown gruppiert, Piper-Setup per Klick

- **BYOK-Premium-Stimmen:** eigene Keys pro Dienst eintragen (mit Anleitung in der UI), Stimmen erscheinen im normalen Dropdown — **TTS.Monster** (Twitch-KI-Stimmen, gratis), **Amazon Polly** inkl. „Brian" (eigene AWS-SigV4-Signierung, ohne aws-sdk), **ElevenLabs**, **OpenAI-kompatibel** (lokale KI via XTTS/openedai-speech). Keys bleiben lokal, werden nie an den Renderer zurückgegeben

- **Chat-Befehle:** Trigger-Bedingung „Nachricht ist Befehl (!hype)" — Befehl am Zeilenanfang, mit/ohne Argumente, case-insensitive (Fundament fürs spätere Stream-Kartenspiel)
- **Timer-Trigger:** wiederkehrende Aktionen alle N Sekunden (z.B. alle 10 Min. Socials einblenden + Ansage) — TikFinity-Klassiker, läuft über einen 1s-Ticker

- **Profile (mehrere Overlay-Screens):** beliebig viele Overlays, jedes mit eigenem Format (Hoch-/Querformat) und **eigenem Link** — Hochformat und Querformat können gleichzeitig in verschiedene Quellen gestreamt werden (wie TikTok es erlaubt). Profil-Leiste im Editor: anlegen, umbenennen, duplizieren, Standard setzen, Link kopieren. Overlay-Server liefert pro Link genau dessen Profil, Layout-Broadcasts sind profil-gefiltert
- **Premium-Widget-Design:** kompletter Optik-Overhaul — gemeinsame Design-Basis (`widget-base.css`) mit Glasmorphismus (backdrop-blur, Gradient-Hairline-Rand), Tiefen-Schatten, Neon-Akzent-Glows, Avatar-Glow-Ringe, Medaillen-Ränge + Krone, Shimmer-Sweeps, Spring-Pop & Float-Animationen. Akzentfarbe pro Widget durchgängig. Kein „Stock"-Look mehr

- **Loyalty-Punkte-System (persistent):** Zuschauer sammeln über alle Streams hinweg Punkte für Aktivität (Chat/Follow/Sub/Share/Gift-Coins, Raten einstellbar, eigener Währungsname). JSON-Persistenz mit Schema-Version + atomarem Write, `spend()` für künftige Einlösungen — die Währungs-Basis fürs spätere Stream-Kartenspiel
- **3 neue Widgets:** Punkte-Bestenliste (All-Time Top-Supporter), Countdown (Pausen-/Start-Timer, Glas-Kapsel), Activity-Feed (gemischter Live-Ticker Follow/Sub/Share/Gift)
- **Einstellungen-/Über-Seite:** Loyalty-Regeln, Punkte-Reset, App-Infos (Version, Electron/Node, Overlay-Port, Datenordner öffnen)

- **Stil-Varianten pro Widget:** Follow-Alert in 4 Stilen (Glas/Neon/Minimal/Hype), Leaderboard & Like-Liste in 3 Stilen (Glas-Panel/Neon-durchscheinend/Balken-minimal), Lauftext in 3 Stilen — im Editor per „Stil"-Dropdown wählbar, stream-tauglich (durchscheinend, deckt wenig zu)
- **3 weitere Widgets:** Herzregen (Likes steigen als Emojis auf, transparent), Lauftext-Banner (scrollende Socials/Ansagen, dünn), Top-Gift (Highlight des größten Einzel-Gifts mit Bounce bei Rekord)

- **TikFinity-Look nachgebaut (nach Referenzbildern):** Coin-Glas als echtes Einmachglas mit Deckel, das sich von unten mit hunderten kleiner bunter Münzen füllt (statt großer gestapelter Bilder); Leaderboard/Like-Liste neuer Stil „Arcade" — keine Box, runde Avatare in der Reihe, Kronen pro Rang, dicke bunte Konturschrift (Gold/Silber/Bronze/Grün), ▲-Werte, frei schwebend auf Transparenz
- **Konturschrift-Helfer** (`widget-base.css`): dicke schwarze Textkontur (TikFinity-Signatur) für alle Widgets nutzbar

- **Premium-Font lokal gebündelt:** Lilita One (chunky rounded) + Baloo 2 als Widget-Display-/Body-Font — der TikFinity-typische fette Comic-Look, komplett offline (kein CDN)
- **Coin-Glas = echte Geschenke:** jedes Gift fällt als weißer Ball mit dem echten Gift-Bild darin ins Einmachglas; je mehr Coins, desto größer der Ball; füllt sich dicht von unten (framerate-unabhängige Delta-Time-Physik, robust gegen Fenster-Drosselung)
- **Arcade-Leaderboard verfeinert:** größere Avatare, Kronen pro Rang (Gold/Silber/Bronze), runde fette Konturschrift, ▲-Werte — sehr nah am TikFinity-Original

- **Wechsel-Bestenliste (Rotator):** ein Widget, das untereinander Top Gifter → Top Likes → Top Punkte zeigt und smooth durchrotiert (Sekunden + Reihenfolge einstellbar) — Hochformat-tauglich, mit Medaillen, Kronen, Konturschrift, ▲-Werten
- **Coin-Glas runder & realistischer:** bauchiges Bonbon-Glas (gerundete Schultern + Boden) mit getöntem Glas-Look, Reflexen und Schraubdeckel statt schmalem Becher

- **Zuschauer-Verwaltung:** eigene Seite — pro Zuschauer Punkte vergeben/abziehen (−10/+10/+100), VIP markieren, vom Chat-Vorlesen sperren (Troll-Schutz), eigene TTS-Stimme zuweisen; Aktivitäts-Stats (Gifts/Coins/Likes), Suche. Punkte-System um Flags/Stats erweitert (schemaVersion 2 mit Migration)
- **Glücksrad-Widget:** animiertes Preis-Rad mit frei wählbaren Segmenten; dreht bei einer Trigger-Aktion (z.B. „!spin") und zeigt den Gewinn — mit **Punkte-Economy** (Kosten pro Spin werden dem Zuschauer abgezogen, kein Spin bei zu wenig Punkten). Trigger-Aktion „Glücksrad drehen" im Editor
- **Profi-Glücksrad:** Standfuß (Pfosten + Sockel) im Canvas gezeichnet, **blendet sich beim Spin automatisch ein und nach dem Ergebnis wieder aus**, echte Spin-Animation (Anlauf rückwärts → Ease-out-Auslauf, klickender Zeiger an den Segmentkanten), Pins am Rand, Ergebnis-Popup mit Gewinner-Name. Im Editor: Auto-Ein-/Ausblenden-Schalter + eigener Titel
- **Live-Vorschau im Overlay-Editor:** das ECHTE Overlay läuft als skaliertes iframe direkt im Editor-Canvas — man sieht jedes Widget live (inkl. Animationen, drehendem Rad, Demo-Gifts/Likes/Chat), während man es einstellt; Drag/Resize-Handles schweben transparent darüber. Runtime-Vorschaumodus (`?preview=1`) erzeugt lokal Demo-Daten, kein Live-Stream nötig. Umschaltbar
- **Media-Widget (Bild/Video):** eigene Bilder & Videos importieren (PNG/JPG/GIF/WEBP/MP4/WEBM) und im Stream einblenden — **dauerhaft** (Logo/Banner/Wasserzeichen) oder **per Trigger** (blendet sich ein, spielt ab, verschwindet von selbst). Use-Case: **Begrüßungsvideo bei einem Superfan-Gift**. Visueller Thumbnail-Picker im Editor mit Import-Button, Modus/Anpassung/Rahmen einstellbar. Neue Trigger-Aktion „Medium abspielen". Server liefert Medien mit HTTP-Range (Video-Seeking)
- **Fix:** neu angelegte Overlay-Profile scheiterten still an der Layout-Validierung (Canvas bekam ein verbotenes `label`-Feld) — Profile speichern jetzt zuverlässig. Service-Tests (points-store, media-library, aws-sigv4, tts-byok) laufen jetzt im Test-Glob mit
- **App-UI auf Premium-Niveau:** gebündelte Lilita One als Display-Font (statt Archivo Black), Body-Hintergrund mit dezenten Akzent-Radials, neues Glas-/Glow-Utility-System (`.bx-card/.bx-input/.bx-select/.bx-pill/.bx-btn-accent`), gestylte native Selects (kein OS-Look mehr). Alle Seiten (Einstellungen, Stimme, Trigger, Zuschauer, Sounds, Live) durchgängig im Premium-Look mit lucide-Icons statt Emoji; Live-Cockpit mit Glas-Stat-Karten + Chunky-Zahlen
- **Widget-Politur:** Herzregen rendert echte SVG-Herz-Sprites mit Glow (statt Roh-Emoji, Emoji-Override bleibt), Live-Zähler mit monochromen SVG-Icons statt bunter Emoji, Countdown mit lebendigen Roll-Ziffern beim Sekundenwechsel, Punkte-Bestenliste mit Medaillen + Krone (wie Top-Gifter), Emoji-Brüche in Activity-Feed/Follow-Alert/Top-Gift durch saubere Inline-SVG-Icons ersetzt
- **Multi-Action-Combos:** eine Trigger-Regel feuert mehrere Aktionen mit pro-Aktion-Verzögerung (Alert jetzt, Sound +0,5s, Ansage +2s …) — `delayMs` am Action-Typ, Studio plant verzögert, „+Sek."-Feld im Trigger-Editor
- **Punkte-Einlöse-Store:** Zuschauer geben per Chat-Befehl gesammelte Punkte aus → Belohnung (Sound/Ansage/Alert/Medium), wie Twitch-Kanalpunkte; reicht das Guthaben nicht, passiert nichts. Globaler Cooldown pro Einlösung. Eigene Store-Seite
- **Manuelles Panel + globale Hotkeys:** Software-Stream-Deck — Soundboard (Klick = Sound) + Schnell-Aktionen, auslösbar per Klick oder globalem Tastenkürzel (auch wenn die App im Hintergrund läuft), Hotkey-Aufnahme im UI
- **Audio-Ausgabegerät wählbar:** Sounds & TTS auf ein beliebiges Ausgabegerät routen (`setSinkId`) — Standard reicht für jeden, Mischpult/virtuelles Kabel optional
- **Design-Abnahme-Fixes (Widgets):** `encodeURI`-Doppel-Encoding zerstörte Profilbilder (leere Avatare in Leaderboard/Rotator/Alerts/Feeds/Chat — hätte auch echte CDN-URLs mit %-Sequenzen getroffen) → sicheres Quote-Escaping; Punkte-Bestenliste in der Editor-Vorschau gefüllt (Demo-`topPoints`); Herzregen-Sprites streamtauglich vergrößert; Emoji-Kronen durch SVG-Kronen ersetzt (plattform-konsistent)
- **Stream-Bingo** 🎯: Bingo-Brett (3×3 bis 5×5) mit Auto-Zielen (Gift-Namen + Like-/Coin-/Follower-Meilensteine relativ zum Rundenstart) — Zellen haken sich LIVE ab (Spring-Haken + Sound), komplette Reihen/Spalten/Diagonalen bekommen eine goldene Durchstreich-Linie + BINGO-Banner, volles Brett würfelt automatisch eine neue Runde. Deterministisch über mehrere Overlay-Clients
- **Zahlen-Raten** 🔢: App denkt sich eine Zahl aus (Bereich einstellbar, z.B. 1–10 oder 1–100), Zuschauer raten im Chat — optional Höher/Niedriger-Tipps, Treffer flippt die Kacheln auf mit Gewinner (Name + Avatar), Konfetti + Sound, automatische neue Runde. (Beides TikFinity-PRO-Features — hier gratis)
- **Spiel-Widget-Sounds**: Overlay-Spiele lösen Sounds sicher über die App aus (WS-Rückkanal mit Dedup — kein Doppel-Ton bei OBS+TTLS gleichzeitig)
- **Begrüßung neuer Zuschauer:** Trigger-Bedingung „Allererste Nachricht (neuer Zuschauer)" — z.B. „Willkommen {user}!" als Ansage/Alert beim ersten Chat überhaupt
- **Counter-Widget:** manueller Zähler („Tode: 7") im Premium-Glas-Look — hoch/runter per Panel-Klick, **Hotkey** oder Chat-Befehl (neue Aktion „Counter ±"); Wert überlebt Overlay-Reloads
- **Store-Ausbau:** Glücksrad als Einlöse-Belohnung („!spin für 100 Punkte" jetzt direkt im Store baubar); Warn-Hinweis in Trigger & Store, wenn eine Aktion auf ein gelöschtes Widget zeigt
- **Onboarding & Test-Tools:** „So geht's los"-Banner (3 Schritte, dismissbar) im Live-Cockpit; Test-Sub/-Share-Buttons + Freitext-Test-Chat (Befehle wie „!spin" ohne Live testbar)
- **Selbst-Audit-Fixes (Korrektheit/Sicherheit/UX):** `settings.get()` tiefe Kopie (kein mutable-Cache-Leak); BYOK-Keys werden nicht mehr an den Renderer gegeben; doppelter Punkte-Abzug bei Spin-Rad-Belohnung behoben; Redemption-Cooldowns bei neuem Stream zurückgesetzt; `delayMs` geclamped; Overlay-WS gehärtet (maxPayload, clientlog Cap/Rate-Limit/Newline-Strip); OverlayPage auf Premium-Optik gehoben (war als einzige Seite ausgelassen); **Bestätigung bei destruktiven Aktionen** (Punkte-Reset, Löschen); **Test-Button pro Trigger & Einlösung**; neue settings-store-Migrations-Tests
- **Diagnose/Robustheit fürs Ausliefern:** Datei-Logging pro App-Start (`userData/logs/`, letzte 15), Renderer-Fehler (uncaught/Promise/React-ErrorBoundary) + Overlay-Widget-Fehler (WS-Rückkanal) landen alle im zentralen Log; ErrorBoundary mit Crash-Screen statt weißem Bildschirm; sichtbares Toast-Fehler-Feedback (TTS-/Verbindungs-/Sound-Fehler); „Logs öffnen"-Button in den Einstellungen
- **Editor-UX auf Profi-Niveau:** alle Widget-Einstellungen wählbar (5 Lücken geschlossen), Sekunden statt ms, Schalter, Erklärung bei jeder Einstellung
- **TTS respektiert Zuschauer:** gesperrte (gemutete) Zuschauer werden nicht vorgelesen; eigene Stimme pro Zuschauer hat Vorrang

### Security
- Schmale Preload-API (kein generisches `invoke`, Audit H2), CSP, sandbox, gehärtete Fuses (RunAsNode aus)
