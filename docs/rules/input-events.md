# Input und Events

Bei Änderungen an Eingaben alle verwendeten Wege prüfen: Click, Pointer,
Touch, Keyboard, Fokus und Browser-Zurück. Sicherstellen, dass ein Zug nur in
einem gültigen Zustand möglich ist, keine doppelte Aktion entsteht und Listener
nicht mehrfach registriert werden.

Die aktuelle Implementierung verwendet je nach Spiel Click-, Pointer- und
Keyboard-Handler. Das ist eine Prüfanforderung, kein Beleg für einen Fehler.
Ungeklärte Doppelereignisse als Proposal dokumentieren und reproduzieren,
bevor eine Regel daraus wird.

Bei Tastaturbedienung sind ausschließlich bedienbare Spielaktionen
fokussierbar; die sichtbare Tastaturmarkierung erscheint nicht bei reiner
Maus- oder Touchbedienung. Nach Neuzeichnung und Botzug muss das Spiel mit
der Tastatur weiter bedienbar sein. Enter und Leertaste bestätigen passende
Aktionen. Dialoge halten ihren Fokus und geben ihn beim Schließen zurück.
