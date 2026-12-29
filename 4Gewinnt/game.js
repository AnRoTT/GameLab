// --- Konfiguration ---------------------------------------------------------

const ROWS = 6;
const t = (key, values) => window.AndisI18n.t(key, values);
const COLS = 7;
const connectFourAICore = window.ConnectFourAICore;
const connectFourPlayerProfile = window.connectFourPlayerProfile
    || connectFourAICore.createPlayerProfile();
window.connectFourPlayerProfile = connectFourPlayerProfile;

const PLAYER_RED = 1;
const PLAYER_YELLOW = 2;

// --- State -----------------------------------------------------------------

let board = [];
let currentPlayer = PLAYER_RED;
let startingPlayer = PLAYER_RED;

let scores = {
    [PLAYER_RED]: 0,
    [PLAYER_YELLOW]: 0
};

let gameOver = false;
let botTimeoutId = null;
let roundToken = 0;
let matchActive = false;
let roundResultProcessed = false;
let roundStartInProgress = false;
let hoveredCol = null;
let hoverInputMode = "mouse";
let keyboardColumn = 0;
let chipDropActive = false;
let chipDropTimer = null;
let chipDropFrame = null;
const CHIP_DROP_DURATION = 180;
let pendingSavedState = null;
let leavingToMenu = false;
let savedInSetup = false;
let returningToSetup = false;
let statusMessageKey = null;

// Einstellungen
// --- DOM -------------------------------------------------------------------

const boardEl = document.getElementById("board");
const boardWrapper = document.getElementById("boardWrapper");
const mobileBoardStage = document.getElementById("mobileBoardStage");
const statusLine1El = document.getElementById("statusLine1");
const matchLineEl = document.getElementById("matchLine");
const scoreRedEl = document.getElementById("scoreRed");
const scoreYellowEl = document.getElementById("scoreYellow");
const matchScoreEl = document.getElementById("matchScore");
const scoreboardEl = document.querySelector(".scoreboard");
const adaptiveStrengthEl = document.getElementById("adaptive-strength");
const adaptiveStrengthTrackEl = document.getElementById("adaptive-strength-track");
const adaptiveStrengthFillEl = document.getElementById("adaptive-strength-fill");

const modeButton = document.getElementById("modeButton");
const matchButton = document.getElementById("matchButton");
const resetGameButton = document.getElementById("resetGameButton");
const botLevelButton = document.getElementById("botLevelButton");
const adaptSpeedButton = document.getElementById("adaptSpeedButton");

const setupScreen = document.getElementById("setupScreen");
const gameScreen = document.getElementById("gameScreen");
const mobileGameAction = document.getElementById("mobileGameAction");
const mobileSettingsBack = document.getElementById("mobileSettingsBack");
const resumeSavedButton = document.getElementById("resumeSavedButton");
const screenController = window.AndisMobileLayout?.createScreenController?.({
    setupScreen,
    gameScreen,
    body: document.body
});
let mobilePrototype = window.AndisMobileLayout?.detectMobileSession?.() ?? false;
screenController?.applyMode(mobilePrototype, false);
const boardStageController = window.AndisMobileLayout?.createBoardStageController?.({
    board: boardWrapper,
    stage: mobileBoardStage,
    body: document.body
});
boardStageController?.apply(mobilePrototype);

screenController?.watchResponsiveMode?.((isMobile) => {
    mobilePrototype = isMobile;
    boardStageController?.apply(isMobile);
    updateResumeAction();
});
const fullscreenController = screenController?.bindFullscreen?.({
    button: fullscreenToggle,
    isMobile: () => mobilePrototype
});

function stabilizeConnectFourBoard() {
    if (!document.fullscreenElement || !document.body.classList.contains("game-active")) {
        boardEl.style.removeProperty("--connect-four-board-width");
        boardEl.style.removeProperty("--connect-four-cell-size");
        boardEl.style.removeProperty("--connect-four-chip-size");
        return;
    }
    requestAnimationFrame(() => requestAnimationFrame(() => {
        const panel = gameScreen.querySelector(".game-side-panel")?.getBoundingClientRect();
        const screen = gameScreen.getBoundingClientRect();
        const availableColumnWidth = panel
            ? Math.max(280, panel.left - screen.left - 12)
            : window.innerWidth - 360;
        const boardWidth = window.AndisBoardLayout?.viewportBoard?.({
            min: 280,
            max: 820,
            aspect: 7 / 6,
            widthOffset: Math.max(0, window.innerWidth - availableColumnWidth),
            heightOffset: 58
        }) ?? Math.floor(Math.max(280, Math.min(availableColumnWidth, (window.innerHeight - 36) * 7 / 6, 820)));
        const cell = Math.floor((boardWidth - 12 - 24) / 7);
        boardEl.style.setProperty("--connect-four-board-width", `${boardWidth}px`);
        boardEl.style.setProperty("--connect-four-cell-size", `${cell}px`);
        boardEl.style.setProperty("--connect-four-chip-size", `${Math.floor(cell * .84)}px`);
    }));
}
window.AndisBoardLayout?.bindResponsiveBoardLayout(stabilizeConnectFourBoard);

const MODE_OPTIONS = ["2 Spieler", "1 Spieler"];
const MATCH_OPTIONS = ["Einzelrunde", "Abwechselnd"];
const BOT_LEVELS = ["Anfänger", "Hobbyspieler", "Vereinsspieler", "Meister", "Adaptiv"];
const BOT_LEVEL_KEYS = ["anfänger", "hobby", "verein", "meister", "adaptiv"];
const ADAPT_SPEED_OPTIONS = ["Langsam", "Normal", "Schnell"];
const ADAPT_SPEED_FACTORS = [0.5, 1.0, 1.5];

let botLevelIndex = 0;
let adaptSpeedIndex = 1;
window.currentAdaptSpeedFactor = ADAPT_SPEED_FACTORS[adaptSpeedIndex];
let modeIndex = 1;
let matchModeIndex = 0;
const RESET_BUTTON_STATES = ["Neues Spiel", "Neues Spiel"];
let resetButtonIndex = 0;
const ACTIVE_RESET_BUTTON_TEXT = "Match beenden";

