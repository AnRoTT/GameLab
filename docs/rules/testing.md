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
node ../Tests/Shared/shared-safety-regression.cjs
node ../Tests/Shared/storage-core-regression.cjs
node ../Tests/Shared/storage-edge-regression.cjs
node ../Tests/Shared/player-reset-regression.cjs
node ../Tests/Shared/muehle-profile-reset-regression.cjs
node ../Tests/Shared/muehle-removal-resume-regression.cjs
node ../Tests/Shared/quarto-resume-regression.cjs
node ../Tests/Shared/sudoku-resume-regression.cjs
node ../Tests/Abalone/storage-regression.cjs
node ../Tests/Abalone/timer-regression.cjs
node ../Tests/Abalone/profile-reset-regression.cjs
node ../Tests/Othello/accessibility-state-regression.cjs
node ../Tests/Othello/pass-resume-regression.cjs
node ../Tests/Shared/tictactoe-match-resume-regression.cjs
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
- **Fortsetzen-Einbindung:** `resume-game-dialog-regression.cjs` prüft statisch die vorhandene Fortsetzen-Aktion und Speicheranbindung in acht Spielen. Er prüft keine Zustandswechsel und ersetzt keine Browserprüfung.
- **Abalone-Speicher:** `Abalone/storage-regression.cjs` prüft Lesen, Schreiben, Fehler, beschädigte Daten, die Spielvalidierung anhand eines Beispiels und die Entfernung alter Sicherungsreste. Vorschau und Fortsetzen im Browser bleiben separat zu prüfen.
- **Abalone-Bot-Timer:** `timer-regression.cjs` simuliert veraltete Callbacks in drei Phasen nach Abbruch sowie einen regulären Botzug; die vollständige Browserinteraktion bleibt separat zu prüfen.
- **Abalone-Profilreset:** `profile-reset-regression.cjs` prüft Profil und adaptive Werte einschließlich Neuladen und den Erhalt eines unabhängigen Spielstands.
- **Adaptive Bots:** `adaptive-state-regression.cjs` prüft Remisserien über
  Neuladen sowie Zurücksetzen und gespeicherte Anpassungen bei allen sechs
  adaptiven Bots. Zusätzlich vergleicht er bei Quarto die Profilbewertung einer
  fortgesetzten mit einer ununterbrochenen Runde. Für Mühle und Quarto prüft er
  außerdem, dass Langsam/Normal/Schnell bei gleicher Skillstärke die Denkzeit
  nicht verändert, aber weiterhin die Skilländerung skaliert. Die Prüfung
  simuliert den Speicher und ersetzt keine vollständige Partie im Browser.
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

## Abalone-Regel- und Botprüfungen

Die Abalone-Skripte für Regeln, Bot und Strategie werden derzeit aus dem Projektwurzelordner `F:/Minispiele` aufgerufen, beispielsweise `node Tests/Abalone/rules-regression.cjs`. Sie verwenden relative Pfade ab dem aktuellen Arbeitsverzeichnis. Die bestehenden gemeinsamen Regel- und Speicherprüfungen erfassen weiterhin sieben Spiele; Abalone wird mit seinen eigenen Tests geprüft.

Der Othello-Test `accessibility-state-regression.cjs` prüft die Kennzeichnung des Bretts bei Vorschau, aktiver Partie und Spielende.

Fortgeschrittene Spielstände: Der Dame-Zustandstest prüft zusätzlich eine echte Mehrfachschlagstellung nach Wiederaufnahme und einen Matchwechsel. `quarto-resume-regression.cjs` prüft die Wiederherstellung eines ausgewählten, noch nicht gesetzten Steins; `sudoku-resume-regression.cjs` prüft Speicherung und Wiederaufnahmefähigkeit von Eingaben und Notizen. Die Quarto- und Sudoku-Tests simulieren Teile der Umgebung; zusätzlich im Browser prüfen.

Die Speicherbasis wird mit `storage-core-regression.cjs` auf Fehler, Altdaten und Ladereihenfolge geprüft. `player-reset-regression.cjs` prüft die Anbindung aller sieben Botspiele; `muehle-profile-reset-regression.cjs` prüft das Zurücksetzen des echten Mühle-Profilobjekts.

`muehle-removal-resume-regression.cjs` speichert eine mit dem echten Regelkern erzeugte Mühle vor der Steinentnahme und prüft nach dem Laden die legale Entnahme und den Spielerwechsel. Die UI-Wiederaufnahme wird dabei nicht simuliert.

Die Othello-Passprüfung stellt eine gespeicherte Passphase mit Matchstand wieder her und prüft einen ungültig gewordenen Callback. Die Tic-Tac-Toe-Prüfung simuliert die Wiederaufnahme einer wartenden Matchrunde. Beide verwenden eine simulierte Oberfläche.

`storage-edge-regression.cjs` prüft die sieben Adapter auf erfolgreiche Speicherung, Schreib- und Lesefehler, fehlerhaftes JSON und den Erhalt des vorherigen Stands; bei Dame wird zusätzlich der ältere Speicherschlüssel geprüft.

`shared-safety-regression.cjs` prüft Löschfehler, das Unterbinden nachträglichen Speicherns, gleichzeitige Hinweise, die Dialogbestätigung und die Navigation bei geöffneten Einstellungen.
