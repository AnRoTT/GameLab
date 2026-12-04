# Zentrales Regelwerk für Bot-Difficulty

## Zweck

Alle Spiele mit Bots verwenden dieselbe Grundlogik zur Berechnung der Bot-Stärke. Die
Spielregeln, Bewertungsfunktionen und Suchalgorithmen bleiben im jeweiligen
Spiel-Core.

## Manuelle Bots

Manuelle Bots haben die festen Stufen L1 bis L4. Jedes Spiel darf die
Rohstärken seiner Stufen selbst kalibrieren. Die Level-Profile enthalten aber
nur `strength` und keine Suchparameter.

Nicht in Level-Profilen hinterlegen:

- `depth`
- `minDepth` oder `maxDepth`
- `minimaxChance` oder `searchChance`
- `randomChance`
- `errorRate`

Diese Werte werden aus der zentralen Kurve berechnet. Der Referenz-Bot wird
separat mit `mode: "reference"` und `strength: 1.0` erzeugt.

## Adaptive Bots

Der adaptive Bot verwendet keinen festen Level-Wert. Er arbeitet mit einem
dynamischen Skill-Wert, der nach abgeschlossenen Runden angepasst wird. Das
Spielerprofil und die Lernlogik bleiben im jeweiligen Adaptive-Bot.

Die zentrale Difficulty-Berechnung wandelt den aktuellen Skill-Wert in Kurve,
Suchstärke, Fehlerwahrscheinlichkeit, Zufall und taktische Genauigkeit um.

Die Anpassung des adaptiven Skill-Werts folgt ebenfalls einer gemeinsamen
Policy. Das jeweilige Spiel liefert nur sein Grunddelta (einschließlich seiner
eigenen Profil- und Leistungsbewertung). `SharedDifficulty.applyAdaptiveSkillDelta`
skaliert dieses Delta über eine geglättete Kurve von Faktor 1,6 bei Skill 10
bis Faktor 0,4 bei Skill 100 und begrenzt das Ergebnis auf den gemeinsamen
Skill-Bereich.

Die ersten zwei aufeinanderfolgenden Remis bleiben neutral. Ab dem dritten
Remis wird ein gemeinsames Grunddelta von `+1` verwendet; spielinterne
Profilkorrekturen dürfen bei Remis keinen zusätzlichen Skill-Delta erzeugen.

Als gemeinsames Grunddelta gelten für alle adaptiven Spiele `+4` bei einem
Spielersieg und `-3` bei einem Bot-Sieg. Spielabhängige Leistungs- und
Profilkorrekturen dürfen diese Basis feinjustieren, dürfen die Richtung aber
nicht umkehren: Ein Bot-Sieg muss immer ein negatives Skill-Delta ergeben.

## Zentrale Berechnung

Die zentrale Funktion berechnet mindestens:

```text
strength
curve
searchChance
randomChance
errorRate
tacticalAccuracy
depth oder depth range
```

Die Kurve darf unten, in der Mitte und oben abgeflacht werden. Die konkrete
Kurvenform wird zentral gepflegt und nicht in den Spielen dupliziert.

## Such-Tiefe

Die Level liefern niemals direkt eine Minimax-Tiefe.

Wenn ein Spiel variable Suchtiefe verwendet, übergibt es spielabhängige
Suchgrenzen über eine verpflichtende `searchConfig`:

```js
{
    supportsMinimax: true,
    minDepth: 1,
    maxDepth: 4,
    fixedDepth: null
}
```

`minDepth` und `maxDepth` werden vollständig vom Spiel vorgegeben. Der
Difficulty-Core setzt dafür keine spielbezogenen Tiefenwerte voraus oder ein.
Es gilt:

```text
0 <= minDepth <= maxDepth
```

Tiefe `0` ist gültig. Wenn `supportsMinimax` auf `false` steht, liefert der
Difficulty-Core `depth: 0` und `searchChance: 0`.

Die zentrale Funktion berechnet innerhalb der vom Spiel übergebenen Grenzen
eine Dezimal-Tiefe. `fixedDepth` ist optional und muss innerhalb dieser
Grenzen liegen. Die Spielkerne dürfen diesen Wert nicht auf eine einzelne
Ganzzahl runden oder zufällig auf `floor`/`ceil` umschalten.

Die Minimax-Suche verarbeitet den Nachkommaanteil an der Suchgrenze weich:
Der Bewertungswert der niedrigeren und der nächsthöheren Suchstufe wird mit
dem entsprechenden Anteil gemischt. Dadurch entsteht kein harter Sprung von
Tiefe 3 auf Tiefe 4. Diese Regel gilt für manuelle und adaptive Bots in jedem
Spiel mit Minimax oder Alpha-Beta-Suche.

