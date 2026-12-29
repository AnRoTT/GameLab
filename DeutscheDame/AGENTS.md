# Deutsche Dame – Zusatzregeln

## Zuständigkeit und Spielzustand

- Regeln und vollständige Zugfolgen bleiben in `aiCore.js`; UI und Eingaben
  in `game.js`. Schlagzwang und Fortsetzung durch denselben Stein beachten.
- Eine einzelne Schlagmöglichkeit wird nach Vorschau automatisch ausgeführt;
  bei mehreren Möglichkeiten entscheidet der Spieler. Maus und Tastatur
  behandeln Folgeaktionen gleich.
- Ein gespeicherter Zustand muss laufende Schlagfolgen und Matchzustand
  erhalten und vor Wiederaufnahme validieren.
- Minimax zählt vollständige Züge, nicht einzelne Sprünge. Wiederholung,
  Remis, Krönung und Startspieler beim Matchwechsel im Core berücksichtigen.
- Nach Brettneuzeichnung und Botzug bleibt der Eingabefokus bedienbar; ein
  sichtbarer Tastaturfokus erscheint nur bei Tastaturbedienung.
- Bei Darstellung die Krone relativ zur Steingröße skalieren. Desktop,
  Portrait und Landscape beachten.

## Prüfung bei Änderungen

- Schlagfolgen mit einer und mehreren Möglichkeiten, Wiederaufnahme,
  Matchwechsel sowie Maus-/Tastaturwechsel prüfen.

## Sprachen

- Deutsch und Englisch verwenden die gemeinsamen Sprachfunktionen und die spielbezogenen Dateien unter `locales/`. Beim Sprachwechsel bleiben laufende und gespeicherte Spielzustände erhalten. Die Anleitung wird passend zur ausgewählten Sprache geöffnet.
