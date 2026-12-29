(function () {
    "use strict";
    const t = (key, values) => window.AndisI18n.t(key, values);

    const boardElement = document.getElementById("board");
    const poolElement = document.getElementById("piecePool");
    const statusElement = document.getElementById("statusText");
    const gameAreaElement = document.querySelector(".game-area");
    const previewShell = document.querySelector(".board-wrapper.foundry-preview-shell");
    const setupBoardPreview = document.getElementById("setupBoardPreview");
    const matchLineElement = document.getElementById("matchLine");
    const scorePlayer1Element = document.getElementById("scorePlayer1");
    const scorePlayer2Element = document.getElementById("scorePlayer2");
    const matchScoreElement = document.getElementById("matchScore");
    const scoreboardElement = matchScoreElement.closest(".scoreboard");
    const scorePlayer1Label = document.getElementById("scorePlayer1Label");
    const scorePlayer2Label = document.getElementById("scorePlayer2Label");
    const modeButton = document.getElementById("modeButton");
    const matchButton = document.getElementById("matchButton");
    const botLevelButton = document.getElementById("botLevelButton");
    const adaptiveButton = document.getElementById("adaptiveButton");
    const adaptivePanel = document.getElementById("adaptivePanel");
    const adaptiveStrengthTrack = document.getElementById("adaptiveStrengthTrack");
    const adaptiveStrengthFill = document.getElementById("adaptiveStrengthFill");
    const adaptiveStrengthValue = document.getElementById("adaptiveStrengthValue");
    const startButton = document.getElementById("startButton");
    const setupScreen = document.getElementById("setupScreen");
    const gameScreen = document.getElementById("gameScreen");
    const mobileSettingsBack = document.getElementById("mobileSettingsBack");
    const mobileGameAction = document.getElementById("mobileGameAction");
    const resumeSavedButton = document.getElementById("resumeSavedButton");
    const fullscreenToggle = document.getElementById("fullscreenToggle");
    const detectMobile = () => window.AndisMobileLayout?.detectMobileSession?.() ?? false;
    const screenController = window.AndisMobileLayout?.createScreenController?.({
        setupScreen,
        gameScreen,
        body: document.body
    });
    let mobilePrototype = detectMobile();

    function placeGameAreaForScreen(gameActive) {
        if (!gameAreaElement) return;
        if (mobilePrototype && !gameActive && setupBoardPreview) {
            setupBoardPreview.appendChild(gameAreaElement);
            return;
        }
        const gameMain = gameScreen?.querySelector("main");
        const mobileActions = gameScreen?.querySelector(".mobile-game-actions");
        if (gameMain && gameAreaElement.parentElement !== gameMain) {
            gameMain.insertBefore(gameAreaElement, mobileActions || null);
        }
    }

    function showMobileSetup() {
        placeGameAreaForScreen(false);
        screenController?.showSetup?.();
    }

    function showMobileGame() {
        placeGameAreaForScreen(true);
        screenController?.showGame?.();
    }

    screenController?.applyMode(mobilePrototype, false);
    placeGameAreaForScreen(false);
    screenController?.watchResponsiveMode?.((isMobile) => {
        mobilePrototype = isMobile;
        placeGameAreaForScreen(document.body.classList.contains("game-active"));
    });
    const fullscreenController = screenController?.bindFullscreen?.({
        button: fullscreenToggle,
        isMobile: () => mobilePrototype
    });

    // Robuste Landscape-Neuberechnung wie bei Othello: Quarto darf seine
    // Brettgroesse weder im normalen Landscape noch im Vollbild aus einem
    // festen Raster ableiten.
    function stabilizeLandscapeBoard() {
        if (!document.body.classList.contains("game-active") || !matchMedia("(orientation: landscape)").matches) {
            boardElement.style.removeProperty("--quarto-board-size");
            return;
        }

        requestAnimationFrame(() => requestAnimationFrame(() => {
            const wrapperWidth = window.AndisBoardLayout?.elementWidth?.(
                boardElement.parentElement,
                window.innerWidth
            ) ?? window.innerWidth;
            const size = window.AndisBoardLayout?.viewportBoard?.({
                min: 220,
                max: 520,
                aspect: 1,
                widthOffset: Math.max(0, window.innerWidth - Math.min(wrapperWidth, window.innerWidth * 0.62)),
                heightOffset: 58
            }) ?? Math.max(220, Math.min(window.innerHeight - 48, wrapperWidth, window.innerWidth * 0.62, 520));
            boardElement.style.setProperty("--quarto-board-size", `${Math.floor(size)}px`);
            render();
        }));
    }

    window.AndisBoardLayout?.bindResponsiveBoardLayout(stabilizeLandscapeBoard);
    mobileGameAction?.addEventListener("click", () => startButton.click());
    const QUARTO_BOT_PLAYER = 1;
    const BOT_LEVELS = ["Anfänger", "Hobbyspieler", "Vereinsspieler", "Meister", "Adaptiv"];
    const ADAPT_SPEEDS = [
        { key: "slow", label: "Langsam" },
        { key: "normal", label: "Normal" },
        { key: "fast", label: "Schnell" }
    ];
    let botLevelIndex = 0;
    let adaptSpeedIndex = 1;

    const MATCH_OPTIONS = ["Einzelrunde", "Abwechselnd"];
    let onePlayer = true;
    let board = Array(16).fill(null);
    let remainingPieces = Array.from({ length: 16 }, (_, index) => index);
    let selectedPiece = null;
    let chooser = 0;
    let startingChooser = 0;
    let matchModeIndex = 0;
    let matchInProgress = false;
    let gameStarted = false;
    let gameOver = false;
    let botTimer = null;
    let winningLine = [];
    let botSearchCache = null;
    let keyboardMode = false;
    let savedInSetup = false;
    let leavingToMenu = false;
    let returningToSetup = false;
    let statusDescriptor = { key: "q.setup", values: {} };
    const scores = [0, 0];
    const playerProfile = QuartoAICore.createPlayerProfile();
    window.quartoPlayerProfile = playerProfile;

    function hasSavableGame() {
        return Boolean(gameStarted && (!gameOver || matchInProgress));
    }

    function createSavedState() {
        return {
            schemaVersion: 1,
            gameId: "quarto",
            savedAt: new Date().toISOString(),
            board: board.slice(),
            remainingPieces: remainingPieces.slice(),
            selectedPiece,
            chooser,
            startingChooser,
            matchModeIndex,
            matchInProgress,
            gameStarted,
            gameOver,
            scores: scores.slice(),
            winningLine: winningLine.slice(),
            keyboardMode,
            adaptiveRoundSnapshot: QuartoAdaptiveBot.getRoundSnapshot?.() ?? null,
            settings: {
                onePlayer,
                botLevelIndex,
                adaptSpeedIndex
            },
            status: statusElement.textContent,
            statusDescriptor
        };
    }

    function isValidSavedState(saved) {
        const validPiece = value => value === null || (Number.isInteger(value) && value >= 0 && value < 16);
        const validList = values => Array.isArray(values)
            && values.every(value => Number.isInteger(value) && value >= 0 && value < 16)
            && new Set(values).size === values.length;
        return Boolean(saved
            && saved.gameId === "quarto"
            && Array.isArray(saved.board) && saved.board.length === 16 && saved.board.every(validPiece)
            && validList(saved.remainingPieces)
            && (saved.selectedPiece === null || (Number.isInteger(saved.selectedPiece) && saved.selectedPiece >= 0 && saved.selectedPiece < 16))
            && (saved.selectedPiece === null || !saved.remainingPieces.includes(saved.selectedPiece))
            && (() => {
                const pieces = [...saved.board.filter(piece => piece !== null), ...saved.remainingPieces];
                if (saved.selectedPiece !== null) pieces.push(saved.selectedPiece);
                return pieces.length === 16 && new Set(pieces).size === 16;
            })()
            && Number.isInteger(saved.chooser) && (saved.chooser === 0 || saved.chooser === 1)
            && Number.isInteger(saved.startingChooser) && (saved.startingChooser === 0 || saved.startingChooser === 1)
            && Number.isInteger(saved.matchModeIndex) && saved.matchModeIndex >= 0 && saved.matchModeIndex < MATCH_OPTIONS.length
            && saved.settings && typeof saved.settings.onePlayer === "boolean"
            && Number.isInteger(saved.settings.botLevelIndex) && saved.settings.botLevelIndex >= 0 && saved.settings.botLevelIndex < BOT_LEVELS.length
            && Number.isInteger(saved.settings.adaptSpeedIndex) && saved.settings.adaptSpeedIndex >= 0 && saved.settings.adaptSpeedIndex < ADAPT_SPEEDS.length
            && saved.gameStarted);
    }

    function hasSavedGameInSetup() {
        return !gameStarted && !savedInSetup && isValidSavedState(QuartoStorage.load());
    }

    function writeSavedGame() {
        if (hasSavableGame()) return QuartoStorage.save(createSavedState());
        else QuartoStorage.clear();
    }

    function saveCurrentGame() {
        if (savedInSetup || leavingToMenu) return;
        writeSavedGame();
    }

    function updateResumeAction() {
        const saved = QuartoStorage.load();
        const savedWaiting = !gameStarted && !savedInSetup && isValidSavedState(saved);
        resumeSavedButton.hidden = !savedWaiting;
        const previewLocked = savedWaiting || (mobilePrototype && !gameStarted);
        gameAreaElement?.classList.toggle("is-locked", previewLocked);
        previewShell?.classList.toggle("is-locked", previewLocked);
        if (previewShell) {
            previewShell.dataset.previewLabel = savedWaiting
                ? t("q.previewSaved")
                : t("q.previewNew");
        }
        if (!gameStarted) { startButton.textContent = t(savedWaiting ? "q.new" : "q.start"); startButton.dataset.matchAbort = "false"; }
        modeButton.disabled = savedWaiting;
        matchButton.disabled = savedWaiting;
        botLevelButton.disabled = savedWaiting || !onePlayer;
        adaptiveButton.disabled = savedWaiting || !isAdaptiveBot();
        [modeButton, matchButton, botLevelButton, adaptiveButton].forEach(button => {
            button.classList.toggle("button-disabled", button.disabled);
        });
    }



    function playerName(player) { return player === 0 ? t("q.player1") : (onePlayer ? "Bot" : t("q.player2")); }
    function isBot(player) { return onePlayer && player === 1; }
    function isAdaptiveBot() { return onePlayer && botLevelIndex === 4; }
    function adaptiveSpeed() { return ADAPT_SPEEDS[adaptSpeedIndex].key; }
    function openCells() { return board.map((piece, index) => piece === null ? index : -1).filter((index) => index >= 0); }

    let adaptiveStrengthIntroPending = false;
    function updateAdaptiveUI() {
        const active = isAdaptiveBot();
        const skill = window.QuartoAdaptiveBot.getAdaptiveSkill();
        const wasActive = adaptivePanel.classList.contains("active");
        const gameScreenVisible = !gameScreen.hidden;
        if (active && mobilePrototype && !gameScreenVisible) adaptiveStrengthIntroPending = true;
        if (!active) adaptiveStrengthIntroPending = false;
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const shouldAnimate = active && !reducedMotion && (
            (!wasActive && (!mobilePrototype || gameScreenVisible))
            || (adaptiveStrengthIntroPending && gameScreenVisible)
        );
        adaptivePanel.classList.toggle("active", active);
        adaptiveButton.classList.toggle("is-active", active);
        adaptiveButton.textContent = active ? t(["q.slow", "q.normal", "q.fast"][adaptSpeedIndex]) : "-";
        adaptiveButton.disabled = !active || hasSavedGameInSetup() || (gameStarted && (matchModeIndex > 0 || !gameOver));
        adaptiveButton.classList.toggle("button-disabled", adaptiveButton.disabled);
        adaptiveStrengthTrack.setAttribute("aria-valuenow", String(skill));
        if (adaptiveStrengthIntroPending && gameScreenVisible) adaptiveStrengthIntroPending = false;
        window.FoundryAdaptiveStrength.set(adaptiveStrengthFill, skill, shouldAnimate);
        adaptiveStrengthValue.textContent = `${skill}%`;
    }
    window.updateQuartoAdaptiveStrengthUI = updateAdaptiveUI;

    function pieceClasses(piece) {
        return [
            "piece-shape",
            (piece & 1) ? "light" : "dark",
            (piece & 2) ? "round" : "square",
            (piece & 4) ? "tall" : "short",
            (piece & 8) ? "solid" : "hollow"
        ].join(" ");
    }

    function pieceMarkup(piece) { return `<span class="${pieceClasses(piece)}" aria-hidden="true"></span>`; }

    function pieceDescription(piece) {
        return t("q.piece", { number: piece + 1, color: t((piece & 1) ? "q.light" : "q.dark"), shape: t((piece & 2) ? "q.round" : "q.square"), height: t((piece & 4) ? "q.tall" : "q.short"), fill: t((piece & 8) ? "q.solid" : "q.hollow") });
    }

    function clearKeyboardFocus() {
        keyboardMode = false;
        document.querySelectorAll(".keyboard-focus").forEach((element) => element.classList.remove("keyboard-focus"));
    }

    function focusElement(element) {
        if (!element || element.disabled || element.getAttribute("aria-disabled") === "true") return;
        element.classList.toggle("keyboard-focus", keyboardMode);
        element.focus({ preventScroll: true });
    }

    function focusFirstAvailable(container, preserveFocus = false) {
        if (!keyboardMode && !preserveFocus) return;
        const element = [...container.children].find((child) => !child.disabled && child.getAttribute("aria-disabled") !== "true");
        if (element) focusElement(element);
        else if (preserveFocus) {
            container.tabIndex = -1;
            container.focus({ preventScroll: true });
        }
    }

    function gridColumnCount(container, fallback) {
        const columns = getComputedStyle(container).gridTemplateColumns.split(" ").filter(Boolean).length;
        return columns || fallback;
    }

    function moveGridFocus(container, currentIndex, columns, rowDelta, columnDelta) {
        const total = container.children.length;
        if (!total) return;
        let row = Math.floor(currentIndex / columns);
        let column = currentIndex % columns;
        const rows = Math.ceil(total / columns);
        for (let attempt = 0; attempt < total; attempt += 1) {
            row = (row + rowDelta + rows) % rows;
            column = (column + columnDelta + columns) % columns;
            const nextIndex = row * columns + column;
            const next = container.children[nextIndex];
            if (next && !next.disabled && next.getAttribute("aria-disabled") !== "true") {
                focusElement(next);
                return;
            }
        }
    }

    function handleGridKeydown(event, container, index, columns, activate) {
        const key = event.key;
        const activationKey = key === "Enter" || key === " " || key === "Spacebar";
        const directions = {
            ArrowUp: [-1, 0],
            ArrowDown: [1, 0],
            ArrowLeft: [0, -1],
            ArrowRight: [0, 1]
        };
        if (!activationKey && !directions[key]) return;
        event.preventDefault();
        keyboardMode = true;
        if (activationKey) {
            activate();
            return;
        }
        const [rowDelta, columnDelta] = directions[key];
        moveGridFocus(container, index, columns, rowDelta, columnDelta);
    }

    function render() {
        const preserveGameFocus = boardElement.contains(document.activeElement) || poolElement.contains(document.activeElement);
        const focusedIndex = boardElement.contains(document.activeElement) ? document.activeElement.dataset?.index : undefined;
        const focusedPiece = poolElement.contains(document.activeElement) ? document.activeElement.dataset?.piece : undefined;
        const savedPreview = hasSavedGameInSetup();
        boardElement.classList.toggle("board-disabled", (!gameStarted || gameOver) && !savedPreview);
        boardElement.innerHTML = "";
        board.forEach((piece, index) => {
            const cell = document.createElement("button");
            cell.type = "button";
            const placementClass = selectedPiece !== null ? ` place-player-${(1 - chooser) + 1}` : "";
            cell.className = `board-cell${piece === null && selectedPiece !== null ? " open" : ""}${placementClass}`;
            cell.dataset.index = index;
            cell.setAttribute("role", "gridcell");
            cell.setAttribute("aria-label", t(piece === null ? "q.freeCell" : "q.occupiedCell", { number: index + 1 }));
            const unavailable = piece !== null || selectedPiece === null || gameOver || isBot(1 - chooser);
            // Nicht nutzbare Felder bleiben semantisch deaktiviert, werden
            // aber nicht als natives disabled-Button-Element dargestellt.
            // So greift der globale not-allowed-Cursor auf Desktop nicht.
            cell.setAttribute("aria-disabled", String(unavailable));
            cell.tabIndex = unavailable ? -1 : 0;
            cell.innerHTML = piece === null ? "" : pieceMarkup(piece);
            cell.addEventListener("click", () => placeSelectedPiece(index));
            cell.addEventListener("keydown", (event) => handleGridKeydown(
                event,
                boardElement,
                index,
                4,
                () => placeSelectedPiece(index)
            ));
            boardElement.appendChild(cell);
        });

        poolElement.innerHTML = "";
        const visiblePieces = selectedPiece === null
            ? remainingPieces
            : [...remainingPieces, selectedPiece].sort((a, b) => a - b);
        visiblePieces.forEach((piece, visibleIndex) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = `piece-button selection-player-${chooser + 1}${piece === selectedPiece ? " selected" : ""}`;
            button.dataset.piece = String(piece);
            button.innerHTML = pieceMarkup(piece);
            button.disabled = !gameStarted || gameOver || selectedPiece !== null || !remainingPieces.includes(piece) || isBot(chooser);
            button.setAttribute("aria-label", pieceDescription(piece));
            button.setAttribute("aria-pressed", String(piece === selectedPiece));
            button.title = pieceDescription(piece);
            button.addEventListener("click", () => choosePiece(piece));
            button.addEventListener("keydown", (event) => handleGridKeydown(
                event,
                poolElement,
                visibleIndex,
                gridColumnCount(poolElement, 8),
                () => choosePiece(piece)
            ));
            poolElement.appendChild(button);
        });
        if (selectedPiece !== null) {
            poolElement.querySelector(`[data-piece="${selectedPiece}"]`)?.scrollIntoView({
                behavior: "smooth",
                block: "nearest",
                inline: "center"
            });
        }
        if (preserveGameFocus && gameStarted && !gameOver) {
            const target = selectedPiece !== null ? boardElement : poolElement;
            const prior = target === boardElement && focusedIndex !== undefined
                ? target.querySelector(`[data-index="${focusedIndex}"]`)
                : target === poolElement && focusedPiece !== undefined
                    ? target.querySelector(`[data-piece="${focusedPiece}"]`) : null;
            if (prior && !prior.disabled && prior.getAttribute("aria-disabled") !== "true") focusElement(prior);
            else focusFirstAvailable(target, true);
        }
        botLevelButton.textContent = onePlayer ? `Bot - ${t(["q.beginner", "q.hobby", "q.club", "q.master", "q.adaptive"][botLevelIndex])}` : t("q.local");
        const savedWaiting = hasSavedGameInSetup();
        botLevelButton.disabled = !onePlayer || savedWaiting || (gameStarted && (matchModeIndex > 0 || !gameOver));
        botLevelButton.classList.toggle("button-disabled", botLevelButton.disabled);
        modeButton.disabled = savedWaiting || (gameStarted && (matchModeIndex > 0 || !gameOver));
        matchButton.disabled = savedWaiting || (gameStarted && (matchModeIndex > 0 || !gameOver));
        startButton.disabled = false;
        startButton.classList.toggle("button-disabled", startButton.disabled);
        matchLineElement.textContent = matchModeIndex === 0
            ? t("q.single")
            : t("q.alternating");
        scorePlayer1Label.textContent = t("q.player1");
        scorePlayer2Label.textContent = onePlayer ? "Bot" : t("q.player2");
        updateAdaptiveUI();
        updateResumeAction();
    }

    function setStatus(key, values = {}) { statusDescriptor = { key, values }; statusElement.textContent = t(key, values); }

    function refreshStatus() {
        if (!gameStarted) { setStatus(hasSavedGameInSetup() ? "q.savedPreview" : "q.setup"); return; }
        if (gameOver) {
            if (!winningLine.length) { setStatus("q.draw"); return; }
            const keys = { dunkle: "q.attrDark", helle: "q.attrLight", eckige: "q.attrSquare", runde: "q.attrRound", kleine: "q.attrShort", hohe: "q.attrTall", hohle: "q.attrHollow", gefüllte: "q.attrSolid" };
            const attributes = QuartoAICore.getCommonAttributes(winningLine.map(index => board[index])).map(attribute => t(keys[attribute]));
            const reason = attributes.length > 1 ? `${attributes.slice(0, -1).join(", ")} ${t("q.and")} ${attributes.at(-1)}` : attributes[0];
            setStatus("q.win", { player: playerName(1 - chooser), reason });
            return;
        }
        if (botTimer !== null) { setStatus(isAdaptiveBot() ? "q.adaptiveThinking" : "q.botThinking"); return; }
        if (selectedPiece !== null) setStatus("q.place", { player: playerName(1 - chooser) });
        else setStatus("q.choose", { chooser: playerName(chooser), receiver: playerName(1 - chooser) });
    }

    function updateMobileGameAction(label, hidden = false) {
        if (!mobileGameAction) return;
        mobileGameAction.textContent = t(label);
        mobileGameAction.dataset.matchAbort = String(label === "q.cancel" && !hidden);
        mobileGameAction.hidden = hidden;
    }

    boardElement.addEventListener("pointerdown", (event) => {
        const cell = event.target.closest(".board-cell");
        if (!cell) return;
        const invalid = selectedPiece === null || cell.getAttribute("aria-disabled") === "true" || gameOver || !gameStarted;
        if (invalid) {
            event.preventDefault();
            cell.blur();
            window.AndisSound?.playError?.(0.25);
        }
    }, true);

    function renderScores() {
        scorePlayer1Element.textContent = scores[0];
        scorePlayer2Element.textContent = scores[1];
        matchScoreElement.hidden = matchModeIndex === 0;
        scoreboardElement.classList.toggle("match-active", matchModeIndex > 0);
    }

    function clearWinnerScore() {
        scorePlayer1Label.parentElement.classList.remove("winner");
        scorePlayer2Label.parentElement.classList.remove("winner");
    }

    function choosePiece(piece, fromBot = false) {
        if (!gameStarted || gameOver || selectedPiece !== null || !remainingPieces.includes(piece) || (isBot(chooser) && !fromBot)) return;
        if (!fromBot && onePlayer && chooser === 0) {
            const state = QuartoAICore.createInitialState(board, remainingPieces, chooser, selectedPiece);
            QuartoAICore.trackPlayerSelection(playerProfile, piece, state, 1);
        }
        if (!fromBot) window.AndisSound?.playUiClick?.(0.2);
        selectedPiece = piece;
        remainingPieces = remainingPieces.filter((item) => item !== piece);
        setStatus("q.place", { player: playerName(1 - chooser) });
        render();
        if (isBot(1 - chooser)) scheduleBotMove();
        saveCurrentGame();
    }

    function placeSelectedPiece(index, fromBot = false) {
        if (!gameStarted || gameOver || selectedPiece === null || board[index] !== null || (isBot(1 - chooser) && !fromBot)) return;
        if (!fromBot && onePlayer && (1 - chooser) === 0) {
            const state = QuartoAICore.createInitialState(board, remainingPieces, chooser, selectedPiece);
            QuartoAICore.trackPlayerPlacement(playerProfile, selectedPiece, index, state);
        }
        window.AndisSound?.playBigChipDrop?.(0.3);
        board[index] = selectedPiece;
        selectedPiece = null;
        const winningLine = QuartoAICore.findWinningLine(board);
        if (winningLine) {
            const keys = { dunkle: "q.attrDark", helle: "q.attrLight", eckige: "q.attrSquare", runde: "q.attrRound", kleine: "q.attrShort", hohe: "q.attrTall", hohle: "q.attrHollow", gefüllte: "q.attrSolid" };
            const attributeKeys = QuartoAICore.getCommonAttributes(winningLine.map((lineIndex) => board[lineIndex])).map(attribute => keys[attribute]);
            const attributes = attributeKeys.map(t);
            const reason = attributes.length === 1
                ? attributes[0]
                : `${attributes.slice(0, -1).join(", ")} ${t("q.and")} ${attributes[attributes.length - 1]}`;
            return finish({ key: "q.win", values: { player: playerName(1 - chooser), reason }, winner: 1 - chooser, attributes: attributeKeys }, winningLine, 1 - chooser);
        }
        if (!remainingPieces.length) return finish({ key: "q.draw", values: {} });
        chooser = 1 - chooser;
        setStatus("q.choose", { chooser: playerName(chooser), receiver: playerName(1 - chooser) });
        render();
        if (isBot(chooser)) scheduleBotMove();
        saveCurrentGame();
    }

    function scheduleBotMove(isOpeningMove = false) {
        window.clearTimeout(botTimer);
        setStatus(isAdaptiveBot() ? "q.adaptiveThinking" : "q.botThinking");
        render();
        const normalThinkTime = isAdaptiveBot()
            ? QuartoAdaptiveBot.getThinkTime()
            : QuartoManualBot.getThinkTime(botLevelIndex + 1);
        const delay = window.getBotMoveDelay(normalThinkTime, isOpeningMove);
        const budget = window.createBotThinkBudget(delay);
        const state = QuartoAICore.createInitialState(board, remainingPieces, chooser, selectedPiece);
        const plannedPiece = selectedPiece === null
            ? (isAdaptiveBot()
                ? QuartoAdaptiveBot.choosePiece(state, botSearchCache)
                : QuartoManualBot.choosePiece(state, QUARTO_BOT_PLAYER, botLevelIndex + 1, botSearchCache))
            : null;
        const plannedCell = selectedPiece !== null
            ? (isAdaptiveBot()
                ? QuartoAdaptiveBot.chooseCell(state, botSearchCache)
                : QuartoManualBot.chooseCell(state, QUARTO_BOT_PLAYER, botLevelIndex + 1, botSearchCache))
            : null;
        botTimer = window.setTimeout(() => {
            botTimer = null;
            if (gameOver || !gameStarted || !isBot(chooser) && selectedPiece === null || !isBot(1 - chooser) && selectedPiece !== null) return;
            if (selectedPiece === null) {
                choosePiece(plannedPiece, true);
            } else {
                placeSelectedPiece(plannedCell, true);
            }
        }, budget.remaining());
    }

    function finish(message, line = [], winner = null) {
        gameOver = true;
        winningLine = line.slice();
        if (isAdaptiveBot()) {
            QuartoAdaptiveBot.recordRoundResult(winner === 0 ? "playerWin" : winner === 1 ? "botWin" : "draw");
        }
        statusDescriptor = message;
        statusElement.textContent = t(message.key, message.values);
        if (winner === 0) scores[0] += 1;
        if (winner === 1) scores[1] += 1;
        renderScores();
        clearWinnerScore();
        if (winner === 0) scorePlayer1Label.parentElement.classList.add("winner");
        if (winner === 1) scorePlayer2Label.parentElement.classList.add("winner");
        startButton.textContent = t(matchModeIndex === 0 ? "q.start" : "q.next");
        startButton.dataset.matchAbort = "false";
        updateMobileGameAction(matchModeIndex === 0 ? "q.new" : "q.nextMobile");
        if (matchModeIndex === 0) {
            matchInProgress = false;
        } else {
            // Keep the match active so the next round preserves the score.
            matchInProgress = true;
            startingChooser = 1 - startingChooser;
        }
        render();
        [...boardElement.children].forEach((cell) => {
            if (winningLine.includes(Number(cell.dataset.index))) cell.classList.add("win");
        });
        if (keyboardMode) startButton.focus();
        saveCurrentGame();
    }

    function abortMatch() {
        window.clearTimeout(botTimer);
        botTimer = null;
        QuartoAdaptiveBot.cancelRound();
        board = Array(16).fill(null);
        remainingPieces = Array.from({ length: 16 }, (_, index) => index);
        botSearchCache = null;
        selectedPiece = null;
        winningLine = [];
        chooser = 0;
        startingChooser = 0;
        matchInProgress = false;
        gameStarted = false;
        if (mobilePrototype) {
            showMobileSetup();
        }
        gameOver = true;
        document.body.classList.remove("game-active");
        renderScores();
        startButton.textContent = t("q.start");
        updateMobileGameAction("q.cancel", true);
        setStatus("q.setupChange");
        render();
        if (keyboardMode) startButton.focus();
        QuartoStorage.clear();
        updateResumeAction();
    }

    function startGame() {
        window.clearTimeout(botTimer);
        botTimer = null;
        savedInSetup = false;
        returningToSetup = false;
        if (matchModeIndex === 0 || !matchInProgress) {
            scores[0] = 0;
            scores[1] = 0;
            startingChooser = 0;
            matchInProgress = matchModeIndex > 0;
            renderScores();
        }
        board = Array(16).fill(null);
        remainingPieces = Array.from({ length: 16 }, (_, index) => index);
        botSearchCache = QuartoAICore.createSearchCache();
        selectedPiece = null;
        winningLine = [];
        chooser = matchModeIndex === 0 ? 0 : startingChooser;
        clearWinnerScore();
        gameStarted = true;
        gameOver = false;
        document.body.classList.add("game-active");
        if (mobilePrototype) {
            showMobileGame();
            fullscreenController?.requestIfChosen();
        }
        QuartoAdaptiveBot.beginRound({ enabled: isAdaptiveBot(), adaptSpeed: adaptiveSpeed() });
        startButton.textContent = t("q.cancel");
        startButton.dataset.matchAbort = "true";
        updateMobileGameAction("q.cancel");
        setStatus("q.choose", { chooser: playerName(chooser), receiver: playerName(1 - chooser) });
        render();
        stabilizeLandscapeBoard();
        focusFirstAvailable(poolElement);
        if (isBot(chooser)) scheduleBotMove(true);
        saveCurrentGame();
    }

    function showSetupAfterSavedGame() {
        window.clearTimeout(botTimer);
        botTimer = null;
        QuartoAdaptiveBot.cancelRound();
        document.body.classList.remove("game-active");
        gameStarted = false;
        gameOver = true;
        matchInProgress = false;
        startButton.textContent = t("q.start");
        updateMobileGameAction("q.cancel", true);
        if (mobilePrototype) showMobileSetup();
        updateResumeAction();
    }

    function saveAndReturnToSetup() {
        if (returningToSetup) return;
        if (!hasSavableGame()) {
            showSetupAfterSavedGame();
            return;
        }
        if (writeSavedGame() !== true) { window.AndisSavedGameNotice?.show?.(t("q.saveFailed"), 3000); return; }
        window.clearTimeout(botTimer);
        botTimer = null;
        returningToSetup = true;
        savedInSetup = true;
        window.AndisSavedGameNotice?.show?.(t("q.saved"), 1000, () => {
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
            if (writeSavedGame() !== true) { window.AndisSavedGameNotice?.show?.(t("q.saveFailed"), 3000); return; }
            leavingToMenu = true;
            window.clearTimeout(botTimer);
            botTimer = null;
            window.AndisSavedGameNotice?.show?.(t("q.saved"), 1000, () => {
                window.location.href = "../index.html?menu=1";
            });
            return;
        }
        leavingToMenu = true;
        QuartoStorage.clear();
        window.location.href = "../index.html?menu=1";
    }

    function restoreSavedGame(saved) {
        if (!isValidSavedState(saved)) return false;
        window.clearTimeout(botTimer);
        botTimer = null;
        QuartoAdaptiveBot.cancelRound();
        savedInSetup = false;
        returningToSetup = false;
        leavingToMenu = false;

        onePlayer = Boolean(saved.settings.onePlayer);
        botLevelIndex = saved.settings.botLevelIndex;
        adaptSpeedIndex = saved.settings.adaptSpeedIndex;
        modeButton.textContent = t(onePlayer ? "q.one" : "q.two");
        matchModeIndex = saved.matchModeIndex;
        matchButton.textContent = t(matchModeIndex === 0 ? "q.single" : "q.alternating");

        board = saved.board.slice();
        remainingPieces = saved.remainingPieces.slice();
        selectedPiece = saved.selectedPiece;
        chooser = saved.chooser;
        startingChooser = saved.startingChooser;
        matchInProgress = Boolean(saved.matchInProgress);
        gameStarted = true;
        gameOver = Boolean(saved.gameOver);
        scores[0] = Number(saved.scores?.[0]) || 0;
        scores[1] = Number(saved.scores?.[1]) || 0;
        winningLine = Array.isArray(saved.winningLine) ? saved.winningLine.slice() : [];
        keyboardMode = Boolean(saved.keyboardMode);
        botSearchCache = QuartoAICore.createSearchCache();
        document.body.classList.add("game-active");
        if (isAdaptiveBot() && !gameOver) QuartoAdaptiveBot.beginRound({ enabled: true, adaptSpeed: adaptiveSpeed(), savedRoundSnapshot: saved.adaptiveRoundSnapshot });
        renderScores();
        render();
        refreshStatus();
        if (gameOver) {
            startButton.textContent = t(matchModeIndex === 0 ? "q.start" : "q.next");
            updateMobileGameAction(matchModeIndex === 0 ? "q.new" : "q.nextMobile");
            winningLine.forEach(index => boardElement.children[index]?.classList.add("win"));
        } else {
            startButton.textContent = t("q.cancel");
            startButton.dataset.matchAbort = "true";
            updateMobileGameAction("q.cancel");
        }
        if (mobilePrototype) {
            showMobileGame();
            fullscreenController?.requestIfChosen();
        }
        updateResumeAction();
        if (!gameOver && ((isBot(chooser) && selectedPiece === null) || (isBot(1 - chooser) && selectedPiece !== null))) {
            scheduleBotMove();
        }
        saveCurrentGame();
        return true;
    }

    modeButton.addEventListener("click", () => {
        if (gameStarted && !gameOver) return;
        onePlayer = !onePlayer;
        modeButton.textContent = t(onePlayer ? "q.one" : "q.two");
        setStatus("q.startStatus");
        render();
    });
    botLevelButton.addEventListener("click", () => {
        if (botLevelButton.disabled) return;
        botLevelIndex = (botLevelIndex + 1) % BOT_LEVELS.length;
        render();
        setStatus("q.startStatus");
    });
    adaptiveButton.addEventListener("click", () => {
        if (adaptiveButton.disabled) return;
        adaptSpeedIndex = (adaptSpeedIndex + 1) % ADAPT_SPEEDS.length;
        QuartoAdaptiveBot.setAdaptSpeed(adaptiveSpeed());
        render();
        setStatus("q.startStatus");
    });
    matchButton.addEventListener("click", () => {
        if (gameStarted && !gameOver) return;
        matchModeIndex = (matchModeIndex + 1) % MATCH_OPTIONS.length;
        matchButton.textContent = t(matchModeIndex === 0 ? "q.single" : "q.alternating");
        render();
        renderScores();
        setStatus("q.startStatus");
    });
    startButton.addEventListener("click", () => {
        if (!gameStarted && hasSavedGameInSetup()) {
            window.AndisSound?.playUiClick?.(0.22);
            const previousRect = startButton.getBoundingClientRect();
            QuartoStorage.clear();
            savedInSetup = true;
            board = Array(16).fill(null);
            remainingPieces = Array.from({ length: 16 }, (_, index) => index);
            selectedPiece = null;
            chooser = 0;
            startingChooser = 0;
            scores[0] = 0;
            scores[1] = 0;
            matchInProgress = false;
            gameOver = false;
            winningLine = [];
            botSearchCache = QuartoAICore.createSearchCache();
            clearWinnerScore();
            renderScores();
            setStatus("q.setup");
            render();
            requestAnimationFrame(() => window.AndisSetupActions.animateStartButtonToCenter(startButton, previousRect));
            return;
        }
        if (!gameStarted) startGame();
        else if (gameOver) startGame();
        else abortMatch();
    });
    [modeButton, botLevelButton, adaptiveButton, matchButton, startButton]
        .filter(Boolean)
        .forEach((element) => element.addEventListener("click", () => window.AndisSound?.playUiClick?.(0.22)));
    document.addEventListener("keydown", (event) => {
        if (["Tab", "Enter", " ", "Spacebar", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) {
            keyboardMode = true;
        }
    });
    document.addEventListener("focusin", (event) => {
        document.querySelectorAll(".keyboard-focus").forEach((element) => element.classList.remove("keyboard-focus"));
        if (keyboardMode && (event.target.closest("#piecePool, #board"))) {
            event.target.classList.add("keyboard-focus");
        }
    });
    document.addEventListener("pointerdown", clearKeyboardFocus);
    renderScores();
    render();

    function saveOnPageExit() { if (hasSavableGame()) saveCurrentGame(); }
    window.addEventListener("beforeunload", saveOnPageExit);

    resumeSavedButton?.addEventListener("click", () => {
        window.AndisSound?.playUiClick?.(0.22);
        const saved = QuartoStorage.load();
        if (isValidSavedState(saved)) restoreSavedGame(saved);
    });

    const navigationState = {
        isGameActive: () => document.body.classList.contains("game-active") || gameStarted,
        isMatchRunning: () => gameStarted && !gameOver
    };

    window.AndisNavigation?.bindBackButton?.({
        button: document.getElementById("backIcon"),
        ...navigationState,
        onActiveBack: leaveToMenu,
        onAbortConfirmed: leaveToMenu,
        onMenuBack: () => {
            window.AndisSound?.playUiClick?.(0.22);
            window.location.href = "../index.html?menu=1";
        }
    });

    window.AndisNavigation?.bindBackButton?.({
        button: mobileSettingsBack,
        ...navigationState,
        onActiveBack: saveAndReturnToSetup,
        onAbortConfirmed: abortMatch,
        onMenuBack: saveAndReturnToSetup
    });

    window.AndisNavigation?.bindBrowserBack?.({
        ...navigationState,
        onAbortConfirmed: leaveToMenu
    });

    updateResumeAction();
    const savedQuarto = QuartoStorage.load();
    if (isValidSavedState(savedQuarto)) {
        onePlayer = Boolean(savedQuarto.settings.onePlayer);
        botLevelIndex = savedQuarto.settings.botLevelIndex;
        adaptSpeedIndex = savedQuarto.settings.adaptSpeedIndex;
        matchModeIndex = savedQuarto.matchModeIndex;
        board = savedQuarto.board.slice();
        remainingPieces = savedQuarto.remainingPieces.slice();
        selectedPiece = savedQuarto.selectedPiece;
        chooser = savedQuarto.chooser;
        startingChooser = savedQuarto.startingChooser;
        matchInProgress = Boolean(savedQuarto.matchInProgress);
        gameOver = Boolean(savedQuarto.gameOver);
        scores[0] = Number(savedQuarto.scores?.[0]) || 0;
        scores[1] = Number(savedQuarto.scores?.[1]) || 0;
        winningLine = Array.isArray(savedQuarto.winningLine) ? savedQuarto.winningLine.slice() : [];
        modeButton.textContent = t(onePlayer ? "q.one" : "q.two");
        matchButton.textContent = t(matchModeIndex === 0 ? "q.single" : "q.alternating");
        botLevelButton.textContent = onePlayer ? `Bot – ${BOT_LEVELS[botLevelIndex]}` : "2 Spieler lokal";
        setStatus("q.savedPreview");
        renderScores();
        render();
        winningLine.forEach(index => boardElement.children[index]?.classList.add("win"));
    }
    function updateLanguage() {
        window.AndisI18n.apply();
        document.getElementById("helpIcon").href = window.AndisI18n.getLanguage() === "en" ? "Anleitung-en.html" : "Anleitung.html";
        modeButton.textContent = t(onePlayer ? "q.one" : "q.two");
        matchButton.textContent = t(matchModeIndex === 0 ? "q.single" : "q.alternating");
        render();
        winningLine.forEach(index => boardElement.children[index]?.classList.add("win"));
        refreshStatus();
        if (gameStarted && !gameOver) { startButton.textContent = t("q.cancel"); startButton.dataset.matchAbort = "true"; updateMobileGameAction("q.cancel"); }
        else if (gameStarted && gameOver) { startButton.textContent = t(matchModeIndex === 0 ? "q.start" : "q.next"); startButton.dataset.matchAbort = "false"; updateMobileGameAction(matchModeIndex === 0 ? "q.new" : "q.nextMobile"); }
    }
    window.addEventListener("foundry:languagechange", updateLanguage);
    updateLanguage();
})();
