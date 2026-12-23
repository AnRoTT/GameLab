# Spieleübergreifende Bot-Zeitregel

## Grundsatz

Jedes Spiel liefert weiterhin die individuelle Denkzeit des gewählten manuellen
oder adaptiven Bots. Die gemeinsame Timing-Hilfe ersetzt diese Werte nicht.

Beim ersten Bot-Zug einer neuen Runde gilt zusätzlich eine Mindestwartezeit von
800 Millisekunden. Die 800 Millisekunden werden nicht auf die Denkzeit
aufgeschlagen:

```text
endgültige Zeit = max(individuelle Bot-Zeit, 800 ms) beim Eröffnungszug
endgültige Zeit = individuelle Bot-Zeit bei Folgezügen
```

## Suchzeit innerhalb des Denkzeitbudgets

Die manuelle oder adaptive Suche zählt zur vorgesehenen Bot-Denkzeit. Das Spiel
startet das Zeitbudget vor dem synchronen Suchlauf und wartet danach nur noch
die verbleibende Zeit:

```text
Restwartezeit = max(0, vorgesehene Denkzeit - vergangene Suchzeit)
Gesamtdauer bis zur Aktion = max(vorgesehene Denkzeit, Suchzeit)
```

Die gemeinsame Funktion `createBotThinkBudget(thinkTime)` in `botTiming.js`
liefert dafür `remaining()`. Sie wird zusammen mit `getBotMoveDelay()` genutzt,
damit auch die Eröffnungs-Mindestzeit von 800 ms in dasselbe Budget fällt.
Diese Regel bedeutet keine parallele Ausführung: Die Suche bleibt synchron und
kann währenddessen kurz die Oberfläche blockieren.

Absichtliche Darstellungszeiten bleiben separat und kommen nach dem Budget
hinzu. Dazu gehören etwa die markierte Zugvorschau in Dame, die Fallanimation
bei Vier gewinnt und die Flip-Animation in Othello. Bei Quarto erhält jede
separate Bot-Entscheidung (Stein wählen oder platzieren) ihr eigenes Budget.

## Umsetzungsregeln

- Die gemeinsame Funktion liegt in `botTiming.js`.
- Ein Spiel muss seine eigene Bot-Denkzeit an die Funktion übergeben.
- Nur der erste Bot-Zug einer Runde wird als Eröffnungszug markiert.
- Mehrteilige Spielzüge, insbesondere bei Quarto, dürfen die Eröffnungszeit
  nicht mehrfach anwenden.
- Bot-Timer müssen bei Abbruch, Neustart und Rundenwechsel gelöscht werden. `createBotTurnGuard()` kann zusätzlich verzögerte Aktionen mit `next()`, `invalidate()` und `isCurrent(token)` entwerten; die Verwaltung der Timer verbleibt im Spiel.
- Die individuelle Denkzeit und Schwierigkeit des Bots bleiben erhalten.
- Die Suchberechnung beginnt innerhalb des Denkzeitbudgets; ihre Laufzeit darf
  nicht nochmals auf die vollständige Denkzeit aufgeschlagen werden.
- Absichtliche Vorschau- und Spielanimationen bleiben getrennte Zeitanteile.

## Lessons Learned

Eine feste Verzögerung direkt im Spielcode, wie ursprünglich bei TicTacToe mit
300 ms, kann die Zeitvorgaben des manuellen und adaptiven Bots umgehen. Deshalb
wird die Eröffnungsregel zentral angewendet, während die Denkzeit weiterhin aus
dem jeweiligen Bot stammt.

Eine anschließende vollständige Denkpause nach der synchronen Minimax-Suche
würde die Suchlaufzeit zusätzlich addieren. Deshalb wird die Suchdauer vom
Zeitbudget abgezogen; die Aktion erfolgt nach dem längeren Anteil aus Denkzeit
und Suche, zuzüglich ausdrücklich gewünschter Zuganimationen.
