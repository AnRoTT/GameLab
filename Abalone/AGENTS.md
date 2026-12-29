# Abalone - Projektregeln

Dieses Spiel ist ein eigenstaendiges, browserbasiertes MiniGame unter `DEV/`.
Es folgt `../AGENTS.md` sowie den gemeinsamen Regeln fuer neue Spiele.

## Prototypumfang

- Klassisches Abalone fuer zwei lokale Spieler oder einen Spieler gegen den
  manuellen Bot auf einem 61-Felder-Hexagon.
- Je 14 Kugeln, Schwarz beginnt; Sieg nach sechs hinausgedraengten Kugeln.
- Regeln und Brettgeometrie liegen in `aiCore.js`; `game.js` steuert UI und Eingabe.
- Vier feste Botstufen liegen in `manuellBot.js`; der in `adaptiveBot.js`
  implementierte adaptive Bot nutzt ebenfalls den gemeinsamen Difficulty-Core,
  die lokal gespeicherte Spielstärke und beobachtete Spielerzüge.
- Botzuglisten, Heuristik und Minimax/Alpha-Beta bleiben in `aiCore.js`.
- Aktive Partien werden bei jeder Zustandsdarstellung und beim Verlassen der
  Seite lokal gespeichert. Beim Neustart zeigt das Setup den gespeicherten
  Brettstand als gesperrte Vorschau mit dem Badge "Vorschau: gespeichertes
  Spiel" sowie den Aktionen "Neues Spiel" und "Spiel fortsetzen". Die
  Infobadges zeigen dabei den Spielstand der Vorschau; eine separate
  Zusammenfassungszeile gibt es nicht. Es gibt
  keinen automatischen Wiederaufnahmedialog; "Neues Spiel" ersetzt den alten
  Spielstand direkt. Ungueltige Speicherstaende werden verworfen. "Neues Spiel", Abbrechen und
  Loeschen entfernen den Spielstand und etwaige alte Sicherungsreste.
- Das Zahnrad loescht Spielstand und Profil nach Bestaetigung.
- Spielerzuege werden nur im 1-Spieler-gegen-Bot-Modus profilbezogen erfasst;
  das Profil bleibt ueber Partien hinweg lokal gespeichert und gilt nach 12
  abgeschlossenen Spielerzuegen als beobachtet. Sein moeglicher Einfluss waechst
  bis 48 Zuegen an. Manuelle Bots erhalten dieses Profil nicht.
- Der adaptive Bot speichert seine Staerke und Anpassungsgeschwindigkeit lokal,
  nutzt den Difficulty-Core fuer Suche und Spielstaerke und bezieht das beobachtete
  Spielerprofil ab 12 abgeschlossenen Spielerzuegen in die Strategiegewichtung ein.
  Die erfassten Werte umfassen Gruppengroesse, Zugtyp/-achse, Ringlage, Randwechsel,
  Mobilitaet sowie genutzte/verpasste Ausstoesse und abwendbare gegnerische
  Ausstoszdrohungen. Ergebnisse passen die Staerke an; ein Remis aktualisiert die
  Remisserie, vergibt aber keinen Matchpunkt.
- Brett und Kugeln sind eigenstaendige CSS-Illustrationen.

## Desktop-Zustaende

- Kopfbuttons, Titel/Einstellungen/Start, Status und Brett folgen vertikal.
- Kleine Desktopfenster skalieren das Brett und scrollen bei Bedarf vertikal.
- Infobadge zeigt Spieler 1 links und Spieler 2 beziehungsweise Bot rechts.
  Farbmarker und verbleibende Kugelzahl folgen der aktuellen Spielerfarbe;
  im abwechselnden Match steht der Matchstand in derselben Spielerreihenfolge.
- Die Statuszeile reserviert konstant Platz fuer zwei Textzeilen, damit
  Statuswechsel Infobadge und Brett nicht verschieben.
- Nach jeder beendeten Runde wird das Brett entsaettigt und abgedunkelt sowie
  fuer Zuege gesperrt. Die Siegerfarbe bleibt als dezenter Randglanz erkennbar.
  Im abwechselnden Match bleiben Status, Spielstand, Einstellungsflaechen und
  die Aktion "Naechste Runde" verfuegbar.
