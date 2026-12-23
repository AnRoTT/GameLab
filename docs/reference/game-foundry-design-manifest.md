# Game Foundry – Designmanifest

**Stand:** 2026-12-23  
**Status:** bestätigte gemeinsame Designreferenz; Abalone bleibt das visuelle Referenzspiel  
**Geltungsbereich:** alle acht Spiele unter `DEV/`  
**Umsetzung:** gemeinsame Oberflächenregeln in `DEV/Shared/foundry-design.css`; Spielinhalte und notwendige Layoutausnahmen bleiben lokal.

Dieses Manifest beschreibt das sichtbare Foundry-Design und trennt verbindliche Gestaltungsregeln von zulässigen spielbezogenen Ausnahmen. Die Spielregeln, gespeicherten Werte, Spielerfarben und Bedienabläufe werden durch Designänderungen nicht verändert.

## Gestaltungsprinzipien

- Dunkle Graphit- und Schieferflächen bilden die Grundlage.
- Text bleibt hell und kontrastreich; gedämpftes Grau kennzeichnet ergänzende Informationen.
- Blau hebt Primäraktionen, Fokus und ausgewählte Zustände zurückhaltend hervor. Große, stark gesättigte blaue oder violette Flächen gehören nicht zum Foundry-Stil.
- Karten, Buttons und Informationszeilen haben klare Rollen. Ein Informationsbereich soll nicht wie eine Gruppe von Auswahlbuttons wirken.
- Die Anordnung reagiert auf Desktop, Mobil-Portrait und Mobil-Landscape. Spielbezogene Inhalte dürfen sich unterscheiden; ihre visuelle Hierarchie bleibt verständlich.
- Animationen respektieren `prefers-reduced-motion`.

## Schrift und Textstufen

Die gemeinsame Schriftfamilie ist die Systemschrift:

```css
system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif
```

Es wird keine eigene Foundry-Schriftdatei eingebunden. Der verworfene Inter-Titelentwurf ist kein Teil der Referenz.

| Rolle | Richtwert |
|---|---:|
| Einstellungslabel | `1rem`, normal, gedämpfte Textfarbe |
| Primärbutton | `.95rem`, Gewicht `700` |
| Info-Status | `.9rem`, Gewicht `650`, Zeilenhöhe `1.3` |
| Match-/Rundenhinweis | `.74rem`, normal, gedämpfte Textfarbe |
| Spielerfeld | `.84rem`, normal |
| Matchstand | `.84rem`, Gewicht `700`, tabellarische Ziffern |
| Adaptive Beschriftung | `.76rem`, Systemschrift |

Die Rangfolge ist wichtiger als ein starres Maß: Status zuerst, Match-/Rundenhinweis kleiner darunter, Spieler- und Punktinformationen gleichwertig angeordnet.

## Karten und Badge-Inhalte

### Einstellungs-Karte

Die Einstellungs-Karte enthält die vorhandenen Setup-Optionen des jeweiligen Spiels, beispielsweise Spieler, Match/Runden, Gegner, Anpassung oder Regelmodus. Jedes gedämpfte Label steht direkt über dem zugehörigen Wertbutton. Bei mehreren Optionen wird ein geordnetes Raster verwendet; einzelne Werte, etwa Sudokus Schwierigkeit, werden innerhalb der Karte zentriert.

- Fläche: `rgba(16, 18, 26, .88)`.
- Rand: `#252b3e`, 1 px.
- Rundung: 14 px.
- Innenabstand: 12 px.
- Schatten: dezenter heller Innenrand und ruhiger Außenschatten.
- Wertbuttons verwenden die gemeinsame Buttonfamilie und bleiben innerhalb ihrer Felder lesbar.

Die Karte enthält Optionsbuttons, aber keine Spielerstände oder Matchinformationen. „Neues Spiel“ und „Spiel fortsetzen“ sind Hauptaktionen außerhalb der Karte.

### Info-Karte im Spiel

Die Info-Karte fasst vorhandene Partieinformationen zusammen. Je nach Spiel enthält sie:

- Status oder Zuganzeige;
- Match- oder Rundenhinweis;
- Spielername und spieltypischen Marker;
- Steinanzahl, Punkte oder andere vorhandene Spielerwerte;
- bei Mehrfachrunden den Matchstand zwischen den Spielerfeldern;
- bei aktivem adaptivem Bot Beschriftung, Stärkebalken und Prozentwert.

Nicht jedes Spiel besitzt jedes Feld. Es werden keine zusätzlichen Spielwerte erfunden. Spielerfarben und Marker behalten ihre Bedeutung, beispielsweise Schwarz/Weiß, Rot/Gelb oder X/O.

- Fläche: `rgba(16, 18, 26, .9)`.
- Rand: `#272d3b`, 1 px.
- Rundung: 12 px.
- Spielbadge: typischer Höchstwert `480px`, Mindesthöhe `180px`, Innenabstand `10px 12px`, Abstand der Zeilen `10px`.
- Spielerfelder: `#141726`, kompakt und gleichwertig ausgerichtet; Referenzhöhe 34 px.
- Matchstand erhält keine eigene laute Farbfläche.
- Zahlensprünge werden durch tabellarische Ziffern und stabile Zeilenhöhen vermieden.

