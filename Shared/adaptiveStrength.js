(() => {
    function set(fill, percentage, shouldAnimate = false) {
        if (!fill) return;

        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (shouldAnimate && !reducedMotion) {
            fill.style.transition = "none";
            fill.style.width = "0%";
            void fill.offsetWidth;
            fill.style.removeProperty("transition");
        }

        fill.style.width = `${percentage}%`;
    }

    window.FoundryAdaptiveStrength = Object.freeze({ set });
})();
