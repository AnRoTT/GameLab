# TicTacToe – Zusatzregeln

## Zuständigkeit und Spielzustand

Gewinnprüfung und taktische Züge liegen im `aiCore.js`; `game.js` steuert
Runden, Countdown und Anzeige. Bei Änderungen an Rundenzählung oder Reset
immer Bot-Timer, Countdown, Gewinnerzeile und neue Runde zusammen prüfen.

## Prüfung bei Änderungen

- Deutsch und Englisch verwenden `../Shared/i18n.js` und die gemeinsame
  Sprachwahl im Zahnradmenü. Spielbezogene Texte liegen unter `locales/`.
  Die beiden Anleitungen `Anleitung.html` und `Anleitung-en.html` sind bei
  Änderungen an Regeln und Bedienung zusammen zu aktualisieren.
- Statusmeldungen werden mit Sprachschlüssel und Platzhaltern gespeichert.
  Ältere Spielstände ohne diesen Eintrag werden aus Spiel- und Rundenstand
  rekonstruiert. Ein Sprachwechsel darf weder Countdown noch Bot-Timer neu
  starten und muss den aktuellen Spielzustand erhalten.
- Sprach- und Kompatibilitätstests liegen in
  `../../Tests/Shared/tictactoe-i18n-regression.cjs` relativ zu diesem Spielordner.
- Rundenende, Countdown, Matchende und Wiederaufnahme einer wartenden Runde
  gemeinsam betrachten. Regeln und Taktik gegen den echten Core prüfen.
