(function (root) {
    "use strict";

    const KEY = "andis-game-foundry-abalone-current-v1";
    let savingDisabled = false;

    function parseStored(raw) {
        if (!raw) return null;
        try { return JSON.parse(raw); } catch (_) { return null; }
    }

    function isSnapshot(value) {
        const cells = value?.state?.cells;
        const pushed = value?.state?.pushed;
        const captured = value?.state?.captured;
        const edges = ["top", "topRight", "bottomRight", "bottom", "bottomLeft", "topLeft"];
        return Boolean(value && typeof value === "object"
            && (value.gameId === undefined || value.gameId === "abalone")
            && (value.schemaVersion === undefined || value.schemaVersion === 1)
            && value.state && typeof value.state === "object"
            && cells && typeof cells === "object" && Object.keys(cells).length === 61
            && Object.values(cells).every((color) => color === null || color === "black" || color === "white")
            && ["black", "white"].includes(value.state.turn)
            && pushed && ["black", "white"].every((color) => Number.isInteger(pushed[color]) && pushed[color] >= 0 && pushed[color] <= 6)
            && captured && edges.every((edge) =>
                Array.isArray(captured[edge]) && captured[edge].every((color) => color === "black" || color === "white"))
            && ["black", "white"].every((color) => {
                const opponent = color === "black" ? "white" : "black";
                const count = edges.flatMap((edge) => captured[edge]).filter((item) => item === color).length;
                return count === pushed[opponent]
                    && Object.values(cells).filter((item) => item === color).length + count === 14;
            })
            && value.gameActive === true
            && value.settings && typeof value.settings === "object");
    }

    function save(state) {
        if (savingDisabled) return false;
        try {
            if (!isSnapshot(state) || state.gameId !== "abalone" || state.schemaVersion !== 1) return false;
            const serialized = JSON.stringify(state);
            if (!serialized) return false;

            root.localStorage.setItem(KEY, serialized);
            return root.localStorage.getItem(KEY) === serialized;
        } catch (_) {
            return false;
        }
    }

    function load() {
        try {
            const value = parseStored(root.localStorage.getItem(KEY));
            return isSnapshot(value) ? value : null;
        } catch (_) { return null; }
    }

    function clear() {
        let success = true;
        try { root.localStorage.removeItem(KEY); } catch (_) { success = false; }
        // Remove leftovers from versions that maintained a backup.
        try { root.localStorage.removeItem(`${KEY}-last-good`); } catch (_) { success = false; }
        return success;
    }

    function discard() {
        const success = clear();
        if (success) savingDisabled = true;
        return success;
    }

    root.AbaloneStorage = Object.freeze({ save, load, clear, discard });
})(window);
