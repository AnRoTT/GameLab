# Workflow: Zentrale Lessons-Learned-Datenbank

Dieser Workflow übernimmt den Lessons-Learned-Baustein für Projekte unter
`DEV/`. Er gilt gemeinsam mit den Projektregeln in `DEV/AGENTS.md` und gewährt
keinen zusätzlichen Laufwerks-, Mount- oder Schreibzugriff.

## Datenbank verwenden

Bei einer Aufgabe, für die frühere Fehlererfahrungen relevant sein könnten:

1. Prüfe, ob die zentrale Datenbank am konfigurierten Pfad dieser
   Arbeitsumgebung tatsächlich lesbar ist. Standardpfad ist
   `F:\Lessons Learned`; nutze einen abweichenden Pfad nur, wenn er für diese
   Arbeitsumgebung ausdrücklich konfiguriert wurde.
2. Ist der Pfad nicht vorhanden oder nicht zugänglich, benenne diese Grenze.
   Behaupte keinen Abruf und rekonstruiere keine Einträge aus Erinnerung.
3. Suche in `INDEX.md` oder `08_Index/lessons.json` gezielt nach wenigen
   passenden Lessons anhand von Aufgabe, Technologie und Fehlerbild. Lade
   nicht pauschal die ganze Datenbank.
4. Lies passende Dateien unter `02_Lessons/` und, soweit für die Aufgabe
   relevant, verknüpfte Belege unter `07_Source_Register/Belege/`.
5. Berücksichtige Status, Evidenzgrad, Gültigkeitsbereich, Voraussetzungen
   und Grenzen. `Reviewed` oder `Validated` ist keine pauschale Freigabe;
   `Draft`/`E0` ist eine unbestätigte Hypothese.
6. Verwende Datenbankwissen als gezielten Prüfhinweis. Projektziele,
   Nutzeranweisungen und projektspezifische Regeln bleiben maßgeblich.

## Fehler nachvollziehbar erfassen

Wenn während der Entwicklung ein tatsächlicher Fehler auftritt, halte soweit
vorhanden fest:

- beobachtetes und erwartetes Verhalten;
- Reproduktionsschritte, Bedingungen, betroffene Versionen und Umgebung;
- Ursache, klar getrennt von Vermutungen;
- Korrektur und Ergebnis;
- Regressionstest oder sonstigen Validierungsnachweis;
- bekannte Grenzen und noch offene Prüfungen.

Erfinde fehlende Angaben nicht: kennzeichne sie als unbekannt oder nicht
erhoben. Sichere keine Passwörter, Schlüssel, Tokens, vertraulichen
personenbezogenen Daten oder sonstigen Geheimnisse in Lessons, Logs oder
Auszügen.

## Kandidaten für neue Lessons

Am Ende der Aufgabe prüfe, ob eine wiederverwendbare Erfahrung aus einem
Problem und dessen nachvollziehbarer Ursache und/oder Lösung entstanden ist.
Eine konkrete, offene und überprüfbare Problemhypothese darf als Kandidat
benannt werden, muss aber klar unbestätigt bleiben.

Keine Kandidaten sind bloße Feature-Ideen, mögliche Paket- oder
Versionsupdates, allgemeine TODOs oder hypothetische Risiken ohne beobachteten
Problemfall. Projektspezifische Einzelheiten bleiben in der Projektquelle.
Ein zentraler Kandidat muss zusätzlich ohne Ursprungsprojekt verständlich sein.

## Rückführung in den zentralen Arbeitsbereich

- Schreibe aus `DEV/` heraus nicht direkt in `F:\Lessons Learned`. Ändere dort
  keine IDs, Lessons, Indizes oder Register.
- Übergib einen geeigneten neuen oder geänderten Kandidaten mit genauer
  Projektquelle und Abschnitt/Zeilen, Auswertungsdatum, Symptom, Ursache,
  Lösung, Beleglage und Grenzen an den zentralen Lessons-Learned-Arbeitsbereich.
  Ein bloßer Link auf eine Projektdatei genügt für die autarke Datenbank nicht.
- Ist der zentrale Ordner aus der Projektumgebung nicht erreichbar, erstelle
  keinen Schein-Eintrag und verändere keine zentrale Datei. Gib stattdessen
  den vollständigen Kandidatentext und erlaubte, datenschutzgeprüfte
  Belegpassagen zur Übertragung und Prüfung weiter. Weise auf nicht verfügbare
  Originalbelege hin.
- Im zentralen Arbeitsbereich wird der Kandidat geprüft und mit vorhandenen
  Lessons konsolidiert. Nur belegte Erkenntnisse werden aufgenommen. Dort
  werden ID, Status und Evidenzgrad vergeben sowie eigenständiger Text und ein
  datenschutzgeprüfter lokaler Beleg angelegt.
- Relevante Originalpassagen oder eigenständige Kopien im lokalen Beleg
  erhalten Herkunft, Prüfsumme soweit sinnvoll, Datum und Beweisgrenzen.
  Fehlende Screenshots, Medien, Tests oder Laufzeitumgebungen dürfen nicht als
  vorhanden oder reproduzierbar dargestellt werden.
- Im zentralen Arbeitsbereich werden außerdem `INDEX.md`,
  `08_Index/lessons.json`, Quellen-/Belegregister und Integritätsmanifest
  synchronisiert. IDs werden niemals wiederverwendet.

Diese Regeln halten die Datenbank projektübergreifend nutzbar und zugleich
autark, auch wenn ein Ursprungsprojekt archiviert wird.
