# Gemeinsame Dateien und Medien

Diese Übersicht beschreibt den Bestand in DEV und die Zuständigkeiten für
weitere Spiele. Regeln und Abläufe, die nur ein Spiel betreffen, bleiben im
jeweiligen Spielordner. Vor einer gemeinsamen Änderung `DEV/AGENTS.md` und
die betroffenen Aufrufer beachten.

## Ordnergrenzen

| Ort | Inhalt und Zweck |
|---|---|
| `Shared/` | Gemeinsame Laufzeitmodule und zugehörige Ressourcen, die von Spielen eingebunden werden. Auch die lokale OCR-Bibliothek samt Worker, Core und Sprachdaten liegt derzeit in `Shared/ocr/`. |
| `assets/` | Medien, die die Anwendung zur Laufzeit lädt. Der aktuelle Bestand ist `assets/sounds/`. Bilder oder andere Medien können bei Bedarf passend gegliedert werden. |
| Spielordner | Spielbezogene Regeln, Bots, Darstellung, Spielstand, Einstellungen, Anleitung und spezielle Medien, sofern sie nur diesem Spiel gehören. |
| `theme.css` | Gemeinsame visuelle Grundlagen außerhalb von `Shared/`. |
| `../Labor/`, `../Tests/` | Separat verwaltetes Bot-Labor beziehungsweise Entwicklungsprüfungen; keine Laufzeitdateien der Spiele. |

Eine neue gemeinsame Funktion gehört nur dann nach `Shared/`, wenn sie eine
tatsächlich wiederverwendbare Aufgabe erfüllt. Spielregeln, Brettgeometrie,
Bewertungen, Botstrategie und konkrete Spielstände bleiben spielbezogen.
Entwicklungstests und Laborcode gehören nicht in `Shared/` oder Spielordner.

## Bestand in `Shared/`

| Datei | Aufgabe und Grenze |
|---|---|
| `storageCore.js` | Gemeinsames Lesen, Schreiben und Löschen von JSON-Spielständen; `save`, `clear` und `discard` melden Erfolg als Boolean; `discard` unterbindet anschließend das erneute Speichern bis zum Neuladen. Schlüssel und spielbezogene Validierung bleiben im Spiel; Deutsche Dame erhält seine Altformat-Unterstützung. Abalone nutzt weiterhin seinen spezialisierten Speicher. |
| `soundManager.js` | Soundstatus, Stummschaltung, gemeinsame Soundaufrufe und Pfade zu `assets/sounds/`. Die Spiele lösen die passenden Sounds aus. |
| `mobileLayout.js` | Mobile-Erkennung, Umschalten von Setup und Partie, gemeinsame Board-Stage-Verschiebung und Vollbildsteuerung. Die Spiele liefern Board-Element und Stage; deren Größe und Geometrie bleiben lokal. |
| `boardLayout.js` | Ereignisbindung und Messhilfen für responsive Bretter. Die konkrete Geometrie berechnet das Spiel. |
| `navigationGuard.js` | Hilfen für Zurück- und Browsernavigation; das Spiel übergibt Zustandsabfragen und Aktionen. |
| `matchConfirm.js` | Gemeinsamer Bestätigungsdialog für Abbruchaktionen. |
| `savedGameNotice.js`, `savedGameNotice.css` | Zeitgesteuerter Speicherhinweis; Abschlussaktionen laufen unabhängig von nachfolgenden Meldungen, `hide()` bricht ausstehende Aktionen bewusst ab. |
| `settingsMenu.js` | Gemeinsames Zahnradmenü, Sound-, Vollbild- und Löschaktionen. Das Spiel stellt passende DOM-Elemente und Datenattribute bereit. |
| `foundry-design.css` | Gemeinsame, opt-in visuelle Foundry-Komponenten und das mobile Split-Raster aus Info-/Setupbereich und Brettfläche. Spielseiten aktivieren sie über die Body-Klasse `foundry-design`; Brettgeometrie und spielbezogene Maße bleiben lokal. Maße und Gestaltung der adaptiven Stärkeleiste sind zentral festgelegt. |
| `adaptiveStrength.js` | Gemeinsames Setzen des adaptiven Füllstands und Starten der Foundry-Einblendanimation. Das Spiel liefert den berechneten Prozentwert und entscheidet anhand des Spielzustands, wann animiert wird. |
| `buttonOverflow.js` | Behandelt zu lange Beschriftungen gemeinsamer Buttons. |
| `botTiming.js` | Mindestwartezeit beim ersten Botzug und optionaler Generationenzähler zum Entwerten veralteter Botaktionen; Timer bleiben im Spiel. |
| `setupActions.js` | Gemeinsame Animation des Startbuttons beim Wechsel von gespeicherter Vorschau zu neuem Spiel. |
| `difficultyCore.js` | Gemeinsame Difficulty-Berechnung und Hilfen für Botstärke und Suche; Spielregeln bleiben im Core. |
| `ocr/` | Lokal mitgelieferte OCR-Laufzeitdateien für Sudoku; Versionen und gemeinsames Update stehen in `Shared/ocr/README.md`. |

