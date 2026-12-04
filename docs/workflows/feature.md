# Workflow: Feature

Vorher `docs/index.md`, die gemeinsame Architektur und gegebenenfalls lokal
vorhandenes Knowledge lesen. Zuständigkeit zuerst entscheiden: Spielregeln und Bewertung gehören in
den jeweiligen `aiCore.js`, feste Bot-Level in `manuellBot.js`, adaptive
Anpassung in `adaptiveBot.js`, Ablauf und UI in `game.js`, gemeinsames Aussehen
in `theme.css`.

Bestehende Modi und Verhalten als Baseline festhalten. Für neue Pfade Tests
oder reproduzierbare Prüfungen für Start, Runde, Reset/New Game, Ende,
Eingaben, Bot- und Mobile-Verhalten definieren. Nach der Änderung Review,
Regressionstest und Dokumentations-Update durchführen.

Bei neuen Spielen ist vor der Regel- und Botentwicklung die Kopfzonen-
Checkliste aus `reference/new-game-standard.md` abzuarbeiten. Insbesondere
werden `backIcon`, `helpIcon`, `settingsToggle` und `soundToggle` aus der
bestehenden Desktop-Struktur übernommen. Einstellungsfelder werden nicht als
eigene Spielvariante unter dem Startbutton angelegt. Desktop- und Mobile-
Sichtbarkeit wird in Setup, laufender Partie, Hochformat, Querformat und
Vollbild separat geprüft.

Für neue Spiele zuerst `reference/new-game-standard.md` und die dortige
Zustandsmatrix abarbeiten. Zum Abschluss Anleitungen, Regeln, Spiel-Agenten und
Knowledge auf relevante Änderungen prüfen; bestätigte Erkenntnisse am passenden
bestehenden Ort dokumentieren und unbestätigte Beobachtungen kennzeichnen.
