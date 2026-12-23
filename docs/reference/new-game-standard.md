# Neues Spiel: Aufbau und Arbeitsablauf

Diese Vorlage gilt für neue Spiele. Spielabhängige Abweichungen werden vor der
Umsetzung festgehalten. Für Detailregeln siehe die Verweise am Ende.

## Ansichten

| Ansicht | Grundaufbau |
|---|---|
| Desktop | Kopf und Einstellungen oben, Spielbereich darunter. Während einer Partie bleiben die Einstellungen sichtbar und die relevanten Spieloptionen gesperrt. |
| Mobile Portrait: Einstellungen | Kopf, Einstellungsfelder und Startaktionen. |
| Mobile Portrait: Partie | Spielkopf, Infobadge und Spielaktion oberhalb des Bretts. |
| Mobile Landscape: Einstellungen | Einstellungen links, Start- und Zusatzaktionen rechts. |
| Mobile Landscape: Partie | Vorzugsweise Brett links, Infobadge und Spielaktion rechts; das Spielbrett nutzt die verfügbare Fläche. |

Desktop und Mobile verwenden getrennte Zustandsübergänge. Mobile wechselt
zwischen Einstellungs- und Spielansicht; Desktop behält die gemeinsame Seite.
Spielbezogene Brettform und Zusatzbedienung können ein abweichendes Raster
erfordern. Spielbrett und Einstellungen vor Spielstart, während der Partie und
nach deren Ende hinsichtlich Sichtbarkeit und Bedienbarkeit festlegen.

## Buttons und Zustände

| Zustand | Verhalten |
|---|---|
| Einstellungen | Menü, Anleitung, Zahnrad und Soundstatus in der Kopfzone. Startaktion bei den Einstellungen. Bei vorhandenem Spielstand mobil zusätzlich „Spiel fortsetzen“. |
| Laufende Partie | Spieloptionen sperren; die Spielaktion bietet „Spiel abbrechen“ mit Bestätigung. Mobile zeigt Zurück, Titel und Vollbild im Spielkopf. |
| Zurück aus laufender Partie | Spielstand speichern und den gemeinsamen Speicherhinweis anzeigen; ein Speicherfehler darf keinen Erfolg vortäuschen. |
| Abbrechen | Gemeinsame Bestätigung; erst nach Bestätigung laufenden Spielstand verwerfen. |
| Rundenende | „Neue Runde“ oder entsprechende Aktion nur anbieten, wenn der gewählte Modus fortgesetzt wird. |
| Matchende | Neues Spiel und Rückkehr zu Einstellungen entsprechend dem Spielmodus anbieten. |

Bei vorhandenem Spielstand eine gesperrte Vorschau und die Aktionen "Neues Spiel" und "Spiel fortsetzen" anbieten. Mobile Zurückkehren in die Einstellungen und erneuter Einstieg aus
dem Hauptmenü sind getrennte Abläufe. Ein gespeicherter Matchzustand kann auch
zwischen zwei abgeschlossenen Runden fortsetzbar sein.

Die Einstellungsfelder Spieler, Match, Gegner und Anpassung werden, soweit für
das Spiel passend, in dieser Reihenfolge angeordnet. Gegner ist bei zwei
Spielern nicht bedienbar; Anpassung nur bei adaptivem Gegner. Im laufenden
Spiel sind Spieloptionen gesperrt. Bei Spielen ohne Gegner oder Match entfallen
die betreffenden Felder.

Das Kopfzahnrad und das zusätzliche Zahnrad im mobilen Landscape-Setup öffnen
das gemeinsame Menü; je Ansicht ist nur der passende Zugang sichtbar.
„Schließen“ steht unten mittig. Der mobile Vollbildschalter ist im Menü und
im Spielkopf verfügbar; Browser können Vollbild beim Seitenwechsel beenden.

## Infobadge, Brett und Eingabe

- Spielerbezeichnungen, aktiver Spieler, Hinweise und Ergebnis müssen klar
  erkennbar sein. Matchstand und aktuelle Rundennummer sind unterschiedliche
  Angaben; nur passende Anzeigen einblenden.
- Adaptive Stärke nur bei adaptivem Gegner zeigen; den vorgesehenen Platz im
  Infobadge auch sonst erhalten, wenn die Darstellung ihn verwendet. Die
  Foundry-Zeile, Maße und Animation über `Shared/foundry-design.css` und
  `Shared/adaptiveStrength.js` verwenden; Prozentwert und Aktivierungszeitpunkt
  bleiben Teil der Spielintegration.
- Trefferfläche, stabile Zelle und sichtbaren Stein voneinander trennen.
  Runde Objekte quadratisch halten; Markierungen auf dem sichtbaren Objekt
  beziehungsweise Ziel platzieren. Symbole an der Steingröße ausrichten.
- Mögliche und ausgewählte Aktionen erkennbar darstellen. Tastaturfokus nur
  bei Tastaturbedienung sichtbar machen, beim Neuzeichnen erhalten und nur
  tatsächlich bedienbare Ziele anbieten. Maus, Touch und Tastatur gleichwertig
  behandeln; Enter und Leertaste bestätigen passende Aktionen.
- Das Brett proportional an verfügbare Breite und Höhe anpassen. Portrait,
  Landscape, Vollbild und echte mobile Browser getrennt betrachten.

## Gemeinsame Technik

`theme.css` enthält gemeinsame Darstellung. `Shared/settingsMenu.js`,
`mobileLayout.js`, `boardLayout.js`, `navigationGuard.js`, `matchConfirm.js`,
`savedGameNotice.js`, `storageCore.js`, `soundManager.js` und bei adaptiver
Stärke `adaptiveStrength.js` übernehmen
die jeweiligen gemeinsamen Funktionen. Bots verwenden zusätzlich
`botTiming.js` und `difficultyCore.js`, soweit zutreffend. IDs, Datenattribute,
Aufrufreihenfolge und Schnittstellen vor der Einbindung im aktuellen Modul
prüfen; keine parallele gemeinsame Logik erfinden.

## Arbeitsfolge und Abnahme

Regelumfang und Ansichten festlegen; danach Grundstruktur, Zustände und Eingaben
umsetzen. Spielregeln bleiben im Spiel-Core, Botentwicklung erfolgt passend
zum Spiel. Desktop, Portrait und Landscape mit Start, Zug, Abbruch,
Speichern, Fortsetzen und relevanten Rundenwechseln prüfen. Neue Erkenntnisse
und Änderungen der verbindlichen Regeln in der passenden Dokumentation pflegen.

Details: [Mobile-Standard](mobile-game-standard.md),
[Eingaben](../rules/input-events.md), [Architektur](../architecture/game-structure.md),
[Shared und Assets](../architecture/shared-assets.md),
[Testregeln](../rules/testing.md), [Bot-Difficulty](../rules/bot-difficulty.md).
