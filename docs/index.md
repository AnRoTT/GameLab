# Dev-Dokumentation

Diese Datei ist die Navigationsschicht für Arbeiten unter `Dev/`. Zuerst die
allgemeinen Regeln, die relevante Architektur und die passenden Knowledge-
Einträge lesen. Einträge ohne `PASS`-Verifikation sind nicht verbindlich.

## Routing

| Aufgabe | Zusätzlich lesen |
|---|---|
| Immer | `rules/general.md`, relevante Spiel-`AGENTS.md`; lokalen Knowledge-Index lesen, sofern vorhanden |
| Lessons Learned | `workflows/lessons-learned.md` bei passenden Entwicklungsaufgaben |
| Neues Spiel | `reference/new-game-standard.md`, `architecture/game-structure.md`, passende UI-, Eingabe- und Speicherregeln |
| Bugfix | `workflows/bugfix.md`, `rules/testing.md`, relevante lokale Knowledge-Einträge, sofern vorhanden |
| Feature | `workflows/feature.md`, relevante Architektur- und Regeldateien |
| Review | `workflows/review.md`, relevante Regeln und Knowledge-Einträge |
| Refactoring | `workflows/refactoring.md`, Architekturregeln und Regressionstests |
| Lessons-Learned-Rückführung | `workflows/lessons-learned.md` |
| GitHub, PR oder Veröffentlichung | `workflows/github.md`, `rules/git-scope.md` |
| UI, Touch, Mobile | `rules/input-events.md`, `rules/responsive-mobile.md` |
| Bot oder Async | `rules/async-bot-state.md`, `rules/game-state.md` |
| Bot-Labor oder Laboranbindung | zusätzlich `../../Labor/AGENTS.md`, sofern das separate Labor vorhanden ist |

## Gemeinsame Referenzen

- `architecture/game-structure.md` – Zuständigkeiten von `game.js`, Core und Bots
- `architecture/shared-assets.md` – Ordnergrenzen, Shared-Module und Medien
- `rules/bot-difficulty.md` – Difficulty-Core und Bot-Labor
- `rules/adaptive-strength.md` – verbindliche adaptive Kurve, Startwert und Remisregel
- `reference/mobile-game-standard.md` – mobile Layout- und Bedienreferenz
- `reference/game-foundry-design-manifest.md` - visuelle Referenz für Foundry-Karten, Buttons, Typografie, Zustände und adaptive Anzeige
- `reference/new-game-standard.md` – Einstieg für neue Spiele und Zustandsmatrix
- `planning/todo.md` – lokale offene Entwicklungsaufgaben, sofern vorhanden
- `planning/abalone-mobile-layout.md` - permanentes Abalone-Layout mit
  dauerhaft sichtbarem Brett auf Mobilgeräten
- `planning/depth-standard.md` – lokaler historischer Migrationsplan, sofern vorhanden;
  verbindliche Difficulty-Regeln stehen in `rules/bot-difficulty.md`
- `../Shared/` – gemeinsame Browser- und UI-Hilfen

## Projekte

- `../Abalone/AGENTS.md`
- `../TicTacToe/AGENTS.md`
- `../4Gewinnt/AGENTS.md`
- `../Othello/AGENTS.md`
- `../Quarto/AGENTS.md`
- `../Muehle/AGENTS.md`
- `../DeutscheDame/AGENTS.md`
- `../Sudoku/AGENTS.md`

## Knowledge-Lebenszyklus

`Incident → Fix → Verification → Lesson → Pattern → Guardian Rule`

Incidents und Lessons werden erst nach nachvollziehbarer Verifikation als
verbindliches Wissen geführt. `knowledge/` und `planning/` werden lokal
verwaltet und sind nicht zwingend in einem Git-Checkout vorhanden. Aktuelle
verbindliche Regeln müssen daher in versionierten Regeln oder Referenzen stehen.