Module nur entsprechend ihrem tatsächlichen Bedarf einbinden. IDs,
`data-game-storage`, gegebenenfalls `data-adaptive-bot` und `data-player-storage-keys` (Adaptive- und Profil-Schlüssel), Initialisierung und
Script-Reihenfolge anhand des aktuellen Codes prüfen. Das Zahnradmenü fügt den
mobilen Vollbildbutton hinzu, wenn der Fullscreen-Controller bereits existiert.
Bei Änderungen an Shared-Abhängigkeiten alle betroffenen Spiele berücksichtigen.

Zwei konkrete Integrationsgrenzen des aktuellen Bestands:

- `matchConfirm.js` erkennt automatisch Buttons anhand der Beschriftungen
  „Spiel abbrechen“, „Match abbrechen“ oder „Match beenden“. Andere Texte
  werden davon nicht automatisch erfasst. Alternativ kann die explizite
  `AndisMatchConfirm.request`-Schnittstelle verwendet werden.
- `settingsMenu.js` nutzt `data-adaptive-bot` sowie optional `data-profile-core`, `data-profile-object` und `data-profile-ui`. Das jeweilige Spiel legt darüber fest, welche Spielerwerte und Profilobjekte zurückgesetzt werden. Spielstände werden getrennt gelöscht. Neue Spiele müssen ihre Reset-Anbindung und ihre UI-Aktualisierung prüfen.

## Aktuelle Sounds

| Datei in `assets/sounds/` | Aktueller Aufruf beziehungsweise Einsatz |
|---|---|
| `Button_Click.mp3` | `AndisSound.playUiClick()` für UI-Klicks. |
| `Small_Chip_Drop.mp3` | `playSmallChipDrop()` für Spielaktionen in Tic-Tac-Toe, Othello, Mühle und Deutsche Dame. |
| `Big_Chip_Drop.mp3` | `playBigChipDrop()` bei Quarto. |
| `Falling_Chip_Drop.mp3` | `playFallingChipDrop()` bei 4 Gewinnt. |
| `marple_clack.mp3`, `marple_falling.mp3` | Abalone: Schieben beziehungsweise Herausfallen von Kugeln. |
| `Error_Tock.mp3` | `playError()` für Fehlertöne in 4 Gewinnt, Othello und Quarto. |

Alle Spiele lösen Sounds über `AndisSound` im gemeinsamen Soundmanager aus;
neue Audiodateien oder direkte `Audio`-Wiedergabe werden nicht in Spielcode
dupliziert. Der Soundmanager löst Pfade und Stummschaltung zentral auf. Der
Fehlerton verwendet ein wiederverwendetes Audioelement und startet bei erneutem
Auslösen von vorn. Dateinamen und Groß-/Kleinschreibung bei Änderungen mit
allen Aufrufen abgleichen. Auslösende Spielsituationen bleiben im Spielcode.
