(function (root) {
    "use strict";

    const core = root.AbaloneAICore;

    function chooseAction(state, player = "white", level = 1, cache = null) {
        const profile = core.getManualProfile(level);
        return core.chooseDifficultyMove(state, player, profile, cache || core.createSearchCache());
    }

    function getThinkTime(level = 1) {
        const profile = core.getManualProfile(level);
        return Math.round(300 + profile.curve * 420);
    }

    root.AbaloneManualBot = Object.freeze({
        LEVELS: Object.freeze([1, 2, 3, 4]),
        chooseAction,
        getThinkTime
    });

    root.AbaloneReferenceBot = Object.freeze({
        chooseAction(state, player = "white", cache = null) {
            return chooseAction(state, player, "reference", cache);
        },
        getProfile() { return core.getManualProfile("reference"); }
    });
})(window);
