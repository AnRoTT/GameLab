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

- Deutsch und Englisch verwenden `../Shared/i18n.js` und die gemeinsame
  Sprachwahl. Spieltexte liegen unter `locales/`; beide Anleitungen sind
  bei Regel- und Bedienungsänderungen synchron zu halten.
- Sprachwechsel erhält Auswahl, Brett, Gewinnlinie und Bot-Timer. Abbruchbuttons
  verwenden `data-match-abort`. Sprachtest: `../../Tests/Shared/quarto-i18n-regression.cjs`.
- Auswahl und Platzierung einschließlich verbleibender Steine, Spielende,
  Wiederaufnahme und ungültiger Bot-Timer gemeinsam betrachten.