const settingsBoard = boardEl;
const settingsModeButton = modeButton;
const settingsMatchButton = matchButton;
const settingsResetGameButton = resetGameButton;
const settingsBotLevelButton = botLevelButton;
const settingsAdaptSpeedButton = adaptSpeedButton;
const settingsAdaptiveStrength = adaptiveStrengthEl;
const settingsAdaptiveTrack = adaptiveStrengthTrackEl;
const settingsAdaptiveFill = adaptiveStrengthFillEl;
const settingsAdaptiveValue = adaptiveStrengthFillEl?.parentElement?.querySelector("[data-strength-value]")
    || document.getElementById("adaptive-strength-value");

function hasSavableGame() {
    return Boolean(matchActive);
}

function createSavedState() {
    return {
        schemaVersion: 1,
        gameId: "connect-four",
        savedAt: new Date().toISOString(),
        board: board.map(row => row.slice()),
        currentPlayer,
        startingPlayer,
        scores: { ...scores },
        gameOver,
        matchActive,
        roundResultProcessed,
        modeIndex,
        matchModeIndex,
        botLevelIndex,
        adaptSpeedIndex,
        resetButtonIndex,
        keyboardColumn
    };
}

function isValidSavedState(saved) {
    return Boolean(saved
        && saved.gameId === "connect-four"
        && Array.isArray(saved.board)
        && saved.board.length === ROWS
        && saved.board.every(row => Array.isArray(row)
            && row.length === COLS
            && row.every(value => value === 0 || value === PLAYER_RED || value === PLAYER_YELLOW))
        && saved.board.every((row, r) => row.every((value, c) => !value || r === ROWS - 1 || saved.board[r + 1][c] !== 0))
        && (saved.currentPlayer === PLAYER_RED || saved.currentPlayer === PLAYER_YELLOW)
        && (saved.startingPlayer === PLAYER_RED || saved.startingPlayer === PLAYER_YELLOW)
        && saved.scores
        && Number.isFinite(Number(saved.scores[PLAYER_RED]))
        && Number.isFinite(Number(saved.scores[PLAYER_YELLOW]))
        && Number(saved.scores[PLAYER_RED]) >= 0 && Number(saved.scores[PLAYER_YELLOW]) >= 0
        && Number.isInteger(saved.modeIndex)
        && saved.modeIndex >= 0 && saved.modeIndex < MODE_OPTIONS.length
        && Number.isInteger(saved.matchModeIndex)
        && saved.matchModeIndex >= 0 && saved.matchModeIndex < MATCH_OPTIONS.length
        && Boolean(saved.matchActive));
}

function writeSavedGame() {
    if (hasSavableGame()) return ConnectFourStorage.save(createSavedState());
    else ConnectFourStorage.clear();
}

function saveCurrentGame() {
    if (savedInSetup || leavingToMenu) return;
    writeSavedGame();
}

function updateResumeAction() {
    const saved = ConnectFourStorage.load();
    const available = !document.body.classList.contains("game-active") && isValidSavedState(saved);
    resumeSavedButton.hidden = !available;
    setupScreen.classList.toggle("has-saved-game", Boolean(available));
    if (available) pendingSavedState = saved;
    else pendingSavedState = null;
}

function setPreviewSurface(saved = null) {
    const hasSavedPreview = isValidSavedState(saved);
    boardWrapper.classList.toggle("is-locked", true);
    boardWrapper.dataset.previewLabel = hasSavedPreview
        ? t("cf.previewSaved")
        : t("cf.previewNew");
    boardEl.classList.add("disabled");
    boardEl.setAttribute("aria-disabled", "true");
    boardEl.tabIndex = -1;
    boardEl.style.pointerEvents = "none";
}

function showSavedPreview(saved) {
    if (!isValidSavedState(saved)) return false;
    pendingSavedState = saved;
    modeIndex = saved.modeIndex;
    matchModeIndex = saved.matchModeIndex;
    botLevelIndex = Math.max(0, Math.min(BOT_LEVELS.length - 1, saved.botLevelIndex || 0));
    adaptSpeedIndex = Math.max(0, Math.min(ADAPT_SPEED_OPTIONS.length - 1, saved.adaptSpeedIndex ?? 1));
    window.currentAdaptSpeedFactor = ADAPT_SPEED_FACTORS[adaptSpeedIndex];
    currentPlayer = saved.currentPlayer;
    startingPlayer = saved.startingPlayer;
    scores = { [PLAYER_RED]: Number(saved.scores[PLAYER_RED]) || 0, [PLAYER_YELLOW]: Number(saved.scores[PLAYER_YELLOW]) || 0 };
    gameOver = Boolean(saved.gameOver);
    matchActive = Boolean(saved.matchActive);
    roundResultProcessed = Boolean(saved.roundResultProcessed);
    modeButton.textContent = t(modeIndex === 0 ? "cf.twoPlayers" : "cf.onePlayer");
    matchButton.textContent = t(matchModeIndex === 0 ? "cf.single" : "cf.alternating");
    updateBotButtonState();
    initBoard();
    board = saved.board.map(row => row.slice());
    attachColumnHoverZones();
    positionHoverZones();
    renderSavedBoard();
    setPreviewSurface(saved);
    updateScoreUI();
    updateUIStatus();
    setMatchInProgressLocked(true);
    resetGameButton.textContent = t("cf.newGame");
    resetGameButton.dataset.i18nAction = "cf.newGame";
    resetGameButton.dataset.matchAbort = "false";
    setupScreen.classList.add("has-saved-game");
    return true;
}

