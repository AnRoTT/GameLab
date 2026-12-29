const boardEl = document.getElementById("board");
const ADAPT_SPEEDS = [
    { key: "slow", label: "Langsam" },
    { key: "normal", label: "Normal" },
    { key: "fast", label: "Schnell" }
];
const t = (key, values) => window.AndisI18n.t(key, values);
const BOT_LEVELS = ["Anfänger", "Hobbyspieler", "Vereinsspieler", "Meister", "Adaptiv"];
const MATCH_OPTIONS = ["Einzelrunde", "Abwechselnd"];

let vsComputer = true;
let botType = "adaptive";
let botLevelIndex = 0;
let adaptSpeedIndex = 1;
let matchModeIndex = 0;

const settingsStartButton = document.getElementById("startBtn");
const settingsModeButton = document.getElementById("modeBtn");
const settingsMatchButton = document.getElementById("matchBtn");
const settingsOpponentRow = document.getElementById("botOpponentRow");
const settingsBotLevelButton = document.getElementById("botLevelBtn");
const settingsAdaptSpeedButton = document.getElementById("adaptSpeedBtn");
const settingsStrengthPanel = document.getElementById("adaptiveStrengthPanel");
const settingsStrengthValue = document.getElementById("adaptiveStrengthValue");
const settingsStrengthTrack = document.getElementById("adaptiveStrengthTrack");
const settingsStrengthBar = document.getElementById("adaptiveStrengthBar");
const setupScreen = document.getElementById("setupScreen");
const gameScreen = document.getElementById("gameScreen");
const boardWrapper = document.getElementById("boardWrapper");
const mobileBoardStage = document.getElementById("mobileBoardStage");
const fullscreenToggle = document.getElementById("fullscreenToggle");
const mobileSettingsBack = document.getElementById("mobileSettingsBack");
const mobileGameAction = document.getElementById("mobileGameAction");
const resumeSavedButton = document.getElementById("resumeSavedButton");
let mobilePrototype = window.AndisMobileLayout?.detectMobileSession?.() ?? false;
const screenController = window.AndisMobileLayout?.createScreenController?.({
    setupScreen,
    gameScreen,
    body: document.body
});
screenController?.applyMode(mobilePrototype, false);
const boardStageController = window.AndisMobileLayout?.createBoardStageController?.({
    board: boardWrapper,
    stage: mobileBoardStage,
    body: document.body
});
boardStageController?.apply(mobilePrototype);
const fullscreenController = screenController?.bindFullscreen?.({
    button: fullscreenToggle,
    isMobile: () => mobilePrototype
});

function stabilizeFullscreenBoard() {
    if (!document.fullscreenElement || !document.body.classList.contains("game-active")) {
        boardEl.style.removeProperty("--othello-board-size");
        boardEl.style.removeProperty("--othello-cell-size");
        boardEl.style.removeProperty("--othello-piece-size");
        return;
    }

    requestAnimationFrame(() => requestAnimationFrame(() => {
        const size = window.AndisBoardLayout?.viewportBoard?.({
            min: 240, max: 760, aspect: 1, widthOffset: 24, heightOffset: 58
        }) ?? Math.max(240, Math.min(window.innerHeight - 36, window.innerWidth - 24, 760));
        const cell = Math.max(1, Math.floor((size - 16 - 7 - 6) / 8));
        boardEl.style.setProperty("--othello-board-size", `${Math.floor(size)}px`);
        boardEl.style.setProperty("--othello-cell-size", `${cell}px`);
        boardEl.style.setProperty("--othello-piece-size", `${Math.floor(cell * 0.8)}px`);
        renderBoard();
    }));
}

window.AndisBoardLayout?.bindResponsiveBoardLayout(stabilizeFullscreenBoard);
screenController?.watchResponsiveMode?.((isMobile) => {
    mobilePrototype = isMobile;
    boardStageController?.apply(isMobile);
    updateResumeAction();
});

function normalizeFullscreenLabel() {
    if (!fullscreenToggle) return;
    const active = Boolean(document.fullscreenElement);
    fullscreenToggle.textContent = t(active ? "fullscreen.exit" : "fullscreen.enter");
}
normalizeFullscreenLabel();
document.addEventListener("fullscreenchange", normalizeFullscreenLabel);

