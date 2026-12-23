# Mobile-Spiel-Referenzstandard

Dieser Referenzstandard basiert auf dem geprüften Mobile-Konzept von Tic-Tac-Toe.
Er dient als gemeinsame Grundlage für weitere Spiele. Die Desktop-Darstellung darf durch
mobile Anpassungen nicht verändert werden.

## Verbindliche gemeinsame Regeln

- Auf Mobilgeräten gibt es getrennte Ansichten für Einstellungen und Spiel.
- Der Desktop bleibt in Darstellung und Funktion unverändert.
- Hochformat und Querformat werden im mobilen Spielmodus unterstützt.
- Beim Drehen des Geräts bleibt die mobile Ansicht aktiv.
- Der Spielbildschirm nutzt den verfügbaren Platz ohne unnötiges Scrollen.
- Spielfelder reagieren auf die verfügbare Bildschirmfläche: kleinerer
  Viewport bedeutet proportional kleineres Spielfeld, größerer Viewport
  proportional größeres Spielfeld bis zur spielabhängigen Maximalgröße.
- Das Spielfeld behält sein Seitenverhältnis und eine bedienbare Mindestgröße;
  horizontales und vertikales Scrollen werden vermieden.
- Fullscreen wird mobil bewusst über das Zahnradmenü oder den Vollbildschalter
  im Spielbildschirm aktiviert. Beim Seitenwechsel kann der Browser ihn beenden.
- Beim Wechsel zu den Einstellungen kann Vollbild verlassen werden; den
  tatsächlichen gemeinsamen Controller und Browserzustand berücksichtigen.

### Robustheitsmaßnahme für Landscape-Vollbild-Spielfelder

Bei komplexen Spielfeldern wird die Geometrie im Landscape-Vollbild nicht
laufend über Prozentwerte oder ein flexibles Raster skaliert. Nach dem
Vollbildwechsel wird die verfügbare Brettgröße einmal gemessen. Das jeweilige
Spiel berechnet daraus feste Pixelwerte für Brett, Zellen und Spielobjekte und
rendert das Brett anschließend neu.

Diese Maßnahme ist spielabhängig und gehört nicht als gemeinsames Raster in
`theme.css`. `Shared/mobileLayout.js` steuert ausschließlich den Vollbildwechsel
und den Zeitpunkt der Stabilisierung. Die Berechnung bleibt in der jeweiligen
`game.js`, weil Othello, Tic-Tac-Toe und Vier Gewinnt unterschiedliche Raster
und Spielobjekte besitzen.

Verbindliche Regeln:

- keine Prozentgröße für komplexe Spielsteine oder Chips im Landscape-Vollbild;
- feste Pixelgröße aus der gemessenen Brettgröße ableiten;
- Brett nach der Berechnung neu rendern;
- feste Größen beim Verlassen des Vollbilds wieder entfernen;
- Desktop, Portrait und Landscape-Vollbild getrennt prüfen;
- 3D-Animationen dürfen nur nach abgeschlossener Layout-Stabilisierung starten.
- Während eines laufenden Spiels führt „Spiel abbrechen“ über einen Bestätigungsdialog zurück
  zu den Einstellungen.
- Der Abbruchdialog enthält „Nein“ und „Ja, abbrechen“.
- Nach einem vollständigen Match gibt es neben „Neues Spiel“ auch „Spieleinstellungen ändern“.
- Dialoge unterstützen Fokussteuerung, Tab-Navigation, Escape und die Geräte-Zurück-Funktion.
- Beim Schließen eines Dialogs kehrt der Fokus zum auslösenden Button zurück.
- Buttons und Dialogaktionen verwenden einheitliche Klicktöne.
- Gemeinsame Funktionen werden im Ordner `Dev/Shared` zentral gepflegt.
- Mobile-Erkennung, Orientierungswechsel sowie `resize`- und `orientationchange`-Reaktionen
  werden ausschließlich durch `Dev/Shared/mobileLayout.js` gesteuert.
