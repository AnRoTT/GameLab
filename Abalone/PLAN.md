# Abalone - Projektplan

## Zielbild

Abalone wird als eigenständiges Spiel in Andis Game Foundry integriert. Die
klassische Standardvariante dient als erste verbindliche Regelbasis. Darstellung
und Bedienung folgen der bestehenden MiniGames-Hülle, während Brettgeometrie,
Zugregeln und spätere Strategie im Spiel-Core bleiben.

## Bereits im Prototyp enthalten

- Klassisches 61-Felder-Hexagon mit 5-6-7-8-9-8-7-6-5 Reihen.
- 14 schwarze und 14 weiße Kugeln in gegenüberliegenden 5-6-3 Formationen.
- Lokales Zwei-Spieler-Spiel oder Einzelspiel gegen einen manuellen Bot, Schwarz beginnt.
- Einzel-, Gruppen- und Broadside-Züge sowie Sumito und Ejektion.
- Gruppenauswahl; legale Ziele werden direkt am Brett markiert.
- Sieg nach sechs hinausgedrängten gegnerischen Kugeln.
- Sechs Fangrinnen sammeln die hinausgedrängten Kugeln.
- Eigenständige dunkle Brett- und Glaskugelillustration in CSS.
- Desktop zeigt Setup und Brett gemeinsam in vertikaler Folge; die Standardaufstellung
  ist vor dem Start sichtbar, abgedunkelt und nicht interaktiv.
- Die Kopfbuttons folgen der gemeinsamen Spielhuelle und Buttondarstellung.
- Das Infobadge bleibt nach Spieler 1 und Spieler 2 beziehungsweise Bot
  ausgerichtet. Farbmarker und verbleibende Kugelzahlen wechseln mit der
  Spielerfarbe; der Matchstand folgt derselben Spielerreihenfolge.
- Vorerst bleibt nur die Standardaufstellung verfuegbar. Alternative
  Startaufstellungen folgen erst nach Core-Unterstuetzung.
- Bei kleinen Desktopfenstern skaliert das Brett proportional; bei geringer Hoehe scrollt die Seite vertikal statt Inhalte zu ueberlagern.
- Start aktiviert das Brett; Abbruch setzt die Vorschau zurück.- Abwechselnde Matches tauschen nach jeder Runde die Farben; das beendete Brett
  wird gedimmt und gesperrt, waehrend Einstellungen und "Naechste Runde"
  verfuegbar bleiben.
- Menü-Zurück, Einstellungsmenü mit Soundaktion und gemeinsamer Abbruchdialog
  sind für den Prototyp eingebunden.

## Botumfang und Pufferung

- Gegnerwahl mit vier manuellen Stufen: Anfaenger, Hobbyspieler,
  Vereinsspieler und Meister.
- Der adaptive Bot ist eingebunden: lokal gespeicherte Staerke, Ergebnisanpassung
  ueber SharedDifficulty, drei Anpassungsgeschwindigkeiten und Staerkeanzeige.
  Beobachtete Spielerzuege beeinflussen die Strategie ab 12 abgeschlossenen Zuegen.
- Legale Einzel-, Gruppen- und Broadside-Aktionen werden im Core enumeriert;
  Zugbewertung und Suche bleiben ebenfalls dort.
- Die vollstaendige Zugliste bleibt erhalten. Die Stellungsevaluation gewichtet
  Zentrum, Gruppenzusammenhalt, Randrisiko, Bewegungsfreiheit, Isolation,
  Fluchtwege ganzer Gruppen, gegnerische Gruppentrennung, vorbereitete Sumito-
  Angriffe und Angriffsflexibilitaet ueber mehrere Achsen anhand der zentralen
  Difficulty-Kurve. Direkte Ausstossdrohungen werden mit dem bisherigen
  Spielstand dringlicher bewertet. Materialvorteil und terminaler Sieg bleiben
  unabhaengig davon vorrangig.
