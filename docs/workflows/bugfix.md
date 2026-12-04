# Workflow: Bugfix

1. Fehlerbeschreibung und erwartetes Verhalten klären.
2. Fehler nach Möglichkeit reproduzieren und die Prüfumgebung festhalten.
3. Relevanten Code und die Zuständigkeitsgrenze lokalisieren.
4. Falls lokal vorhanden, `docs/knowledge/` nach ähnlichen Incidents,
   Lessons und Patterns prüfen.
5. Root Cause bestimmen; nicht nur das Symptom korrigieren.
6. Den kleinstmöglichen sicheren Fix umsetzen.
7. Relevante vorhandene Tests ausführen.
8. Einen Regressionstest ergänzen oder eine reproduzierbare Regression-Prüfung
   definieren.
9. Den ursprünglichen Fehler erneut prüfen.
10. Auf neue Regressionen prüfen, insbesondere State, Reset, Async, Input und
    mobile Layouts.
11. Den finalen Diff kritisch prüfen.
12. Ergebnis ausdrücklich als `FIX SUCCESSFUL` oder `FIX FAILED` feststellen.
13. Nur bei erfolgreicher Verifikation relevantes Knowledge aktualisieren.

Zusätzlich prüfen, ob Spielanleitung, Regeln, Spiel-Agenten oder bestehende
Lessons anzupassen sind. Neue allgemeine Erkenntnisse nicht mehrfach als
verbindliche Regel ablegen; unbestätigte Ursachen als Proposal kennzeichnen.

Ein erfolgreicher Build oder Programmstart allein ist kein Nachweis für einen
erfolgreichen Fix. Fehlgeschlagene Versuche dürfen als Incident-Historie
dokumentiert werden, aber nicht als bewährtes Pattern.