- Hat die Seite am Zug keine legalen Zuege, verliert sie die Partie; der
  Gegner gewinnt mit dem Endgrund "blocked". Die Regel gilt fuer beide
  Spielerfarben und Spielmodi. Bot-Suche und UI werten sie als terminalen
  Sieg, im Match gibt es den normalen Rundensiegpunkt ohne Sonderbonus.
  Regelquelle: https://playstrategy.org/variant/abalone. Dort genannte
  Wiederholungsregeln werden dadurch nicht automatisch uebernommen.
- Vorerst gibt es nur die Standardaufstellung; feste Optionen sind informativ.
- Vor dem Start bleibt die Aufstellung als abgedunkelte, nicht interaktive
  Vorschau; ein gespeicherter Stand ersetzt dabei die Standardaufstellung.
- Waehrend der Partie bleibt das Setup sichtbar und gesperrt.
- Setup bietet 1 Spieler/2 Spieler; im Einzelspiel ist der Mensch Schwarz und
  der Bot Weiss. Die Gegnerwahl durchlaeuft L1-L4 und den Adaptiven Bot.
- Der Infobadge zeigt beim Adaptiven Bot die lokal gespeicherte Spielstaerke.
  Der Anpassungsbutton schaltet zwischen langsam, normal und schnell um.
- Die Hauptaktion wechselt von "Jetzt spielen" zu "Spiel abbrechen".
  Abbruch setzt die Partie zurueck und zeigt wieder die gesperrte Vorschau.
  Mobil gibt es dieselbe Aktion zusaetzlich in der Spielansicht; ein separater
  Neustartknopf wird nicht angeboten.
- Menue-Rueckkehr waehrend einer speicherbaren Partie speichert zuerst,
  meldet kurz "Spiel gespeichert" und kehrt dann zum Menue zurueck. Bei einem
  Speicherfehler bleibt die Partie geoeffnet. Eine abgeschlossene Einzelrunde
  wird nicht als fortsetzbare Partie gespeichert.
- Mobile schaltet Setup und Partie ueber `Shared/mobileLayout.js` um.
- Auf Mobilgeraeten bleibt das Brett auch im Einstellungsbildschirm sichtbar;
  im Hochformat liegt es unter dem Bedienbereich, im Querformat links davon.
  Der Bedienbereich wechselt zwischen Setup und Spielinformationen. Dieses
  Layout ist der feste Abalone-Stand; die fruehere mobile Ansicht ist entfernt.

## Remisregel

- Eine Partie endet nur durch ein vereinbartes Remis nach der von den Abalone-Autoren bestaetigten Wiederholung: Eine Vier-Zug-Folge aus A, B, Ruecknahme A, Ruecknahme B wird zweimal gespielt. Bei der zweiten Folge bietet A nach der dritten Bewegung Remis an; B nimmt mit der passenden Ruecknahme an. Jeder andere Zug lehnt ab. Keine automatische Remisregel durch dreifache Stellung oder feste Zugzahl.
- Stellungshistorie und offenes Remisangebot werden im Spielstand gespeichert, damit Wiederaufnahme die Regel nicht zuruecksetzt. Bei Remis in einer Mehrfachrunde wird kein Punkt vergeben; die naechste Runde wird fortgesetzt.
- Labor-Zuglimits sind technische Abbrueche und duerfen nicht als Remis oder reguläres Spielergebnis gewertet werden.
- Hat die Seite am Zug keine legalen Zuege, verliert sie; der Gegner gewinnt.
  Das zaehlt als normaler Rundensieg, nicht als Remis oder Sonderpunkt.

## Bedienung und Pruefung

- Abalone unterstuetzt Deutsch und Englisch ueber die gemeinsame Sprachverwaltung
  `../Shared/i18n.js`. Die Sprachauswahl liegt im Zahnradmenue und wird unter
  einem gemeinsamen LocalStorage-Schluessel gespeichert. Ohne gespeicherte
  Auswahl wird die Browsersprache verwendet, fuer nicht unterstuetzte Sprachen
  und fehlende Texte Englisch. Gemeinsame Texte liegen unter `../Shared/locales/`,
  Abalone-Texte unter `locales/`. Die Anleitungen liegen in `Anleitung.html`
  und `Anleitung-en.html` und muessen inhaltlich synchron gehalten werden.
