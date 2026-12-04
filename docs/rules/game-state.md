# Game State

Spielzustand und Darstellung müssen nachvollziehbar getrennt bleiben. Für jede
Änderung prüfen: legaler Zug, aktiver Spieler, Ende/Remis, Gewinneranzeige,
Reset, New Game, Round Restart und Matchfortschritt.

Die Bot-Spiele halten spielbezogene Regeln und Analyse in ihrem Core; die
`game.js`-Dateien steuern den laufenden UI-Zustand. Sudoku verwendet Solver
und Generator. Schutzmechanismen für verzögerte Aktionen müssen bei
Zustandsänderungen im jeweils betroffenen Spiel mitgeprüft werden.
