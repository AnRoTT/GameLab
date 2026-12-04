# 4Gewinnt – Zusatzregeln

## Zuständigkeit und Spielzustand

Der Core liefert legale Spalten, simulierte Züge, Gewinnerkoordinaten und
Bewertung. `game.js` verwaltet Fallanimation, Ghost-Chip, Match-/Rundenreset
und Bot-Token. Änderungen müssen Boardzustand, freie Zeile, Animation und
Token-Abbruch gemeinsam prüfen.

## Prüfung bei Änderungen

- Fallanimation und Vorschau mit Spaltenauswahl, Reset während des Botzugs
  und der tatsächlichen freien Zeile abstimmen.
