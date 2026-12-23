(function () {
    "use strict";

    const DEFAULT_OPENING_DELAY = 800;

    // Each game supplies its own manual/adaptive think time. The shared rule
    // only enforces a minimum pause for the first bot action of a round.
    window.getBotMoveDelay = function (thinkTime, isOpeningMove = false, openingDelay = DEFAULT_OPENING_DELAY) {
        const safeThinkTime = Math.max(0, Number(thinkTime) || 0);
        const safeOpeningDelay = Math.max(0, Number(openingDelay) || DEFAULT_OPENING_DELAY);
        return isOpeningMove ? Math.max(safeThinkTime, safeOpeningDelay) : safeThinkTime;
    };

    // Start the visible think-time budget before synchronous bot search. Once
    // search finishes, callers wait only for the unspent part of that budget.
    window.createBotThinkBudget = function (thinkTime) {
        const duration = Math.max(0, Number(thinkTime) || 0);
        const startedAt = performance.now();
        return Object.freeze({
            remaining() { return Math.max(0, duration - (performance.now() - startedAt)); }
        });
    };

    // Each game owns its timers; this only invalidates callbacks from earlier turns.
    window.createBotTurnGuard = function () {
        let generation = 0;
        return Object.freeze({
            next() { generation += 1; return generation; },
            invalidate() { generation += 1; },
            isCurrent(token) { return token === generation; }
        });
    };

    window.BOT_OPENING_DELAY = DEFAULT_OPENING_DELAY;
})();
