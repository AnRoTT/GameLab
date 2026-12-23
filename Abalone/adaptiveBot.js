(function (root) {
    "use strict";
    const core = root.AbaloneAICore;
    const KEY = "andis-game-foundry-abalone-adaptive-v1";
    // Anpassungsgeschwindigkeit skaliert ausschließlich die Skilländerung pro Runde.
    const SPEED = { slow: 0.5, normal: 1, fast: 1.5 };
    const SPEED_LABEL = { slow: "Langsam", normal: "Normal", fast: "Schnell" };
    let skill = 35, speed = "normal", drawStreak = 0, roundSnapshot = null;
    let labState = null;

    function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
    function save() {
        if (labState) return;
        try { root.localStorage.setItem(KEY, JSON.stringify({ skill, speed, drawStreak })); } catch (_) {}
    }
    function load() {
        try {
            const saved = JSON.parse(root.localStorage.getItem(KEY) || "null");
            if (Number.isFinite(saved?.skill)) skill = clamp(saved.skill, 10, 100);
            if (SPEED[saved?.speed]) speed = saved.speed;
            if (Number.isSafeInteger(saved?.drawStreak) && saved.drawStreak >= 0) drawStreak = saved.drawStreak;
        } catch (_) {}
    }
    load();

    function getProfile() {
        const profile = labState ? null : root.abalonePlayerProfile;
        return profile?.observationReady ? profile : null;
    }
    function getCurve(value = skill) {
        return root.SharedDifficulty.createProfile({
            mode: "adaptive", skill: clamp(Number(value) || 0, 0, 100),
            ...root.AbaloneSettings.difficulty,
            habitInfluence: 0.72,
            searchConfig: root.AbaloneSettings.searchConfig
        });
    }
    function getStrategyWeights(difficulty, profile) {
        const weights = core.getStrategyWeights(difficulty.curve);
        if (!profile) return weights;
        const moves = Math.max(1, profile.totalMoves || 0);
        const maturity = core.getPlayerProfileMaturity(profile) * difficulty.habitInfluence;
        const motion = profile.movement || {};
        const tactics = profile.tactics || {};
        const groupMoves = ((profile.groupSizes?.[1] || 0) + (profile.groupSizes?.[2] || 0)) / moves;
        const tacticalMisses = ((tactics.missedEjections || 0) + (tactics.missedWins || 0) + (tactics.missedBlocks || 0)) / moves;
        const aggressivePushes = (motion.pushes || 0) / moves;
        const mobilityLoss = (motion.mobilityReduced || 0) / moves;
        const adjust = (name, signal, amount) => {
            const factor = 1 + maturity * clamp(signal, 0, 1) * amount;
            weights[name] = clamp(weights[name] * factor, 0.12, 1.35);
        };
        // Beobachtete Taktik beeinflusst nur die Abwägung zwischen den
        // Abalone-Strategien. Die Difficulty-Kurve setzt weiterhin die Stärke.
        adjust("edgeSafety", tacticalMisses * 2.5, 0.22);
        adjust("pushPotential", aggressivePushes * 1.8 + tacticalMisses, 0.2);
        adjust("cohesion", groupMoves, 0.16);
        adjust("mobility", mobilityLoss * 2, 0.18);
        return weights;
    }
    function chooseAction(state, player = "white", suppliedProfile = null, cache = null) {
        const difficulty = getCurve();
        const observed = suppliedProfile || getProfile();
        const adaptiveProfile = {
            ...difficulty,
            strategyWeights: getStrategyWeights(difficulty, observed)
        };
        return core.chooseDifficultyMove(state, player, adaptiveProfile, cache || core.createSearchCache());
    }
    function snapshot(profile = root.abalonePlayerProfile) {
        if (!profile) return null;
        return {
            totalMoves: profile.totalMoves || 0,
            pushesChosen: profile.tactics?.pushesChosen || 0,
            ejections: profile.tactics?.ejections || 0,
            missedEjections: profile.tactics?.missedEjections || 0,
            missedWins: profile.tactics?.missedWins || 0,
            missedBlocks: profile.tactics?.missedBlocks || 0,
            mobilityImproved: profile.movement?.mobilityImproved || 0,
            mobilityReduced: profile.movement?.mobilityReduced || 0
        };
    }
    function performance(profile = root.abalonePlayerProfile) {
        if (labState) return null;
        if (!profile?.observationReady || !roundSnapshot) return null;
        const current = snapshot(profile);
        const diff = key => Math.max(0, current[key] - (roundSnapshot[key] || 0));
        const moves = diff("totalMoves");
        if (moves < 3) return null;
        const rate = key => diff(key) / moves;
        const mobility = (diff("mobilityImproved") - diff("mobilityReduced")) / moves;
        return clamp(50 + rate("ejections") * 38 + rate("pushesChosen") * 8
            - rate("missedEjections") * 24 - rate("missedWins") * 32
            - rate("missedBlocks") * 18 + mobility * 16, 0, 100);
    }
    function beginRound() {
        roundSnapshot = labState ? null : snapshot();
        return getAdaptiveSkill();
    }
    function restoreRound(savedSnapshot) {
        roundSnapshot = savedSnapshot && Number.isFinite(savedSnapshot.totalMoves)
            ? { ...savedSnapshot } : snapshot();
    }
    function recordRoundResult(result) {
        if (!["playerWin", "botWin", "draw"].includes(result)) return getAdaptiveSkill();
        const playerPerformance = performance();
        const update = root.SharedDifficulty.applyAdaptiveResult(skill, result, {
            performance: playerPerformance ?? 50,
            drawStreak,
            speedFactor: SPEED[speed]
        });
        skill = update.skill;
        drawStreak = update.drawStreak;
        roundSnapshot = null;
        save();
        root.updateAbaloneAdaptiveStrengthUI?.();
        return getAdaptiveSkill();
    }
    function setAdaptSpeed(value) {
        speed = SPEED[value] ? value : "normal";
        save();
        return speed;
    }
    function getAdaptiveSkill() { return Math.round(skill); }
    function getThinkTime() {
        const curve = getCurve();
        const base = 380 + curve.curve * 650;
        return Math.round(base * (0.9 + Math.random() * 0.2));
    }
    function clearPersistentState() {
        labState = null;
        try { root.localStorage.removeItem(KEY); } catch (_) {}
        core.clearPlayerProfile(root.abalonePlayerProfile);
        skill = 35; speed = "normal"; drawStreak = 0; roundSnapshot = null;
        save();
        root.updateAbaloneAdaptiveStrengthUI?.();
    }
    function resetForLab(initial = 35) {
        if (!labState) labState = { skill, speed, drawStreak, roundSnapshot };
        skill = clamp(Number(initial) || 35, 10, 100); speed = "normal"; drawStreak = 0; roundSnapshot = null;
    }
    function finishLab() {
        if (!labState) return;
        ({ skill, speed, drawStreak, roundSnapshot } = labState); labState = null;
    }
    function cancelRound() { roundSnapshot = null; }
    root.AbaloneAdaptiveBot = Object.freeze({
        enabled: true, chooseAction, beginRound, restoreRound, recordRoundResult,
        getObservedProfile: getProfile, getAdaptiveSkill, getAdaptiveCurve: getCurve,
        getThinkTime, setAdaptSpeed, getAdaptSpeed: () => speed,
        getRoundSnapshot: () => roundSnapshot ? { ...roundSnapshot } : null,
        getProfileMaturity: () => core.getPlayerProfileMaturity(root.abalonePlayerProfile),
        getUiState: () => ({ skill: getAdaptiveSkill(), speed, speedLabel: SPEED_LABEL[speed] }),
        resetForLab, finishLab, cancelRound,
        recordLabResult: recordRoundResult, clearPersistentState
    });
})(window);