function moveStartButtonToCenter(previousRect) {
    if (!previousRect || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    requestAnimationFrame(() => {
        const currentRect = resetGameButton.getBoundingClientRect();
        const distance = previousRect.left + previousRect.width / 2 - (currentRect.left + currentRect.width / 2);
        if (Math.abs(distance) < 1) return;
        resetGameButton.animate([
            { transform: `translateX(${distance}px)` },
            { transform: "translateX(0)" }
        ], { duration: 300, easing: "cubic-bezier(.2,.8,.3,1)" });
    });
}

function updateBotButtonState() {
    settingsBotLevelButton.disabled = modeIndex === 0 || matchActive;
    settingsBotLevelButton.classList.toggle("button-disabled", settingsBotLevelButton.disabled);
    settingsBotLevelButton.textContent = modeIndex === 0
        ? t("cf.twoLocal") : `Bot - ${t(["cf.beginner", "cf.hobby", "cf.club", "cf.master", "cf.adaptive"][botLevelIndex])}`;
    updateAdaptSpeedButtonState();
    updateAdaptiveStrengthUI();
}

function updateAdaptSpeedButtonState() {
    const isAdaptive = modeIndex === 1 && BOT_LEVEL_KEYS[botLevelIndex] === "adaptiv";
    window.currentAdaptSpeedFactor = ADAPT_SPEED_FACTORS[adaptSpeedIndex];
    settingsAdaptSpeedButton.disabled = !isAdaptive || matchActive;
    settingsAdaptSpeedButton.classList.toggle("button-disabled", settingsAdaptSpeedButton.disabled);
    settingsAdaptSpeedButton.textContent = isAdaptive ? t(["cf.slow", "cf.normal", "cf.fast"][adaptSpeedIndex]) : "-";
    updateAdaptiveStrengthUI();
}

function setMatchInProgressLocked(isLocked) {
    settingsModeButton.disabled = isLocked;
    settingsMatchButton.disabled = isLocked;
    settingsBotLevelButton.disabled = isLocked || modeIndex === 0;
    settingsAdaptSpeedButton.disabled = isLocked || modeIndex === 0 || BOT_LEVEL_KEYS[botLevelIndex] !== "adaptiv";
    settingsModeButton.classList.toggle("button-disabled", isLocked);
    settingsMatchButton.classList.toggle("button-disabled", isLocked);
    settingsBotLevelButton.classList.toggle("button-disabled", settingsBotLevelButton.disabled);
    settingsAdaptSpeedButton.classList.toggle("button-disabled", settingsAdaptSpeedButton.disabled);
}

function syncMobileGameActions() {
    if (!mobileGameAction) return;

    if (!gameOver) {
        mobileGameAction.hidden = false;
        mobileGameAction.textContent = t("cf.abort");
        mobileGameAction.dataset.matchAbort = "true";
        return;
    }

    const nextRoundPending = matchModeIndex > 0 && matchActive;
    mobileGameAction.hidden = false;
    mobileGameAction.textContent = t(nextRoundPending ? "cf.newRound" : "cf.newGame");
    mobileGameAction.dataset.matchAbort = "false";
}

function setResetButtonForRound(isRoundActive, isRoundFinished = false) {
    resetButtonIndex = isRoundActive ? 1 : 0;
    let actionKey;
    if (isRoundActive && matchModeIndex > 0) {
        actionKey = isRoundFinished ? "cf.nextRound" : "cf.endMatch";
    } else {
        actionKey = isRoundActive ? "cf.abort" : isRoundFinished ? "cf.newGame" : "cf.start";
    }
    settingsResetGameButton.textContent = t(actionKey);
    settingsResetGameButton.dataset.i18nAction = actionKey;
    settingsResetGameButton.dataset.matchAbort = String(isRoundActive && !isRoundFinished);
    syncMobileGameActions();
}

let adaptiveStrengthIntroPending = false;
function updateAdaptiveStrengthUI() {
    const isAdaptive = modeIndex === 1 && BOT_LEVEL_KEYS[botLevelIndex] === "adaptiv";
    if (!settingsAdaptiveStrength || !settingsAdaptiveTrack || !settingsAdaptiveFill) return;
    const wasActive = settingsAdaptiveStrength.classList.contains("active");
    const gameScreenVisible = !gameScreen.hidden;
    if (isAdaptive && mobilePrototype && !gameScreenVisible) adaptiveStrengthIntroPending = true;
    if (!isAdaptive) adaptiveStrengthIntroPending = false;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const shouldAnimate = isAdaptive && !reducedMotion && (
        (!wasActive && (!mobilePrototype || gameScreenVisible))
        || (adaptiveStrengthIntroPending && gameScreenVisible)
    );
    settingsAdaptiveStrength.classList.toggle("active", isAdaptive);
    settingsAdaptiveStrength.setAttribute("aria-hidden", String(!isAdaptive));
    if (!isAdaptive) return;
    const strength = typeof window.ConnectFourAdaptiveBot?.getSkill === "function"
        ? window.ConnectFourAdaptiveBot.getSkill()
        : 35;
    const clampedStrength = Math.max(10, Math.min(100, Number(strength) || 35));
    settingsAdaptiveTrack.setAttribute("aria-valuenow", String(Math.round(clampedStrength)));
    if (settingsAdaptiveValue) settingsAdaptiveValue.textContent = `${strength}%`;
    if (adaptiveStrengthIntroPending && gameScreenVisible) adaptiveStrengthIntroPending = false;
    window.FoundryAdaptiveStrength.set(settingsAdaptiveFill, clampedStrength, shouldAnimate);
}

settingsModeButton.addEventListener("click", () => {
    if (settingsModeButton.disabled || matchActive) return;
    window.AndisSound?.playUiClick?.(0.22);
    modeIndex = (modeIndex + 1) % MODE_OPTIONS.length;
    settingsModeButton.textContent = t(modeIndex === 0 ? "cf.twoPlayers" : "cf.onePlayer");
    updateBotButtonState();
    updateUIStatus();
});

settingsMatchButton.addEventListener("click", () => {
    if (settingsMatchButton.disabled || matchActive) return;
    window.AndisSound?.playUiClick?.(0.22);
    matchModeIndex = (matchModeIndex + 1) % MATCH_OPTIONS.length;
    settingsMatchButton.textContent = t(matchModeIndex === 0 ? "cf.single" : "cf.alternating");
    updateUIStatus();
    matchScoreEl.hidden = matchModeIndex === 0;
});

settingsBotLevelButton.addEventListener("click", () => {
    if (settingsBotLevelButton.disabled || matchActive) return;
    window.AndisSound?.playUiClick?.(0.22);
    botLevelIndex = (botLevelIndex + 1) % BOT_LEVELS.length;
    updateBotButtonState();
    updateUIStatus();
});

settingsAdaptSpeedButton.addEventListener("click", () => {
    if (settingsAdaptSpeedButton.disabled || matchActive) return;
    window.AndisSound?.playUiClick?.(0.22);
    adaptSpeedIndex = (adaptSpeedIndex + 1) % ADAPT_SPEED_OPTIONS.length;
    updateAdaptSpeedButtonState();
    updateUIStatus();
});

settingsResetGameButton.addEventListener("click", () => {
    window.AndisSound?.playUiClick?.(0.22);
    if (pendingSavedState && !document.body.classList.contains("game-active")) {
        const previousRect = resetGameButton.getBoundingClientRect();
        ConnectFourStorage.clear();
        pendingSavedState = null;
        gameOver = false;
        matchActive = false;
        roundResultProcessed = false;
        resetMatchOnly();
        setPreviewSurface();
        resetGameButton.textContent = t("cf.start");
        resetGameButton.dataset.i18nAction = "cf.start";
        resetGameButton.dataset.matchAbort = "false";
        updateResumeAction();
        updateBotButtonState();
        moveStartButtonToCenter(previousRect);
        return;
    }
    if (mobilePrototype) {
        screenController?.showGame();
        browserBackGuard?.arm?.();
        fullscreenController?.requestIfChosen();
    }
    if (gameOver) {
        if (matchModeIndex === 0 || !matchActive) resetMatchOnly();
        startNewRound();
        setResetButtonForRound(true);
        setMatchInProgressLocked(true);
    } else if (resetButtonIndex === 0) {
        settingsBoard.classList.remove("disabled");
        settingsBoard.style.pointerEvents = "auto";
        startNewRound();
        setResetButtonForRound(true);
        setMatchInProgressLocked(true);
    } else {
        resetMatchOnly();
        if (mobilePrototype) {
            screenController?.showSetup();
        }
        setResetButtonForRound(false);
        setMatchInProgressLocked(false);
        updateBotButtonState();
    }
});

mobileGameAction?.addEventListener("click", () => {
    if (gameOver) {
    window.AndisSound?.playUiClick?.(0.22);
        if (matchModeIndex === 0 || !matchActive) resetMatchOnly();
        if (mobilePrototype) {
            screenController?.showGame();
            browserBackGuard?.arm?.();
            fullscreenController?.requestIfChosen();
        }
        startNewRound();
        return;
    }

    abortMatchToSetup();
});

// --- Initialisierung -------------------------------------------------------

initBoard();
attachColumnHoverZones();
positionHoverZones();
boardEl.tabIndex = -1;
updateKeyboardColumnFocus();
boardEl.classList.add("disabled"); // Brett sperren
updateUIStatus();
setMatchInProgressLocked(false);
setResetButtonForRound(false);
updateBotButtonState(); // <-- NEU
window.AndisBoardLayout?.bindBoardLayout?.({
    element: boardEl,
    update: positionHoverZones
});

window.AndisNavigation?.bindBackButton?.({
    button: document.getElementById("backIcon"),
    isGameActive: () => document.body.classList.contains("game-active")
        || matchActive
        || roundResultProcessed,
    isMatchRunning: () => matchActive && !gameOver,
    onActiveBack: leaveToMenu,
    onAbortConfirmed: leaveToMenu,
    onMenuBack: () => {
        window.AndisSound?.playUiClick?.(0.22);
        window.location.href = "../index.html?menu=1";
    }
});

window.AndisNavigation?.bindBackButton?.({
    button: mobileSettingsBack,
    isGameActive: () => document.body.classList.contains("game-active")
        || matchActive
        || roundResultProcessed,
    isMatchRunning: () => matchActive && !gameOver,
    onActiveBack: saveAndReturnToSetup,
    onAbortConfirmed: abortMatchToSetup,
    onMenuBack: saveAndReturnToSetup
});

const browserBackGuard = window.AndisNavigation?.bindBrowserBack?.({
    isGameActive: () => document.body.classList.contains("game-active")
        || matchActive
        || roundResultProcessed,
    isMatchRunning: () => matchActive && !gameOver,
    onAbortConfirmed: leaveToMenu
});

// --- Board-Aufbau ----------------------------------------------------------

function initBoard() {
    board = [];
    boardEl.innerHTML = "";

    for (let r = 0; r < ROWS; r++) {
        const row = [];
        for (let c = 0; c < COLS; c++) {
            row.push(0);

            const cell = document.createElement("div");
            cell.classList.add("cell");
            cell.dataset.row = r.toString();
            cell.dataset.col = c.toString();

            const chip = document.createElement("div");
            chip.classList.add("chip");
            cell.appendChild(chip);

            boardEl.appendChild(cell);
        }
        board.push(row);
    }
}

function attachColumnHoverZones() {
    for (let c = 0; c < COLS; c++) {
        const zone = document.createElement("div");
        zone.classList.add("board-column-hover");
        zone.dataset.col = c.toString();

        // --- CLICK ---
        zone.addEventListener("click", () => {
            handleColumnClick(c);
        });

        // --- HOVER / TOUCH: Ghost nur für echte Spieler ---
        zone.addEventListener("pointerenter", (event) => {
            if (gameOver) return;
            if (chipDropActive) return;
            hoverInputMode = event.pointerType || "mouse";
            if (hoverInputMode !== "mouse" || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
            hoveredCol = c;
            if (modeIndex === 1 && currentPlayer === PLAYER_YELLOW) return; // Bot: kein Ghost
            updateGhost(c);
        });

        zone.addEventListener("pointerleave", () => {
            if (hoveredCol === c) hoveredCol = null;
            clearGhost();
        });

        zone.addEventListener("pointerdown", (event) => {
            if (gameOver) return;
            hoverInputMode = event.pointerType || "mouse";
            const isTouchLike = hoverInputMode === "touch"
                || window.matchMedia("(hover: none), (pointer: coarse)").matches;
            if (isTouchLike) {
                boardEl.classList.add("touch-input");
                hoveredCol = null;
                clearGhost();
                boardEl.querySelectorAll(".board-column-hover.keyboard-focus").forEach((focusedZone) => {
                    focusedZone.classList.remove("keyboard-focus");
                });
                boardEl.blur();
            } else {
                boardEl.classList.remove("touch-input");
            }
        });

        boardEl.appendChild(zone);
    }
}

function updateKeyboardColumnFocus() {
    boardEl.querySelectorAll(".board-column-hover").forEach((zone, index) => {
        zone.classList.toggle("keyboard-focus", index === keyboardColumn);
    });
}

boardEl.addEventListener("keydown", event => {
    if (gameOver || !matchActive || boardEl.classList.contains("disabled")) return;
    if (modeIndex === 1 && isBotTurn()) return;

    if (event.key === "ArrowLeft") {
        keyboardColumn = Math.max(0, keyboardColumn - 1);
    } else if (event.key === "ArrowRight") {
        keyboardColumn = Math.min(COLS - 1, keyboardColumn + 1);
    } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        handleColumnClick(keyboardColumn);
        return;
    } else {
        return;
    }

    boardEl.classList.remove("touch-input");
    event.preventDefault();
    updateKeyboardColumnFocus();
});

function positionHoverZones() {
    const zones = boardEl.querySelectorAll(".board-column-hover");
    const boardRect = boardEl.getBoundingClientRect();
    const style = window.getComputedStyle(boardEl);
    const paddingLeft = parseFloat(style.paddingLeft) || 0;
    const paddingTop = parseFloat(style.paddingTop) || 0;
    const paddingRight = parseFloat(style.paddingRight) || 0;
    const paddingBottom = parseFloat(style.paddingBottom) || 0;
    const gap = parseFloat(style.columnGap || style.gap) || 0;
    const innerWidth = boardRect.width - paddingLeft - paddingRight;
    const innerHeight = boardRect.height - paddingTop - paddingBottom;
    const zoneWidth = (innerWidth - gap * (COLS - 1)) / COLS;

    zones.forEach((zone, c) => {
        zone.style.left = `${paddingLeft + c * (zoneWidth + gap)}px`;
        zone.style.top = `${paddingTop}px`;
        zone.style.width = `${zoneWidth}px`;
        zone.style.height = `${innerHeight}px`;
    });
}

// --- UI --------------------------------------------------------------------

function updateScoreUI() {
    scoreRedEl.textContent = scores[PLAYER_RED].toString();
    scoreYellowEl.textContent = scores[PLAYER_YELLOW].toString();
    matchScoreEl.hidden = matchModeIndex === 0;
    scoreboardEl.classList.toggle("has-match", matchModeIndex !== 0);
    document.querySelectorAll(".score.winner").forEach(score => score.classList.remove("winner"));
}

function playerName(player) {
    return t(player === PLAYER_RED ? "cf.red" : "cf.yellow");
}

function updateUIStatus(message, keepLine2 = false, preserveMessage = false) {
    if (!preserveMessage) statusMessageKey = message || null;
    matchScoreEl.hidden = matchModeIndex === 0;
    matchLineEl.textContent = matchModeIndex === 0
        ? t("cf.single")
        : t("cf.alternating");
    scoreboardEl.classList.toggle("has-match", matchModeIndex !== 0);
    // A completed round owns the status line. No later refresh may make it
    // look like the next turn has already started.
    if (gameOver || roundResultProcessed) {
        const winner = connectFourAICore.findWinner(board)?.player;
        statusLine1El.textContent = winner
            ? t("cf.winner", { player: playerName(winner) })
            : t("cf.draw");
        updateAdaptiveStrengthUI();
        return;
    }

    if (!matchActive) {
        statusLine1El.textContent = t(statusMessageKey || "cf.setup");
        updateAdaptiveStrengthUI();
        return;
    }

    // Fall 1: Es kommt eine Sonder-Nachricht wie "Gelb denkt..."
    if (statusMessageKey) {
        statusLine1El.textContent = t(statusMessageKey);
        updateAdaptiveStrengthUI();
        return;
    }

    // Normaler Spielbetrieb - ZEILE 1
    const modeText = t(modeIndex === 0 ? "cf.twoPlayers" : "cf.onePlayer");
    const matchText = t(matchModeIndex === 0 ? "cf.single" : "cf.alternating");
    statusLine1El.textContent = t("cf.turn", { player: playerName(currentPlayer), mode: modeText, match: matchText });
    updateAdaptiveStrengthUI();
}

function finalizeAdaptiveRoundSafely(resultSign) {
    if (modeIndex !== 1 || typeof window.finalizeAdaptiveRound !== "function") return;
    try {
        window.finalizeAdaptiveRound(resultSign);
    } catch (error) {
        // Learning must never prevent the visible game round from finishing.
        console.error("Adaptive Rundenanalyse übersprungen:", error);
    }
}

// --- Spiel-Logik -----------------------------------------------------------

function startNewRound() {
    if (roundStartInProgress) return;
    roundStartInProgress = true;
    savedInSetup = false;

    try {
    if (!matchActive) matchActive = true;
    cancelPendingBotMove();
    roundToken += 1;
    boardEl.classList.remove("disabled");
    boardEl.tabIndex = 0;
    boardEl.style.pointerEvents = "auto"; // NEU: sicher freischalten
	boardWrapper.classList.remove("is-locked");
	boardWrapper.removeAttribute("data-preview-label");
	boardEl.removeAttribute("aria-disabled");
	clearGhost();
    gameOver = false;
    roundResultProcessed = false;
    clearBoardVisual();
    resetBoardArray();

    currentPlayer = startingPlayer;

    updateUIStatus("cf.started");
    setMatchInProgressLocked(true);
    setResetButtonForRound(true);
    saveCurrentGame();
    maybeBotMove(true);
    } finally {
        roundStartInProgress = false;
    }
}

function clearBoardVisual() {
    clearDropAnimation();
    const cells = boardEl.querySelectorAll(".cell");
    cells.forEach(cell => {
        cell.classList.remove("win");
        const chip = cell.querySelector(".chip");
        chip.className = "chip"; // reset classes
        chip.style.transform = "";
        chip.style.opacity = "";
    });
}

function renderSavedBoard() {
    clearBoardVisual();
    board.forEach((row, r) => row.forEach((player, c) => {
        if (!player) return;
        const chip = getCell(r, c)?.querySelector(".chip");
        chip?.classList.add(player === PLAYER_RED ? "red" : "yellow", "visible", "landed");
    }));
    const winner = connectFourAICore.findWinner(board);
    if (winner?.coordinates) highlightWin(winner.coordinates);
}

function restoreSavedGame(saved) {
    if (!isValidSavedState(saved)) return false;
    cancelPendingBotMove();
    clearDropAnimation();
    roundToken += 1;
    savedInSetup = false;
    pendingSavedState = null;
    modeIndex = saved.modeIndex;
    matchModeIndex = saved.matchModeIndex;
    botLevelIndex = Math.max(0, Math.min(BOT_LEVELS.length - 1, saved.botLevelIndex || 0));
    adaptSpeedIndex = Math.max(0, Math.min(ADAPT_SPEED_OPTIONS.length - 1, saved.adaptSpeedIndex ?? 1));
    window.currentAdaptSpeedFactor = ADAPT_SPEED_FACTORS[adaptSpeedIndex];
    const savedBoard = saved.board.map(row => row.slice());
    currentPlayer = saved.currentPlayer;
    startingPlayer = saved.startingPlayer;
    scores = { [PLAYER_RED]: Number(saved.scores[PLAYER_RED]) || 0, [PLAYER_YELLOW]: Number(saved.scores[PLAYER_YELLOW]) || 0 };
    gameOver = Boolean(saved.gameOver);
    matchActive = Boolean(saved.matchActive);
    roundResultProcessed = Boolean(saved.roundResultProcessed);
    resetButtonIndex = Number(saved.resetButtonIndex) || 0;
    keyboardColumn = Math.max(0, Math.min(COLS - 1, Number(saved.keyboardColumn) || 0));
    modeButton.textContent = t(modeIndex === 0 ? "cf.twoPlayers" : "cf.onePlayer");
    matchButton.textContent = t(matchModeIndex === 0 ? "cf.single" : "cf.alternating");
    updateBotButtonState();
    initBoard();
    board = savedBoard;
    attachColumnHoverZones();
    positionHoverZones();
    renderSavedBoard();
    boardWrapper.classList.remove("is-locked");
    boardWrapper.removeAttribute("data-preview-label");
    boardEl.removeAttribute("aria-disabled");
    boardEl.classList.toggle("disabled", gameOver || !matchActive);
    boardEl.tabIndex = gameOver || !matchActive ? -1 : 0;
    boardEl.style.pointerEvents = gameOver || !matchActive ? "none" : "auto";
    updateKeyboardColumnFocus();
    updateScoreUI();
    setMatchInProgressLocked(true);
    setResetButtonForRound(matchActive, gameOver);
    updateUIStatus();
    document.body.classList.add("game-active");
    if (mobilePrototype) screenController?.showGame?.();
    else { setupScreen.hidden = false; gameScreen.hidden = false; }
    updateResumeAction();
    if (!gameOver) refreshGhostForActivePlayer();
    if (!gameOver && isBotTurn()) maybeBotMove();
    saveCurrentGame();
    return true;
}

function resetBoardArray() {
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            board[r][c] = 0;
        }
    }
}

