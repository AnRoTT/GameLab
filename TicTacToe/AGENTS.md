# TicTacToe – Zusatzregeln

## Zuständigkeit und Spielzustand

Gewinnprüfung und taktische Züge liegen im `aiCore.js`; `game.js` steuert
Runden, Countdown und Anzeige. Bei Änderungen an Rundenzählung oder Reset
immer Bot-Timer, Countdown, Gewinnerzeile und neue Runde zusammen prüfen.

## Prüfung bei Änderungen

- Rundenende, Countdown, Matchende und Wiederaufnahme einer wartenden Runde
  gemeinsam betrachten. Regeln und Taktik gegen den echten Core prüfen.