Aktionsbuttons sind keine Informationsinhalte. Ihre Position richtet sich nach dem Spielaufbau; Start- und Fortsetzen-Aktionen bleiben außerhalb der Einstellungs-Karte. Falls ein Spiel eine laufende Partie beenden lässt, kann dieser Button in der vorhandenen Spielanordnung direkt bei der Info-Karte stehen.

### Hauptaktionen und Navigation

- Bei vorhandenem Spielstand stehen „Neues Spiel“ beziehungsweise die spielbezogene Neustartaktion und „Spiel fortsetzen“ nebeneinander.
- Ohne Spielstand steht die einzelne Primäraktion mittig.
- Einstellungen, Menü, Anleitung, Zurück und Vollbild sind passende dunkle Bedienelemente.
- Ein Lautsprechersymbol, das nur den aktuellen Tonstatus anzeigt, wird als Status dargestellt und nicht als Button ausgegeben.
- Auf Touchgeräten beträgt die Mindesthöhe wichtiger Primäraktionen 44 px. Kleine Navigationsaktionen können kompakter sein, solange sie bedienbar bleiben.

## Farben, Buttons und Glow

| Element | Foundry-Referenz |
|---|---|
| Grundfläche | `#05060a`, mit dunklem radialem Verlauf im Seitenhintergrund |
| Haupttext | `#f5f7ff` |
| Gedämpfter Text | `#9aa0b8` |
| Kartenfläche | `rgba(16, 18, 26, .88–.9)` |
| Erhöhte Fläche | `#141726` |
| Kartenrand | `#252b3e` bis `#272d3b` |
| Buttonfläche | Graphit `#171b24`, bei Hover `#232b38` |
| Buttonrand | `#394455` |
| Blauakzent | `#79adff` |

**Primärbutton:** dunkler, leicht blau getönter Verlauf (`#28384d` nach `#1a2534`), Kontur `#6ea8ff`, 10 px Rundung, helle kräftige Schrift und ein dezenter Innen- und Außenschatten. Bei Hover wird die Kontur heller (`#a4caff`) und ein zurückhaltender blauer Glow sichtbar.

**Sekundärbutton:** dunkler Graphitverlauf (`#202632` nach `#171b24`), feiner Rand, 9 px Rundung und leichter Schatten. Hover hellt Fläche und Rand leicht auf.

**Tastaturfokus:** gut sichtbarer blauer Außenring, normalerweise 2 px mit 3 px Abstand. Fokus bleibt blau, auch bei kritischen Aktionen.

**Deaktiviert:** bleibt erkennbar, wird aber in Fläche und Text deutlich zurückgenommen und verliert den aktiven Glow.

**Kritische Aktionen:** dunkle neutrale Fläche; gedämpft rote Kontur und Schrift (`#79515a`, `#d98b96`), beim Hover heller (`#98616b`, `#e5a0a8`). Kein roter Flächenblock. „Nein“ und „Abbrechen“ bleiben neutral.

**Gewinnerzustand:** Spielerbadge erhält einen neutralen graublauen Ring und Glow (`#8792a4`), unabhängig von den Farben der Spielsteine. Marker behalten ihre spieltypischen Farben und Formen.

## Vorschau auf ein noch nicht gestartetes oder gespeichertes Spiel

Der gesperrte Spielbereich bleibt sichtbar und erkennbar, aber signalisiert klar, dass noch keine Züge möglich sind.

- Brett-Hülle: `opacity: .43`, `filter: saturate(.55)`, keine Pointer-Interaktion.
- Der Hinweis sitzt relativ zur Brett-Hülle horizontal und vertikal mittig, nicht relativ zum Viewport.
- Vorschautext ist eine kompakte einzelne Zeile, typischerweise „Vorschau – Spiel noch nicht gestartet“ oder „Vorschau: gespeichertes Spiel“.
- Referenzform: dunkle pillenförmige Fläche, 1 px feiner Rand, 9 px 14 px Innenabstand, helle Schrift, dezenter Schatten.
- Die Kapsel bleibt innerhalb des Brettes lesbar und darf auf kleinen Displays nicht abgeschnitten werden.
- Beim Spielstart wird Abdunklung, Sättigungsfilter und Interaktionssperre aufgehoben.

Der Brett-Vorschauhinweis ist kein Info-Badge. Auch „Spiel gespeichert“ ist separat: `Shared/savedGameNotice.js` erzeugt einen zeitgesteuerten, viewportzentrierten Hinweis; seine Oberfläche kommt aus `Shared/savedGameNotice.css`. Der Hinweis bestätigt das Speichern und ist nicht die Vorschau des gespeicherten Spielstands.

## Adaptive Stärkeleiste

### Gestaltungsabsicht

