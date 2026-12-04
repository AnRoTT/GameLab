# Allgemeine Regeln

- Scope bei dieser Wissensbasis: nur `Dev/`.
- `game.js` steuert Runde, UI, Input und Ablauf; der Core enthält Regeln und
  Analyse; Bots enthalten Botentscheidungen.
- Gemeinsame Browser-/UI-Logik bleibt in `Shared/`; globale Darstellung in
  `theme.css`, spielbezogene Darstellung in der jeweiligen `style.css`.
- Alle Spielsounds werden über `Shared/soundManager.js` ausgelöst. Sounddateien
  und Stummschaltung werden dort zentral verwaltet; das Spiel entscheidet,
  wann ein Ton erklingt. Die Übersicht steht in `docs/architecture/shared-assets.md`.
- Zentrale Dateien wie `theme.css`, Dateien in `Shared/` und zentrale
  Referenz-/Regeldokumente dürfen nur nach vorheriger Rücksprache und
  ausdrücklicher Zustimmung des Nutzers geändert werden. Ohne Zustimmung
  werden Korrekturen ausschließlich in den betroffenen Spieldateien umgesetzt.
- Vor Änderungen bestehendes Verhalten und Knowledge prüfen.
- Keine Vermutung als PROJECT- oder MINIGAMES-Wissen eintragen.
- Für Prüfungen mit frischem Zustand einen isolierten Speicher verwenden oder
  zuvor sichern und wiederherstellen; persönliche Profile und Botstärken nicht
  ungefragt löschen.
- Vor Änderungen vorhandene Benutzeränderungen und den Versionsstand prüfen.
- Keine Sicherungskopien oder temporären Duplikate routinemäßig erzeugen; bei
  fehlender verlässlicher Versionskontrolle, riskanten Dateioperationen oder
  ausdrücklichem Wunsch eine klar benannte lokale Sicherung anlegen.
