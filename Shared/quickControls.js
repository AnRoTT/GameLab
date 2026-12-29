(function () {
    "use strict";
    const soundStatus = document.getElementById("soundToggle");
    const gear = document.getElementById("settingsToggle");
    if (!soundStatus || !window.AndisI18n) return;
    const icons = {
        globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
        sound: '<path d="M3 9h4l5-4v14l-5-4H3zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
        mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
        gear: '<path d="M10 3h4l.7 2.4 2 .9 2.2-1.2 2.1 3.6-1.8 1.8v2.9l1.8 1.8-2.1 3.6-2.2-1.2-2 .9L14 21h-4l-.7-2.5-2-.9-2.2 1.2L3 15.2l1.8-1.8v-2.9L3 8.7l2.1-3.6 2.2 1.2 2-.9z"/><circle cx="12" cy="12" r="3"/>'
    };
    const icon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[name] + '</svg>';
    const bar = document.createElement("div");
    bar.className = "foundry-quick-controls";
    document.body.append(bar);
    const globe = document.createElement("button");
    globe.type = "button";
    globe.className = "quick-control";
    globe.innerHTML = icon("globe");
    globe.setAttribute("aria-expanded", "false");
    globe.setAttribute("aria-controls", "quickLanguagePanel");
    const sound = document.createElement("button");
    sound.type = "button";
    sound.id = "soundToggle";
    sound.className = "quick-control";
    soundStatus.replaceWith(sound);
    bar.append(globe, sound);
    if (gear && !document.body.classList.contains("home-page")) {
        gear.classList.add("quick-control");
        gear.innerHTML = icon("gear");
        bar.append(gear);
    } else {
        gear?.remove();
    }
    const panel = document.createElement("div");
    panel.id = "quickLanguagePanel";
    panel.className = "quick-language-panel";
    panel.hidden = true;
    panel.setAttribute("role", "group");
    const options = [["de", "Deutsch"], ["en", "English"]].map(([value, name]) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = name;
        button.addEventListener("click", () => {
            window.AndisI18n.setLanguage(value);
            close(true);
        });
        panel.append(button);
        return [value, button];
    });
    bar.append(panel);
    function close(focus) {
        panel.hidden = true;
        globe.setAttribute("aria-expanded", "false");
        if (focus) globe.focus();
    }
    function refresh() {
        const t = window.AndisI18n.t;
        globe.title = t("language.label");
        globe.setAttribute("aria-label", t("language.label"));
        panel.setAttribute("aria-label", t("language.label"));
        for (const [value, button] of options) button.setAttribute("aria-pressed", String(value === window.AndisI18n.getLanguage()));
        const muted = Boolean(window.AndisSound?.muted);
        sound.innerHTML = icon(muted ? "mute" : "sound");
        sound.title = t(muted ? "sound.enable" : "sound.disable");
        sound.setAttribute("aria-label", sound.title);
        sound.setAttribute("aria-pressed", String(!muted));
        if (gear) gear.innerHTML = icon("gear");
    }
    globe.addEventListener("click", () => {
        const open = panel.hidden;
        panel.hidden = !open;
        globe.setAttribute("aria-expanded", String(open));
        if (open) options.find(([value]) => value === window.AndisI18n.getLanguage())?.[1].focus();
    });
    sound.addEventListener("click", () => {
        window.AndisSound?.toggle();
        refresh();
    });
    document.addEventListener("click", event => { if (!bar.contains(event.target)) close(false); });
    bar.addEventListener("keydown", event => {
        if (event.key === "Escape" && !panel.hidden) {
            event.preventDefault();
            event.stopPropagation();
            close(true);
        }
    });
    window.addEventListener("foundry:languagechange", refresh);
    window.AndisQuickControls = Object.freeze({ refresh });
    refresh();
})();
