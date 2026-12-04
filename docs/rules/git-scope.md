# Git- und Scope-Regeln

Der Arbeits- und Veröffentlichungs-Scope dieses Projekts endet bei `Dev/`.
Das gilt auch für GitHub, Commits, Pull Requests und Reviews.

- Vor Änderungen Status und vorhandene Benutzeränderungen prüfen.
- Commits und PRs dieses Repositories umfassen nur Dateien unter `Dev/`.
  Das benachbarte Labor und die Entwicklungsprüfungen dürfen bei passenden
  Aufgaben separat bearbeitet werden; sie gehören nicht zu diesem Repository.
- Unverwandte Änderungen nicht umformatieren, zurücksetzen oder überschreiben.
- Vor Commit oder PR den Diff auf Scope, unbeabsichtigte Änderungen,
  Geheimnisse und generierte Dateien prüfen.
- Commit, Push, Merge und Veröffentlichung benötigen eine ausdrückliche
  Benutzerfreigabe.
- Ein GitHub-Review ersetzt keine lokale Prüfung und keinen Regressionstest.
- GitHub-Issues, PR-Kommentare und CI-Ergebnisse nur dann als Knowledge
  übernehmen, wenn sie eindeutig Dateien oder Verhalten unter `Dev/` betreffen.

## Lokale Sicherungen

Ein funktionierender Versionsstand und ein geprüfter Diff sind die bevorzugte
Sicherung. Vor jeder normalen Änderungsschleife ist keine zusätzliche Kopie
nötig.

Eine lokale Sicherung ist sinnvoll, wenn:

- kein verlässlicher Git-/Versionsstand verfügbar ist,
- Dateien verschoben, gelöscht oder umfangreich automatisch umgeschrieben
  werden,
- ein externer Zustand schwer reproduzierbar ist,
- oder der Benutzer ausdrücklich eine Sicherung verlangt.

Sicherungen müssen innerhalb des erlaubten Arbeitsbereichs, eindeutig benannt
und vom Arbeitsstand unterscheidbar sein. Sie dürfen nicht versehentlich in
einen Commit oder Pull Request gelangen.