- Der Bot verwendet die gemeinsame Difficulty-Kurve und Alpha-Beta-Suche bis
  maximal drei Halbzuege. Stufenprofile enthalten nur ihre Staerke.
- Ein pro Botzug begrenzter Cache haelt Zuglisten, Folgezustaende und
  Bewertungen. Er wird nach jeder Entscheidung verworfen.
- Im Node-Vergleich mit dem Level-4-Suchumfang (Suchtiefe 2 bis 3, deterministische
  Kandidatenwahl) blieb der beste Zug mit und ohne Cache gleich. Wiederholte
  Anfangsstellungslaeufe zeigten etwa 24-29% Zeitgewinn; ein reproduzierbarer
  12-Halbzug-Zustand etwa 29-34%. Treffer entstanden bei Folgezustaenden und
  Bewertungen.
- Die Transpositionstabelle blieb in den getesteten Stellungen ohne Treffer und
  ist vorerst deaktiviert. Sie kann spaeter bei tieferer Suche erneut gemessen
  werden.
- Die Suche kopiert veraenderliche Brettdaten gezielt; der oeffentliche Zugpfad
  behaelt unabhaengige Zustandskopien. Gruppen und Feldnachbarschaften werden
  vorbereitet. Im Vergleich auf 24 Stellungen stimmten legale Zuege und
  Bewertungen sowie 20 Botentscheidungen mit gleichen Zufallszahlen ueberein.
- Vier kurze Level-4-gegen-Referenz-Partien benoetigten lokal 95,6 Sekunden
  fuer 240 Halbzuege; zuvor waren es 137,8 Sekunden fuer ebenfalls 240
  Halbzuege. Unterschiedliche Partieverlaeufe begrenzen die Vergleichbarkeit.
  Das Labor nutzt fuer Abalone hoechstens vier Worker; die lokale Messung
  einzelner Referenzzuege zeigte hoeheren Durchsatz als mit zwei Workern.

### Bot-Labor-Anbindung

Die technische Anbindung bleibt vorhanden. Seit 2026-12-14 sind weitere
Bot-Labor-Messreihen auf Wunsch des Nutzers pausiert; die Botstaerke wird
zunaechst in normalen Partien manuell beurteilt. Die folgenden Laborwerte und
Zielbereiche sind vorlaeufige historische Planung, keine bestaetigte Kalibrierung.

- Abalone ist im Labor fuer manuelle Levelkalibrierung, Referenzpartien,
  Paarungsvergleiche und adaptive Messreihen registriert.
- Die Laborpartien verwenden den echten Abalone-Core. temporaere Profile und
  adaptive Messdaten bleiben vom gespeicherten Spielerprofil getrennt.
- Adaptive Reihen bieten Langsam/Normal/Schnell als Anpassungsfaktor
  (0,5/1,0/1,5); dieser Faktor steuert nur die Anpassung des Skills.
- Startseiten werden gespiegelt, damit beide Farben ausgeglichen getestet
  werden und weiterhin Schwarz den regelkonformen ersten Zug hat.
- Lange Partien werden nach 500 vollen Zuegen oder 1500 Aktionen als technische
  Abbrueche behandelt, nicht als Remis. Abalone nutzt hoechstens zwei Laborworker.
- Der vorlaeufige Referenzzielwert fuer Level 4 betraegt 40 % Siege mit einer
  Toleranz von +/- 5 Prozentpunkten. Das ist ein Startwert und muss mit
  ausgeglichenen Messreihen bestaetigt werden.
- Die optionale Zugqualitaetsdiagnose ist fuer Abalone noch nicht kalibriert,
  weil dafuer keine geprueften Referenzstellungen samt Zugrangfolge vorliegen.

## Aktueller Stand und verbleibende Arbeit

- Codepruefung, Regel-Core-, Bot-, Strategie- und Shared-State-Regressionen
  sind bestanden. Die Blockaderegel wurde zusaetzlich in der Browseroberflaeche
  fuer zwei Spieler, manuellen Bot und adaptiven Bot durchgespielt.
