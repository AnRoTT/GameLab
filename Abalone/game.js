(function () {
    "use strict";
    const t = (key, values) => window.AndisI18n.t(key, values);
    const Core = window.AbaloneAICore;
    const BOT_PREVIEW_DURATION_MS = 1300;
    // Audio bekommt nach einem menschlichen Zug Zeit zum Anlaufen, bevor
    // die synchrone Suche den Browser-Hauptthread belegt.
    const MOVE_SOUND_LEAD_MS = 400;
    const EJECTION_SOUND_LEAD_MS = 1000;
    const board = document.getElementById("board");
    const status = document.getElementById("status");
    const scorePlayer1 = document.getElementById("scorePlayer1");
    const scorePlayer2 = document.getElementById("scorePlayer2");
    const labelPlayer1 = document.getElementById("labelPlayer1");
    const labelPlayer2 = document.getElementById("labelPlayer2");
    const countPlayer1 = document.getElementById("countPlayer1");
    const countPlayer2 = document.getElementById("countPlayer2");
    const startButton = document.getElementById("startButton");
    const modeButton = document.getElementById("modeButton");
    const botLevelButton = document.getElementById("botLevelButton");
    const adaptiveSpeedButton = document.getElementById("adaptiveSpeedButton");
    const matchButton = document.getElementById("matchButton");
    const matchScore = document.getElementById("matchScore");
    const matchLine = document.getElementById("matchLine");
    const matchWinsElement = document.getElementById("matchWins");
    const adaptivePanel = document.getElementById("adaptivePanel");
    const adaptiveStrengthTrack = document.getElementById("adaptiveStrengthTrack");
    const adaptiveStrengthFill = document.getElementById("adaptiveStrengthFill");
    const adaptiveStrengthValue = document.getElementById("adaptiveStrengthValue");
    const captureSlots = [...document.querySelectorAll(".capture-slot[data-edge]")];
    const resumeSavedButton = document.getElementById("resumeSavedButton");
    const mobileBoardStage = document.getElementById("mobileBoardStage");
    const captureEdges = ["top", "topRight", "bottomRight", "bottom", "bottomLeft", "topLeft"];
    const validBoardCells = new Set(Object.keys(Core.createInitialState().cells));
    const isValidSavedState = (candidate) => {
        const savedState = candidate?.state;
        if (!candidate || ![undefined, "abalone"].includes(candidate.gameId)
            || ![undefined, 1].includes(candidate.schemaVersion)
            || candidate.gameActive !== true || !savedState || typeof savedState !== "object"
            || !savedState.cells || typeof savedState.cells !== "object"
            || !["black", "white"].includes(savedState.turn)
            || !savedState.pushed || !savedState.captured
            || !["black", "white"].every(color => Number.isInteger(savedState.pushed[color])
                && savedState.pushed[color] >= 0 && savedState.pushed[color] <= 6)
            || !captureEdges.every(edge => Array.isArray(savedState.captured[edge])
                && savedState.captured[edge].every(color => color === "black" || color === "white"))
            || Object.keys(savedState.cells).length !== validBoardCells.size
            || Object.entries(savedState.cells).some(([cell, color]) => !validBoardCells.has(cell)
                || ![null, "black", "white"].includes(color))
            || ![null, undefined, "black", "white"].includes(savedState.winner)
            || (savedState.winReason !== undefined && !["ejection", "blocked"].includes(savedState.winReason))
            || (savedState.draw !== undefined && typeof savedState.draw !== "boolean")
            || (savedState.winner && savedState.draw)
            || (!savedState.winner && (savedState.pushed.black >= 6 || savedState.pushed.white >= 6))) return false;
        const colorsOnBoard = Object.values(savedState.cells);
        const capturedColors = captureEdges.flatMap(edge => savedState.captured[edge]);
        if (["black", "white"].some(color => {
            const opponent = color === "black" ? "white" : "black";
            const captured = capturedColors.filter(value => value === color).length;
            return captured !== savedState.pushed[opponent]
                || colorsOnBoard.filter(value => value === color).length + captured !== 14;
        })) return false;
        if (savedState.winReason === "ejection"
            && (!savedState.winner || savedState.pushed[savedState.winner] < 6)) return false;
        if (savedState.winReason === "blocked") {
            const blockedPosition = { ...savedState, winner: null, draw: false };
            if (!savedState.winner || savedState.draw || savedState.winner === savedState.turn
                || savedState.pushed[savedState.winner] >= 6
                || Core.listLegalMoves(blockedPosition).length !== 0) return false;
        } else if (savedState.winner && savedState.pushed[savedState.winner] < 6) {
            return false;
        }
        if (!savedState.winner && savedState.winReason !== undefined) return false;
        const settings = candidate.settings;
        return Boolean(settings
            && ["human", "bot"].includes(settings.playerMode)
            && ["manual", "adaptive"].includes(settings.botType)
            && Number.isInteger(Number(settings.botLevel)) && Number(settings.botLevel) >= 1 && Number(settings.botLevel) <= 4
            && ["single", "alternating"].includes(settings.matchMode)
            && candidate.matchWins && [1, 2].every(player => Number.isInteger(candidate.matchWins[player]) && candidate.matchWins[player] >= 0)
            && Number.isInteger(candidate.matchRound) && candidate.matchRound >= 1
            && (!(savedState.winner || savedState.draw) || (settings.matchMode === "alternating" && candidate.matchRunning === true))
            && (candidate.repetitionHistory === undefined || (Array.isArray(candidate.repetitionHistory) && candidate.repetitionHistory.length >= 1 && candidate.repetitionHistory.length <= 9 && candidate.repetitionHistory.every(key => typeof key === "string") && candidate.repetitionHistory.at(-1) === Core.positionKey(savedState)))
            && (candidate.pendingDrawOffer === undefined || candidate.pendingDrawOffer === null || (["black", "white"].includes(candidate.pendingDrawOffer.offerer) && typeof candidate.pendingDrawOffer.acceptedPosition === "string" && !savedState.winner && !savedState.draw)));
    };
    const storedGame = window.AbaloneStorage?.load?.();
    const savedGame = isValidSavedState(storedGame) ? storedGame : null;
    const savedSettings = savedGame?.settings || {};
    let state = Core.createInitialState();
    let repetitionHistory = [Core.positionKey(state)];
    let pendingDrawOffer = null;
    let selected = [];
    let focused = Object.keys(state.cells).find((cell) => state.cells[cell] === state.turn) || "0,0";
    let inputMode = "pointer";
    let highlightedMoves = new Map();
    let gameActive = false;
    let playerMode = savedSettings.playerMode === "human" ? "human" : "bot";
    let botType = savedSettings.botType === "adaptive" ? "adaptive" : "manual";
    let botLevel = [1, 2, 3, 4].includes(Number(savedSettings.botLevel)) ? Number(savedSettings.botLevel) : 1;
    let botTimer = null;
    let botPreviewTimer = null;
    let botArrivalTimer = null;
    const botTurnGuard = window.createBotTurnGuard();
    let botThinking = false;
    let botPreview = null;
    let botArrival = null;
    let botHasMoved = false;
    let matchMode = savedSettings.matchMode === "alternating" ? "alternating" : "single";
    let matchWins = { 1: 0, 2: 0 };
    let matchRound = 1;
    let matchRunning = false;
    let roundResultRecorded = false;
    let pendingSavedGame = savedGame;
    let saveFailureShown = false;
    let newGameSetupActive = false;
    let returningToSetup = false;
    let mobileSession = window.AndisMobileLayout?.detectMobileSession?.() ?? false;
    const boardShell = document.querySelector(".board-shell");
    const setupScreen = document.getElementById("setupScreen");
    const gameScreen = document.getElementById("gameScreen");
    const backButton = document.getElementById("backIcon");
    const cancelButton = document.getElementById("cancelButton");
    const mobileBackButton = document.getElementById("mobileSettingsBack");

    function blackParticipant(displayMatchMode = matchMode, displayRound = matchRound) {
        return displayMatchMode === "alternating" && displayRound % 2 === 0 ? 2 : 1;
    }
    function colorForParticipant(participant, displayMatchMode = matchMode, displayRound = matchRound) {
        return blackParticipant(displayMatchMode, displayRound) === participant ? "black" : "white";
    }
    function participantForColor(color) { return color === "black" ? blackParticipant() : 3 - blackParticipant(); }
    function colorLabel(color) { return t(color === "black" ? "ab.black" : "ab.white"); }
    function remainingMarbles(color, displayState = state) {
        return 14 - displayState.pushed[color === "black" ? "white" : "black"];
    }
    function updateParticipantScore(participant, element, label, count, displayState = state, displayMatchMode = matchMode, displayRound = matchRound, displayPlayerMode = playerMode) {
        const color = colorForParticipant(participant, displayMatchMode, displayRound);
        const name = participantName(participant, displayPlayerMode);
        const colorName = colorLabel(color);
        const remaining = remainingMarbles(color, displayState);
        element.classList.toggle("score-black", color === "black");
        element.classList.toggle("score-white", color === "white");
        element.setAttribute("aria-label", t("ab.scoreLabel", { name, color: colorName, count: remaining }));
        element.title = t("ab.scoreTitle", { name, color: colorName, count: remaining });
        label.textContent = name;
        count.textContent = String(remaining);
        return `${name} ${colorName} ${remaining}`;
    }
    function isBotTurn() { return playerMode === "bot" && state.turn === colorForParticipant(2); }
    function isHumanTurn() { return playerMode !== "bot" || state.turn === colorForParticipant(1); }
    function botLabel(level = botLevel) {
        return t(({ 1: "ab.beginner", 2: "ab.hobby", 3: "ab.club", 4: "ab.master" })[level] || "ab.beginner");
    }
    function activeBotName() { return botType === "adaptive" ? t("ab.botAdaptive") : botLabel(); }
    function activeBotThinkingName() {
        return activeBotName();
    }
    function isAdaptiveBot() { return playerMode === "bot" && botType === "adaptive"; }
    function savedGameBlocksSettings() {
        return !gameActive && !newGameSetupActive && Boolean(pendingSavedGame || findValidSavedGame());
    }
    let adaptiveStrengthIntroPending = false;
    function updateAdaptiveUI() {
        const active = isAdaptiveBot();
        const ui = window.AbaloneAdaptiveBot.getUiState();
        const wasActive = adaptivePanel.classList.contains("active");
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const gameScreenVisible = !gameScreen.hidden;
        const mobileIntroStartsInSetup = active && !wasActive && mobileSession && !gameScreenVisible;
        if (mobileIntroStartsInSetup) adaptiveStrengthIntroPending = true;
        if (!active) adaptiveStrengthIntroPending = false;
        const shouldAnimateStrength = active && !reducedMotion && (
            (!wasActive && (!mobileSession || gameScreenVisible))
            || (adaptiveStrengthIntroPending && gameScreenVisible)
        );
        adaptivePanel.classList.toggle("active", active);
        adaptivePanel.setAttribute("aria-hidden", String(!active));
        if (adaptiveStrengthIntroPending && gameScreenVisible) adaptiveStrengthIntroPending = false;
        adaptiveStrengthTrack.setAttribute("aria-label", t("ab.strength"));
        adaptiveStrengthTrack.setAttribute("aria-valuenow", String(ui.skill));
        window.FoundryAdaptiveStrength.set(adaptiveStrengthFill, ui.skill, shouldAnimateStrength);
        adaptiveStrengthValue.textContent = ui.skill + "%";
        adaptiveSpeedButton.textContent = active ? t(({ slow: "ab.slow", normal: "ab.normal", fast: "ab.fast" })[ui.speed]) : "-";
        adaptiveSpeedButton.title = t(active ? "ab.speedChange" : "ab.speedUnavailable");
        adaptiveSpeedButton.disabled = !active || savedGameBlocksSettings() || (gameActive && !(state.winner || state.draw));
    }
    window.updateAbaloneAdaptiveStrengthUI = updateAdaptiveUI;

    function updateSetupControls() {
        const gameEnded = Boolean(state.winner || state.draw);
        const setupLocked = (gameActive && !gameEnded) || savedGameBlocksSettings();
        modeButton.textContent = t(playerMode === "bot" ? "ab.onePlayer" : "ab.twoPlayers");
        modeButton.disabled = setupLocked;
        matchButton.textContent = t(matchMode === "alternating" ? "ab.alternating" : "ab.single");
        matchButton.disabled = setupLocked;
        botLevelButton.textContent = playerMode !== "bot" ? t("ab.twoLocal") : `Bot - ${botType === "adaptive" ? t("ab.adaptive") : botLabel()}`;
        botLevelButton.title = botLevelButton.textContent;
        botLevelButton.disabled = setupLocked || playerMode !== "bot";
        mobileBackButton.textContent = t(gameEnded && matchMode === "single" ? "settings.title" : "ab.back");
        startButton.disabled = false;
        startButton.title = "";
        updateAdaptiveUI();
    }

    const directionNames = new Map([["1,0", "ab.right"], ["-1,0", "ab.left"], ["0,1", "ab.downRight"], ["0,-1", "ab.upLeft"], ["1,-1", "ab.upRight"], ["-1,1", "ab.downLeft"]]);
    const directionArrows = new Map([
        ["1,0", "\u2192"], ["-1,0", "\u2190"], ["0,1", "\u2198"],
        ["0,-1", "\u2196"], ["1,-1", "\u2197"], ["-1,1", "\u2199"]
    ]);

    function cellName(value) {
        const [q, r] = value.split(",").map(Number);
        return t("ab.cell", { q: q + 5, r: r + 5 });
    }
    function buildMoveHints() {
        const entries = selected.length ? Core.listMoves(state, selected) : [];
        const previewCells = new Set();
        const ejectedCells = new Set();
        const candidates = entries.map((entry) => {
            const { move, direction } = entry;
            move.to.filter((cell) => !move.from.includes(cell)).forEach((cell) => previewCells.add(cell));

            if (move.pushed.length) {
                const [dq, dr] = direction;
                move.pushed.forEach((cell) => {
                    const [q, r] = cell.split(",").map(Number);
                    const destination = Core.key(q + dq, r + dr);
                    if (Object.hasOwn(state.cells, destination)) previewCells.add(destination);
                    else ejectedCells.add(cell);
                });
            }

            const availableTargets = move.to.filter((cell) => !move.from.includes(cell));
            const anchors = (availableTargets.length ? availableTargets : move.to).slice().sort((a, b) => {
                const [aq, ar] = a.split(",").map(Number);
                const [bq, br] = b.split(",").map(Number);
                const [dq, dr] = direction;
                const projection = (q, r) => (q + r / 2) * (dq + dr / 2) + (r * .866) * (dr * .866);
                return projection(bq, br) - projection(aq, ar);
            });
            return { entry, anchors, directionKey: direction.join(",") };
        });

        const anchorUse = new Map();
        candidates.forEach(({ anchors }) => anchors.forEach((cell) => anchorUse.set(cell, (anchorUse.get(cell) || 0) + 1)));
        const targets = new Map();
        const usedAnchors = new Set();

        candidates.forEach((candidate) => {
            const anchor = candidate.anchors.find((cell) => anchorUse.get(cell) === 1 && !usedAnchors.has(cell));
            if (anchor) {
                targets.set(anchor, candidate);
                usedAnchors.add(anchor);
                candidate.anchor = anchor;
            }
        });
        candidates.forEach((candidate) => {
            if (candidate.anchor) return;
            const anchor = candidate.anchors.find((cell) => !usedAnchors.has(cell)) || candidate.anchors[0];
            if (!anchor) return;
            targets.set(anchor, candidate);
            usedAnchors.add(anchor);
            candidate.anchor = anchor;
        });

        return { entries, previewCells, ejectedCells, targets };
    }

    function applySelectedMove(move) {
        const wasBotMove = isBotTurn();
        if (wasBotMove) {
            const [dq, dr] = botPreview?.direction || moveDirection(move);
            const destinations = [...move.to];
            move.pushed.forEach((cell) => {
                const [q, r] = cell.split(",").map(Number);
                const nextCell = Core.key(q + dq, r + dr);
                if (Object.hasOwn(state.cells, nextCell)) destinations.push(nextCell);
            });
            botArrival = { cells: new Set(destinations), dq, dr };
        } else botArrival = null;
        const beforeMove = state;
        const previousOffer = pendingDrawOffer;
        const mover = beforeMove.turn;
        state = Core.applyMove(state, move);
        const resultingPosition = Core.positionKey(state);
        repetitionHistory.push(resultingPosition);
        if (repetitionHistory.length > 9) repetitionHistory.shift();
        pendingDrawOffer = null;
        if (!state.winner && previousOffer && resultingPosition === previousOffer.acceptedPosition) {
            state.draw = true;
        } else if (!state.winner && !previousOffer && repetitionHistory.length >= 8) {
            const recent = repetitionHistory.slice(-8);
            if (recent[0] === recent[4] && recent[1] === recent[5] && recent[2] === recent[6] && recent[3] === recent[7]) {
                pendingDrawOffer = { offerer: mover, acceptedPosition: recent[0] };
            }
        }
        if (adjudicateBlockedPosition()) {
            pendingDrawOffer = null;
            repetitionHistory[repetitionHistory.length - 1] = Core.positionKey(state);
        }
        if (playerMode === "bot" && !wasBotMove) {
            Core.trackPlayerMove(window.abalonePlayerProfile, beforeMove, move, state);
        }
        if (state.winner || state.draw) recordRoundResult();
        if (wasBotMove) botHasMoved = true;
        selected = [];
        focused = Object.keys(state.cells).find((cell) => state.cells[cell] === state.turn) || "0,0";
        const moveSound = move.ejected ? "marple_falling.mp3" : "marple_clack.mp3";
        const moveVolume = move.ejected ? 0.25 : 0.24;
        window.AndisSound?.playFile?.(moveSound, moveVolume);
        render();
        if (wasBotMove) {
            if (botArrivalTimer !== null) window.clearTimeout(botArrivalTimer);
            botArrivalTimer = window.setTimeout(() => {
                botArrival = null;
                botArrivalTimer = null;
                render();
            }, 360);
        }
        if (gameActive && !state.winner && !state.draw && isBotTurn()) {
            scheduleBotMove(wasBotMove ? 0 : (move.ejected ? EJECTION_SOUND_LEAD_MS : MOVE_SOUND_LEAD_MS));
        }
        else if (isHumanTurn()) board.focus();
    }

    function isKeyboardActionable(cell) {
        return state.cells[cell] === state.turn || highlightedMoves.has(cell);
    }

    function findNextKeyboardCell(from, direction) {
        let [q, r] = from.split(",").map(Number);
        const [dq, dr] = direction;
        for (let distance = 0; distance < 9; distance++) {
            q += dq;
            r += dr;
            const candidate = Core.key(q, r);
            if (!Object.hasOwn(state.cells, candidate)) return null;
            if (isKeyboardActionable(candidate)) return candidate;
        }
        return null;
    }

    function canExtendSelection(id) {
        if (!selected.length || selected.length >= 3 || state.cells[id] !== state.turn) return false;
        const [q, r] = id.split(",").map(Number);
        const adjacent = selected.some((item) => {
            const [sq, sr] = item.split(",").map(Number);
            return Math.max(Math.abs(q - sq), Math.abs(r - sr), Math.abs(q + r - sq - sr)) === 1;
        });
        return adjacent && Core.isValidGroup(state, [...selected, id]);
    }

    function hasSavableGame() {
        return Boolean(gameActive && state?.cells
            && (!(state.winner || state.draw) || (matchMode === "alternating" && matchRunning)));
    }

    function createSavedState() {
        return {
            schemaVersion: 1,
            gameId: "abalone",
            savedAt: new Date().toISOString(),
            state,
            gameActive,
            settings: { playerMode, botType, botLevel, matchMode },
            botHasMoved,
            matchWins: { ...matchWins },
            matchRound,
            matchRunning,
            roundResultRecorded,
            repetitionHistory: [...repetitionHistory],
            pendingDrawOffer: pendingDrawOffer ? { ...pendingDrawOffer } : null,
            adaptiveRoundSnapshot: window.AbaloneAdaptiveBot.getRoundSnapshot()
        };
    }

    function writeSavedGame() {
        if (!hasSavableGame()) return null;
        return window.AbaloneStorage?.save?.(createSavedState()) === true;
    }

    function saveCurrentGame() {
        if (!hasSavableGame()) return null;
        const saved = writeSavedGame();
        if (saved) saveFailureShown = false;
        else if (!saveFailureShown) {
            saveFailureShown = true;
            window.AndisSavedGameNotice?.show?.(t("ab.saveFailed"), 3000);
        }
        return saved;
    }

    function findValidSavedGame() {
        const value = window.AbaloneStorage?.load?.();
        return isValidSavedState(value) ? { value } : null;
    }

    function updateResumeAction() {
        const candidate = pendingSavedGame ? { value: pendingSavedGame } : findValidSavedGame();
        const savedFinishedMatchRound = Boolean(candidate
            && candidate.value.settings.matchMode === "alternating"
            && candidate.value.matchRunning
            && (candidate.value.state.winner || candidate.value.state.draw));
        const finishedRound = Boolean((state.winner || state.draw) && matchRunning) || savedFinishedMatchRound;
        const showResume = Boolean(!gameActive && candidate && !newGameSetupActive && !finishedRound);
        if (resumeSavedButton) resumeSavedButton.hidden = !showResume;
        const gameEnded = Boolean(state.winner || state.draw);
        startButton.dataset.matchAbort = String(gameActive && !gameEnded);
        cancelButton.dataset.matchAbort = String(gameActive && !gameEnded);
        startButton.textContent = gameActive && !gameEnded
            ? t("ab.cancel")
            : finishedRound
                ? t("ab.newRound")
                : gameEnded
                ? t("ab.newGame")
                : showResume ? t("ab.newGame") : t("ab.start");
    }



    function render({ languageOnly = false } = {}) {
        if (!languageOnly && hasSavableGame()) saveCurrentGame();
        else if (!languageOnly && gameActive && (state.winner || state.draw)) window.AbaloneStorage?.clear?.();
        const gameEnded = Boolean(state.winner || state.draw);
        const savedPreview = newGameSetupActive ? null : pendingSavedGame
            ? { value: pendingSavedGame }
            : findValidSavedGame();
        const savedPreviewState = !gameActive ? savedPreview?.value.state : null;
        const boardDisplayState = savedPreviewState || state;
        const previewSettings = savedPreviewState ? savedPreview.value.settings : null;
        const displayMatchMode = previewSettings?.matchMode || matchMode;
        const displayPlayerMode = previewSettings?.playerMode || playerMode;
        const displayRound = previewSettings
            ? Math.max(1, Number(savedPreview.value.matchRound) || 1)
            : matchRound;
        const displayMatchWins = savedPreview?.value.matchWins || matchWins;
        const humanTurn = isHumanTurn() && !gameEnded;
        const hints = gameActive && humanTurn ? buildMoveHints() : { entries: [], previewCells: new Set(), ejectedCells: new Set(), targets: new Map() };
        highlightedMoves = new Map([...hints.targets].map(([cell, candidate]) => [cell, candidate.entry.move]));
        const previewMove = botPreview?.move || null;
        const previewFrom = new Set(previewMove?.from || []);
        const previewTo = new Set(previewMove?.to || []);
        const previewPushed = new Set(previewMove?.pushed || []);
        const previewEjected = previewMove?.ejected && previewMove.pushed.length
            ? previewMove.pushed[previewMove.pushed.length - 1] : null;
        const previewArrowCell = previewMove?.to.at(-1);
        const fragment = document.createDocumentFragment();
        Object.entries(boardDisplayState.cells).forEach(([id, owner]) => {
            const [q, r] = id.split(",").map(Number);
            const target = hints.targets.get(id);
            const isPreview = hints.previewCells.has(id);
            const isEjected = hints.ejectedCells.has(id);
            const isBotArrival = botArrival?.cells.has(id);
            const botArrow = botPreview?.directionKey && id === previewArrowCell ? directionArrows.get(botPreview.directionKey) : "";
            const button = document.createElement("button");
            button.type = "button";
            button.className = `hole${owner ? ` ${owner}` : ""}${selected.includes(id) ? " selected" : ""}${isPreview ? " move-preview" : ""}${target ? " move-target" : ""}${isEjected ? " eject-preview" : ""}${previewFrom.has(id) ? " bot-preview-source" : ""}${previewTo.has(id) ? " bot-preview-target" : ""}${previewPushed.has(id) ? " bot-preview-pushed" : ""}${id === previewEjected ? " bot-preview-ejected" : ""}${isBotArrival ? " bot-moving-in" : ""}${focused === id && inputMode === "keyboard" ? " keyboard-focus" : ""}`;
            button.style.setProperty("--q", q);
            button.style.setProperty("--r", r);
            if (isBotArrival) {
                const spacing = Number.parseFloat(getComputedStyle(boardShell).getPropertyValue("--spacing")) || 0;
                button.style.setProperty("--slide-x", `${-(botArrival.dq + botArrival.dr / 2) * spacing}px`);
                button.style.setProperty("--slide-y", `${-botArrival.dr * spacing * .866}px`);
            }
            if (botArrow) button.dataset.botArrow = botArrow;
            button.dataset.cell = id;
            button.setAttribute("role", "gridcell");
            button.tabIndex = -1;
            const directionLabel = target ? t(directionNames.get(target.directionKey)) : "";
            const descriptions = [cellName(id), t(owner ? owner === "black" ? "ab.blackMarble" : "ab.whiteMarble" : "ab.free")];
            if (target) descriptions.push(t("ab.target", { direction: directionLabel }));
            else if (isPreview) descriptions.push(t("ab.previewPart"));
            if (isEjected) descriptions.push(t("ab.ejected"));
            button.setAttribute("aria-label", descriptions.join(", "));
            button.setAttribute("aria-pressed", String(selected.includes(id)));
            if (previewFrom.has(id)) button.setAttribute("aria-label", `${button.getAttribute("aria-label")}, ${t("ab.botSource")}`);
            if (previewTo.has(id)) button.setAttribute("aria-label", `${button.getAttribute("aria-label")}, ${t("ab.botTarget")}`);
            if (previewPushed.has(id)) button.setAttribute("aria-label", `${button.getAttribute("aria-label")}, ${t("ab.botPush")}`);
            if (id === previewEjected) button.setAttribute("aria-label", `${button.getAttribute("aria-label")}, ${t("ab.botEject")}`);
            if (target) {
                button.dataset.moveArrow = directionArrows.get(target.directionKey);
                button.dataset.targetOccupied = String(owner !== null && owner !== boardDisplayState.turn);
                button.title = t("ab.moveTo", { direction: directionLabel });
            }
            button.disabled = !humanTurn || !gameActive || !(owner === state.turn || target);
            button.addEventListener("click", () => activate(id));
            fragment.append(button);
        });
        board.replaceChildren(fragment);
        board.inert = !gameActive || !humanTurn;
        board.tabIndex = gameActive && humanTurn ? 0 : -1;
        board.setAttribute("aria-disabled", String(!gameActive || !humanTurn));
        const roundEnded = Boolean(gameEnded);
        boardShell.classList.toggle("is-locked", !gameActive);
        boardShell.classList.toggle("has-saved-preview", Boolean(savedPreviewState));
        boardShell.dataset.previewLabel = t(savedPreviewState ? "ab.previewSaved" : "ab.previewNew");
        boardShell.classList.toggle("game-over", roundEnded);
        boardShell.classList.toggle("winner-black", roundEnded && state.winner === "black");
        boardShell.classList.toggle("winner-white", roundEnded && state.winner === "white");
        boardShell.setAttribute("aria-label", !gameActive
            ? t(savedPreviewState ? "ab.savedBoard" : "ab.previewBoard")
            : gameEnded
                ? (state.draw ? t("ab.roundDraw") : `${t(matchMode === "alternating" ? "ab.roundEnd" : "ab.gameEnd")}. ${t("ab.winnerShort", { color: colorLabel(state.winner) })}`)
            : t("ab.activeBoard"));
        gameScreen.classList.toggle("is-inactive", !gameActive);
        updateResumeAction();
        updateSetupControls();
        cancelButton.textContent = startButton.textContent;
        cancelButton.disabled = false;
        const player1Score = updateParticipantScore(1, scorePlayer1, labelPlayer1, countPlayer1, boardDisplayState, displayMatchMode, displayRound, displayPlayerMode);
        const player2Score = updateParticipantScore(2, scorePlayer2, labelPlayer2, countPlayer2, boardDisplayState, displayMatchMode, displayRound, displayPlayerMode);
        const displayedWinnerColor = gameActive ? state.winner : savedPreviewState?.winner;
        scorePlayer1.classList.toggle("winner", Boolean(displayedWinnerColor
            && colorForParticipant(1, displayMatchMode, displayRound) === displayedWinnerColor));
        scorePlayer2.classList.toggle("winner", Boolean(displayedWinnerColor
            && colorForParticipant(2, displayMatchMode, displayRound) === displayedWinnerColor));
        document.querySelector(".scoreboard").setAttribute("aria-label", `${player1Score}; ${player2Score}`);
        matchScore.hidden = displayMatchMode !== "alternating";
        document.querySelector(".scoreboard").classList.toggle("has-match", displayMatchMode === "alternating");
        matchWinsElement.textContent = `${displayMatchWins[1]} : ${displayMatchWins[2]}`;
        matchWinsElement.setAttribute("aria-label", `${participantName(1, displayPlayerMode)} ${displayMatchWins[1]}, ${participantName(2, displayPlayerMode)} ${displayMatchWins[2]}`);
        matchLine.textContent = displayMatchMode === "alternating" ? t("ab.matchRound", { round: displayRound }) : t("ab.single");
        matchLine.title = displayMatchMode === "alternating"
            ? `${participantName(1, displayPlayerMode)} (${colorLabel(colorForParticipant(1, displayMatchMode, displayRound))}) : ${participantName(2, displayPlayerMode)} (${colorLabel(colorForParticipant(2, displayMatchMode, displayRound))}) · ${t("ab.matchScore", { one: displayMatchWins[1], two: displayMatchWins[2] })}`
            : t("ab.single");
        captureSlots.forEach((slot) => {
            const marbles = boardDisplayState.captured?.[slot.dataset.edge] || [];
            const capturedPieces = marbles.map((color) => {
                const marble = document.createElement("span");
                marble.className = `captured-marble ${color}`;
                marble.setAttribute("aria-hidden", "true");
                return marble;
            });
            slot.replaceChildren(...capturedPieces);
        });
        const reason = t(state.winReason === "blocked" ? "ab.blocked" : "ab.six");
        const turnInfo = { player: participantName(participantForColor(state.turn)), color: colorLabel(state.turn) };
        board.setAttribute("aria-label", gameEnded
            ? state.draw ? t("ab.boardDraw") : t("ab.boardWinner", { player: participantName(participantForColor(state.winner)), color: colorLabel(state.winner), reason })
            : `${t("ab.boardTurn", turnInfo)}${hints.entries.length ? ` ${t("ab.boardHints", { count: hints.entries.length })}` : ""}`);
        if (!gameActive && savedPreviewState && (savedPreviewState.winner || savedPreviewState.draw)
            && displayMatchMode === "alternating" && savedPreview.value.matchRunning) {
            const winnerParticipant = savedPreviewState.winner
                ? [1, 2].find(participant => colorForParticipant(participant, displayMatchMode, displayRound) === savedPreviewState.winner)
                : null;
            const result = savedPreviewState.draw
                ? t("ab.draw")
                : t("ab.roundWinner", { player: participantName(winnerParticipant, displayPlayerMode) });
            status.textContent = `${result} · ${t("ab.matchRound", { round: displayRound })} · ${t("ab.matchScore", { one: displayMatchWins[1], two: displayMatchWins[2] })}`;
        } else if (!gameActive) status.textContent = savedPreviewState
            ? t("ab.savedPreview") : t("ab.newPreview");
        else if (state.draw) status.textContent = `${t("ab.drawAccepted")}${matchMode === "alternating" ? ` ${t("ab.matchRound", { round: matchRound })} · ${t("ab.matchScore", { one: matchWins[1], two: matchWins[2] })}` : ""}`;
        else if (state.winner) status.textContent = `${t("ab.winner", { player: participantName(participantForColor(state.winner)), reason })}${matchMode === "alternating" ? ` ${t("ab.matchRound", { round: matchRound })} · ${t("ab.matchScore", { one: matchWins[1], two: matchWins[2] })}` : ""}`;
        else if (pendingDrawOffer) status.textContent = t("ab.drawOffer", { player: participantName(participantForColor(pendingDrawOffer.offerer)) });
        else if (isBotTurn()) status.textContent = botThinking
            ? t("ab.botThinking", { bot: activeBotThinkingName(), color: colorLabel(state.turn) })
            : t("ab.turn", { player: participantName(2), color: colorLabel(state.turn) });
        else status.textContent = `${t("ab.turn", turnInfo)} · ${selected.length ? `${t(selected.length === 1 ? "ab.selectedOne" : "ab.selectedMany", { count: selected.length })} · ${t(hints.entries.length ? "ab.chooseTarget" : "ab.noMove")}` : t("ab.select")}`;
        if (isBotTurn() && botPreview) {
            status.textContent = t(botPreview.move.from.length === 1 ? "ab.botPreviewOne" : "ab.botPreviewMany", { bot: activeBotName(), count: botPreview.move.from.length, direction: t(directionNames.get(botPreview.directionKey)) });
        }
    }

    function activate(id) {
        if (!gameActive || state.winner || state.draw || !isHumanTurn()) return;
        focused = id;
        const hintedMove = highlightedMoves.get(id);
        if (hintedMove) {
            applySelectedMove(hintedMove);
            return;
        }
        if (selected.length) {
            if (selected.includes(id)) {
                selected = selected.filter((item) => item !== id);
                render(); return;
            }
        }
        if (state.cells[id] === state.turn) {
            if (!selected.length) {
                selected = [id];
                window.AndisSound?.playSmallChipDrop?.(0.18);
            } else if (canExtendSelection(id)) {
                selected.push(id);
                window.AndisSound?.playSmallChipDrop?.(0.18);
            } else {
                selected = [id];
                window.AndisSound?.playSmallChipDrop?.(0.18);
            }
        } else if (state.cells[id] === null) {
            window.AndisSound?.playError?.();
        }
        render();
    }

    function participantName(participant, displayPlayerMode = playerMode) {
        return participant === 2 && displayPlayerMode === "bot" ? t("ab.bot") : t("ab.player", { number: participant });
    }

    function adjudicateBlockedPosition() {
        const outcome = Core.getTerminalOutcome(state);
        if (outcome?.reason !== "blocked") return false;
        state.winner = outcome.winner;
        state.winReason = "blocked";
        return true;
    }

    function recordRoundResult() {
        if (!(state.winner || state.draw) || roundResultRecorded) return;
        if (isAdaptiveBot()) {
            const result = state.draw ? "draw" : participantForColor(state.winner) === 1 ? "playerWin" : "botWin";
            window.AbaloneAdaptiveBot.recordRoundResult(result);
        }
        if (matchMode === "alternating") {
            if (state.winner) matchWins[participantForColor(state.winner)] += 1;
            matchRunning = true;
        } else {
            matchRunning = false;
        }
        roundResultRecorded = true;
    }

    function restoreSavedGame(saved) {
        if (!isValidSavedState(saved)) return false;
        cancelBotTurn();
        newGameSetupActive = false;
        playerMode = saved.settings.playerMode;
        botType = saved.settings.botType;
        botLevel = Number(saved.settings.botLevel);
        matchMode = saved.settings.matchMode;
        state = structuredClone(saved.state);
        gameActive = true;
        botHasMoved = Boolean(saved.botHasMoved);
        matchWins = { 1: Number(saved.matchWins[1]) || 0, 2: Number(saved.matchWins[2]) || 0 };
        matchRound = Math.max(1, Number(saved.matchRound) || 1);
        matchRunning = Boolean(saved.matchRunning && matchMode === "alternating");
        roundResultRecorded = Boolean(saved.roundResultRecorded);
        repetitionHistory = Array.isArray(saved.repetitionHistory) ? [...saved.repetitionHistory] : [Core.positionKey(state)];
        pendingDrawOffer = saved.pendingDrawOffer ? { ...saved.pendingDrawOffer } : null;
        if (saved.settings.playerMode === "bot" && saved.settings.botType === "adaptive") window.AbaloneAdaptiveBot.restoreRound(saved.adaptiveRoundSnapshot);
        const restoredBlockedWin = adjudicateBlockedPosition();
        if (restoredBlockedWin) {
            pendingDrawOffer = null;
            repetitionHistory[repetitionHistory.length - 1] = Core.positionKey(state);
            roundResultRecorded = false;
            recordRoundResult();
        }
        selected = [];
        focused = Object.keys(state.cells).find((cell) => state.cells[cell] === state.turn) || "0,0";
        pendingSavedGame = null;
        if (mobileSession) mobileController?.showGame();
        else document.body.classList.add("game-active");
        render();
        if (isBotTurn() && !state.winner && !state.draw) scheduleBotMove();
        else if (isHumanTurn()) board.focus();
        return true;
    }

    function saveOnPageExit() {
        if (hasSavableGame()) window.AbaloneStorage?.save?.(createSavedState());
    }

    resumeSavedButton?.addEventListener("click", () => {
        window.AndisSound?.playUiClick?.(0.22);
        const candidate = findValidSavedGame();
        if (!candidate) return;
        pendingSavedGame = candidate.value;
        restoreSavedGame(candidate.value);
    });

    function start() {
        newGameSetupActive = false;
        if (pendingSavedGame || findValidSavedGame()) {
            pendingSavedGame = null;
            window.AbaloneStorage?.clear?.();
        }
        const continuingMatch = matchMode === "alternating" && matchRunning && (state.winner || state.draw);
        if (continuingMatch) matchRound += 1;
        else {
            matchWins = { 1: 0, 2: 0 };
            matchRound = 1;
            matchRunning = matchMode === "alternating";
        }
        cancelBotTurn();
        botHasMoved = false;
        roundResultRecorded = false;
        state = Core.createInitialState(); repetitionHistory = [Core.positionKey(state)]; pendingDrawOffer = null; selected = []; focused = Object.keys(state.cells).find((cell) => state.cells[cell] === state.turn) || "0,0"; gameActive = true;
        if (isAdaptiveBot()) window.AbaloneAdaptiveBot.beginRound();
        if (mobileSession) mobileController?.showGame();
        else document.body.classList.add("game-active");
        window.AndisSound?.playUiClick?.(0.22);
        render();
        if (isBotTurn()) scheduleBotMove();
        else board.focus();
    }

    function returnToSetupAfterFinishedRound() {
        if (!(state.winner || state.draw)) return false;
        cancelBotTurn();
        botHasMoved = false;
        matchWins = { 1: 0, 2: 0 };
        matchRound = 1;
        matchRunning = false;
        roundResultRecorded = false;
        state = Core.createInitialState();
        repetitionHistory = [Core.positionKey(state)];
        pendingDrawOffer = null;
        selected = [];
        gameActive = false;
        focused = Object.keys(state.cells).find((cell) => state.cells[cell] === state.turn) || "0,0";
        pendingSavedGame = null;
        window.AbaloneStorage?.clear?.();
        document.body.classList.remove("game-active");
        if (mobileSession) mobileController?.showSetup();
        return true;
    }

    function handleMainAction() {
        const candidate = pendingSavedGame ? { value: pendingSavedGame } : findValidSavedGame();
        if (!gameActive && candidate && candidate.value.settings.matchMode === "alternating"
            && candidate.value.matchRunning && (candidate.value.state.winner || candidate.value.state.draw)) {
            restoreSavedGame(candidate.value);
            start();
            return;
        }
        if (gameActive && (state.winner || state.draw)) start();
        else if (gameActive) abortGame();
        else if (savedGameBlocksSettings()) {
            const previousStartRect = startButton.getBoundingClientRect();
            newGameSetupActive = true;
            pendingSavedGame = null;
            window.AbaloneStorage?.clear?.();
            render();
            window.AndisSetupActions.animateStartButtonToCenter(startButton, previousStartRect);
        }
        else start();
    }

    function cancelBotTurn() {
        if (botTimer !== null) window.clearTimeout(botTimer);
        if (botPreviewTimer !== null) window.clearTimeout(botPreviewTimer);
        if (botArrivalTimer !== null) window.clearTimeout(botArrivalTimer);
        botTimer = null;
        botPreviewTimer = null;
        botArrivalTimer = null;
        botTurnGuard.invalidate();
        botThinking = false;
        botPreview = null;
        botArrival = null;
    }

    function moveDirection(move) {
        const index = Math.max(0, move.from.length - 1);
        const [fromQ, fromR] = move.from[index].split(",").map(Number);
        const [toQ, toR] = move.to[index].split(",").map(Number);
        return [toQ - fromQ, toR - fromR];
    }

    function sameMove(left, right) {
        const sameCells = (a, b) => {
            if (a.length !== b.length) return false;
            const sortedA = a.slice().sort(), sortedB = b.slice().sort();
            return sortedA.every((cell, index) => cell === sortedB[index]);
        };
        return left && right && left.kind === right.kind
            && sameCells(left.from, right.from) && sameCells(left.to, right.to)
            && sameCells(left.pushed, right.pushed);
    }

    function scheduleBotMove(soundLeadMs = 0) {
        if (!gameActive || !isBotTurn() || state.winner || state.draw) return;
        if (botTimer !== null) window.clearTimeout(botTimer);
        if (botPreviewTimer !== null) window.clearTimeout(botPreviewTimer);
        const token = botTurnGuard.next();
        const expectedPosition = Core.positionKey(state);
        botThinking = true;
        render();
        const thinkTime = isAdaptiveBot() ? window.AbaloneAdaptiveBot.getThinkTime() : window.AbaloneManualBot.getThinkTime(botLevel);
        const delay = window.getBotMoveDelay(thinkTime, !botHasMoved);
        const thinkBudget = window.createBotThinkBudget(delay);
        botTimer = window.setTimeout(() => {
            if (!botTurnGuard.isCurrent(token) || !gameActive || !isBotTurn() || state.winner || state.draw
                || Core.positionKey(state) !== expectedPosition) return;
            botTimer = null;
            const legal = Core.listLegalMoves(state);
            let move = null;
            try { move = isAdaptiveBot()
                ? window.AbaloneAdaptiveBot.chooseAction(state, state.turn, window.AbaloneAdaptiveBot.getObservedProfile(), Core.createSearchCache())
                : window.AbaloneManualBot.chooseAction(state, state.turn, botLevel); }
            catch (error) { console.error("Abalone-Bot konnte keinen Zug berechnen:", error); }
            if (!move || !legal.some((candidate) => sameMove(candidate, move))) move = legal[0] || null;
            if (!move) { botThinking = false; render(); return; }
            const remainingDelay = thinkBudget.remaining();
            botTimer = window.setTimeout(() => {
                if (!botTurnGuard.isCurrent(token) || !gameActive || !isBotTurn() || state.winner || state.draw
                    || Core.positionKey(state) !== expectedPosition) return;
                botTimer = null;
                botThinking = false;
                const [dq, dr] = moveDirection(move);
                botPreview = { move, direction: [dq, dr], directionKey: `${dq},${dr}` };
                render();
                botPreviewTimer = window.setTimeout(() => {
                    if (!botTurnGuard.isCurrent(token) || !gameActive || !isBotTurn() || state.winner || state.draw
                        || Core.positionKey(state) !== expectedPosition) return;
                    botPreviewTimer = null;
                    botPreview = null;
                    applySelectedMove(move);
                }, BOT_PREVIEW_DURATION_MS);
            }, remainingDelay);
        }, soundLeadMs);
    }

    function abortGame() {
        cancelBotTurn();
        window.AndisSound?.playUiClick?.(0.22);
        botHasMoved = false;
        matchWins = { 1: 0, 2: 0 };
        matchRound = 1;
        matchRunning = false;
        roundResultRecorded = false;
        state = Core.createInitialState(); repetitionHistory = [Core.positionKey(state)]; pendingDrawOffer = null; selected = []; gameActive = false;
        focused = Object.keys(state.cells).find((cell) => state.cells[cell] === state.turn) || "0,0";
        window.AbaloneStorage?.clear?.();
        if (mobileSession) mobileController?.showSetup();
        else document.body.classList.remove("game-active");
        render();
    }

    startButton.addEventListener("click", handleMainAction);
    cancelButton.addEventListener("click", handleMainAction);
    modeButton.addEventListener("click", () => {
        if (gameActive && !(state.winner || state.draw)) return;
        returnToSetupAfterFinishedRound();
        window.AndisSound?.playUiClick?.(0.22);
        playerMode = playerMode === "bot" ? "human" : "bot";
        render();
    });
    matchButton.addEventListener("click", () => {
        if (gameActive && !(state.winner || state.draw)) return;
        window.AndisSound?.playUiClick?.(0.22);
        returnToSetupAfterFinishedRound();
        matchMode = matchMode === "single" ? "alternating" : "single";
        matchWins = { 1: 0, 2: 0 };
        matchRound = 1;
        matchRunning = false;
        roundResultRecorded = false;
        document.body.classList.remove("game-active");
        if (mobileSession) mobileController?.showSetup();
        render();
    });
    adaptiveSpeedButton.addEventListener("click", () => {
        if (!isAdaptiveBot() || (gameActive && !(state.winner || state.draw))) return;
        const order = ["slow", "normal", "fast"];
        const current = window.AbaloneAdaptiveBot.getAdaptSpeed();
        window.AbaloneAdaptiveBot.setAdaptSpeed(order[(order.indexOf(current) + 1) % order.length]);
        window.AndisSound?.playUiClick?.(0.22);
        updateAdaptiveUI();
    });
    botLevelButton.addEventListener("click", () => {
        if ((gameActive && !(state.winner || state.draw)) || playerMode !== "bot") return;
        returnToSetupAfterFinishedRound();
        window.AndisSound?.playUiClick?.(0.22);
        const choices = [1, 2, 3, 4, "adaptive"];
        const current = botType === "adaptive" ? "adaptive" : botLevel;
        const next = choices[(choices.indexOf(current) + 1) % choices.length];
        botType = next === "adaptive" ? "adaptive" : "manual";
        if (next !== "adaptive") botLevel = next;
        render();
    });

    const mobileController = window.AndisMobileLayout?.createScreenController?.({ setupScreen, gameScreen, body: document.body });
    const boardStageController = window.AndisMobileLayout?.createBoardStageController?.({ board: boardShell, stage: mobileBoardStage, body: document.body });
    function applyMobileBoardLayout() { boardStageController?.apply(mobileSession); }
    applyMobileBoardLayout();
    mobileController?.applyMode?.(mobileSession, gameActive);
    if (gameActive && !mobileSession) document.body.classList.add("game-active");
    mobileController?.watchResponsiveMode?.((isMobile) => {
        mobileSession = isMobile;
        applyMobileBoardLayout();
        updateResumeAction();
    });
    mobileController?.bindFullscreen?.({ button: document.getElementById("fullscreenToggle") });

    function navigateToMenu() {
        window.location.href = "../index.html?menu=1";
    }
    let leavingToMenu = false;
    function showSetupAfterSavedGame() {
        cancelBotTurn();
        window.AbaloneAdaptiveBot?.cancelRound?.();
        gameActive = false;
        const finishedMatchRound = Boolean(matchRunning && matchMode === "alternating"
            && (state.winner || state.draw));
        if (!finishedMatchRound) matchRunning = false;
        document.body.classList.remove("game-active");
        if (mobileSession) mobileController?.showSetup();
        else {
            setupScreen.hidden = false;
            gameScreen.hidden = false;
        }
        render();
        updateResumeAction();
    }
    function saveAndReturnToSetup() {
        if (returningToSetup) return;
        if (gameActive && (state.winner || state.draw) && matchMode === "single") {
            returnToSetupAfterFinishedRound();
            render();
            updateResumeAction();
            return;
        }
        if (!hasSavableGame()) {
            showSetupAfterSavedGame();
            return;
        }
        if (writeSavedGame() !== true) {
            window.AndisSavedGameNotice?.show?.(t("ab.saveFailed"), 3000);
            return;
        }
        cancelBotTurn();
        returningToSetup = true;
            window.AndisSavedGameNotice?.show?.(t("storage.saved"), 1000, () => {
            returningToSetup = false;
            showSetupAfterSavedGame();
        });
    }
    function leaveToMenu() {
        if (leavingToMenu) return;
        window.AndisSound?.playUiClick?.(0.22);
        if (hasSavableGame()) {
            if (writeSavedGame() !== true) {
                window.AndisSavedGameNotice?.show?.(t("ab.saveFailed"), 3000);
                return;
            }
            leavingToMenu = true;
            cancelBotTurn();
            window.AndisSavedGameNotice?.show?.(t("storage.saved"), 1000, navigateToMenu);
            return;
        }
        leavingToMenu = true;
        if (gameActive && (state.winner || state.draw)) window.AbaloneStorage?.clear?.();
        navigateToMenu();
    }
    window.AndisNavigation?.bindBackButton?.({
        button: backButton,
        isGameActive: () => gameActive,
        isMatchRunning: () => false,
        onActiveBack: leaveToMenu,
        onAbortConfirmed: leaveToMenu,
        onMenuBack: leaveToMenu
    });
    window.AndisNavigation?.bindBackButton?.({
        button: mobileBackButton,
        isGameActive: () => gameActive,
        isMatchRunning: () => gameActive && !(state.winner || state.draw),
        onActiveBack: saveAndReturnToSetup,
        onAbortConfirmed: abortGame,
        onMenuBack: navigateToMenu
    });
    window.AndisNavigation?.bindBrowserBack?.({
        isGameActive: () => gameActive,
        isMatchRunning: () => gameActive && !(state.winner || state.draw),
        onAbortConfirmed: leaveToMenu
    });
    board.addEventListener("pointerdown", () => { inputMode = "pointer"; });
    board.addEventListener("keydown", (event) => {
        const moves = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
        if (moves[event.key]) {
            event.preventDefault(); inputMode = "keyboard";
            if (gameActive && !state.winner && !state.draw && isHumanTurn()) {
                focused = findNextKeyboardCell(focused, moves[event.key]) || focused;
                render(); board.focus();
            }
        } else if (event.key === "Enter" || event.key === " ") {
            event.preventDefault(); inputMode = "keyboard"; activate(focused); board.focus();
        } else if (event.key === "Escape") {
            if (selected.length) focused = selected[0];
            selected = []; inputMode = "keyboard"; render(); board.focus();
        }
    });

    window.AndisBoardLayout?.bindBoardLayout?.({ element: boardShell, update: () => {} });
    function updateGuideLink() {
        document.getElementById("helpIcon").href = window.AndisI18n.getLanguage() === "en" ? "Anleitung-en.html" : "Anleitung.html";
    }
    window.addEventListener("foundry:languagechange", () => { updateGuideLink(); render({ languageOnly: true }); });
    updateGuideLink();
    render();
    window.addEventListener("beforeunload", saveOnPageExit);
    window.addEventListener("pagehide", saveOnPageExit);
    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") saveOnPageExit();
    });
})();



