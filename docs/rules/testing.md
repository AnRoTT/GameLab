# Testing

Für Spieländerungen mindestens Start, legalen Zug, Botzug, Sieg, Remis,
Reset/New Game, Abbruch und Rückkehr prüfen. Bei Matchmodi zusätzlich
Rundenwechsel und Startspielerregeln. Bei Async-Änderungen Reset während eines
Timers testen; bei Input-Änderungen Maus/Pointer/Keyboard und relevante mobile
Browser prüfen.

Vorhandene spielbezogene Tests ausführen. Regeltests müssen den tatsächlichen
Spiel-Core verwenden; nachgebildete Cores prüfen nur den umgebenden Ablauf.
Automatisierte Tests ergänzen reproduzierbare manuelle Prüfungen mit Zustand,
Viewport, Eingabeweg und Ergebnis. Build oder Start allein reicht nicht.

## Gemeinsame automatisierte Prüfungen

Entwicklungsprüfungen liegen außerhalb des Spiele-Repositories unter
`../Tests/`, sofern dieser separat verwaltete Ordner vorhanden ist. Fehlt er,
stehen diese Prüfungen nicht automatisch zur Verfügung; den Umstand mitteilen.
Laufzeitdateien bleiben in den Spielordnern beziehungsweise in
`Shared/`. Die folgenden Befehle werden mit Node.js aus `Dev/` ausgeführt:

```powershell
node ../Tests/Shared/game-rules-regression.cjs
node ../Tests/Shared/saved-state-validation-regression.cjs
node ../Tests/Shared/save-failure-regression.cjs
node ../Tests/Shared/save-on-exit-regression.cjs
node ../Tests/Shared/resume-game-dialog-regression.cjs
node ../Tests/Shared/adaptive-state-regression.cjs
node ../Tests/Shared/lab-profile-isolation-regression.cjs
node ../Tests/Shared/player-profile-regression.cjs
node ../Tests/Shared/fullscreen-regression.cjs
```

- **Regeln:** `game-rules-regression.cjs` prüft ausgewählte kritische
  Spielsituationen aller sieben Spiele gegen die jeweiligen Spielkerne bzw.
  den Sudoku-Solver und ausgewählte echte Sudoku-Ablauffunktionen. Der
  Dame-Regeltest wird dabei mit ausgeführt. Bei Änderungen an Regeln, Kernen
  oder deren Schnittstellen ausführen und die betroffenen Fälle erweitern.
- **Spielstände:** `saved-state-validation-regression.cjs` prüft beispielhaft
  gültige und beschädigte Daten aller sieben Spiele. Bei Änderungen an
  Spielstandformat oder Wiederherstellungsprüfung ausführen.
- **Speicherfehler:** `save-failure-regression.cjs` simuliert erfolgreiche
  und fehlgeschlagene Speicherung beim Zurückgehen für Tic-Tac-Toe, 4 Gewinnt,
  Mühle, Othello, Quarto und Sudoku. Bei Änderungen an diesen Speicher- oder
  Rückkehrabläufen ausführen. Das Dame-Speichermodul wird zusätzlich im
  Spielstandprüfungstest auf Erfolg und Fehler geprüft.
- **Verlassen:** `save-on-exit-regression.cjs` prüft die Speicherentscheidung
  beim Verlassen für alle sieben Spiele, insbesondere bei ausstehender
  Wiederherstellung. Der Test simuliert den Zustand und ersetzt kein Neuladen
  mit offenem Dialog im Browser.
- **Wiederherstellungsdialog:** `resume-game-dialog-regression.cjs` prüft den
  gemeinsamen Dialogaufbau und seine Einbindung in allen sieben Spielen. Die
  Bedienung und den Fokus zusätzlich im Browser prüfen.
- **Adaptive Bots:** `adaptive-state-regression.cjs` prüft Remisserien über
  Neuladen sowie Zurücksetzen und gespeicherte Anpassungen bei allen sechs
  adaptiven Bots. Zusätzlich vergleicht er bei Quarto die Profilbewertung einer
  fortgesetzten mit einer ununterbrochenen Runde. Die Prüfung simuliert den
  Speicher und ersetzt keine vollständige Partie im Browser.
- **Botlabor:** `lab-profile-isolation-regression.cjs` führt jeweils eine
  adaptive Paarung und einen Fehlerfall für Mühle, Quarto, Tic-Tac-Toe und
  Vier gewinnt aus. Es prüft persönliche Profile und gespeicherte Botstärken
  sowie die Worker-Ausführung. Die Prüfung verwendet simulierten Browser- und
  Worker-Speicher und ersetzt keinen vollständigen Browser-Test.
  Adaptive Vergleichsläufe werten Ergebnisse aus, erfassen aber keine
  menschlichen Spielgewohnheiten und verändern keine persönlichen Profile.
- **Spielerprofile:** `player-profile-regression.cjs` prüft die Übernahme
  älterer Profile, Eröffnungen über mehrere Tic-Tac-Toe-Partien, die
  Bezugsgröße bei Dame-Mehrfachschlägen und die Beobachtungsgrenzen der
  Quarto-Rundenbewertung. Der Quarto-Wert wird mit simulierten Profilzählern
  geprüft; vollständige Partien im Browser bleiben eine separate Prüfung.
- **Vollbild:** `fullscreen-regression.cjs` simuliert beide Schalter,
  Ansichtswechsel, einen externen Vollbildausstieg und mobile Sichtbarkeit.
  Anzeige und Browserverhalten auf mobilen Geräten zusätzlich praktisch prüfen.

Für Änderungen an Dame zusätzlich ausführen:

```powershell
node ../Tests/DeutscheDame/state-regression.cjs
node ../Tests/DeutscheDame/adaptive-regression.cjs
node ../Tests/DeutscheDame/habit-regression.cjs
```

Für Änderungen an der adaptiven Profilnutzung in Othello zusätzlich ausführen:

```powershell
node ../Tests/Othello/adaptive-profile-regression.cjs
```

Die Prüfungen für Dame und Othello berücksichtigen auch die Profilnutzung und
die Isolation des Botlabors. Der separate Testordner liegt außerhalb des
Git-Repositories `Dev/` und wird daher nicht mit diesem veröffentlicht.

Die Tests decken festgelegte Beispiele ab, keine vollständigen Partien oder
sämtliche Regelvarianten. Spielstand- und UI-Abläufe werden teilweise simuliert;
sie ersetzen keine Browserprüfung von Darstellung, Fokus, Bot-Timern,
Speichern und tatsächlicher Wiederherstellung. Vorhandene ältere Spielstände
sind nur insoweit abgedeckt, wie entsprechende Beispiele im Test enthalten
sind. Für Änderungen mit UI-Auswirkung die betroffenen Abläufe zusätzlich
praktisch prüfen.
