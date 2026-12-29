# 4Gewinnt – Zusatzregeln

## Zuständigkeit und Spielzustand

Der Core liefert legale Spalten, simulierte Züge, Gewinnerkoordinaten und
Bewertung. `game.js` verwaltet Fallanimation, Ghost-Chip, Match-/Rundenreset
und Bot-Token. Änderungen müssen Boardzustand, freie Zeile, Animation und
Token-Abbruch gemeinsam prüfen.

## Prüfung bei Änderungen

- Deutsch und Englisch verwenden `../Shared/i18n.js` und die gemeinsame
  Sprachwahl im Zahnradmenü. Die spielbezogenen Texte liegen unter `locales/`.
  `Anleitung.html` und `Anleitung-en.html` sind inhaltlich synchron zu halten.
- Ein Sprachwechsel aktualisiert die Beschriftungen, ohne Bot-Timer, Fallanimation,
  Spielzustand oder Spielstand zu verändern. Aktionsbuttons kennzeichnen den
  Abbruchzustand über `data-match-abort`, unabhängig von der Beschriftung.
- Sprachtests liegen unter `../../Tests/Shared/connect-four-i18n-regression.cjs`.
- Fallanimation und Vorschau mit Spaltenauswahl, Reset während des Botzugs
  und der tatsächlichen freien Zeile abstimmen.
