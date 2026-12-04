# Responsive und Mobile

Mobile-Verhalten wird über `Shared/mobileLayout.js`, `matchConfirm.js`,
`settingsMenu.js`, `boardLayout.js` und `theme.css` getragen. Änderungen an
dieser Grundlage mindestens gegen TicTacToe als Referenzspiel prüfen.

Desktop, schmale Viewports sowie Portrait und Landscape prüfen. Zusätzlich
Einstellungen, Spielansicht, Fullscreen, Rückkehr, Abbruch, Resize und
Orientierungswechsel testen. Gemeinsame Breiten-, Grid-, Footer- und
Zentrierungsregeln nicht in Spiel-CSS duplizieren.

## Gemeinsame Spielfeld-Neuberechnung

Alle Spiele binden `Shared/boardLayout.js` ein. Die Datei ist verbindlich
zuständig für die gemeinsame Layout-Verzögerung nach Resize, Orientierung und
Fullscreen, gemeinsame Clamp- und Viewport-Messhilfen sowie die gemeinsame
`ResizeObserver`-Anbindung für Spielfelder und interaktive Overlays.

Die konkrete Brettform, Zellgröße, Chip-/Steingröße und spielbezogene
Maximalgröße bleiben im jeweiligen Spiel. Spiel-CSS und `game.js` dürfen die
gemeinsame Ereignisbindung nicht durch parallele Resize- oder
Fullscreen-Listener duplizieren.

## Responsive Spielfeldgröße auf Desktop

Auch Desktop-Spielfelder müssen sich an die tatsächlich verfügbare Fläche
anpassen. Bei kleinerem Viewport wird das Spielfeld proportional kleiner, bei
größerem Viewport proportional größer, jeweils nur bis zur spielabhängigen
Maximalgröße. Das Seitenverhältnis und die Bedienbarkeit müssen erhalten
bleiben; horizontales oder vertikales Scrollen ist zu vermeiden.

Diese Regel ist eine gemeinsame Verhaltensvorgabe, kein gemeinsames Raster.
`theme.css` beziehungsweise `Shared` dürfen die verfügbare Fläche und die
gemeinsame Größenbegrenzung unterstützen. Die konkrete Brettform, das
Seitenverhältnis, Zell-/Chip-/Steingrößen sowie Mindest- und Maximalwerte
werden weiterhin je Spiel in dessen `style.css` und Berechnungslogik festgelegt.
Eine Desktop-Anpassung darf die mobile Darstellung nicht verändern.

## Settings-Startaktion

Im Settings-Screen liegen `.settings` beziehungsweise `#settingsPanel` und
`.game-actions` direkt unter `.setup-screen`. Der vertikale Abstand zwischen
beiden wird ausschließlich durch `theme.css` (`--setup-action-gap`, 12px)
gesteuert. Spielbezogene CSS-Dateien dürfen dafür keine eigenen
`margin-top`-/`margin-bottom`-Werte, keine künstliche Mindesthöhe und keine
Zentrierung der `.game-actions`-Fläche definieren. Spielabhängig bleiben nur
die Anordnung der enthaltenen Werkzeuge und die Buttonbreite.

Bei Desktop-Layouts mit `display: contents` darf der übergeordnete Container
keinen zusätzlichen `gap` zwischen Settings und `.game-actions` liefern. Der
Setup-Zustand setzt diesen äußeren Gap auf 0; der Abstand kommt ausschließlich
aus der zentralen 12px-Regel.

Menü-Zurück, Browser-/Hardware-Zurück und der mobile Zurück-Button verwenden
den passenden Navigationsschutz. Zurück kann einen laufenden Spielstand sichern;
„Spiel abbrechen“ fordert die gemeinsame Bestätigung und verwirft erst danach.

## Gemeinsamer Footer

Der Footer ist auf allen Spielseiten ein gemeinsames Seitenelement. Er steht
am unteren Ende des verfügbaren Seitenbereichs und wird nicht zwischen
Infobadge, Spielaktion oder Spielfeld positioniert. Das gilt auch, wenn der
Footer innerhalb von `.game-screen` verschachtelt ist. Die gemeinsame
Positionierung kommt aus `theme.css`; spielbezogene CSS-Dateien dürfen den
Footer nicht ausblenden und keine eigene vertikale Positionierung vorgeben.

Ausnahme: Im mobilen, aktiven Spielmodus wird der Footer durch `theme.css`
vollständig ausgeblendet. Die fokussierte Spielfläche erhält dadurch den
gesamten verfügbaren Viewport ohne zusätzlichen Scrollbereich. Im mobilen
Settings-Screen und in der Desktop-Darstellung bleibt der Footer sichtbar.

Für die nachhaltige Umsetzung gilt zusätzlich:

- `body.game-page` ist ein vertikaler Flex-Container mit mindestens `100dvh`.
- Ein umschließendes `.app` muss `display: flex`, `flex-direction: column`
  und `flex: 1 1 auto` verwenden.
- Der Footer erhält `margin-top: auto` ausschließlich in `theme.css`.
- Footer innerhalb von `.game-screen` werden ebenfalls zentral erfasst.
- Spiel-CSS darf den Footer weder auf eine feste Grid-Zeile setzen noch mit
  eigenem `display`, `margin-top` oder eigenem `position` übersteuern.
- Footer-Regeln werden nicht anhand der Brettgröße oder der letzten
  Informationskachel positioniert.

Damit ist die Footerposition unabhängig davon, ob ein Spiel den Footer direkt
unter `body`, innerhalb von `.app` oder innerhalb von `.game-screen` ablegt.
