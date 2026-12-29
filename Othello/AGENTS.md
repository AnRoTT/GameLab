# Othello – Zusatzregeln

## Zuständigkeit und Spielzustand

Othello hat gültige Züge, Passzüge, Steinflips und mehrere verzögerte
Übergänge. `game.js` hält Bot-, Wechsel- und Pass-Timer sowie `gameToken`.
Bei Änderungen immer Passlogik, Spielende, Reset, Pointer/Click/Keyboard und
veraltete Timer-Callbacks prüfen.

Ein Pass ist keine gespielte Aktion und verbraucht daher keine Minimax-Tiefe.
Das Rundenergebnis wird auch bei weniger als zwölf beobachteten Spielerzügen
verarbeitet; nur die zusätzliche Profilbewertung bleibt dann neutral.

## Prüfung bei Änderungen

- Deutsch und Englisch verwenden `../Shared/i18n.js` und die gemeinsame
  Sprachwahl. Spieltexte liegen unter `locales/`. Beide Anleitungen sind bei
  Änderungen an Regeln und Bedienung synchron zu halten.
- Ein Sprachwechsel aktualisiert Pass- und Ergebnisanzeigen, ohne Bot- oder
  Übergangstimer neu zu starten. Abbruchbuttons verwenden `data-match-abort`.
- Sprachtests: `../../Tests/Othello/i18n-regression.cjs`.
- Pass, Steinflips, Spielende und abgebrochene verzögerte Wechsel zusammen
  betrachten; Maus, Touch und Tastatur prüfen.