- Fullscreen-Aktivierung, Fullscreen-Beendigung, Sessionstatus, Buttonstatus und
  `fullscreenchange` werden ausschließlich durch `Dev/Shared/mobileLayout.js` gesteuert.
- Einzelne Spiele dürfen keine eigenen Mobile-Erkennungsfunktionen oder eigenen
  `resize`-/`orientationchange`-Listener enthalten.

## Verbindlicher Standard für Spielstände und Rückkehraktionen

Der Spielstand wird spielbezogen in `localStorage` verwaltet. Die gemeinsame
Anzeige des Speichervorgangs liegt in `Dev/Shared/savedGameNotice.js` und
`Dev/Shared/savedGameNotice.css`; Regeln, Brett und Matchdaten bleiben im
jeweiligen `game.js`.

Für alle Spiele gelten diese vier Zustände und Aktionen:

- **Laufendes Spiel:** Der aktuelle Spielstand ist unvollständig und darf
  fortgesetzt werden.
- **Speichern und zurück:** „← Zurück“ auf Mobilgeräten beziehungsweise der
  Menü-Button auf Desktop speichert den Spielstand.
- **Spiel gespeichert:** Das zentrale Badge wird über der noch sichtbaren
  Spielansicht eingeblendet. Erst nach der gemeinsamen Wartezeit wechselt die
  Ansicht zu den Einstellungen oder ins Hauptmenü. Ein direkt anschließender
  weiterer Rückweg zeigt das Badge nicht erneut.
- **Spiel abbrechen:** Diese Aktion öffnet den gemeinsamen Bestätigungsdialog,
  verwirft den gespeicherten Spielstand und führt anschließend zu den
  Einstellungen zurück.

Im mobilen Einstellungsbildschirm werden bei vorhandenem Spielstand zwei
gleichwertig große primäre Aktionen angeboten:

```text
Neues Spiel
Spiel fortsetzen
Einstellungen / Zahnrad
```

„Spiel fortsetzen“ verwendet dieselbe Buttongröße und denselben primären
Buttonstil wie „Neues Spiel“. Die Reihenfolge gilt in Portrait und Landscape;
Landscape darf sie nur über eine explizite `order`-Regel abbilden. Ein
Spielstand darf beim bloßen Wechsel von der Spielansicht zu den Einstellungen
nicht gelöscht oder ein zweites Mal als gespeichert bestätigt werden.

Beim erneuten Einstieg aus dem Hauptmenü wird ein unvollständiger Spielstand
mit „Ja, fortsetzen“ oder „Nein, Einstellungen“ angeboten. Abgeschlossene
Partien dürfen nicht als laufende Spiele erscheinen. Die Geräte-Zurück-Taste
und der mobile Zurück-Button verwenden denselben Navigationsschutz wie der
jeweilige Menüpfad.

### Abnahme des Speicherstandards

Für jedes Spiel werden mindestens diese Abläufe in Desktop, Portrait und
Landscape geprüft:

1. Spiel starten und einen gültigen Zug ausführen.
2. Über Menü beziehungsweise „← Zurück“ speichern.
3. Badge über der aktuellen Spielansicht sehen und den verzögerten Wechsel
   abwarten.
4. Aus den Einstellungen „Spiel fortsetzen“ und „Neues Spiel“ prüfen.
5. Aus dem Hauptmenü die Fortsetzen-Abfrage prüfen.
6. „Spiel abbrechen“ bestätigen und sicherstellen, dass kein alter Spielstand
   erneut angeboten wird.
7. Bot-Timer, Matchstand und Rundenstatus beim Fortsetzen prüfen.

## Verbindliche gemeinsame Regeln für den mobilen Spielbildschirm

Die gemeinsame Grundlage des Spielbildschirms besteht aus:

```text
gameScreen
├── game-screen-header
│   ├── mobile-settings-back
│   ├── game-title
│   └── fullscreen-toggle
├── spielabhängiger Spielfeldbereich
└── spielabhängiger Informations- und Aktionsbereich
```

Für den Header gelten unabhängig vom Spiel:

