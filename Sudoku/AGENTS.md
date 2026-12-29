# Sudoku – Zusatzregeln

## Zuständigkeit und Spielzustand

- Generator, Solver, Schwierigkeitsauswahl, Speicher und UI haben eigene
  Zuständigkeiten. Änderungen an Rätseln mit gültigen, ungültigen und eigenen
  Eingaben prüfen.
- Vorgaben, Notizen, Rückgängig/Wiederholen und Spielstand müssen beim
  Neuladen und bei Zustandswechseln konsistent bleiben.
- Fotoimport, manuelle Korrektur und asynchrone OCR-Abläufe sind spielbezogen.
  Bibliothek, Worker, Core und Sprachdaten als zusammengehörige Versionen
  behandeln; technische Angaben stehen in `../Shared/ocr/README.md`.
- Sudoku besitzt keinen Gegner- oder Matchzwang. Allgemeine Botvorgaben gelten
  nur, soweit tatsächlich eine entsprechende Funktion eingeführt wird.

## Prüfung bei Änderungen

- Generator und Solver, bestehende und eigene Rätsel sowie relevante
  Import-, Speicher- und Eingabezustände zusammen betrachten.

## Sprachen

- Deutsch und Englisch verwenden die gemeinsamen Sprachfunktionen und die spielbezogenen Dateien unter `locales/`. Beim Sprachwechsel bleiben laufende und gespeicherte Spielzustände erhalten. Die Anleitung wird passend zur ausgewählten Sprache geöffnet.
