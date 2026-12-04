# Quarto – Zusatzregeln

## Zuständigkeit und Spielzustand

Quarto modelliert Auswahl und Platzierung als getrennte Aktionen. Änderungen
müssen `selectedPiece`, `chooser`, verbleibende Steine, legale Aktionen,
Gewinnlinie und Remis gemeinsam prüfen. Der Bot bietet getrennte
Entscheidungen für Steinwahl und Feldwahl; der Bot-Timer ist bei Start,
Abschluss und Reset zu invalidieren.

Für die Suche gelten Auswahl und Platzierung als Teilaktionen eines
vollständigen Spielerzuges. Die Tiefe wird nur beim tatsächlichen Wechsel des
handelnden Spielers reduziert.

## Prüfung bei Änderungen

- Auswahl und Platzierung einschließlich verbleibender Steine, Spielende,
  Wiederaufnahme und ungültiger Bot-Timer gemeinsam betrachten.