- links: Rückkehr zu den Spieleinstellungen
- mittig: Spielname
- rechts: Vollbildschalter
- einheitliche Buttonform, Schrift und Bedienung aus `Dev/theme.css`
- keine Überlagerung von Spielname, Button oder Spielfeld

Für Infobadge und Spielaktionen gelten:

- ein Infobadge darf nicht durch `stretch`, eine feste Grid-Zeile oder einen
  übergeordneten Wrapper künstlich vergrößert werden
- der gemeinsame Standardabstand zwischen Infobadge und zugehöriger Spielaktion
  beträgt `var(--game-action-gap)` beziehungsweise 12 Pixel
- der Abstand darf nicht gleichzeitig durch `gap`, `margin` und zusätzliche
  Grid-Zeilen mehrfach erzeugt werden
- Infobadge und Spielaktion müssen in der tatsächlichen Layoutstruktur direkt
  nachvollziehbar angeordnet sein

### Spielabhängige Anordnung im Hoch- und Querformat

Das Hochformat darf als Referenz nach Tic-Tac-Toe angeordnet werden:

```text
Infobadge
Spielaktion
Spielfeld
```

Für das Querformat gibt es bewusst keine allgemeingültige Reihenfolge. Das Raster
wird pro Spiel in der jeweiligen Spiel-CSS definiert. Zulässige Beispiele sind:

- Spielfeld links; Infobadge und Spielaktionen rechts
- Infobadge und Spielaktionen oben; Spielfeld darunter
- breites, zentrales Spielfeld; Steuerung darunter oder daneben
- ein spielabhängiges Mehrspaltenraster, z. B. für Backgammon oder Schiffe versenken

Verbindlich bleiben auch bei spielabhängigen Rastern:

- gemeinsamer Spiel-Header
- gemeinsame Komponenten und Buttondarstellung
- 12 Pixel Standardabstand bei direkt zusammengehörigen Badge-/Aktionspaaren
- keine Überlagerung
- kein unnötiges horizontales oder vertikales Scrollen
- vollständige Nutzung des verfügbaren Platzes im Rahmen des jeweiligen Spieldesigns
- Desktop bleibt unverändert

`Dev/theme.css` darf deshalb gemeinsame UI-Komponenten und Werte vorgeben, aber
nicht das Querformat-Raster jedes Spiels erzwingen. Spielfeldgröße, Raster,
Informationsposition und spielabhängige Aktionsanordnung bleiben in der jeweiligen
Spiel-CSS.

### Responsive Spielfeldgröße auf Desktop

Die responsive Größenanpassung gilt für jedes Spiel, auch in der Desktop-
Darstellung. Die gemeinsame Grundlage darf die verfügbare Breite und Höhe
bereitstellen und eine einheitliche Begrenzung gegen Überlaufen ermöglichen.
Die spielabhängige CSS- und JavaScript-Logik entscheidet über Brettform,
Seitenverhältnis, Mindestgröße, Maximalgröße sowie Zell-, Chip- oder
Steingröße. Dadurch passen sich alle Spiele an kleine und große Auflösungen an,
ohne dass ein gemeinsames Landscape-Raster oder ein spielabhängiges Design
erzwungen wird. Desktop-Regeln werden getrennt von den Mobile-Regeln geprüft.

### Verbindliche Implementierungsregeln

- Die HTML-Struktur muss die sichtbare Anordnung eindeutig abbilden.
- Zusätzliche Wrapper dürfen keine konkurrierenden Grid- oder Flex-Positionen erzeugen.
- Ein Spielfeld darf durch `grid-row: span ...` nicht indirekt die Position von
  Infobadge oder Spielaktion bestimmen.
- Gemeinsame Regeln werden nicht durch spätere spielbezogene Sonderregeln übersteuert.
- Jede lokale Abweichung im Querformat muss spielbezogen begründet und dokumentiert sein.
- Vor der Freigabe werden berechnete Positionen und die CSS-Kaskade geprüft, nicht
  nur ein Screenshot visuell verglichen.

## Verbindlicher Settings-Screen im mobilen Querformat