- Ein Sprachwechsel waehrend einer Partie aktualisiert die Darstellung ohne
  den Spielzustand oder die Spielspeicherung zu veraendern. Abbruchbuttons
  kennzeichnen ihren Zustand mit `data-match-abort`, damit die gemeinsame
  Bestaetigung nicht von einer uebersetzten Beschriftung abhaengt.
- Sprachtests: `node Tests/Abalone/i18n-regression.cjs` vom Projektwurzelordner.
- Maus/Touch: eigene Kugeln waehlen; legale Ziele am Brett markieren und anklicken.
- Gruppenbewegung, Broadside und Sumito gemaess klassischem Regelwerk.
- Tastatur: Pfeile ueberspringen nicht bedienbare Felder; Enter/Leertaste waehlen
  eine Kugel oder fuehren einen Zielzug aus; Escape hebt die Auswahl auf.
- Tests liegen ausserhalb von `DEV/` unter `../../Tests/Abalone/`; bei
  Regelveraenderungen den echten Abalone-Core pruefen.
- Manuelle Botprofile liefern nur Staerke an `Shared/difficultyCore.js`.
  Spielregeln, Zugbewertung, Suchgrenzen und Stellungscache bleiben lokal im
  Abalone-Core; Suchcaches werden nach jedem Botzug verworfen.
- Die Suche bewertet alle Root-Kandidaten vollstaendig und verwendet an der
  letzten Suchstufe Lazy Leaf Search mit Alpha-Beta-Abbruch. Historische
  Umschalter fuer die alte Root-Suche und die vollstaendige Blatt-Vorsortierung
  sind entfernt.
- Die Stellungsevaluation gewichtet Zentralitaet, Gruppenzusammenhalt,
  Randrisiko, Bewegungsfreiheit, Isolation, eingeschraenkte Fluchtfelder,
  verbundene Gruppen, Fluchtwege ganzer Gruppen, vorbereitete Sumito-Angriffe,
  Angriffe aus mehreren Achsen sowie unmittelbares Sumito- und Ausstossrisiko
  aus der zentralen Difficulty-Kurve. Die Bewertung erkennt auch, wenn eine
  sichere Bewegung eine gegnerische Ausstossdrohung aufhebt. Diese Merkmale
  bewerten Stellungen und sortieren oder verwerfen keine legalen Zuege.
  Material fuer herausgedrueckte Kugeln und der terminale Siegwert bleiben
  unabhaengig und deutlich vorrangig.
  Bewertungs- und Transpositionseintraege muessen saemtliche Strategiegewichte
  beruecksichtigen.
- Das Spielerprofil wird ausschliesslich bei abgeschlossenen menschlichen
  Zuegen gegen einen Bot aktualisiert. Taktische Fehlzaehlungen werden nur
  erfasst, wenn eine sofortige Ausstoss- bzw. Ausstossabwehrmoeglichkeit in
  legalen Zugfolgen nachweisbar ist.

## Verbleibende Abnahmen

1. Desktop sowie Mobile Portrait und Landscape fuer Setup, laufende Partie,
   Rundenergebnis und Vollbild abschliessend durchgehen.
2. Botstaerken in normalen Spielerpartien manuell beurteilen. Bot-Labor-Laeufe
   sind auf Wunsch des Nutzers derzeit pausiert; keine Labor-Kalibrierung als
   abgeschlossene oder verbindliche Messung darstellen.
3. Adaptive Staerke und Profilwirkung ueber laengere, tatsaechliche Partien
   beobachten und nur bei konkretem Auffaelligkeitsbild nachstellen.
4. Vor einer Veroeffentlichung die Aufnahme in den gemeinsamen Spieleindex und
   die aktuelle Anleitung gemeinsam abnehmen.

## Quellen fuer Standardregeln

- Asmodee Abalone Classic Anleitung:
  https://asmodeeresources.blob.core.windows.net/media/germanyprod/Karriere/abalone-classic-3558380047698-regel.pdf
- Offizielle Regeluebersicht: https://www.playabalone.com/en/pages/rules.html
- Gelesen am 2026-12-04; keine fremden Produktgrafiken eingebettet.
