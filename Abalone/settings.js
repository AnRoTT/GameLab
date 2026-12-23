(function (root) {
    "use strict";

    root.AbaloneSettings = Object.freeze({
        manualStrengths: Object.freeze({
            1: 0.68,
            2: 0.77,
            3: 0.86,
            4: 0.96,
            reference: 1.0
        }),
        difficulty: Object.freeze({
            minSearchChance: 0.08,
            maxSearchChance: 1.0,
            minRandomness: 0.05,
            maxRandomness: 0.72,
            minErrorRate: 0.02,
            maxErrorRate: 0.28
        }),
        // Levelabhaengige Gewichte fuer die spielbezogene Stellungsevaluation.
        // Gruppenaufteilung, Gruppenflucht und Angriffsflexibilitaet erweitern
        // die Abalone-Bewertung; Material und Sieg bleiben vorrangig.
        // Die Difficulty-Kurve interpoliert im aiCore zwischen min und max.
        strategyWeightBands: Object.freeze({
            center: Object.freeze({ min: 0.55, max: 1.0 }),
            cohesion: Object.freeze({ min: 0.45, max: 1.0 }),
            edgeSafety: Object.freeze({ min: 0.25, max: 1.0 }),
            mobility: Object.freeze({ min: 0.2, max: 0.85 }),
            pushPotential: Object.freeze({ min: 0.3, max: 1.0 }),
            isolation: Object.freeze({ min: 0.45, max: 0.9 }),
            confinement: Object.freeze({ min: 0.35, max: 0.75 }),
            attackSetup: Object.freeze({ min: 0.12, max: 0.35 }),
            groupSeparation: Object.freeze({ min: 0.2, max: 0.55 }),
            groupEscape: Object.freeze({ min: 0.3, max: 0.65 }),
            attackFlexibility: Object.freeze({ min: 0.15, max: 0.4 }),
            threatInterruption: Object.freeze({ min: 0.8, max: 1.4 })
        }),
        searchConfig: Object.freeze({
            supportsMinimax: true,
            minDepth: 0,
            maxDepth: 3,
            fixedDepth: null
        })
    });
})(window);
