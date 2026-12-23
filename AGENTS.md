# Dev – Arbeitsregeln für Codex

Geltungsbereich: ausschließlich dieser Ordner und seine Unterordner.

Vor jeder Aufgabe `docs/index.md` lesen. Danach abhängig vom Auftrag die dort
verlinkten Workflows, Regeln und, sofern lokal vorhanden, Knowledge-Einträge lesen. Vor Änderungen
vorhandenes Knowledge prüfen und bestehendes Verhalten bewusst erhalten.

## Zentrale Lessons-Learned-Datenbank

Bei passenden Entwicklungsaufgaben die zentrale Lessons-Learned-Datenbank
gemäß [`docs/workflows/lessons-learned.md`](docs/workflows/lessons-learned.md)
nur lesend und gezielt verwenden. Der dort beschriebene Ablauf gilt für alle
Spiele unter `DEV/`. Er gewährt keinen zusätzlichen Datei-, Laufwerks- oder
Schreibzugriff. Zentrale Einträge und Indizes werden ausschließlich im
zentralen Lessons-Learned-Arbeitsbereich bearbeitet.

Für neue Spiele zusätzlich `docs/reference/new-game-standard.md` lesen. Bei
Arbeiten am Bot-Labor oder seiner Anbindung auch `../Labor/AGENTS.md` lesen,
sofern das separat verwaltete Labor vorhanden ist.

Nach jeder Änderung prüfen, welche Anleitungen, Regeln und Spiel-Agent-Dateien
betroffen sind. Bestätigte übergreifende Erkenntnisse in bestehendes Knowledge
aufnehmen; offene Vermutungen als Proposal kennzeichnen. Verweise und Index
aktuell halten, statt dieselbe Regel an mehreren Stellen zu pflegen.

Änderungen angemessen testen. Bugfixes erst nach Reproduktion, Root-Cause-
Prüfung, Regressionstest und kritischem Review als erfolgreich bewerten.
Erkenntnisse nur nach erfolgreicher Verifikation als Knowledge übernehmen;
Vermutungen als `PROPOSAL` kennzeichnen. Nach verifizierten Änderungen die
relevante Dokumentation aktualisieren. Produktiver Spielcode bleibt bei einer
reinen Knowledge-/Strukturaufgabe unverändert.

Zentrale Dateien wie `theme.css`, Dateien in `Shared/` sowie zentrale
Referenz- und Regeldokumente dürfen nur nach vorheriger Rücksprache und
ausdrücklicher Zustimmung des Nutzers geändert werden. Ohne diese Zustimmung
sind Änderungen auf die betroffenen Spieldateien zu beschränken.

## Verbindlicher Bot-Difficulty-Vertrag

Bei jedem manuellen oder adaptiven Bot bleiben legale Züge, taktische Regeln,
Gewinn-/Blockprüfungen, Positionsbewertungen und spielbezogene Profilmerkmale
im jeweiligen Spiel-Core. Der Spiel-Core stellt bewertete Root-Kandidaten bereit.

Die gemeinsame Difficulty in `Shared/difficultyCore.js` steuert zentral die
Stärkekurve, dezimale Suchtiefe, weiche Minimax-Übergänge, score-normalisierte
Kandidatenauswahl, Zufalls-/Fehleranteile und den deterministischen
Referenzpfad. Neue Spiele dürfen keine festen Minimax-Tiefen pro Level,
diskreten Kandidatenpools oder konkurrierenden allgemeinen Difficulty-Kurven
einführen. Vor der Kalibrierung sind Syntaxprüfung, taktische Regressionen und
reproduzierbare Referenzläufe erforderlich.

### Minimax-Tiefe bei vollständigen Zügen und Folgeaktionen

Die Minimax-Tiefe zählt vollständige Züge von Spieler 1 beziehungsweise dem
Menschen und dem Bot. Interne Folgeaktionen desselben Spielers verbrauchen
keine zusätzliche Tiefe. Dazu gehören beispielsweise bei Mühle das Schließen
einer Mühle und das anschließende Entfernen eines gegnerischen Steins sowie
bei Dame verpflichtende Mehrfachsprünge. Erst der Wechsel zum anderen Spieler
reduziert die Tiefe.

Gewinn-, Block- und Drohungsprüfungen müssen die vollständige Folgeaktion
berücksichtigen. Falls ein Spiel komplexe Folgeaktionen nicht direkt in der
Hauptsuche abbilden kann, ist eine separate interne Folgesuche innerhalb
derselben Minimax-Tiefe zulässig. Eine reine Teilaktion darf niemals wie ein
neuer gegnerischer Zug oder ein zusätzlicher vollständiger Zug gezählt werden.

## CodeGuard: Renderregeln für Spielfelder und Spielsteine

Bei Darstellungsfehlern an Spielsteinen ist zuerst der vollständige Renderpfad
zu vergleichen: DOM-Struktur, CSS-Kaskade, Grid-/Flex-Zelle, sichtbares
Kind-Element, Positionierung, Seitenverhältnis und Clipping. Ein Screenshot
allein ist kein Root-Cause-Nachweis.

- Interaktive Trefferfläche und sichtbarer Stein sind getrennte Elemente.
- Komplexe Spielfelder verwenden stabile quadratische Zellen; der sichtbare
  Stein wird darin zentriert und skaliert.
