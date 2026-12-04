# Workflow: Unabhängiges Review

Grundannahme: Die Implementierung kann fehlerhaft sein. Änderungen ohne
ausreichende Tests sind Findings, nicht automatisch korrekt.

Prüfen: funktionale Korrektheit, Edge Cases, Game State, Reset/New Game,
Winner/Draw, Timer und Callbacks, Botzüge, Touch/Pointer/Mouse,
Event Listener, Responsive Verhalten in Portrait/Landscape,
Fehlerbehandlung, Komplexität, Wartbarkeit und Testabdeckung.

Jedes Finding möglichst mit Severity (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`),
Komponente, Beobachtung, technischer Begründung, wahrscheinlicher Root Cause,
Prüf-/Reproduktionsweg und empfohlener Verifikation dokumentieren.
