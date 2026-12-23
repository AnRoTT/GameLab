# Offene To-dos

## Spielübergreifende Bot-Denkanzeige

- [ ] Die Statusanzeige während der Botberechnung in 4 Gewinnt, Tic-Tac-Toe, Othello, Quarto, Mühle und Deutsche Dame prüfen und vereinheitlichen.
  - Abalone dient bereits als Referenz: "Anfänger-Bot denkt", "Hobbyspieler-Bot denkt", "Vereinsspieler-Bot denkt", "Meister-Bot denkt" und "Der adaptive Bot denkt".
  - Eine gemeinsame Formulierung für manuelle und adaptive Bots festlegen; dabei entscheiden, ob die jeweilige Botstufe angezeigt werden soll.
  - Anzeige und Übergang zur Zugvorschau auf Desktop und Mobilgeräten prüfen.

## Adaptive Bots - spielübergreifende Prüfung

- [x] In allen sieben adaptiven Spielen geprüft: "Anpassungsgeschwindigkeit" beeinflusst ausschließlich die Änderung der adaptiven Spielstärke (Langsam 0,5; Normal 1,0; Schnell 1,5), nicht Denkzeit, Suchtiefe, Suchbreite oder Spielregeln.
  - Prüfung umfasst 4 Gewinnt, Tic-Tac-Toe, Othello, Quarto, Mühle, Deutsche Dame und Abalone.
  - Mühle und Quarto skalierten zuvor die Bot-Denkzeit mit der Anpassungsgeschwindigkeit. Diese Kopplung wurde entfernt; die Denkzeit leitet sich jetzt nur aus der adaptiven Spielstärke ab.
  - Für Mühle und Quarto prüft `Tests/Shared/adaptive-state-regression.cjs`, dass alle drei Geschwindigkeiten bei gleicher Skillstärke dieselbe Denkzeit ergeben und weiterhin unterschiedliche Skilländerungen bewirken.
  - Die spielbezogenen Tests für adaptive Zustandsänderungen, Profilbewertung, Persistenz und Remisverhalten bleiben ergänzend erforderlich.

## Sudoku / OCR

- [ ] Tesseract.js auf Version 7 aktualisieren und dabei `tesseract.js`, Worker, Core-WASM-Dateien und Sprachmodelle gemeinsam erneuern.
  - Anschließend lokale Fallback-Nutzung sowie Desktop- und Mobil-Erkennung mit den vorhandenen Sudoku-Testfotos prüfen.
  - Nur übernehmen, wenn die neue Version stabil läuft und die Erkennung mindestens gleich zuverlässig ist.

## Spieluebergreifende Desktop-Layouts

- [ ] Pruefen und planen, ob die Desktop-Layouts der bestehenden Spiele analog zum modernen Abalone-Layout ueberarbeitet werden koennen.
  - Fuer jedes Spiel separat pruefen, ob die Anordnung von Einstellungen, Brett, Status und Aktionen zur jeweiligen Spiellogik passt.
  - Spieltypische Bretter, Farben und Steine erhalten; gemeinsame Gestaltungselemente nur dort uebernehmen, wo sie passen.
  - Sicherstellen, dass vorhandene Funktionen und Bedienung erhalten bleiben und die Desktop-Aenderungen keine Mobile-Ansichten beeintraechtigen.
  - Erst nach der Machbarkeitspruefung entscheiden, welche Spiele angepasst werden.
