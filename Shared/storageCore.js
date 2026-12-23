(function (root) {
    "use strict";
    function create(options) {
        const getKey = typeof options.key === "function" ? options.key : () => options.key;
        const legacyKeys = options.legacyKeys || [];
        let savingDisabled = false;
        function read(key) {
            try { const raw = root.localStorage.getItem(key); return raw ? JSON.parse(raw) : null; }
            catch (_) { return null; }
        }
        return Object.freeze({
            save(value) {
                if (savingDisabled) return false;
                try { root.localStorage.setItem(getKey(), JSON.stringify(value)); return true; }
                catch (_) { return false; }
            },
            load() {
                const current = read(getKey());
                if (current) return current;
                for (const key of legacyKeys) { const value = read(key); if (value) return value; }
                return null;
            },
            discard() {
                const success = this.clear();
                if (success) savingDisabled = true;
                return success;
            },
            clear() {
                let success = true;
                for (const key of [getKey(), ...legacyKeys]) {
                    try { root.localStorage.removeItem(key); } catch (_) { success = false; }
                }
                return success;
            }
        });
    }
    root.AndisStorage = Object.freeze({ create });
})(window);
