(function (root) {
    "use strict";

    const storageKey = "andis-game-foundry-language-v1";
    const dictionaries = Object.create(null);
    const supported = ["de", "en"];
    let saved;
    try { saved = root.localStorage.getItem(storageKey); } catch (_) { /* Storage is optional. */ }
    const browserLanguage = (root.navigator.language || "").toLowerCase().split(/[-_]/)[0];
    let language = supported.includes(saved) ? saved : supported.includes(browserLanguage) ? browserLanguage : "en";

    function translate(key, values = {}) {
        const template = dictionaries[language]?.[key] ?? dictionaries.en?.[key];
        if (typeof template !== "string") return key;
        return template.replace(/\{(\w+)\}/g, (match, name) =>
            Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : match);
    }

    function register(locale, entries) {
        dictionaries[locale] = Object.assign(dictionaries[locale] || Object.create(null), entries);
    }

    function setLanguage(next) {
        if (!supported.includes(next)) return false;
        language = next;
        try { root.localStorage.setItem(storageKey, language); } catch (_) { /* Keep selection for this page. */ }
        document.documentElement.lang = language;
        root.dispatchEvent(new CustomEvent("foundry:languagechange", { detail: { language } }));
        return true;
    }

    root.addEventListener("storage", event => {
        if (event.key !== storageKey || !supported.includes(event.newValue) || event.newValue === language) return;
        language = event.newValue;
        document.documentElement.lang = language;
        root.dispatchEvent(new CustomEvent("foundry:languagechange", { detail: { language } }));
    });

    function apply(container = document) {
        container.querySelectorAll("[data-i18n]").forEach(element => {
            const label = element.querySelector(":scope > .button-label");
            (label || element).textContent = translate(element.dataset.i18n);
        });
        container.querySelectorAll("[data-i18n-aria]").forEach(element => element.setAttribute("aria-label", translate(element.dataset.i18nAria)));
        container.querySelectorAll("[data-i18n-title]").forEach(element => element.setAttribute("title", translate(element.dataset.i18nTitle)));
    }

    document.documentElement.lang = language;
    root.AndisI18n = Object.freeze({ register, t: translate, setLanguage, apply, getLanguage: () => language });
})(window);