function handleColumnClick(col) {
    if (gameOver) return;
    if (chipDropActive) return;
    if (!matchActive && resetButtonIndex === 0) return;
    if (modeIndex === 1 && isBotTurn()) return;

    const row = findFreeRow(col);
    if (row === -1) {
        window.AndisSound?.playError?.(0.25);
        updateUIStatus("cf.full");
        return;
    }

    const missedWin = modeIndex === 1
        ? connectFourAICore.hasMissedWin(board, col, PLAYER_RED)
        : false;
    clearGhost();
    hoveredCol = null;
    placeChip(row, col, currentPlayer);
    const winner = checkWinner();

    if (modeIndex === 1 && currentPlayer === PLAYER_RED) {
        const zugBewertung = connectFourAICore.evaluatePlayerMove(board, col, row, PLAYER_RED);
        connectFourAICore.trackPlayerMove(connectFourPlayerProfile, col, row, zugBewertung);
        if (missedWin) connectFourAICore.recordPlayerEvent(connectFourPlayerProfile, "missedWin");
        const forkCount = connectFourAICore.countWinningMoves(board, PLAYER_RED);
        if (forkCount >= 2) connectFourAICore.recordPlayerEvent(connectFourPlayerProfile, "fork");
        if (missedWin || forkCount >= 1) connectFourAICore.recordPlayerEvent(connectFourPlayerProfile, "pressure");
        if (detectWinPattern(row, col, PLAYER_RED)) connectFourPlayerProfile.style.offensive++;
    }

    if (winner) {
        onWin(winner);
        return;
    }

    if (isBoardFull()) {
        onDraw();
        return;
    }

    switchPlayer();
    updateUIStatus();
    refreshGhostForActivePlayer();
    saveCurrentGame();
    maybeBotMove();
}