Dieser Abschnitt gilt ausschließlich für den Einstellungsbildschirm auf mobilen Geräten
im Querformat. Die gemeinsame Darstellung wird verbindlich durch `Dev/theme.css` vorgegeben.
Spielbezogene CSS-Dateien dürfen diese Regeln nicht überschreiben.

### Verbindliche Struktur

Jedes Spiel verwendet für diesen Screen dieselbe Struktur:

```text
setupScreen
├── genau eine sichtbare Überschrift
├── settings
└── game-actions
    └── landscape-setup-tools
```

Eine zusätzliche sichtbare Überschrift in `.top-bar`, `.app` oder einem anderen Container
ist nicht zulässig.

### Verbindliche Layoutwerte

- Shell-Breite: maximal 900 Pixel
- linke Spalte: `minmax(0, 1fr)`
- rechte Aktionsspalte: 260 Pixel
- Spaltenabstand: `clamp(16px, 4vw, 42px)`
- vertikaler Setup-Abstand: `clamp(12px, 3vw, 24px)`
- oberer Innenabstand: 18 Pixel
- seitlicher Innenabstand: 16 Pixel
- Überschrift: `1.55rem`, normale Laufweite, Gewichtung 400
- Einstellungsraster: vollständige Breite der linken Spalte
- Zahnrad: 42 × 36 Pixel
- Aktionsabstand: 9 Pixel
- Startbutton: kompakte Inhaltsbreite, mindestens 42 Pixel hoch
- Footer: `margin-top: auto`, innerhalb einer mindestens 100vh hohen Shell

Die verbindlichen Regeln werden zentral in `Dev/theme.css` definiert. Einzelne Spiele dürfen
keine eigenen Werte für diese gemeinsamen UI-Eigenschaften festlegen.

### Nicht zulässige Abweichungen

- zusätzliche `.top-bar`-Überschrift im mobilen Settings-Screen
- eigene `.app`- oder `main`-Abstände
- eigene maximale Breite des Einstellungsrasters
- individuelle Grid-Spalten
- individuelle allgemeine Buttonbreiten über Spiel-IDs
- direkte Zahnradpositionierung außerhalb von `.landscape-setup-tools`
- individuelle Footerpositionierung
- konkurrierende alte Querformat-Media-Queries
- dauerhafte Korrekturen durch nachträgliche CSS-Overrides in Spiel-Dateien

### Abnahmekriterien

Vor der Freigabe eines Spiels werden im mobilen Querformat gegen Tic-Tac-Toe geprüft:

1. Titelposition und Titelabstand
2. Breite und Startposition des Einstellungsrasters
3. Startposition der rechten Aktionsspalte
4. Zahnradposition und Zahnradgröße
5. Startbuttonposition und Startbuttonbreite
6. Außenabstände und Spaltenabstand
7. Footerposition
8. genau eine sichtbare Überschrift
9. keine überschreibenden Spiel-CSS-Regeln

## Layout- und Bedienprinzipien

- Primäre Aktionen müssen mobil sofort erkennbar sein.
- „Spiel abbrechen“ bleibt eindeutig und ausreichend prominent.
- Einstellungsaktionen werden als echte Buttons dargestellt.
- Bedienelemente werden in Hoch- und Querformat gleichmäßig und erreichbar angeordnet.
- Kopf- und Fußbereiche dürfen Spielfeld oder Titel nicht überdecken.
- Abstände, Grid-Werte, Buttonformen, Buttonpositionen und Footerposition werden verbindlich
  aus `Dev/theme.css` übernommen.
- Spielspezifische Bedienelemente dürfen an das jeweilige Spielfeld angepasst werden.

### Verbindlicher Footerstandard

Der Footer steht immer am unteren Ende des verfügbaren Spielseitenbereichs.
Er darf nicht am Ende des Spielfelds, am letzten Infobadge oder unter dem
letzten Button angeheftet werden. Die Positionierung erfolgt ausschließlich
über `theme.css`:

