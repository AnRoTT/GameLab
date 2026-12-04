# Workflow: GitHub, Pull Requests und Veröffentlichung

GitHub dient der Nachvollziehbarkeit, Prüfung und Zusammenarbeit. Es ist kein
automatischer Veröffentlichungsauftrag.

1. `Dev/AGENTS.md`, `docs/index.md` und `rules/git-scope.md` lesen.
2. Lokalen Status, vorhandene Benutzeränderungen und den Ausgangsdiff prüfen.
3. Issue, PR-Anforderung oder Ziel der Veröffentlichung eindeutig zuordnen.
4. Nur relevante Dateien unter `Dev/` analysieren und ändern.
5. Tests, reproduzierbare Prüfungen und einen kritischen Review durchführen.
6. Diff auf Scope, unbeabsichtigte Änderungen und Geheimnisse prüfen.
7. Im PR betroffene Spiele, Tests, Findings und verbleibende Risiken nennen.
8. GitHub-Issues, Review-Kommentare und CI-Ergebnisse mit ihrem Status
   nachvollziehbar dokumentieren.
9. Commit, Push, Merge oder Veröffentlichung erst nach ausdrücklicher
   Benutzerfreigabe durchführen.

Ein erfolgreicher CI-Lauf allein beweist weder die fachliche Korrektheit noch
die Einhaltung der `Dev/`-Scope-Grenze. Bei Konflikten zwischen lokalen
Änderungen und dem Remote-Stand zuerst stoppen und den Benutzer entscheiden
lassen.