function isBotTurn() {
    // Im 1-Spieler-Modus spielt Gelb als Bot
    return modeIndex === 1 && currentPlayer === PLAYER_YELLOW; // <-- muss 1 sein
}

function maybeBotMove(isOpeningMove = false) {
    cancelPendingBotMove();
    if (!matchActive) return;
    if (modeIndex !== 1) return;
    if (currentPlayer !== PLAYER_YELLOW) return;
    if (gameOver) return;
    const token = roundToken;

    const level = BOT_LEVEL_KEYS[botLevelIndex];
    let baseTime = 800;

    if (level === "adaptiv") {
        try {
            baseTime = window.getAdaptiveThinkTime();
        } catch (error) {
            console.error("Adaptive Denkzeit übersprungen:", error);
            baseTime = 800;
        }
    } else if (typeof getManualConnectFourThinkTime === "function") {
        baseTime = getManualConnectFourThinkTime(level);
    }

    baseTime = baseTime + Math.random() * 400 - 200;
    baseTime = window.getBotMoveDelay(baseTime, isOpeningMove);
    updateUIStatus("cf.thinking", true);
    const budget = window.createBotThinkBudget(baseTime);
    const plannedColumn = chooseBotColumn(level);

    // Keep the existing minimum spacing after a chip drop as a presentation delay.
    botTimeoutId = setTimeout(() => { botMove(token, plannedColumn); }, Math.max(CHIP_DROP_DURATION + 40, budget.remaining()));
}