- Die Leiste ist Teil der Info-Karte und wird nur angezeigt, wenn der adaptive Bot aktiv beziehungsweise relevant ist.
- Beschriftung, Bahn und Prozentwert stehen in einer gemeinsamen Zeile. Die Beschriftung ist gedämpft, der Prozentwert hell, rechtsbündig und mit tabellarischen Ziffern dargestellt.
- Die Bahn ist Graphit (`#171b24`) mit feinem Rand (`#394455`) und leichtem inneren Schatten.
- Die Füllung verläuft von Mittelblau `#6899e5` zu Hellblau `#79adff`; ein feiner blauer Glow bleibt zurückhaltend.
- Die Leiste wächst beim Aktivieren vom leeren Stand bis zum gespeicherten Stärkewert. Die gemeinsame Foundry-Regel verwendet eine 1-Sekunden-Transition mit sanfter Beschleunigung.
- Der angezeigte Wert und die adaptive Botberechnung bleiben unverändert; dies ist eine visuelle Anzeige.
- Bei `prefers-reduced-motion: reduce` wird die Füllanimation ausgeschaltet.

### Gemeinsame Maße

- Zeile: `width: min(100%, 360px)`, Abstand `8px`, Schrift `.76rem`.
- Bahn: `9px` hoch inklusive Rand, maximale Breite `190px`, Mindestbreite `90px`; bei schmalen Badges darf sie flexibel schrumpfen.
- Prozentwert: feste Mindestbreite `38px`, `.78rem`, rechtsbündig und tabellarische Ziffern.
- Farben, Rand, Schatten, Verlauf und Transition werden ausschließlich in `Shared/foundry-design.css` definiert.
- Der gemeinsame Helfer `Shared/adaptiveStrength.js` setzt den Füllstand und startet die Einblendanimation. Die Spiele liefern weiterhin ihren berechneten Prozentwert und entscheiden anhand ihres Startzustands, wann animiert wird.

Alle Spiele mit adaptiver Botstärke verwenden die gemeinsame Zeilenklasse `.adaptive-strength-row`, die Bahnklasse `.foundry-adaptive-track` und den gemeinsamen Animationshelfer. Spielstyles enthalten keine eigenen Maße oder Farben für diesen Bereich. Sudoku besitzt keine adaptive Botleiste.

## Responsive Anordnung

- Desktop zeigt Setup, Partieinformationen und Brett gleichzeitig, sofern das jeweilige Spiel diesen Aufbau verwendet.
- Mobile Portrait ordnet Setup beziehungsweise Info und Brett platzsparend untereinander an.
- Mobile Landscape kann Brett links und Info/Aktionen rechts darstellen.
- Die gemeinsame mobile Split-Struktur liegt in `Shared/foundry-design.css` und `Shared/mobileLayout.js`; Brettgeometrie, Kartengrößen innerhalb verfügbarer Flächen und spieltypische Werkzeuge bleiben lokal.
- Reihenfolge und Maße dürfen je Spiel variieren. Keine Option, Spielerinformation oder Hauptaktion darf durch den Wechsel zwischen Portrait und Landscape verschwinden oder überlagert werden.
- Prüfumfang für Layoutänderungen: Desktop, Mobile Portrait und Mobile Landscape; bei Brett- oder Steinänderungen zusätzlich relevante Browser- und Geräteprüfung nach den Projektregeln.

## Spielbezogene Ausnahmen

Foundry vereinheitlicht die visuelle Sprache, nicht den Inhalt eines Spiels. Beispiele für zulässige lokale Unterschiede:

- Sudoku hat ein Schwierigkeitsfeld, Zahlenfeld und spezialisierte Werkzeuge, aber keine Match-/Spieler-Infokarte und keine adaptive Botleiste.
- Quarto behält die Steinauswahl als eigene Spielaktion und passt die mobile Brettanordnung daran an.
- Othello, 4 Gewinnt und andere Spiele behalten ihre spieltypischen Steinfarben und Zählweisen.
- Spielbrett, Figuren, Zughilfen, Auswahlringe und spieltypische Animationen folgen ihren eigenen Geometrie- und Interaktionsregeln, solange sie die Foundry-Oberflächen nicht optisch brechen.

## Pflege der Referenz

Gemeinsame visuelle Regeln werden vorrangig in `DEV/Shared/foundry-design.css` gepflegt. Spiel-CSS darf konkrete Geometrie und echte spielbezogene Ausnahmen enthalten. Vor einer neuen Ausnahme ist zu prüfen, ob sie eine bereits gemeinsame Regel überschreibt.

Abalone bleibt die bestätigte visuelle Basis. Bei Anpassungen an anderen Spielen wird die bestehende Regel übertragen, ohne Abalone erneut zur offenen Abnahme zu machen. Designänderungen werden gegen Desktop, Mobile Portrait und Mobile Landscape abgeglichen. Der Rolloutstatus wird nicht in diesem visuellen Manifest fortgeschrieben; er gehört in eine aktuelle Projektübersicht, damit veraltete Migrationspläne nicht als geltende Gestaltung gelesen werden.
