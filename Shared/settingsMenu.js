(function () {
    "use strict";
    const toggle = document.getElementById("settingsToggle");
    const panel = document.getElementById("extraSettings");
    const backdrop = document.getElementById("settingsBackdrop");
    if (!toggle || !panel || !backdrop) return;

    document.getElementById("mobileSettingsBack")?.addEventListener("click", () => {
        window.AndisSound?.playUiClick?.();
    });

    let historyMarkerActive = false;
    let previouslyFocused = null;

    const applyClose = () => {
        panel.hidden = true;
        backdrop.hidden = true;
        document.body.classList.remove("settings-open");
        toggle.setAttribute("aria-expanded", "false");
        resetDeleteFlow?.();
        previouslyFocused?.focus?.();
        previouslyFocused = null;
    };
    const close = () => {
        if (historyMarkerActive) {
            history.back();
            return;
        }
        applyClose();
    };
    toggle.addEventListener("click", () => {
        if (!panel.hidden) {
            window.AndisSound?.playUiClick?.();
            return close();
        }
        window.AndisSound?.playUiClick?.();
        previouslyFocused = document.activeElement;
        window.AndisMobileLayout?.fullscreenController?.update();
        panel.hidden = false;
        backdrop.hidden = false;
        document.body.classList.add("settings-open");
        toggle.setAttribute("aria-expanded", "true");
        history.pushState({ settingsDialog: true }, "", location.href);
        historyMarkerActive = true;
        document.getElementById("settingsClose")?.focus();
    });
    backdrop.addEventListener("click", close);
    document.getElementById("settingsClose")?.addEventListener("click", close);
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !panel.hidden) {
            event.preventDefault();
            close();
            return;
        }
        if (event.key === "Tab" && !panel.hidden) {
            const focusable = [...panel.querySelectorAll("button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled])")].filter(element => !element.closest("[hidden]"));
            if (!focusable.length) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        }
    });
    window.addEventListener("popstate", () => {
        if (!historyMarkerActive) return;
        historyMarkerActive = false;
        applyClose();
    });

    const soundButton = document.getElementById("settingsSound");
    document.getElementById("setupExtraSettingsToggle")?.addEventListener("click", () => toggle.click());
    const updateSound = () => {
        if (!soundButton) return;
        const muted = Boolean(window.AndisSound?.muted);
        soundButton.textContent = muted ? "🔇 Sound aus" : "🔊 Sound an";
        soundButton.setAttribute("aria-pressed", String(muted));
    };
    soundButton?.addEventListener("click", () => {
        window.AndisSound?.toggle();
        window.AndisSound?.playUiClick?.();
        updateSound();
    });
    updateSound();

    // Gemeinsamer Löschdialog für alle Spiele. Die jeweilige Seite liefert nur
    // den Namen ihres Storage-Moduls über data-game-storage.
    const closeButton = document.getElementById("settingsClose");
    const fullscreenController = window.AndisMobileLayout?.fullscreenController;
    if (fullscreenController && closeButton) {
        const fullscreenButton = document.createElement("button");
        fullscreenButton.id = "settingsFullscreen";
        fullscreenButton.className = "settings-action";
        fullscreenButton.type = "button";
        fullscreenButton.hidden = true;
        closeButton.before(fullscreenButton);
        fullscreenController.addButton(fullscreenButton, { mobileOnly: true });
    }
    const hasPlayerValues = Boolean(document.body.dataset.adaptiveBot);
    const storage = window[document.body.dataset.gameStorage];

    const deleteButton = document.createElement("button");
    deleteButton.id = "deleteDataButton";
    deleteButton.className = "settings-action danger";
    deleteButton.type = "button";
    deleteButton.textContent = "Löschen …";
    closeButton?.before(deleteButton);

    const choicePanel = document.createElement("div");
    choicePanel.id = "deleteChoicePanel";
    choicePanel.className = "reset-confirm";
    choicePanel.hidden = true;
    choicePanel.innerHTML = `<p>Was möchtest du löschen?</p>
        <div><button class="settings-action danger" type="button" data-delete-kind="player">Spielerwerte</button>
        <button class="settings-action danger" type="button" data-delete-kind="state">Spielstände</button></div>
        <button id="deleteCancel" class="settings-action" type="button">Abbrechen</button>`;
    closeButton?.before(choicePanel);

    const confirmPanel = document.createElement("div");
    confirmPanel.id = "deleteConfirmPanel";
    confirmPanel.className = "reset-confirm";
    confirmPanel.hidden = true;
    confirmPanel.innerHTML = `<p id="deleteConfirmText"></p>
        <div><button id="deleteConfirmCancel" class="settings-action" type="button">Abbrechen</button>
        <button id="deleteConfirmButton" class="settings-action danger" type="button">Ja, löschen</button></div>`;
    closeButton?.before(confirmPanel);

    const resetDeleteFlow = () => {
        choicePanel.hidden = true;
        confirmPanel.hidden = true;
        deleteButton.hidden = false;
        if (soundButton) soundButton.hidden = false;
        if (closeButton) closeButton.hidden = false;
    };
    const showDeleteChoices = () => {
        deleteButton.hidden = true;
        if (soundButton) soundButton.hidden = true;
        if (closeButton) closeButton.hidden = true;
        choicePanel.hidden = false;
        confirmPanel.hidden = true;
    };

    const playClick = () => window.AndisSound?.playUiClick?.();
    const resetPlayerValues = () => {
        const { adaptiveBot, profileCore, profileObject, profileUi, playerStorageKeys } = document.body.dataset;
        const keys = (playerStorageKeys || "").split(/\s+/).filter(Boolean);
        if (!keys.length || typeof window[adaptiveBot]?.clearPersistentState !== "function"
            || (profileCore && typeof window[profileCore]?.clearPlayerProfile !== "function")
            || (profileObject && !window[profileObject])) return false;
        try {
            for (const key of keys) window.localStorage.removeItem(key);
            if (keys.some(key => window.localStorage.getItem(key) !== null)) return false;
            window[adaptiveBot].clearPersistentState(35);
            if (profileCore) window[profileCore].clearPlayerProfile(profileObject ? window[profileObject] : undefined);
            if (profileUi) window[profileUi]?.(35);
            return true;
        } catch (_) { return false; }

    };

    if (!hasPlayerValues) choicePanel.querySelector('[data-delete-kind="player"]')?.remove();
    deleteButton.addEventListener("click", () => {
        playClick();
        showDeleteChoices();
    });
    choicePanel.querySelectorAll("button").forEach(button => button.addEventListener("click", () => {
        playClick();
        if (button.id === "deleteCancel") {
            resetDeleteFlow();
            return;
        }
        const kind = button.dataset.deleteKind;
        document.getElementById("deleteConfirmText").textContent = kind === "player"
            ? "Spielerwerte wirklich löschen?"
            : "Spielstände wirklich löschen?";
        choicePanel.hidden = true;
        confirmPanel.hidden = false;
        confirmPanel.dataset.deleteKind = kind;
    }));
    document.getElementById("deleteConfirmCancel")?.addEventListener("click", () => {
        playClick();
        confirmPanel.hidden = true;
        choicePanel.hidden = false;
    });
    document.getElementById("deleteConfirmButton")?.addEventListener("click", () => {
        playClick();
        const kind = confirmPanel.dataset.deleteKind;
        resetDeleteFlow();
        close();
        if (kind === "player") {
            if (!resetPlayerValues()) {
                window.AndisSavedGameNotice?.show?.("Löschen fehlgeschlagen. Bitte erneut versuchen.", 3000);
                return;
            }
            window.AndisSavedGameNotice?.show?.("Spielerwerte gelöscht");
            return;
        }
        if (storage?.discard?.() !== true) {
            window.AndisSavedGameNotice?.show?.("Löschen fehlgeschlagen. Bitte erneut versuchen.", 3000);
            return;
        }
        window.AndisSavedGameNotice?.show?.("Spielstände gelöscht", 1000, () => window.location.reload());
    });
    closeButton?.addEventListener("click", playClick);
})();