Verbindlicher Umsetzungsstandard: Die Verarbeitung von `lowDepth`,
`highDepth` und `fraction` wird zentral in `Shared/difficultyCore.js`
bereitgestellt. Die einzelnen Spielkerne dürfen keine eigene
`depth < 1`-Übergangslogik, keine eigene `floor`-/`ceil`-Zufallsumschaltung
und keinen eigenen allgemeinen Depth-Übergang daneben führen. Die
spielabhängigen `minDepth`-/`maxDepth`-Grenzen bleiben erlaubt. Ein historischer
Migrationsplan kann lokal unter `docs/planning/depth-standard.md` vorliegen.

Für bewertete Zuglisten steht zusätzlich `SharedDifficulty.selectSoftCandidate`
zur Verfügung. Die Funktion normalisiert zunächst die Bewertungsabstände und
verwendet anschließend eine aus der Kurve abgeleitete Temperatur. Bei der
Referenz wird der beste Kandidat deterministisch gewählt; darunter nimmt die
Kandidatenbreite kontinuierlich zu. Spielkerne liefern nur noch die
spielbezogenen Bewertungen.

Wenn ein Spiel aus Kalibrierungsgründen eine globale feste Tiefe verwendet,
darf diese außerhalb der Level-Profile definiert werden. Sie darf nicht je
Level unterschiedlich eingetragen werden.

Beispiel Vier gewinnt:

```js
{
    fixedDepth: 3
}
```

Das ist eine spielweite Suchregel und keine Level-Eigenschaft.

Fehlt `searchConfig` oder ist sie ungültig, muss der Difficulty-Core einen
klaren Fehler ausgeben. Er darf keine eigene spielbezogene Tiefe einsetzen.
Ungültig sind insbesondere ein fehlendes `supportsMinimax`, nicht-ganzzahlige
oder negative Tiefenwerte, `maxDepth < minDepth` sowie ein `fixedDepth` außer-
halb des erlaubten Bereichs.

Die allgemeine Schnittstelle lautet:

```js
SharedDifficulty.createProfile({
    mode,
    strength,
    skill,
    searchConfig: {
        supportsMinimax,
        minDepth,
        maxDepth,
        fixedDepth
    },
    tacticalValues,
    playerProfile,
    gameContext
});
```

Fehlende optionale Werte dürfen den Core nicht unterbrechen. `tacticalValues`
und `gameContext` fallen auf neutrale leere Objekte zurück; `playerProfile` darf
`null` sein.

## Zuständigkeit der Spiele

Im jeweiligen Spiel-Core bleiben:

- gültige Züge,
- Zustandsänderungen,
- Gewinnprüfung,
- Bewertungsfunktion,
- Minimax-/Alpha-Beta-Implementierung.

Das Spiel darf eigene taktische Parameter und Habit-Gewichte liefern. Die
allgemeinen Difficulty-Parameter werden jedoch zentral berechnet.
Spielinterne Score-Normalisierung oder kurvenabhängige Score-Verstärkung ist
zulässig, wenn sie keine Kandidaten hart entfernt und die zentrale Auswahl-
Schnittstelle unverändert verwendet.

## Habits und Spieltaktik

Die Definition und Berechnung eines Habits bleibt immer im jeweiligen
Spiel-Core. Die zentrale Difficulty-Funktion entscheidet nur, wie stark der
Habit eingesetzt wird.

Beispiel:

```text
Shared/difficultyCore.js:
- habitInfluence
- tacticalAccuracy
- Such- und Fehlerparameter

Othello/aiCore.js:
- Ecken bewerten
- Kanten bewerten
- Mobilität bewerten
- Positionsmuster bewerten
```

Die zentrale Funktion darf keine spielbezogenen Regeln kennen. Umgekehrt darf
ein Spiel-Core keine eigene allgemeine Difficulty-Kurve neben der zentralen
Funktion berechnen.


## Prüfung für neue Spiele

Jedes neue Spiel muss für L1 bis L4, Adaptive und Reference geprüft werden.

Dabei ist sicherzustellen:

- `strength` und `curve` bleiben getrennt.
- Level-Profile enthalten keine feste Minimax-Tiefe.
- Minimax-/Alpha-Beta-Tiefe wird innerhalb der vom Spiel übergebenen
  `searchConfig` zentral berechnet.
- Der Referenz-Bot verwendet Stärke 1.0, keine Zufallsfehler und volle Suche.
- Manuelle Bots verwenden kein gelerntes Spielerprofil.
- Adaptive Bots dürfen Spielerprofil und Rundenresultate verwenden.