function cancelPendingBotMove() {
    if (botTimeoutId !== null) {
        clearTimeout(botTimeoutId);
        botTimeoutId = null;
    }
}

function chooseBotColumn(level) {
    let col = -1;
    if (level === "adaptiv") {
        try { col = window.getAdaptiveBotMove(); }
        catch (error) { console.error("Adaptiver Zug übersprungen:", error); }
    } else if (typeof getManualConnectFourMove === "function") {
        col = getManualConnectFourMove({ board, level, player: PLAYER_YELLOW, opponent: PLAYER_RED });
    }
    if (!Number.isInteger(col) || col < 0 || col >= COLS) col = -1;
    if (col === -1) {
        const availableColumns = connectFourAICore.getAvailableColumns(board);
        col = availableColumns.length ? availableColumns[Math.floor(Math.random() * availableColumns.length)] : -1;
    }
    return col;
}

function botMove(token, plannedColumn = null) {
    if (token !== roundToken || gameOver || modeIndex !== 1 || currentPlayer !== PLAYER_YELLOW) return;
    const level = BOT_LEVEL_KEYS[botLevelIndex];
    let col = Number.isInteger(plannedColumn) ? plannedColumn : chooseBotColumn(level);

    if (!Number.isInteger(col) || col < 0 || col >= COLS) col = -1;

    if (col === -1) {
        const availableColumns = connectFourAICore.getAvailableColumns(board);
        col = availableColumns.length
            ? availableColumns[Math.floor(Math.random() * availableColumns.length)]
            : -1;
    }
    if (col === -1) { onDraw(); return; }
    const row = findFreeRow(col);
    if (row === -1) { onDraw(); return; }

    clearGhost();
    placeChip(row, col, currentPlayer);
    botTimeoutId = null;
    const winner = checkWinner();
    if (winner) { onWin(winner); return; }
    if (isBoardFull()) { onDraw(); return; }

    switchPlayer();
    updateUIStatus();
    refreshGhostForActivePlayer();
    saveCurrentGame();
}