- `body.game-page` nutzt mindestens die verfügbare `100dvh`-Höhe.
- `.app` wächst als vertikaler Flex-Container mit `flex: 1 1 auto`.
- Der Footer erhält zentral `margin-top: auto`.
- Footer innerhalb eines `.game-screen` werden ebenfalls zentral behandelt.
- Lokale Spiel-CSS darf keine Footerposition, feste Grid-Zeile oder
  Ausblendung definieren.

Im mobilen aktiven Spielmodus wird der Footer zentral durch `theme.css`
ausgeblendet, damit die fokussierte Spielfläche den gesamten Viewport nutzen
kann und kein zusätzlicher Scrollbereich entsteht. Im mobilen Settings-Screen
und auf Desktop bleibt der Footer sichtbar. Spiel- und Projektinformationen
werden in der jeweiligen Anleitung bereitgestellt.

Neue Spiele müssen diese Struktur bereits im HTML verwenden. Eine sichtbare
Footerposition gilt erst als korrekt, wenn sie in Desktop, Portrait und
Landscape am unteren Seitenrand bleibt.

Jede Spielseite verwendet außerdem eine eindeutige `game-*`-Body-Klasse und
`data-mobile-orientation="both"`. Diese Metadaten sind verbindlich für die
gemeinsame Responsive-Grundlage und verhindern spielabhängige Sondererkennung.

## Spielspezifische Gestaltung

Folgende Werte werden nicht pauschal von Tic-Tac-Toe übernommen:

- exakte Spielfeldgröße
- Anzahl und Anordnung spielbezogener Buttons
- Symbol- und Figurenformen
- Größenverhältnisse des jeweiligen Spielfelds

Für Spiele mit Symbolen gilt als Orientierung: Ein Symbol soll deutlich erkennbar sein und
ungefähr 60 Prozent des zugehörigen Spielfeldes ausfüllen. Das ist ein visueller Richtwert,
keine starre Pixelvorgabe.

## Prüfreihenfolge für neue Spiele

1. Desktop unverändert prüfen.
2. Einstellungsansicht in Hoch- und Querformat prüfen.
3. Übergang von Einstellungen zum Spiel prüfen.
4. Fullscreen und Rückkehr zu den Einstellungen prüfen.
5. Laufendes Spiel abbrechen und Dialog prüfen.
6. Vollständiges Match beenden und zu den Spieleinstellungen zurückkehren.
7. Drehen des Geräts während Einstellungen, Spiel und Matchende prüfen.
8. Klicktöne, Fokus, Escape und Geräte-Zurück-Taste prüfen.
9. Erst danach spielbezogene Größen und Abstände optimieren.

## Technische Grundlage

Die gemeinsame Mobile-Grundlage liegt in:

- `Dev/Shared/mobileLayout.js`
- `Dev/Shared/matchConfirm.js`
- `Dev/Shared/settingsMenu.js`
- `Dev/theme.css`

`mobileLayout.js` ist dabei die einzige zuständige Stelle für:

- Erkennung mobiler Geräte im Hoch- und Querformat
- Aktivierung des Mobile-Modus
- Beibehaltung des Mobile-Modus während der Sitzung
- Reaktion auf Größen- und Orientierungsänderungen
- Umschaltung zwischen Einstellungs- und Spielbildschirm
- Fullscreen-Session und Fullscreenbutton
- gemeinsame Board-Stage-Verschiebung über `createBoardStageController()`

Das gemeinsame Split-Raster liegt in `Shared/foundry-design.css`. Ein Spiel
stellt seine Board-Stage innerhalb von `.desktop-stage` bereit und übergibt
Vorschau- und/oder aktive Brett-Elemente an den Shared-Controller. Dieser
verschiebt die Elemente im mobilen Modus in die Stage und setzt sie für den
Desktop an ihre ursprünglichen DOM-Plätze zurück. Brettgröße, Zellmaß und
spielbezogene Anordnung bleiben in der CSS- und JavaScript-Datei des Spiels.

Änderungen an dieser Grundlage müssen anschließend mindestens gegen Tic-Tac-Toe
als Referenzspiel geprüft werden.
