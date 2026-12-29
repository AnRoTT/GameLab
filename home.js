(function () {
    "use strict";
    const i18n = window.AndisI18n;
    i18n.register("de", {
        "home.library":"SPIELEBIBLIOTHEK", "home.subtitle":"Wähle ein Spiel und leg los.",
        "home.count":"{count} Spiele", "home.menu":"Spieleauswahl",
        "home.connect":"Verbinde vier Steine", "home.abalone":"Dränge Kugeln über den Rand",
        "home.dame":"Schlage gegnerische Steine und bilde Damen",
        "home.muehle":"Bilde Mühlen und blockiere den Gegner",
        "home.othello":"Mehrheit durch geschicktes Wenden", "home.quarto":"Vier Eigenschaften, ein Ziel",
        "home.sudoku":"Logik für eine Person", "home.ttt":"Schnelles Strategiespiel",
        "home.connectName":"4 Gewinnt", "home.dameName":"Deutsche Dame", "home.muehleName":"Mühle"
    });
    i18n.register("en", {
        "home.library":"GAME LIBRARY", "home.subtitle":"Choose a game and get started.",
        "home.count":"{count} games", "home.menu":"Game selection",
        "home.connect":"Connect four pieces", "home.abalone":"Push marbles off the board",
        "home.dame":"Capture opposing pieces and crown kings",
        "home.muehle":"Form mills and block your opponent",
        "home.othello":"Flip discs to gain the majority", "home.quarto":"Four attributes, one goal",
        "home.sudoku":"Single-player logic puzzle", "home.ttt":"Quick strategy game",
        "home.connectName":"Connect Four", "home.dameName":"German Draughts", "home.muehleName":"Nine Men's Morris"
    });
    const apply = () => {
        i18n.apply();
        const count = document.querySelectorAll(".menu-item").length;
        document.querySelector(".home-game-count").textContent = i18n.t("home.count", { count });
    };
    window.addEventListener("foundry:languagechange", apply);
    apply();
})();