// --- Hilfsfunktionen -------------------------------------------------------

function findFreeRow(col) {
    return connectFourAICore.getFreeRow(board, col);
}

function placeChip(row, col, player) {
    board[row][col] = player;

    const cell = getCell(row, col);
    const chip = cell.querySelector(".chip");
    chip.classList.remove("ghost", "ghost-red", "ghost-yellow");

    chip.classList.add(player === PLAYER_RED ? "red" : "yellow", "drop-pending");
    animateChipDrop(row, col, player);

}

function clearDropAnimation() {
    if (chipDropTimer !== null) {
        window.clearTimeout(chipDropTimer);
        chipDropTimer = null;
    }
    if (chipDropFrame !== null) {
        window.cancelAnimationFrame(chipDropFrame);
        chipDropFrame = null;
    }
    boardEl.querySelectorAll(".drop-svg, .drop-sequence-chip, .drop-chip").forEach(dropChip => dropChip.remove());
    chipDropActive = false;
}

function animateChipDrop(row, col, player) {
    const cell = getCell(row, col);
    if (!cell) return;

    clearDropAnimation();
    const chip = cell.querySelector(".chip");
    chipDropActive = true;
    chip.classList.add("landing");
    requestAnimationFrame(() => chip.classList.add("visible"));

    chipDropTimer = window.setTimeout(() => {
        chip.classList.remove("drop-pending", "landing");
        chip.classList.add("visible", "landed");
        window.AndisSound?.playFallingChipDrop?.(0.25);
        chipDropActive = false;
        chipDropTimer = null;
    }, CHIP_DROP_DURATION);
}

function getCell(row, col) {
    return boardEl.querySelector(`.cell[data-row="${row}"][data-col="${col}"]`);
}

function updateGhost(col) {
    clearGhost(); // erst alle alten Ghosts weg

    const row = findFreeRow(col);
    if (row === -1) return; // Spalte voll

    const chip = getCell(row, col).querySelector(".chip");
    chip.classList.add('ghost');
    chip.classList.add(currentPlayer === PLAYER_RED ? 'ghost-red' : 'ghost-yellow');
}

function refreshGhostForActivePlayer() {
    if (hoveredCol === null) return;
    if (gameOver) return;
    if (modeIndex === 1 && currentPlayer === PLAYER_YELLOW) {
        clearGhost();
        return;
    }
    updateGhost(hoveredCol);
}

function clearGhost() {
    boardEl.querySelectorAll('.chip.ghost').forEach(chip => {
        chip.classList.remove('ghost', 'ghost-red', 'ghost-yellow');
    });
}

function detectWinPattern(row, col, player) {
    const patterns = [
        [[0, 1], [0, 2], [0, 3]],
        [[1, 0], [2, 0], [3, 0]],
        [[1, 1], [2, 2], [3, 3]],
        [[1, -1], [2, -2], [3, -3]]
    ];

    const types = ["horizontal", "vertical", "diagonal_down", "diagonal_up"];
    for (let i = 0; i < patterns.length; i++) {
        const seq = patterns[i];
        let count = 1;
        for (const [dr, dc] of seq) {
            const r1 = row + dr;
            const c1 = col + dc;
            const r2 = row - dr;
            const c2 = col - dc;
            if (r1 >= 0 && r1 < ROWS && c1 >= 0 && c1 < COLS && board[r1][c1] === player) count++;
            if (r2 >= 0 && r2 < ROWS && c2 >= 0 && c2 < COLS && board[r2][c2] === player) count++;
        }
        if (count >= 4) return types[i];
    }
    return null;
}

function switchPlayer() {
    currentPlayer = currentPlayer === PLAYER_RED ? PLAYER_YELLOW : PLAYER_RED;
}

function isBoardFull() {
    return connectFourAICore.isBoardFull(board);
}

// --- Gewinnprüfung ---------------------------------------------------------

function checkWinner() {
    const winner = connectFourAICore.findWinner(board);
    if (!winner) return null;
    highlightWin(winner.coordinates);
    return winner.player;
}

function highlightWin(coords) {
    coords.forEach(([r, c]) => {
        const cell = getCell(r, c);
        cell.classList.add("win");
    });
}

// --- Rundenende & Startlogik -----------------------------------------------

