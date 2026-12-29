(function (root) {
    "use strict";

    let timer = null;
    const pendingActions = new Set();

    function ensureNotice() {
        let notice = document.getElementById("savedGameNotice");
        if (notice) return notice;

        notice = document.createElement("div");
        notice.id = "savedGameNotice";
        notice.className = "saved-game-notice";
        notice.setAttribute("role", "status");
        notice.setAttribute("aria-live", "polite");
        notice.hidden = true;
        document.body.appendChild(notice);
        return notice;
    }

    function hide() {
        if (timer) window.clearTimeout(timer);
        timer = null;
        for (const action of pendingActions) window.clearTimeout(action);
        pendingActions.clear();
        const notice = document.getElementById("savedGameNotice");
        if (notice) notice.hidden = true;
    }

    function show(message = window.AndisI18n?.t("storage.saved") || "Spiel gespeichert", duration = 1000, onComplete) {
        const notice = ensureNotice();
        if (timer) window.clearTimeout(timer);
        notice.textContent = message;
        notice.hidden = false;
        timer = window.setTimeout(() => {
            timer = null;
            notice.hidden = true;
        }, duration);
        if (typeof onComplete === "function") {
            const action = window.setTimeout(() => {
                pendingActions.delete(action);
                onComplete();
            }, duration);
            pendingActions.add(action);
        }
    }

    root.AndisSavedGameNotice = Object.freeze({ show, hide });
})(window);