- Positionierungsraster und sichtbare Objektgröße sind getrennt. Breitere
  Rasterspuren dürfen Punkte oder Steine nicht vergrößern.
- Symbole auf Spielsteinen an deren Größe ausrichten und in Hoch- und
  Querformat prüfen; die Viewportbreite allein ist dafür kein Maßstab.
- Runde Elemente verwenden `width` plus `height: auto` und
  `aspect-ratio: 1 / 1`; keine voneinander abhängigen Prozentbreiten und
  Prozenthöhen in flexiblen oder ungleich großen Rasterspuren.
- Highlight-, Auswahl- und Gewinnschatten liegen auf dem sichtbaren runden
  Element, niemals auf einer rechteckigen Trefferfläche.
- Für runde mobile Chromium-Elemente keinen `inset`-Schatten als Außenring
  verwenden. Den Ring über `border` oder ein separates rundes Pseudo-Element
  zeichnen.
- Die finale CSS-Kaskade muss nach späten Override-Regeln geprüft werden.
  Eine frühere Grid-Regel gilt nicht als aktiv, wenn eine spätere Größen- oder
  Schattenregel sie überschreibt.
- Brett- und Zellgrößen werden nach stabiler Layoutmessung über
  `Shared/boardLayout.js` spielbezogen in Pixelwerte überführt. Gemeinsame
  Dateien werden dafür nicht ungefragt geändert.

### Verbindlicher FTA-Ablauf bei Darstellungsfehlern

1. Fehlerbild exakt benennen: Stein, Punkt, Highlight, Zelle, Brettkante oder
   Clipping.
2. Mindestens drei konkurrierende Ursachen formulieren und jede anhand von
   DOM/CSS/Geometrie widerlegen oder bestätigen.
3. Othello, Quarto und 4 Gewinnt als Renderreferenzen vergleichen.
4. CSS-Kaskade und berechnete Geometrie prüfen, besonders späte Regeln,
   `aspect-ratio`, `height: auto`, `overflow`, `transform` und Schatten.
5. Kleinstmöglichen lokalen Fix umsetzen und Desktop, Portrait,
   Landscape sowie Edge Android regressionsprüfen.
6. Erst nach nachvollziehbarer Verifikation als `FIX SUCCESSFUL` und als
   Knowledge übernehmen; Vermutungen bleiben `PROPOSAL`.

## Desktop-/Mobile-Zustandsfluss

Bei Änderungen an `game.js` müssen Desktop- und Mobile-Zustand getrennt
behandelt werden. `screenController.showGame()` und
`screenController.showSetup()` dürfen nicht bedingungslos ausgeführt werden;
die Aufrufe müssen vom erkannten mobilen Zustand abhängen. Vor der Abnahme sind
Start, Spielabbruch und Neustart jeweils in Desktop und Mobile zu prüfen. Eine
Referenz auf ein bestimmtes Spiel ersetzt diese Zustandsprüfung nicht.

## Eingabe, Spielstände und Regeltests

- Entwicklungsprüfungen liegen getrennt vom Spiele-Repository unter
  `../Tests/`; keine Testdateien in Spielordnern oder `Shared/` anlegen.
  Spielcode und gemeinsam genutzte Laufzeitmodule bleiben in `Dev/`.
- Maus, Touch und Tastatur sowie den direkten Wechsel zwischen Maus und
  Tastatur prüfen. Beim Neuzeichnen des Bretts und nach Botzügen muss der
  Spielfokus erhalten bleiben; Tastaturmarkierungen erscheinen nur bei
  Tastaturbedienung. Dialoge und andere Bedienelemente behalten ihren Fokus.
- Automatische Folgeaktionen und Auswahlmöglichkeiten für alle Eingabearten
  gleich behandeln und mit einer sowie mehreren Möglichkeiten prüfen.
- Speichern und Wiederherstellen einschließlich Folgeaktionen und Matchwechsel
  prüfen. Beschädigte Spielstände abfangen; eine Speichermeldung setzt einen
  erfolgreichen Schreibvorgang voraus. Auch Speicherfehler prüfen.
- Regelprüfungen gegen den tatsächlichen Spiel-Core ausführen. Nachgebildete
  Cores in UI-Tests belegen den Ablauf, aber nicht die echten Spielregeln.
- Testaufrufe, Einsatzbereiche und Grenzen stehen in `docs/rules/testing.md`.
- Dame-Beispiele und ihre Verifikation können lokal in
  `docs/knowledge/lessons/LESSON-DEUTSCHEDAME-001.md` nachgelesen werden.

## Navigation

- Einstieg und Aufgabenrouting: `docs/index.md`
- Gemeinsame Architektur: `docs/architecture/game-structure.md`
- Bot-Regeln: `docs/rules/bot-difficulty.md`, `docs/rules/adaptive-strength.md`
- Mobile-Referenz: `docs/reference/mobile-game-standard.md`
- GitHub- und Veröffentlichungsregeln: `docs/workflows/github.md`,
  `docs/rules/git-scope.md`
- Spielbezogene Zusatzregeln: `TicTacToe/AGENTS.md`, `4Gewinnt/AGENTS.md`,
  `Othello/AGENTS.md`, `Quarto/AGENTS.md`, `Muehle/AGENTS.md`,
  `DeutscheDame/AGENTS.md`, `Sudoku/AGENTS.md`