function onWin(player) {
    gameOver = true;
    boardEl.tabIndex = -1;
    boardEl.style.pointerEvents = "none";
    cancelPendingBotMove();
    scores[player] += 1;
    updateScoreUI();
    document.querySelector(`.scoreboard > .score:${player === PLAYER_RED ? "first-child" : "last-child"}`)?.classList.add("winner");
    roundResultProcessed = true;

    if (modeIndex === 1) {
        finalizeAdaptiveRoundSafely(player === PLAYER_RED ? 1 : -1);
        connectFourPlayerProfile.gamesAgainstBot++;
    }

    if (matchModeIndex === 0) {
        matchActive = false;
        setResetButtonForRound(false, true);
    } else {
        startingPlayer = startingPlayer === PLAYER_RED ? PLAYER_YELLOW : PLAYER_RED;
    }
    if (matchModeIndex > 0 && matchActive) setResetButtonForRound(true, true);

    // Apply the completed-round UI only after every game-state update. This
    // prevents an adaptive/profile refresh from re-enabling the live status.
    updateUIStatus();
    setMatchInProgressLocked(matchModeIndex > 0);
    saveCurrentGame();
}

function resetMatchOnly() {
    clearGhost();
    cancelPendingBotMove();
    roundToken += 1;
    matchActive = false;
    scores[PLAYER_RED] = 0;
    scores[PLAYER_YELLOW] = 0;
    updateScoreUI();

    startingPlayer = PLAYER_RED;
    currentPlayer = PLAYER_RED;

    gameOver = false;
    roundResultProcessed = false;
    setMatchInProgressLocked(false);
    setResetButtonForRound(false);
    boardEl.classList.add("disabled");
    setPreviewSurface();
    boardEl.tabIndex = -1;
    boardEl.style.pointerEvents = "none";

    initBoard();
    attachColumnHoverZones();
    positionHoverZones();
    updateKeyboardColumnFocus();

    updateUIStatus("cf.setup");
}

function showSetupAfterSavedGame() {
    gameOver = true;
    matchActive = false;
    roundResultProcessed = false;
    if (mobilePrototype) screenController?.showSetup();
    setResetButtonForRound(false);
    setMatchInProgressLocked(false);
    updateBotButtonState();
    setPreviewSurface(ConnectFourStorage.load());
    updateResumeAction();
}

function abortMatchToSetup() {
    returningToSetup = false;
    savedInSetup = false;
    window.AndisSavedGameNotice?.hide?.();
    resetMatchOnly();
    ConnectFourStorage.clear();
    if (mobilePrototype) screenController?.showSetup();
    setResetButtonForRound(false);
    setMatchInProgressLocked(false);
    updateBotButtonState();
    updateResumeAction();
}

function saveAndReturnToSetup() {
    if (returningToSetup) return;
    if (!hasSavableGame()) {
        showSetupAfterSavedGame();
        return;
    }
    if (writeSavedGame() !== true) { window.AndisSavedGameNotice?.show?.(t("cf.saveFailed"), 3000); return; }
    cancelPendingBotMove();
    clearDropAnimation();
    roundToken += 1;
    savedInSetup = true;
    returningToSetup = true;
    window.AndisSavedGameNotice?.show?.(t("cf.saved"), 1000, () => {
        returningToSetup = false;
        showSetupAfterSavedGame();
    });
}

function leaveToMenu() {
    if (leavingToMenu) return;
    if (savedInSetup) {
        leavingToMenu = true;
        window.location.href = "../index.html?menu=1";
        return;
    }
    if (hasSavableGame()) {
        if (writeSavedGame() !== true) { window.AndisSavedGameNotice?.show?.(t("cf.saveFailed"), 3000); return; }
        leavingToMenu = true;
        cancelPendingBotMove();
        clearDropAnimation();
        roundToken += 1;
        window.AndisSavedGameNotice?.show?.(t("cf.saved"), 1000, () => {
            window.location.href = "../index.html?menu=1";
        });
        return;
    }
    leavingToMenu = true;
    cancelPendingBotMove();
    clearDropAnimation();
    roundToken += 1;
    ConnectFourStorage.clear();
    window.location.href = "../index.html?menu=1";
}

function resetFullGame() {
    resetMatchOnly();
    window.resetAdaptiveState?.();
    updateBotButtonState();
}

function onDraw() {
    gameOver = true;
    boardEl.tabIndex = -1;
    boardEl.style.pointerEvents = "none";
    cancelPendingBotMove();
    roundResultProcessed = true;
    document.querySelectorAll(".score").forEach(score => score.classList.remove("winner"));
    if (modeIndex === 1) {
        finalizeAdaptiveRoundSafely(0);
        connectFourPlayerProfile.gamesAgainstBot++;
    }

    if (matchModeIndex === 0) {
        matchActive = false;
        setResetButtonForRound(false, true);
        setMatchInProgressLocked(false);
    } else {
        startingPlayer = startingPlayer === PLAYER_RED ? PLAYER_YELLOW : PLAYER_RED;
    }
    if (matchModeIndex > 0 && matchActive) setResetButtonForRound(true, true);

    updateUIStatus();
    setMatchInProgressLocked(matchModeIndex > 0);
    saveCurrentGame();
}

resumeSavedButton?.addEventListener("click", () => {
    window.AndisSound?.playUiClick?.(0.22);
    const saved = pendingSavedState || ConnectFourStorage.load();
    if (isValidSavedState(saved)) restoreSavedGame(saved);
});

function saveOnPageExit() { if (hasSavableGame()) saveCurrentGame(); }
window.addEventListener("beforeunload", saveOnPageExit);

updateResumeAction();
const savedConnectFour = ConnectFourStorage.load();
if (isValidSavedState(savedConnectFour)) {
    showSavedPreview(savedConnectFour);
} else {
    setPreviewSurface();
}

function updateConnectFourLanguage() {
    window.AndisI18n.apply();
    document.title = t("cf.title");
    document.getElementById("helpIcon").href = window.AndisI18n.getLanguage() === "en" ? "Anleitung-en.html" : "Anleitung.html";
    modeButton.textContent = t(modeIndex === 0 ? "cf.twoPlayers" : "cf.onePlayer");
    matchButton.textContent = t(matchModeIndex === 0 ? "cf.single" : "cf.alternating");
    updateBotButtonState();
    resetGameButton.textContent = t(resetGameButton.dataset.i18nAction || "cf.start");
    syncMobileGameActions();
    if (boardWrapper.classList.contains("is-locked")) boardWrapper.dataset.previewLabel = t(pendingSavedState ? "cf.previewSaved" : "cf.previewNew");
    updateUIStatus(undefined, false, true);
}
window.addEventListener("foundry:languagechange", updateConnectFourLanguage);
updateConnectFourLanguage();