function animateMobileAdaptiveStrength() {
    if (!mobilePrototype
        || !settingsStrengthPanel.classList.contains("active")
        || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const strength = Math.max(10, Math.min(100, Number(getAdaptiveStrength()) || 35));
    if (!gameScreen.hidden) window.FoundryAdaptiveStrength.set(settingsStrengthBar, strength, true);
}

let adaptiveStrengthIntroPending = false;
function updateAdaptiveStrengthUI(strength = getAdaptiveStrength()) {
    const active = vsComputer && botType === "adaptive";
    const wasActive = settingsStrengthPanel.classList.contains("active");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gameScreenVisible = !gameScreen.hidden;
    if (active && mobilePrototype && !gameScreenVisible) adaptiveStrengthIntroPending = true;
    if (!active) adaptiveStrengthIntroPending = false;
    const shouldAnimate = active && !reducedMotion && (
        (!wasActive && (!mobilePrototype || gameScreenVisible))
        || (adaptiveStrengthIntroPending && gameScreenVisible)
    );
    settingsStrengthPanel.classList.toggle("active", active);
    settingsStrengthPanel.setAttribute("aria-hidden", String(!active));
    if (!active) return;
    const clampedStrength = Math.max(10, Math.min(100, Number(strength) || 35));
    if (adaptiveStrengthIntroPending && gameScreenVisible) adaptiveStrengthIntroPending = false;
    settingsStrengthTrack.setAttribute("aria-valuenow", String(Math.round(clampedStrength)));
    window.FoundryAdaptiveStrength.set(settingsStrengthBar, clampedStrength, shouldAnimate);
    settingsStrengthValue.textContent = `${Math.round(clampedStrength)}%`;
}
window.updateOthelloAdaptiveStrengthUI = updateAdaptiveStrengthUI;

function updateBotLevelUI() {
    settingsOpponentRow.classList.remove("disabled");
    settingsBotLevelButton.disabled = !vsComputer;
    settingsBotLevelButton.classList.toggle("button-disabled", settingsBotLevelButton.disabled);
    settingsBotLevelButton.textContent = vsComputer ? `Bot - ${t(["oth.beginner", "oth.hobby", "oth.club", "oth.master", "oth.adaptive"][botLevelIndex])}` : t("oth.local");
    botType = botLevelIndex === 4 ? "adaptive" : "manual";
    const adaptiveEnabled = vsComputer && botType === "adaptive";
    settingsAdaptSpeedButton.disabled = !adaptiveEnabled;
    settingsAdaptSpeedButton.classList.toggle("button-disabled", !adaptiveEnabled);
    settingsAdaptSpeedButton.textContent = adaptiveEnabled ? t(["oth.slow", "oth.normal", "oth.fast"][adaptSpeedIndex]) : "-";
    updateAdaptiveStrengthUI();
}

function updateMatchModeUI() {
    settingsMatchButton.textContent = t(matchModeIndex ? "oth.alternating" : "oth.single");
    window.othelloMatchModeIndex = matchModeIndex;
}

window.setOthelloMatchSettingsLocked = function (locked) {
    settingsPanel.classList.toggle("disabled", locked);
    settingsModeButton.disabled = locked;
    settingsMatchButton.disabled = locked;
    settingsBotLevelButton.disabled = locked || !vsComputer;
    settingsAdaptSpeedButton.disabled = locked || !vsComputer || botType !== "adaptive";
    [settingsModeButton, settingsMatchButton, settingsBotLevelButton, settingsAdaptSpeedButton]
        .forEach(button => button.classList.toggle("button-disabled", button.disabled));
};

settingsStartButton.addEventListener("click", () => {
    window.AndisSound?.playUiClick?.(0.22);
    if (savedPreviewState && !gameStarted) {
        const previousRect = startBtn.getBoundingClientRect();
        OthelloStorage.clear();
        savedPreviewState = null;
        resetGame();
        updateResumeAction();
        moveStartButtonToCenter(previousRect);
        return;
    }
    if (gameStarted && !gameOver) {
        resetGame();
        OthelloStorage.clear();
        updateResumeAction();
        return;
    }
    initGame();
    showGameScreen();
});
settingsModeButton.addEventListener("click", () => {
    if (gameStarted && !gameOver) return;
    window.AndisSound?.playUiClick?.(0.22);
    vsComputer = !vsComputer;
    settingsModeButton.textContent = t(vsComputer ? "oth.one" : "oth.two");
    updateBotLevelUI();
    updateScoreLabels();
});
settingsMatchButton.addEventListener("click", () => {
    if (gameStarted && !gameOver) return;
    window.AndisSound?.playUiClick?.(0.22);
    matchModeIndex = (matchModeIndex + 1) % MATCH_OPTIONS.length;
    updateMatchModeUI();
    if (typeof updateMatchInfo === "function") updateMatchInfo();
});
settingsBotLevelButton.addEventListener("click", () => {
    if (gameStarted && !gameOver) return;
    window.AndisSound?.playUiClick?.(0.22);
    botLevelIndex = (botLevelIndex + 1) % BOT_LEVELS.length;
    updateBotLevelUI();
});
settingsAdaptSpeedButton.addEventListener("click", () => {
    if (settingsAdaptSpeedButton.disabled || (gameStarted && !gameOver)) return;
    window.AndisSound?.playUiClick?.(0.22);
    adaptSpeedIndex = (adaptSpeedIndex + 1) % ADAPT_SPEEDS.length;
    updateBotLevelUI();
});

updateBotLevelUI();
updateMatchModeUI();

const startBtn = document.getElementById("startBtn");
const modeBtn = document.getElementById("modeBtn");
const botLevelBtn = document.getElementById("botLevelBtn");
const adaptSpeedBtn = document.getElementById("adaptSpeedBtn");
const settingsPanel = document.getElementById("settingsPanel");
const scorePlayer1El = document.getElementById("scorePlayer1");
const scorePlayer2El = document.getElementById("scorePlayer2");
const scorePlayer1Label = document.getElementById("scorePlayer1Label");
const scorePlayer2Label = document.getElementById("scorePlayer2Label");
const scorePlayer1Card = document.getElementById("scorePlayer1Card");
const scorePlayer2Card = document.getElementById("scorePlayer2Card");
const scorePlayer1Marker = document.getElementById("scorePlayer1Marker");
const scorePlayer2Marker = document.getElementById("scorePlayer2Marker");
const scoreboard = document.getElementById("scoreboard");
const matchScoreEl = document.getElementById("matchScore");
const statusEl = document.getElementById("status");
const matchLineEl = document.getElementById("matchLine");
const adaptiveStrengthPanel = document.getElementById("adaptiveStrengthPanel");
const adaptiveStrengthValue = document.getElementById("adaptiveStrengthValue");
const adaptiveStrengthTrack = document.getElementById("adaptiveStrengthTrack");
const adaptiveStrengthBar = document.getElementById("adaptiveStrengthBar");

function getMatchMode() {
    return Number(window.othelloMatchModeIndex) || 0;
}

function otherColor(color) {
    return color === "black" ? "white" : "black";
}

function getBotColor() {
    return otherColor(playerOneColor);
}

function getPlayerLabel(color) {
    if (color === playerOneColor) return t("oth.player1");
    return vsComputer ? "Bot" : t("oth.player2");
}

function getColorLabel(color) {
    return t(color === "black" ? "oth.black" : "oth.white");
}

function updateTurnStatus(color = currentPlayer) {
    statusEl.dataset.statusType = "turn";
    statusEl.textContent = t("oth.turn", { color: getColorLabel(color), player: getPlayerLabel(color) });
}

function updateStatusFromState(saved = null) {
    const finished = saved ? Boolean(saved.gameOver) : gameOver;
    if (finished) {
        const black = board.flat().filter(cell => cell === "black").length;
        const white = board.flat().filter(cell => cell === "white").length;
        const winnerColor = black > white ? "black" : white > black ? "white" : null;
        const alternating = matchInProgress && getMatchMode() > 0;
        const roundPlayerOneColor = alternating ? otherColor(playerOneColor) : playerOneColor;
        const name = winnerColor === roundPlayerOneColor ? t("oth.player1") : vsComputer ? "Bot" : t("oth.player2");
        const winner = winnerColor ? t("oth.win", { player: name, color: getColorLabel(winnerColor) }) : t("oth.draw");
        statusEl.dataset.statusType = "result";
        statusEl.textContent = alternating ? t("oth.roundEnded", { winner }) : t("oth.result", { winner, black, white });
    } else if ((saved && saved.pendingTransitionKind === "pass") || (!saved && statusEl.dataset.statusType === "pass" && pendingTransitionKind === "pass")) {
        const color = otherColor(currentPlayer);
        statusEl.dataset.statusType = "pass";
        statusEl.textContent = t("oth.pass", { color: getColorLabel(color), player: getPlayerLabel(color) });
    } else if (!gameStarted && !savedPreviewState && !saved) {
        statusEl.dataset.statusType = "setup";
        statusEl.textContent = t("oth.startStatus");
    } else updateTurnStatus();
}

function updateMatchInfo() {
    if (getMatchMode() === 0) {
        matchLineEl.textContent = t("oth.single");
        matchScoreEl.hidden = true;
        scoreboard.classList.remove("has-match");
        return;
    }
    matchScoreEl.textContent = `${matchWins.playerOne}:${matchWins.playerTwo}`;
    matchScoreEl.hidden = false;
    scoreboard.classList.add("has-match");
    matchLineEl.textContent = t("oth.round", { round: matchRound });
}

let board = [];
let currentPlayer = "black";
let gameOver = false;
let gameStarted = false;
let turnTransitionActive = false;
let playerOneColor = "black";
let matchRound = 1;
let matchWins = { playerOne: 0, playerTwo: 0 };
let matchInProgress = false;
let lastMoveWasPressure = false;
let botMoveTimer = null;
let nextTurnTimer = null;
let passTimer = null;
let gameToken = 0;
let keyboardRow = 3;
let keyboardCol = 3;
let pendingTransitionKind = null;
let savedPreviewState = null;
let savedInSetup = false;
let leavingToMenu = false;
let returningToSetup = false;

window.othelloPlayerProfile = createOthelloPlayerProfile();

function hasSavableGame() {
    return Boolean(gameStarted && (!gameOver || (matchInProgress && getMatchMode() > 0)));
}

function createSavedState() {
    return {
        schemaVersion: 1,
        gameId: "othello",
        savedAt: new Date().toISOString(),
        board: board.map(row => row.slice()),
        currentPlayer,
        gameOver,
        gameStarted,
        turnTransitionActive,
        pendingTransitionKind,
        playerOneColor,
        matchRound,
        matchWins: { ...matchWins },
        matchInProgress,
        lastMoveWasPressure,
        keyboardRow,
        keyboardCol,
        settings: {
            vsComputer,
            botLevelIndex,
            adaptSpeedIndex,
            matchModeIndex,
            botType
        },
        status: statusEl?.textContent || "",
    };
}

function isValidSavedState(saved) {
    return Boolean(saved
        && saved.gameId === "othello"
        && Array.isArray(saved.board)
        && saved.board.length === 8
        && saved.board.every(row => Array.isArray(row)
            && row.length === 8
            && row.every(value => value === null || value === "black" || value === "white"))
        && (saved.currentPlayer === "black" || saved.currentPlayer === "white")
        && typeof saved.gameStarted === "boolean"
        && saved.gameStarted
        && saved.settings
        && typeof saved.settings.vsComputer === "boolean"
        && Number.isInteger(saved.settings.botLevelIndex)
        && saved.settings.botLevelIndex >= 0
        && saved.settings.botLevelIndex < BOT_LEVELS.length
        && Number.isInteger(saved.settings.adaptSpeedIndex)
        && saved.settings.adaptSpeedIndex >= 0
        && saved.settings.adaptSpeedIndex < ADAPT_SPEEDS.length
        && Number.isInteger(saved.settings.matchModeIndex)
        && saved.settings.matchModeIndex >= 0
        && saved.settings.matchModeIndex < MATCH_OPTIONS.length);
}

function writeSavedGame() {
    if (hasSavableGame()) return OthelloStorage.save(createSavedState());
    else OthelloStorage.clear();
}

function saveCurrentGame() {
    if (savedInSetup || leavingToMenu) return;
    writeSavedGame();
}

function updateResumeAction() {
    const saved = OthelloStorage.load();
    const available = !gameStarted && isValidSavedState(saved) && !saved.gameOver;
    resumeSavedButton.hidden = !available;
    setupScreen.classList.toggle("has-saved-game", available);
    if (!gameStarted) { startBtn.textContent = t(available ? "oth.new" : "oth.start"); startBtn.dataset.matchAbort = "false"; }
    if (savedPreviewState && !available) savedPreviewState = null;
}

function updateSavedPreviewPresentation(saved) {
    savedPreviewState = saved ? saved : null;
    boardWrapper.classList.toggle("is-locked", Boolean(savedPreviewState) || !gameStarted);
    boardWrapper.dataset.previewLabel = savedPreviewState
        ? t("oth.previewSaved")
        : t("oth.previewNew");
    boardWrapper.setAttribute("aria-label", savedPreviewState
        ? t("oth.savedBoard")
        : t(gameStarted ? "oth.activeBoard" : "oth.previewBoard"));
}

function moveStartButtonToCenter(previousRect) {
    if (!previousRect || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    requestAnimationFrame(() => {
        const currentRect = startBtn.getBoundingClientRect();
        const distance = previousRect.left + previousRect.width / 2 - (currentRect.left + currentRect.width / 2);
        if (Math.abs(distance) < 1) return;
        startBtn.animate([
            { transform: `translateX(${distance}px)` },
            { transform: "translateX(0)" }
        ], { duration: 300, easing: "cubic-bezier(.2,.8,.3,1)" });
    });
}

function initGame() {
    cancelPendingTurnTimers();
    savedInSetup = false;
    savedPreviewState = null;
    returningToSetup = false;
    pendingTransitionKind = null;
    const token = gameToken;
    if (!matchInProgress || getMatchMode() === 0) {
        matchInProgress = getMatchMode() > 0;
        matchRound = 1;
        matchWins = { playerOne: 0, playerTwo: 0 };
        playerOneColor = "black";
    }
    if (vsComputer && botType === "adaptive" && typeof startAdaptiveRound === "function") {
        updateAdaptiveStrengthUI(startAdaptiveRound(
            window.othelloPlayerProfile,
            ADAPT_SPEEDS[adaptSpeedIndex].key
        ));
    }
    board = Array(8).fill(null).map(() => Array(8).fill(null));
    board[3][3] = "white";
    board[3][4] = "black";
    board[4][3] = "black";
    board[4][4] = "white";

    currentPlayer = "black";
    keyboardRow = 3;
    keyboardCol = 3;
    gameOver = false;
    gameStarted = true;
    document.body.classList.add("game-active");
    updateSavedPreviewPresentation(null);
    turnTransitionActive = false;
    boardEl.classList.remove("disabled");
    boardEl.tabIndex = 0;
    modeBtn.classList.add("disabled");
    renderBoard();
    updateScore();
    updateTurnStatus();
    startBtn.textContent = t(getMatchMode() > 0 ? "oth.endMatch" : "oth.cancel");
    startBtn.dataset.matchAbort = "true";
    if (mobileGameAction) { mobileGameAction.textContent = t("oth.cancel"); mobileGameAction.dataset.matchAbort = "true"; }
    lastMoveWasPressure = false;

    updateBotLevelUI();
    updateMatchInfo();
    if (typeof window.setOthelloMatchSettingsLocked === "function") {
        window.setOthelloMatchSettingsLocked(true);
    }
    if (vsComputer && currentPlayer === getBotColor()) {
        const openingThinkTime = botType === "adaptive" && typeof getAdaptiveBotThinkTime === "function"
            ? getAdaptiveBotThinkTime()
            : typeof getOthelloBotThinkTime === "function"
            ? getOthelloBotThinkTime(botLevelIndex + 1, currentPlayer)
            : 300;
        const openingBudget = window.createBotThinkBudget(window.getBotMoveDelay(openingThinkTime, true));
        const openingMove = chooseBotMove();
        botMoveTimer = setTimeout(() => {
            botMoveTimer = null;
            if (token !== gameToken || !gameStarted || gameOver) return;
            botMove(token, openingMove);
        }, openingBudget.remaining());
    }
    saveCurrentGame();
}

function cancelPendingTurnTimers() {
    if (botMoveTimer !== null) {
        clearTimeout(botMoveTimer);
        botMoveTimer = null;
    }
    if (nextTurnTimer !== null) {
        clearTimeout(nextTurnTimer);
        nextTurnTimer = null;
    }
    if (passTimer !== null) {
        clearTimeout(passTimer);
        passTimer = null;
    }
    pendingTransitionKind = null;
    gameToken += 1;
}

function scheduleNextTurn(delay, token = gameToken) {
    if (nextTurnTimer !== null) clearTimeout(nextTurnTimer);
    turnTransitionActive = true;
    pendingTransitionKind = "move";
    nextTurnTimer = setTimeout(() => {
        nextTurnTimer = null;
        if (token !== gameToken || !gameStarted || gameOver) return;
        turnTransitionActive = false;
        pendingTransitionKind = null;
        nextTurn();
    }, delay);
}

function resetGame() {
    cancelPendingTurnTimers();
    savedInSetup = false;
    returningToSetup = false;
    [scorePlayer1Card, scorePlayer2Card].forEach(element => element.classList.remove("winner"));
    board = createInitialBoard();
    keyboardRow = 3;
    keyboardCol = 3;
    gameStarted = false;
    gameOver = false;
    document.body.classList.remove("game-active");
    turnTransitionActive = false;
    boardEl.classList.add("disabled");
    boardEl.tabIndex = -1;
    modeBtn.classList.remove("disabled");
    playerOneColor = "black";
    renderBoard();
    updateScore();
    statusEl.dataset.statusType = "setup";
    statusEl.textContent = t("oth.startStatus");
    startBtn.textContent = t("oth.start");
    startBtn.dataset.matchAbort = "false";
    if (mobileGameAction) { mobileGameAction.textContent = t("oth.cancel"); mobileGameAction.dataset.matchAbort = "false"; }
    lastMoveWasPressure = false;
    matchInProgress = false;
    matchRound = 1;
    matchWins = { playerOne: 0, playerTwo: 0 };
    updateMatchInfo();
    updateBotLevelUI();
    if (typeof window.setOthelloMatchSettingsLocked === "function") {
        window.setOthelloMatchSettingsLocked(false);
    }
    updateSavedPreviewPresentation(null);
}

function createInitialBoard() {
    const initial = Array(8).fill(null).map(() => Array(8).fill(null));
    initial[3][3] = "white";
    initial[3][4] = "black";
    initial[4][3] = "black";
    initial[4][4] = "white";
    return initial;
}

function showSetupScreen() {
    if (!mobilePrototype) return;
    screenController?.showSetup();
}

function showGameScreen() {
    if (!mobilePrototype) return;
    screenController?.showGame();
    animateMobileAdaptiveStrength();
    fullscreenController?.requestIfChosen();
}

function showSetupAfterSavedGame() {
    cancelPendingTurnTimers();
    document.body.classList.remove("game-active");
    gameStarted = false;
    gameOver = false;
    turnTransitionActive = false;
    savedPreviewState = OthelloStorage.load();
    boardEl.classList.add("disabled");
    boardEl.tabIndex = -1;
    updateSavedPreviewPresentation(savedPreviewState);
    if (mobileGameAction) mobileGameAction.textContent = t("oth.cancel");
    if (typeof window.setOthelloMatchSettingsLocked === "function") {
        window.setOthelloMatchSettingsLocked(Boolean(savedPreviewState));
    }
    if (mobilePrototype) screenController?.showSetup();
    updateResumeAction();
}

function abortToSetup() {
    returningToSetup = false;
    savedInSetup = false;
    window.AndisSavedGameNotice?.hide?.();
    resetGame();
    OthelloStorage.clear();
    updateResumeAction();
    showSetupScreen();
}

function saveAndReturnToSetup() {
    if (returningToSetup) return;
    if (!hasSavableGame()) {
        showSetupScreen();
        return;
    }
    if (writeSavedGame() !== true) { window.AndisSavedGameNotice?.show?.(t("oth.saveFailed"), 3000); return; }
    cancelPendingTurnTimers();
    savedInSetup = true;
    returningToSetup = true;
    window.AndisSavedGameNotice?.show?.(t("oth.saved"), 1000, () => {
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
        if (writeSavedGame() !== true) { window.AndisSavedGameNotice?.show?.(t("oth.saveFailed"), 3000); return; }
        leavingToMenu = true;
        cancelPendingTurnTimers();
        window.AndisSavedGameNotice?.show?.(t("oth.saved"), 1000, () => {
            window.location.href = "../index.html?menu=1";
        });
        return;
    }
    leavingToMenu = true;
    OthelloStorage.clear();
    window.location.href = "../index.html?menu=1";
}

function restoreSavedGame(saved) {
    if (!isValidSavedState(saved)) return false;
    cancelPendingTurnTimers();
    savedInSetup = false;
    savedPreviewState = null;
    returningToSetup = false;
    leavingToMenu = false;

    vsComputer = Boolean(saved.settings.vsComputer);
    botLevelIndex = saved.settings.botLevelIndex;
    adaptSpeedIndex = saved.settings.adaptSpeedIndex;
    matchModeIndex = saved.settings.matchModeIndex;
    botType = saved.settings.botType === "manual" ? "manual" : "adaptive";
    settingsModeButton.textContent = t(vsComputer ? "oth.one" : "oth.two");
    updateBotLevelUI();
    updateMatchModeUI();
    settingsModeButton.textContent = t(vsComputer ? "oth.one" : "oth.two");

    board = saved.board.map(row => row.slice());
    currentPlayer = saved.currentPlayer;
    gameOver = Boolean(saved.gameOver);
    gameStarted = true;
    pendingTransitionKind = saved.pendingTransitionKind === "pass" || saved.pendingTransitionKind === "move"
        ? saved.pendingTransitionKind
        : null;
    turnTransitionActive = Boolean(saved.turnTransitionActive && pendingTransitionKind);
    playerOneColor = saved.playerOneColor === "white" ? "white" : "black";
    matchRound = Math.max(1, Number(saved.matchRound) || 1);
    matchWins = {
        playerOne: Math.max(0, Number(saved.matchWins?.playerOne) || 0),
        playerTwo: Math.max(0, Number(saved.matchWins?.playerTwo) || 0)
    };
    matchInProgress = Boolean(saved.matchInProgress);
    lastMoveWasPressure = Boolean(saved.lastMoveWasPressure);
    keyboardRow = Math.max(0, Math.min(7, Number(saved.keyboardRow) || 0));
    keyboardCol = Math.max(0, Math.min(7, Number(saved.keyboardCol) || 0));

    document.body.classList.add("game-active");
    updateSavedPreviewPresentation(null);
    boardEl.classList.toggle("disabled", gameOver || !gameStarted);
    boardEl.tabIndex = gameOver || !gameStarted || turnTransitionActive ? -1 : 0;
    renderBoard();
    updateScore();
    updateStatusFromState(saved);
    updateMatchInfo();
    const nextRoundAvailable = gameOver && matchInProgress && getMatchMode() > 0;
    const actionLabel = gameOver
        ? t(nextRoundAvailable ? "oth.next" : "oth.new")
        : t(getMatchMode() > 0 ? "oth.endMatch" : "oth.cancel");
    startBtn.textContent = actionLabel;
    startBtn.dataset.matchAbort = String(!gameOver);
    if (mobileGameAction) { mobileGameAction.textContent = actionLabel; mobileGameAction.dataset.matchAbort = String(!gameOver); }
    if (typeof window.setOthelloMatchSettingsLocked === "function") {
        window.setOthelloMatchSettingsLocked(!gameOver || nextRoundAvailable);
    }
    if (mobilePrototype) showGameScreen();
    updateResumeAction();

    const token = gameToken;
    if (!gameOver && pendingTransitionKind === "move") {
        scheduleNextTurn(0, token);
    } else if (!gameOver && pendingTransitionKind === "pass") {
        setTimeout(() => {
            if (token === gameToken) continueTurnAfterTransition();
        }, 0);
    } else if (!gameOver && vsComputer && currentPlayer === getBotColor()) {
        continueTurnAfterTransition();
    }
    saveCurrentGame();
    return true;
}

function showSavedPreview(saved) {
    if (!isValidSavedState(saved)) return false;
    cancelPendingTurnTimers();
    savedInSetup = true;
    savedPreviewState = saved;
    vsComputer = Boolean(saved.settings.vsComputer);
    botLevelIndex = saved.settings.botLevelIndex;
    adaptSpeedIndex = saved.settings.adaptSpeedIndex;
    matchModeIndex = saved.settings.matchModeIndex;
    botType = saved.settings.botType === "manual" ? "manual" : "adaptive";
    settingsModeButton.textContent = t(vsComputer ? "oth.one" : "oth.two");
    updateBotLevelUI();
    updateMatchModeUI();

    board = saved.board.map(row => row.slice());
    currentPlayer = saved.currentPlayer;
    playerOneColor = saved.playerOneColor === "white" ? "white" : "black";
    matchRound = Math.max(1, Number(saved.matchRound) || 1);
    matchWins = {
        playerOne: Math.max(0, Number(saved.matchWins?.playerOne) || 0),
        playerTwo: Math.max(0, Number(saved.matchWins?.playerTwo) || 0)
    };
    matchInProgress = Boolean(saved.matchInProgress);
    gameStarted = false;
    gameOver = false;
    turnTransitionActive = false;
    boardEl.classList.add("disabled");
    boardEl.tabIndex = -1;
    document.body.classList.remove("game-active");
    updateSavedPreviewPresentation(saved);
    updateScore();
    updateStatusFromState(saved);
    updateMatchInfo();
    if (typeof window.setOthelloMatchSettingsLocked === "function") {
        window.setOthelloMatchSettingsLocked(true);
    }
    updateResumeAction();
    return true;
}

mobileGameAction?.addEventListener("click", () => {
    window.AndisSound?.playUiClick?.(0.22);
    if (gameStarted && !gameOver) {
        resetGame();
        OthelloStorage.clear();
        updateResumeAction();
        showSetupScreen();
        return;
    }
    // Nach einer beendeten Einzelrunde oder Matchrunde direkt neu starten.
    // Die Spieleinstellungen bleiben dabei unveraendert und koennen ueber
    // den separaten Zurueck-Button wieder geoeffnet werden.
    initGame();
    showGameScreen();
});

function renderBoard() {
    boardEl.setAttribute("aria-disabled", String(!gameStarted || gameOver));
    boardEl.innerHTML = "";
    const humanMayMove = isHumanTurn() && !turnTransitionActive;
    const validMoves = (gameStarted && !gameOver && humanMayMove)
        ? getAllValidMoves(currentPlayer)
        : [];

    for(let r = 0; r < 8; r++) {
        for(let c = 0; c < 8; c++) {
            const cell = document.createElement("div");
            cell.className = "cell";
            cell.dataset.r = r;
            cell.dataset.c = c;

            if (r === keyboardRow && c === keyboardCol) {
                cell.classList.add("keyboard-focus");
            }

            if(board[r][c]) {
                const piece = document.createElement("div");
                piece.className = `piece ${board[r][c]}`;
                cell.appendChild(piece);
            } else if(validMoves.some(m => m.r === r && m.c === c)) {
                cell.classList.add("valid");
            }
            boardEl.appendChild(cell);
        }
    }
}

function hideValidMoveHints() {
    boardEl.querySelectorAll(".cell.valid").forEach(cell => cell.classList.remove("valid"));
}

function isHumanTurn() {
    return !vsComputer || currentPlayer === playerOneColor;
}

boardEl.tabIndex = -1;
boardEl.addEventListener("keydown", event => {
    if (gameOver || !gameStarted || turnTransitionActive || boardEl.classList.contains("disabled")) return;
    if (vsComputer && currentPlayer !== playerOneColor) return;

    let nextRow = keyboardRow;
    let nextCol = keyboardCol;
    if (event.key === "ArrowUp") nextRow = Math.max(0, keyboardRow - 1);
    else if (event.key === "ArrowDown") nextRow = Math.min(7, keyboardRow + 1);
    else if (event.key === "ArrowLeft") nextCol = Math.max(0, keyboardCol - 1);
    else if (event.key === "ArrowRight") nextCol = Math.min(7, keyboardCol + 1);
    else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        boardEl.querySelector(`.cell[data-r="${keyboardRow}"][data-c="${keyboardCol}"]`)?.click();
        return;
    } else {
        return;
    }

    event.preventDefault();
    keyboardRow = nextRow;
    keyboardCol = nextCol;
    renderBoard();
});

function animateMove(move, flips, player) {
    hideValidMoveHints();
    const opponent = player === "black" ? "white" : "black";
    const placedCell = boardEl.querySelector(`.cell[data-r="${move.r}"][data-c="${move.c}"]`);
    const placedPiece = placedCell?.querySelector(".piece");
    placedPiece?.classList.add("piece-pop");

    flips.forEach(([r, c], index) => {
        const cell = boardEl.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
        const piece = cell?.querySelector(".piece");
        if(!piece) return;

        // Temporär die alte Farbe anzeigen und erst in der Drehmitte wechseln.
        piece.classList.remove(player);
        piece.classList.add(opponent, "piece-flip-out");

        setTimeout(() => {
            piece.classList.remove(opponent, "piece-flip-out");
            piece.classList.add(player, "piece-flip-in");
        }, 150 + index * 65);
    });
}

function getAllValidMoves(player) {
    return OthelloAICore.getAllValidMoves(player, board);
}

function isValidMove(r, c, player) {
    return OthelloAICore.isValidMove(r, c, player, board);
}

function makeMove(r, c, player) {
    const result = OthelloAICore.applyMove(board, { r, c }, player);
    if (!result) return false;
    board = result.board;
    return { move: result.move, flips: result.flips };
}

function getPressureState(player) {
    const opponent = player === "black" ? "white" : "black";
    const opponentMoves = getAllValidMoves(opponent);
    return opponentMoves.length <= 4;
}

function updateScore() {
    let black = 0, white = 0;
    board.flat().forEach(cell => {
        if(cell === "black") black++;
        if(cell === "white") white++;
    });
    const playerOneCount = playerOneColor === "black" ? black : white;
    const playerTwoCount = playerOneColor === "black" ? white : black;
    scorePlayer1El.textContent = playerOneCount;
    scorePlayer2El.textContent = playerTwoCount;
    updateScoreLabels();
}

function updateScoreLabels() {
    const playerTwoColor = otherColor(playerOneColor);
    scorePlayer1Label.textContent = getPlayerLabel(playerOneColor);
    scorePlayer2Label.textContent = getPlayerLabel(playerTwoColor);
    scorePlayer1Card.classList.toggle("score-black", playerOneColor === "black");
    scorePlayer1Card.classList.toggle("score-white", playerOneColor === "white");
    scorePlayer2Card.classList.toggle("score-black", playerTwoColor === "black");
    scorePlayer2Card.classList.toggle("score-white", playerTwoColor === "white");
    scorePlayer1Marker.setAttribute("aria-label", t(playerOneColor === "black" ? "oth.blackPiece" : "oth.whitePiece"));
    scorePlayer2Marker.setAttribute("aria-label", t(playerTwoColor === "black" ? "oth.blackPiece" : "oth.whitePiece"));
}

function continueTurnAfterTransition() {
    passTimer = null;
    if (gameOver || !gameStarted) return;

    turnTransitionActive = false;
    pendingTransitionKind = null;
    updateTurnStatus();
    renderBoard();

    if (vsComputer && currentPlayer === getBotColor()) {
        const botColor = getBotColor();
        const moves = getAllValidMoves(botColor);
        if (moves.length > 0) {
            const thinkTime = botType === "adaptive" && typeof getAdaptiveBotThinkTime === "function"
                ? getAdaptiveBotThinkTime()
                : typeof getOthelloBotThinkTime === "function"
                ? getOthelloBotThinkTime(botLevelIndex + 1, botColor)
                : 300;
            const token = gameToken;
            const thinkBudget = window.createBotThinkBudget(window.getBotMoveDelay(thinkTime, false));
            const plannedMove = chooseBotMove();
            botMoveTimer = setTimeout(() => {
                botMoveTimer = null;
                if (token !== gameToken || !gameStarted || gameOver) return;
                botMove(token, plannedMove);
            }, thinkBudget.remaining());
        }
    }
    saveCurrentGame();
}

function nextTurn() { // NEU: Zentrale Funktion für Spielerwechsel + Bot
    if(checkGameOver()) return;

    currentPlayer = currentPlayer === "black"? "white" : "black";
    let passMessage = null;

    // Hat der nächste Spieler keinen Zug, muss er aussetzen. Der Wechsel
    // passiert hier zentral, damit kein doppelter Spielerwechsel entsteht.
    if(getAllValidMoves(currentPlayer).length === 0) {
        const passedPlayer = currentPlayer;
        const otherPlayer = currentPlayer === "black"? "white" : "black";

        if(getAllValidMoves(otherPlayer).length === 0) {
            endGame();
            return;
        }

        passMessage = t("oth.pass", { color: getColorLabel(passedPlayer), player: getPlayerLabel(passedPlayer) });
        currentPlayer = otherPlayer;
    }

    if (passMessage) {
        statusEl.dataset.statusType = "pass";
        statusEl.textContent = passMessage;
        renderBoard();
        const token = gameToken;
        pendingTransitionKind = "pass";
        passTimer = setTimeout(() => {
            if (token !== gameToken) return;
            continueTurnAfterTransition();
        }, 800);
        return;
    }

    continueTurnAfterTransition();
}

function chooseBotMove() {
    const botColor = getBotColor();
    const moves = getAllValidMoves(botColor);
    if (!moves.length) return null;
    const move = botType === "adaptive"
        ? getAdaptiveBotMove(board, botColor, window.othelloPlayerProfile)
        : getOthelloBotMove(botLevelIndex + 1, botColor);
    return move && moves.some(candidate => candidate.r === move.r && candidate.c === move.c)
        ? move
        : moves[Math.floor(Math.random() * moves.length)];
}

function botMove(token = gameToken, plannedMove = null) { // Bot zieht und ruft dann nextTurn
    if (token !== gameToken || !gameStarted || gameOver) return;
    const botColor = getBotColor();
    const moves = getAllValidMoves(botColor);
    if(moves.length === 0) {
        nextTurn(); // Falls doch kein Zug da ist
        return;
    }
    const selectedMove = plannedMove && moves.some(move => move.r === plannedMove.r && move.c === plannedMove.c)
        ? plannedMove
        : moves[Math.floor(Math.random() * moves.length)];
    const result = makeMove(selectedMove.r, selectedMove.c, botColor);
    if (!result) {
        window.AndisSound?.playError?.(0.22);
        scheduleNextTurn(0, token);
        return;
    }
    window.AndisSound?.playSmallChipDrop?.(0.28);
    updateScore();
    turnTransitionActive = true;
    renderBoard();
    animateMove(result.move, result.flips, botColor);
    lastMoveWasPressure = getPressureState(botColor);
    scheduleNextTurn(430 + result.flips.length * 65, token); // Nach der Animation ist Schwarz dran
    saveCurrentGame();
}

function checkGameOver() {
    const boardFull = board.flat().every(cell => cell!== null);

    // In beiden Regelmodi endet das Spiel, sobald das Brett voll ist oder
    // beide Spieler keinen gültigen Zug mehr haben.
    const noMoves = getAllValidMoves("black").length === 0 &&
                    getAllValidMoves("white").length === 0;

    if(boardFull || noMoves) {
        endGame();
        return true;
    }
    return false;
}
function endGame() {
    if (gameOver) return;
    gameOver = true;
    boardEl.setAttribute("aria-disabled", "true");
    document.body.classList.add("game-active");
    boardEl.tabIndex = -1;
    cancelPendingTurnTimers();
    if (vsComputer && window.othelloPlayerProfile) {
        window.othelloPlayerProfile.gamesPlayed += 1;
    }
    boardEl.classList.add("disabled");
    settingsPanel.classList.remove("disabled"); // WICHTIG: wieder freigeben
    modeBtn.classList.remove("disabled");
    startBtn.textContent = t("oth.start");

    let black = board.flat().filter(cell => cell === "black").length;
    let white = board.flat().filter(cell => cell === "white").length;
    const roundWinnerColor = black > white ? "black" : white > black ? "white" : null;
    const winnerParticipant = roundWinnerColor === playerOneColor ? t("oth.player1") : vsComputer ? "Bot" : t("oth.player2");
    const winner = roundWinnerColor ? t("oth.win", { player: winnerParticipant, color: getColorLabel(roundWinnerColor) }) : t("oth.draw");
    scorePlayer1Card.classList.toggle("winner", roundWinnerColor === playerOneColor);
    scorePlayer2Card.classList.toggle("winner", roundWinnerColor === otherColor(playerOneColor));
    if (window.othelloPlayerProfile && vsComputer && botType === "adaptive") {
        window.othelloPlayerProfile.lastResult = roundWinnerColor === null
            ? "draw"
            : roundWinnerColor === playerOneColor ? "playerWin" : "botWin";
    }

    if (getMatchMode() > 0 && matchInProgress) {
        const winnerKey = roundWinnerColor === playerOneColor ? "playerOne" : "playerTwo";
        if (roundWinnerColor) matchWins[winnerKey] += 1;

        playerOneColor = otherColor(playerOneColor);
        matchRound += 1;
        updateScore();
        updateMatchInfo();
        statusEl.dataset.statusType = "result";
        statusEl.textContent = t("oth.roundEnded", { winner });
        startBtn.textContent = t("oth.next");
        startBtn.dataset.matchAbort = "false";
        if (mobileGameAction) { mobileGameAction.textContent = t("oth.next"); mobileGameAction.dataset.matchAbort = "false"; }
        if (typeof window.setOthelloMatchSettingsLocked === "function") {
            window.setOthelloMatchSettingsLocked(true);
        }
        saveCurrentGame();
        return;
    }
    statusEl.dataset.statusType = "result";
    statusEl.textContent = t("oth.result", { winner, black, white });
    startBtn.textContent = t("oth.new");
    startBtn.dataset.matchAbort = "false";
    if (mobileGameAction) { mobileGameAction.textContent = t("oth.new"); mobileGameAction.dataset.matchAbort = "false"; }
    if (typeof window.setOthelloMatchSettingsLocked === "function") {
        window.setOthelloMatchSettingsLocked(false);
    }
    saveCurrentGame();
}

boardEl.addEventListener("pointerdown", (e) => {
    const cell = e.target.closest(".cell");
    if (!cell) return;
    const invalid = gameOver || !gameStarted || turnTransitionActive || (vsComputer && currentPlayer !== playerOneColor);
    if (!invalid) return;
    e.preventDefault();
    cell.blur();
    window.AndisSound?.playError?.(0.22);
}, true);

boardEl.addEventListener("click", (e) => {
    if(gameOver || !gameStarted || turnTransitionActive) return;
    if(vsComputer && currentPlayer !== playerOneColor) return; // Klick blocken wenn Bot dran

    const cell = e.target.closest(".cell");
    if(!cell) return;
    const r = parseInt(cell.dataset.r);
    const c = parseInt(cell.dataset.c);

    if (!isValidMove(r, c, currentPlayer)) {
        window.AndisSound?.playError?.(0.22);
        return;
    }

    const learningBoard = board.map(row => row.slice());
    const learningPlayerMoves = getAllValidMoves(currentPlayer);
    const learningOpponent = currentPlayer === "black" ? "white" : "black";
    const learningOpponentMoves = getAllValidMoves(learningOpponent);

    const result = makeMove(r, c, currentPlayer);
    if(result) {
        window.AndisSound?.playSmallChipDrop?.(0.28);
        if (vsComputer && window.othelloPlayerProfile && currentPlayer === playerOneColor) {
            const learningState = { board, playerProfile: window.othelloPlayerProfile };
            const pressureForMove = learningOpponentMoves.length <= 4;
            othelloTrackPlayerMove(learningState, { r, c }, currentPlayer, pressureForMove);
            othelloTrackMoveQuality(
                learningState,
                { r, c },
                currentPlayer,
                learningBoard,
                learningPlayerMoves,
                learningOpponentMoves
            );
            if (result.flips.length >= 3) {
                window.othelloPlayerProfile.style.aggressive += 1;
            } else if (result.flips.length <= 1) {
                window.othelloPlayerProfile.style.careful += 1;
            }
        }
        updateScore();
        turnTransitionActive = true;
        renderBoard();
        animateMove(result.move, result.flips, currentPlayer);
        lastMoveWasPressure = getPressureState(currentPlayer);
        scheduleNextTurn(430 + result.flips.length * 65); // Erst nach der Animation wechseln
        saveCurrentGame();
    } else {
        window.AndisSound?.playError?.(0.22);
    }
});

resetGame();

function saveOnPageExit() { if (hasSavableGame()) saveCurrentGame(); }
window.addEventListener("beforeunload", saveOnPageExit);

const menuButton = document.getElementById("backIcon");
menuButton?.addEventListener("click", event => {
    event.preventDefault();
    window.AndisSound?.playUiClick?.(0.22);
    if (hasSavableGame()) leaveToMenu();
    else window.location.href = "../index.html?menu=1";
});

window.AndisNavigation?.bindBackButton?.({
    button: mobileSettingsBack,
    isGameActive: () => document.body.classList.contains("game-active") || gameStarted,
    isMatchRunning: () => gameStarted && !gameOver,
    onActiveBack: saveAndReturnToSetup,
    onAbortConfirmed: abortToSetup,
    onMenuBack: saveAndReturnToSetup
});

const browserBackGuard = window.AndisNavigation?.bindBrowserBack?.({
    isGameActive: () => document.body.classList.contains("game-active") || gameStarted,
    isMatchRunning: () => gameStarted && !gameOver,
    onAbortConfirmed: leaveToMenu
});

resumeSavedButton?.addEventListener("click", () => {
    window.AndisSound?.playUiClick?.(0.22);
    const saved = OthelloStorage.load();
    if (isValidSavedState(saved)) restoreSavedGame(saved);
});

updateResumeAction();
const savedOthello = OthelloStorage.load();
const returnedFromGuide = new URLSearchParams(window.location.search).get("guide") === "1";
if (isValidSavedState(savedOthello)) {
    if (!returnedFromGuide && savedOthello.gameOver) restoreSavedGame(savedOthello);
    else showSavedPreview(savedOthello);
}

function updateOthelloLanguage() {
    window.AndisI18n.apply();
    document.getElementById("helpIcon").href = window.AndisI18n.getLanguage() === "en" ? "Anleitung-en.html" : "Anleitung.html";
    const buttons = [settingsModeButton, settingsMatchButton, settingsBotLevelButton, settingsAdaptSpeedButton];
    const disabled = buttons.map(button => button.disabled);
    settingsModeButton.textContent = t(vsComputer ? "oth.one" : "oth.two");
    updateBotLevelUI();
    updateMatchModeUI();
    buttons.forEach((button, index) => { button.disabled = disabled[index]; button.classList.toggle("button-disabled", disabled[index]); });
    updateMatchInfo();
    updateScoreLabels();
    updateSavedPreviewPresentation(savedPreviewState);
    updateStatusFromState(savedPreviewState);
    if (gameStarted && !gameOver) {
        startBtn.textContent = t(getMatchMode() > 0 ? "oth.endMatch" : "oth.cancel");
        startBtn.dataset.matchAbort = "true";
        if (mobileGameAction) { mobileGameAction.textContent = t("oth.cancel"); mobileGameAction.dataset.matchAbort = "true"; }
    } else if (gameOver) {
        const key = matchInProgress && getMatchMode() > 0 ? "oth.next" : "oth.new";
        startBtn.textContent = t(key); startBtn.dataset.matchAbort = "false";
        if (mobileGameAction) { mobileGameAction.textContent = t(key); mobileGameAction.dataset.matchAbort = "false"; }
    } else updateResumeAction();
    normalizeFullscreenLabel();
}
window.addEventListener("foundry:languagechange", updateOthelloLanguage);
updateOthelloLanguage();
