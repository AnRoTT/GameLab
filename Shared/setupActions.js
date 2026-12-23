(function (root) {
    "use strict";
    function animateStartButtonToCenter(button, previousRect) {
        if (!button || !previousRect || root.matchMedia("(prefers-reduced-motion: reduce)").matches
            || typeof button.animate !== "function") return;
        const offsetX = previousRect.left - button.getBoundingClientRect().left;
        if (Math.abs(offsetX) < 1) return;
        button.animate(
            [{ transform: `translateX(${offsetX}px)` }, { transform: "translateX(0)" }],
            { duration: 240, easing: "cubic-bezier(.2,.8,.2,1)" }
        );
    }
    root.AndisSetupActions = Object.freeze({ animateStartButtonToCenter });
})(window);