- Die Anleitung wurde an Regeln, Matchmodi, Botverhalten, Steuerung und
  Spielstandfunktionen angepasst und an das gemeinsame dunkle Kartenlayout
  angeglichen.
- Mobile Tests am Smartphone wurden bereits im Spielverlauf gemeldet. Eine
  vollstaendige Abschlussrunde fuer Setup und Partie in Portrait und Landscape,
  einschliesslich Vollbild und Rundenergebnis, ist in der Projektquelle nicht
  dokumentiert.
- Die Bot-Labor-Kalibrierung ist pausiert. Die vier manuellen Stufen und die
  adaptive Kurve werden vorerst in normalen Partien manuell beurteilt. Eine
  quantitative Staerkebestaetigung ist damit nicht beansprucht.

### Naechste sinnvolle Schritte

1. Anleitung und Spielansichten auf Desktop, Mobile Portrait und Landscape
   abschliessend auf Lesbarkeit und Bedienbarkeit pruefen.
2. Die manuellen Botstufen und den adaptiven Bot ueber mehrere normale Partien
   beobachten. Nur bei konkreten Auffaelligkeiten nachjustieren.
3. Vor einer Veroeffentlichung die Aufnahme in den gemeinsamen Spieleindex
   und die finale responsive Abnahme erledigen.
## Grenzen

## Match-Modus

- Das Setup-Feld „Match“ bietet „Einzelrunde“ und „Abwechselnd“.
- Abwechselnd zählt Rundensiege pro Person, zeigt Runde und Zwischenstand im
  Infobadge und tauscht die Farben zwischen den Runden.
- Im Botmodus tauscht auch der Bot die Farbe und beginnt, wenn er Schwarz hat.
- Matchanzeige, Farbwechsel und Rundenwechsel wurden im Browser manuell geprueft.

Die Regelregressionen und Botregression samt Cachevergleich liegen unter
`../../Tests/Abalone/`. Der Cachevergleich gilt fuer die Anfangsstellung und ist
keine allgemeine Performancegarantie. Mobile Portrait/Landscape und laengere
Botpartien sind noch nicht im Browser abgenommen.

## Regelquellen

- Asmodee, deutsche Abalone-Classic-Anleitung: https://asmodeeresources.blob.core.windows.net/media/germanyprod/Karriere/abalone-classic-3558380047698-regel.pdf
- Offizielle Regelübersicht: https://www.playabalone.com/en/pages/rules.html
- Recherche am 2026-12-04.

## Code-Review-Follow-up (2026-12-14)

- Die alten Testschalter fuer Original-Root-Suche und vollstaendige Blatt-Vorsortierung wurden entfernt. Die aktive exakte Root-Suche und Lazy Leaf Search bleiben unveraendert.
- Eine Seite ohne legale Zuege verliert; der Gewinner erhaelt den normalen
  Rundensiegpunkt. Die Bot-Suche bewertet Blockaden auch an der Suchgrenze
  als terminalen Sieg. Adaptive Staerkeaenderungen laufen ueber das regulaere
  Rundenergebnis ohne Sonderbonus.
- Aktueller einzelner Cachevergleich: 5.3% kuerzere Laufzeit in der
  Anfangsstellung und 2.2% im Mittelspiel. Der separate Transposition-Table-
  Vergleich zeigte 0 Treffer. Das sind einzelne, schwankende Messungen und
  keine belastbare allgemeine Performanceaussage.
- Die Browser-Integration wurde mit einer speicherpruefbaren Teststellung fuer
  2 Spieler, manuellen Bot und adaptiven Bot abgenommen. Der adaptive Bot erhielt
  dabei ausschliesslich die normale Ergebnisanpassung. Die Testseite
  `../../Tests/Abalone/blocked-position.html` laeuft ueber einen nur an
  `127.0.0.1` gebundenen Testserver auf Port 5501 und verwendet einen eigenen
  Origin; der Spielstand auf Port 5500 bleibt unangetastet.
