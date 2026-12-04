# Spielstruktur und Zuständigkeiten

Diese Übersicht gilt für DEV. Bei einem neuen Spiel zuerst
[`new-game-standard.md`](../reference/new-game-standard.md) lesen; die
spielbezogene `AGENTS.md` ergänzt Besonderheiten. Sudoku verwendet Solver und
Generator statt eines Bot-Cores.

## Spielcode

| Datei | Zuständigkeit |
|---|---|
| `game.js` | Laufende Partie, Oberfläche, Eingaben, Animation, Timer und Aufruf der Spiellogik |
| `aiCore.js` | Spielregeln, legale Aktionen, Zustandsübergänge, Sieg/Remis, Bewertung und Suche der Bot-Spiele |
| `manuellBot.js` | Feste Botstufen und Aufruf der spielbezogenen Bewertung |
| `adaptiveBot.js` | Adaptive Zustände, Ergebnisverarbeitung und Nutzung des Spielerprofils |
| `storage.js` | Spielbezogene Speicherung und Wiederherstellung |
| `settings.js`, `style.css` | Spielbezogene Einstellungen und Darstellung |

`game.js` ruft Core und, soweit vorhanden, manuelle oder adaptive Bots auf;
beide Botpfade nutzen den Spiel-Core. Der Core verändert keine Oberfläche.
Regeln und Brettgeometrie bleiben spielbezogen. Änderungen an verzögerten
Aktionen müssen Reset und veraltete Timer berücksichtigen.

## Gemeinsame Grundlagen

`theme.css` und `Shared/` stellen gemeinsame UI- und Browserfunktionen bereit.
Die Übersicht der Komponenten und die Zustandsmatrix stehen in der
[Spielvorlage](../reference/new-game-standard.md), die genauen mobilen
Layoutregeln in der [Mobile-Referenz](../reference/mobile-game-standard.md).
Die [Shared- und Assets-Übersicht](shared-assets.md) erklärt Ordnergrenzen,
vorhandene Module und Sounddateien.
Zentrale Dateien werden entsprechend `DEV/AGENTS.md` behandelt.

Spielstände enthalten den für die Fortsetzung relevanten Zustand. Zurück und
Speichern, Wiederherstellen und bestätigtes Abbrechen sind getrennte Abläufe.
Auch ein laufendes Match zwischen zwei Runden kann fortsetzbar sein.
Spielstände und Spielerprofile werden getrennt behandelt.

## Bots und Messungen

Spiel-Cores liefern Regeln, Suche und Bewertungen. `Shared/difficultyCore.js`
steuert die gemeinsame Stärke und den weichen Übergang der Suchtiefe; die
verbindlichen Einzelheiten stehen in [Bot-Difficulty](../rules/bot-difficulty.md)
und [adaptive Stärke](../rules/adaptive-strength.md). Ein vollständiger Zug
umfasst auch erzwungene Folgeaktionen desselben Spielers.

Spielerprofile und adaptive Werte können lokal gespeichert werden. Manuelle
Bots verwenden kein menschliches Lernprofil für ihre Zugauswahl. Laborläufe
und ihre profilneutrale Messung stehen im separat verwalteten
`../../../Labor/AGENTS.md`; fehlt das Labor, ist es für Laborarbeit gesondert
bereitzustellen.

Eine lokale historische Fassung dieser Übersicht kann unter
`docs/knowledge/architecture-snapshot-2026-11-20.md` nachgelesen werden. Sie
ist kein aktuelles Regelwerk und wird nicht mit DEV versioniert.
