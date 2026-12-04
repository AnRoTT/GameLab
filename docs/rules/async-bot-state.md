# Async und Bot-State

Jeder verzögerte Botzug, Pass, Wechsel oder Animation braucht eine sichere
Abbruch- und Invalidierungsprüfung. Bei Reset, Abbruch, neuer Runde und
Matchende müssen Timer gecleart und veraltete Callbacks wirkungslos werden.

Die Spiele unterscheiden sich: Othello und 4Gewinnt führen explizite Timer-
bzw. Token-Verwaltung; Quarto löscht den Bot-Timer vor relevanten Übergängen;
TicTacToe verwaltet Bot- und Countdown-Timer. Das konkrete Verhalten vor jeder
Änderung im jeweiligen Spiel prüfen.
