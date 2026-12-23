# Verbindliche Regel für adaptive Bots

Alle adaptiven Bots verwenden eine gemeinsame, nichtlineare Stärkeformel. Die konkrete Umsetzung bleibt spielabhängig.

## Stärkeverteilung

- `0-20%`: viel Zufall, einfache Fehler, minimale Suche
- `20-40%`: einfache Taktik und begrenzte Suche
- `40-60%`: motivierende Mittelstufe, regelmäßig schlagbar
- `60-75%`: anspruchsvoll, aber weiterhin fair
- `75-87%`: deutlich stärkerer Expertenbereich
- `87-93%`: Referenzübergang mit weichem Einblenden
- `93-100%`: nahezu maximale Stärke, aber nicht zwingend unbesiegbar

Die Kurve steigt unten sanft an und blendet den Referenzmodus oben weich ein. Es gibt keine harten Stufen.

## Verbindlicher Startwert

- Jeder adaptive Bot startet bei `35%` adaptiver Herausforderung.
- Der Startwert gilt für die adaptiven Bots aller sieben Bot-Spiele: 4 Gewinnt, Abalone, Deutsche Dame, Mühle, Othello, Quarto und Tic-Tac-Toe.
- Der Wert `35%` beschreibt die anfängliche Herausforderung, nicht exakt die verwendete Rechenleistung.
- Manuelle Bots und ihre festen Level werden dadurch nicht verändert.

## Anpassungsgeschwindigkeit

- `Langsam`: Lernfaktor `0.5`
- `Normal`: Lernfaktor `1.0` und Standardwert
- `Schnell`: Lernfaktor `1.5`
- Die Geschwindigkeit beeinflusst nur, wie schnell sich der adaptive Skill ändert, nicht die Denkzeit und nicht die Spielregeln.
- Im unteren Skillbereich darf die Anpassung über einen weichen Zusatzfaktor etwas schneller erfolgen, damit der Bot schneller ein passendes Niveau findet.
- Dieser Zusatzfaktor wird kontinuierlich aus der gemeinsamen Kurve berechnet und darf keine harten Schwellen oder Sprünge erzeugen.

## Minimax und Suche

- `Shared/difficultyCore.js` berechnet die Suchintensität und dezimale Tiefe
  innerhalb der vom Spiel vorgegebenen Suchgrenzen. Die verbindliche
  Schnittstelle steht in `bot-difficulty.md`.
- Minimax-Tiefen werden anteilig gemischt und nicht hart bei einzelnen Prozentwerten umgeschaltet.
- Kein adaptiver Bot darf seine spielabhängige Maximal-Tiefe überschreiten.

## Spielerverhalten

- Bis etwa `75%` muss der Bot regelmäßig schlagbar bleiben.
- Gute Züge des Spielers werden erkannt, aber nicht immer sofort bestraft.
- Mit steigender Stärke nehmen taktische Genauigkeit und Suche zu.
- Mit steigender Stärke nehmen Zufall und Fehlerquote ab.
- Verhalten bei maximaler Stärke und Referenzpfad werden spielbezogen gegen
  die gemeinsame Difficulty-Schnittstelle geprüft.
- Der Bot muss jederzeit ausschließlich legale Züge ausführen.

## Adaptive Reaktion

- Gewinnt der Spieler, wird der Bot schrittweise stärker.
- Gewinnt der Bot, wird er schrittweise schwächer.
- Die Anpassung bei Remis folgt der unten beschriebenen Remisregel.
- Eine einzelne Partie darf keine starke Anpassung auslösen.
- Mehrere Spielererfolge führen zu einer stärkeren Anpassung.
- Mehrere Niederlagen des Spielers lösen eine automatische Schonung aus.
- Die Anpassung erfolgt grundsätzlich zu Beginn einer neuen Runde.

## Spielerprofil

Das Spielerprofil wird erst nach einer ausreichenden Beobachtungsphase verwendet. Die ersten 10 bis 15 Spielerzüge dienen hauptsächlich der Beobachtung.

Das Profil darf folgende Faktoren berücksichtigen:

- taktische Qualität
- verpasste Gewinn- und Blockmöglichkeiten
- bevorzugte Positionen und Züge
- Angriff, Verteidigung und Risiko
- wiederkehrende Fehler
- Spielphasen
- Reaktions- und Denkverhalten

Das Spielerprofil wirkt nur als begrenzter Korrekturfaktor. Es darf die Grundkurve nicht vollständig überschreiben und keine plötzlichen Stärkeänderungen verursachen.

## Denkzeit und Performance

- Höhere Botstärken dürfen längere Denkzeiten verwenden.
- Die Denkzeit muss pro Spiel begrenzt werden.
- Zusätzlich gilt ein maximales Zeitlimit pro Zug.
- Wird das Zeitlimit erreicht, wird der bisher beste gültige Zug verwendet.
- Auf mobilen Geräten darf die Suchintensität automatisch reduziert werden.

## Anzeige

- Die Prozentanzeige beschreibt die adaptive Herausforderung.
- Sie stellt keinen exakten Anteil der maximalen Rechenleistung dar.
- Die Anzeige muss in allen Spielen einheitlich funktionieren.
- Die spielabhängigen Unterschiede bei Minimax, Zufall und Bewertung bleiben intern.

## Technische Umsetzung

Die gemeinsame mathematische Kurve und Suchintensität gehören in
`Shared/difficultyCore.js`; Spielregeln und Bewertungen bleiben im Spiel-Core.

Jeder adaptive Bot besitzt zusätzlich eine spielabhängige Konfiguration für:

- Minimax-Tiefe
- maximale Suchintensität
- Fehlerquote
- Zufallsanteil
- Taktikgenauigkeit
- Denkzeit
- Profilgewichtung
- Zeitlimit

Die Grundregeln sind verbindlich. Die konkreten Zahlen bleiben als Konfiguration veränderbar, damit die Bots später feinjustiert werden können.

## Remisregel

- Ein einzelnes Remis verändert die Stärke nicht.
- Das zweite Remis in Folge bleibt ebenfalls neutral.
- Ab dem dritten Remis wird bei jedem weiteren Remis derselben Serie ein Grunddelta von `+1` verwendet.
- Die tatsächliche Änderung wird abhängig von Skill und Anpassungsgeschwindigkeit skaliert und durch die Skillgrenzen begrenzt.
- Ein Spieler- oder Botsieg beendet die Remisserie und setzt den Zähler zurück.
- Remis dürfen nie wie ein Bot-Sieg gewertet werden.
