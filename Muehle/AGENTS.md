# Mühle – Zusatzregeln

## Zuständigkeit und Spielzustand

- Spielregeln, Bretttopologie, Phasenübergänge und Suche bleiben in `aiCore.js`.
- `game.js` darf den Zustand anzeigen und Eingaben weiterleiten, aber keine Regeln duplizieren.
- Bots geben ausschließlich Datenaktionen zurück und greifen nicht auf das DOM zu.
- Jede verzögerte Botaktion wird mit Timer und Spieltoken abgesichert.
- Die Brettpunkte sind 0 bis 23. Linien und Nachbarschaften werden ausschließlich im Core definiert.
- Wiederholung wird als vollständige Stellung inklusive Spieler, Phase und Reserven gespeichert.
- Die klassische Variante verwendet neun Steine, Flugphase ab genau drei Steinen und Entnahme außerhalb einer Mühle bevorzugt.

Die aktuelle Variante erklärt Remis nach 50 vollständigen Zügen ohne Entnahme
(100 Halbzügen) oder nach dreifacher Stellungswiederholung.

## Such- und Bewertungsregeln

- Die Minimax-Tiefe zählt vollständige Spielerzüge. Ein interner Halbzug ist
  kein zusätzlicher Tiefenverbrauch.
- Das Schließen einer Mühle und die dadurch ausgelöste Steinentnahme gehören
  zur selben Spieleraktion. Die Suche muss die Folgeaktion vollständig
  bewerten, bevor sie einen Zug als Gewinn, Verlust oder Kandidaten einstuft.
- Die Entnahme eines Steins wird nicht als eigener unabhängiger Spielzug
  behandelt. Sie darf weder die Zugzählung noch die Phasenlogik doppelt
  erhöhen.
- Manuelle und adaptive Bots verwenden dieselbe Aktions-, Taktik- und
  Bewertungsstruktur. Der adaptive Bot darf zusätzlich das gelernte
  Spielerprofil einbeziehen; der manuelle Bot verwendet keine Lerndaten.
- Schwächere Spielstufen dürfen über Kandidatenauswahl, Suchwahrscheinlichkeit
  und Fehlerwahrscheinlichkeit ungenauer spielen. Diese Einstellungen dürfen
  jedoch nicht die korrekte Verarbeitung der internen Mühle-/Entnahme-Folge
  oder der Spielzustandsübergänge beschädigen.

## Prüfung bei Änderungen

- Deutsch und Englisch verwenden `../Shared/i18n.js` und die gemeinsame
  Sprachwahl. Spieltexte liegen unter `locales/`. Die Anleitungen
  `Anleitung.html` und `Anleitung-en.html` sind synchron zu halten.
- Der Sprachwechsel aktualisiert die Darstellung ohne Spielzustand und
  Bot-Timer zu verändern. Abbruchbuttons verwenden `data-match-abort`.
- Sprachtests: `../../Tests/Shared/muehle-i18n-regression.cjs`.
- Aufbau, Zug, Flugphase und Entnahme einschließlich Speicherung während
  einer Folgeaktion sowie Timerabbruch prüfen.

