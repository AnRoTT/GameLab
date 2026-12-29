(function () {
    "use strict";
    const t = (key, values) => window.AndisI18n.t(key, values);
    const core = window.DeutscheDameAICore, manualBot = window.DeutscheDameManualBot, adaptiveBot = window.DeutscheDameAdaptiveBot;
    const $ = id => document.getElementById(id);
    const setup = $("setupScreen"), game = $("gameScreen"), board = $("board"), mobileGameAction = $("mobileGameAction"), backIcon = $("backIcon"), mobileSettingsBack = $("backSetup");
    const mobileBoardStage = $("mobileBoardStage");
    const adaptivePanel = $("adaptivePanel"), adaptiveStrengthTrack = $("adaptiveStrengthTrack"), adaptiveStrengthFill = $("adaptiveStrengthFill"), adaptiveStrengthValue = $("adaptiveStrengthValue"), matchButton = $("matchButton"), matchSelect = $("match"), matchScore = $("matchScore");
    const resumeSavedButton = $("resume");
    let state = null, mode = "bot", botTimer = null, token = 0, botPreview = null, pathPreview = null, automaticPathPreview = false, selectedFrom = null, lastMove = null, keyboardIndex = 0, keyboardActive = false;
let savedInSetup = false, returningToSetup = false, leavingToMenu = false, adaptiveResultRecorded = false;
    let newGameSetupActive = false;
    let matchWins = { 1: 0, 2: 0 }, matchRound = 1, matchRunning = false, roundResultRecorded = false, roundAdaptive = false;
    const screens = window.AndisMobileLayout?.createScreenController?.({ setupScreen: setup, gameScreen: game, body: document.body });
    let mobilePrototype = window.AndisMobileLayout?.detectMobileSession?.() ?? false;
    const isMobile = () => mobilePrototype;
    function cancelBot() { if (botTimer) clearTimeout(botTimer); botTimer = null; botPreview = null; pathPreview = null; automaticPathPreview = false; selectedFrom = null; lastMove = null; token += 1; }
    function legal() { return state ? core.legalActions(state) : []; }
    function hasSavableGame() { return Boolean(state && ((!state.winner && !state.draw) || (matchRunning && matchSelect.value === "match"))); }
    function isResumable(saved) {
        const normalized = normalizeSavedState(saved);
        return Boolean(normalized && ((!normalized.state.winner && !normalized.state.draw)
            || (normalized.settings.match === "match" && normalized.matchRunning && normalized.roundResultRecorded)));
    }
    function isFinishedSavedMatchRound(saved) {
        const normalized = normalizeSavedState(saved);
        return Boolean(normalized && normalized.settings.match === "match" && normalized.matchRunning
            && (normalized.state.winner || normalized.state.draw));
    }
    function savedPreviewState() {
        if (state || newGameSetupActive) return null;
        const saved = normalizeSavedState(DeutscheDameStorage.load());
        return isResumable(saved) ? saved : null;
    }
    function createSavedState() {
        return { schemaVersion: 6, gameId: "deutsche-dame", savedAt: new Date().toISOString(), state: core.clone(state), matchWins: { ...matchWins }, matchRound, matchRunning, roundResultRecorded, adaptiveRoundSnapshot: adaptiveBot?.getRoundSnapshot?.() ?? null, settings: { mode, botType: mode === "bot" ? (roundAdaptive ? "adaptive" : "manual") : $("botType").value, botLevel: Number($("botLevel").value) || 1, adaptSpeed: $("adaptSpeed").value, match: matchSelect.value } };
    }
    function normalizeSavedState(saved) {
        // Der Speicher-Key gehört bereits exklusiv zu Deutsche Dame. Ältere
        // Spielstände ohne gameId bleiben dadurch wiederherstellbar.
        if (!saved || (saved.gameId !== undefined && saved.gameId !== "deutsche-dame") || !saved.state || !Array.isArray(saved.state.board) || saved.state.board.length !== 64) return null;
        const validPiece = piece => piece === null || (piece && (piece.player === 1 || piece.player === 2) && typeof piece.king === "boolean");
        if (!saved.state.board.every((piece, index) => validPiece(piece) && (piece === null || (Math.floor(index / 8) + index % 8) % 2 === 1))) return null;
        if ([1, 2].some(player => saved.state.board.filter(piece => piece?.player === player).length > 12)
            || (saved.state.currentPlayer != null && ![1, 2].includes(saved.state.currentPlayer))
            || ["moves", "quietMoves"].some(key => saved.state[key] != null && (!Number.isInteger(saved.state[key]) || saved.state[key] < 0))
            || (saved.state.positionHistory != null && (!Array.isArray(saved.state.positionHistory) || !saved.state.positionHistory.every(key => typeof key === "string")))
            || (saved.state.winner && saved.state.draw)) return null;
        const settings = {
            mode: saved.settings?.mode ?? saved.mode ?? "bot",
            botType: saved.settings?.botType ?? saved.botType ?? "manual",
            botLevel: saved.settings?.botLevel ?? saved.botLevel ?? 1,
            adaptSpeed: saved.settings?.adaptSpeed ?? saved.adaptSpeed ?? "normal",
            match: saved.settings?.match ?? saved.match ?? "single",
            ...(saved.settings || {})
        };
        if (!(settings.mode === "bot" || settings.mode === "human")
            || !(settings.botType === "manual" || settings.botType === "adaptive")
            || ![1, 2, 3, 4].includes(Number(settings.botLevel))
            || !["slow", "normal", "fast"].includes(settings.adaptSpeed)
            || !["single", "match"].includes(settings.match)) return null;
        const state = {
            ...saved.state,
            selected: saved.state.selected ?? null,
            chainFrom: saved.state.chainFrom ?? null,
            winner: saved.state.winner ?? null,
            draw: Boolean(saved.state.draw),
            drawReason: saved.state.drawReason ?? null,
            moves: Number.isInteger(saved.state.moves) ? saved.state.moves : 0,
            quietMoves: Number.isInteger(saved.state.quietMoves) ? saved.state.quietMoves : 0,
            positionHistory: Array.isArray(saved.state.positionHistory) ? saved.state.positionHistory : [],
            currentPlayer: saved.state.currentPlayer === 2 ? 2 : 1
        };
        if ((state.chainFrom !== null && (!Number.isInteger(state.chainFrom) || state.chainFrom < 0 || state.chainFrom >= 64
                || state.board[state.chainFrom]?.player !== state.currentPlayer || state.winner || state.draw
                || !core.legalActions(state).some(action => action.type === "capture")))
            || (state.winner !== null && ![1, 2].includes(state.winner))) return null;
        return { ...saved, gameId: "deutsche-dame", state, settings };
    }
    function writeSavedGame() { if (hasSavableGame()) return DeutscheDameStorage.save(createSavedState()); DeutscheDameStorage.clear(); return true; }
    function save() { if (!savedInSetup && !returningToSetup && !leavingToMenu) writeSavedGame(); }
    function updateResumeAction() {
        const saved = DeutscheDameStorage.load();
        const finishedRound = Boolean((state && (state.winner || state.draw) && matchRunning)
            || isFinishedSavedMatchRound(saved));
        const resumable = !state && !newGameSetupActive && isResumable(saved) && !finishedRound;
        if (resumeSavedButton) {
            resumeSavedButton.hidden = !resumable;
            resumeSavedButton.setAttribute("aria-hidden", String(!resumable));
        }
        const roundEnded = Boolean(state && (state.winner || state.draw));
        $("start").dataset.matchAbort = String(Boolean(state && !roundEnded));
        $("start").textContent = state && !roundEnded
            ? t("dd.cancel")
            : finishedRound
                ? t("dd.next")
                : roundEnded
                ? t("dd.new")
                : resumable ? t("dd.new") : t("dd.start");
        return resumable;
    }

    function playMoveSound() { window.AndisSound?.playSmallChipDrop?.(0.18); }
    function playUiSound() { window.AndisSound?.playUiClick?.(0.22); }
    function playerName(player, displayMode = mode) { return player === 2 && displayMode === "bot" ? "Bot" : t("dd.player", { number: player }); }
    function whitePlayerForRound(round = matchRound, match = matchSelect.value) { return match === "match" && round % 2 === 0 ? 2 : 1; }
    function colorForPlayer(player, round = matchRound, match = matchSelect.value) { return player === whitePlayerForRound(round, match) ? "white" : "black"; }
    function colorLabel(player, round = matchRound, match = matchSelect.value) { return t(colorForPlayer(player, round, match) === "white" ? "dd.white" : "dd.black"); }
    function playerLabel(player, round = matchRound, match = matchSelect.value, displayMode = mode) { return `${playerName(player, displayMode)} (${colorLabel(player, round, match)})`; }
    function displayRoundForState(value = state, round = matchRound, running = matchRunning) { return value && (value.winner || value.draw) && running ? Math.max(1, round - 1) : round; }
    function updateMatchUI() {
        const active = matchSelect.value === "match";
        matchButton.textContent = t(active ? "dd.alternating" : "dd.single");
        matchScore.textContent = `${matchWins[1]}:${matchWins[2]}`;
        matchScore.hidden = !active;
        document.querySelector(".foundry-game-badge .scoreboard")?.classList.toggle("has-match", active);
    }
    window.updateDeutscheDameMatchUI = updateMatchUI;
    let adaptiveStrengthIntroPending = false;
    function updateAdaptiveBadge() {
        const active = state && !state.winner && !state.draw
            ? roundAdaptive
            : $("mode").value === "bot" && $("botType").value === "adaptive";
        const skill = Number(adaptiveBot?.getAdaptiveSkill?.() ?? 35);
        const wasActive = adaptivePanel?.classList.contains("active");
        const gameScreenVisible = !game.hidden;
        if (active && isMobile() && !gameScreenVisible) adaptiveStrengthIntroPending = true;
        if (!active) adaptiveStrengthIntroPending = false;
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const shouldAnimate = active && !reducedMotion && (
            (!wasActive && (!isMobile() || gameScreenVisible))
            || (adaptiveStrengthIntroPending && gameScreenVisible)
        );
        if (adaptivePanel) {
            adaptivePanel.hidden = !active;
            adaptivePanel.classList.toggle("active", active);
            adaptivePanel.setAttribute("aria-hidden", active ? "false" : "true");
        }
        if (adaptiveStrengthTrack) { adaptiveStrengthTrack.setAttribute("aria-valuenow", String(skill)); adaptiveStrengthTrack.setAttribute("aria-label", t("dd.strengthValue", { skill })); }
        if (adaptiveStrengthFill) {
            window.FoundryAdaptiveStrength.set(adaptiveStrengthFill, skill, shouldAnimate);
        }
        if (adaptiveStrengthIntroPending && gameScreenVisible) adaptiveStrengthIntroPending = false;
        if (adaptiveStrengthValue) adaptiveStrengthValue.textContent = `${skill}%`;
    }
    window.updateDeutscheDameAdaptiveBadge = updateAdaptiveBadge;
    function scheduleCapture(action, automatic = false) {
        const currentToken = token;
        pathPreview = action;
        automaticPathPreview = automatic;
        render();
        botTimer = setTimeout(() => {
            if (currentToken !== token) return;
            botTimer = null;
            pathPreview = null;
            automaticPathPreview = false;
            perform(action);
        }, 500);
    }
    function capturePath(from, to) {
        const cells = [], fromRow = Math.floor(from / 8), fromCol = from % 8;
        const toRow = Math.floor(to / 8), toCol = to % 8;
        const rowStep = Math.sign(toRow - fromRow), colStep = Math.sign(toCol - fromCol);
        let row = fromRow + rowStep, col = fromCol + colStep;
        while (row !== toRow || col !== toCol) {
            cells.push(row * 8 + col);
            row += rowStep;
            col += colStep;
        }
        return cells;
    }
    function keyboardNeighbor(current, key, candidates) {
        const row = Math.floor(current / 8), column = current % 8;
        const direction = key === "ArrowUp" ? [-1, 0] : key === "ArrowDown" ? [1, 0] : key === "ArrowLeft" ? [0, -1] : [0, 1];
        const directional = candidates.filter(index => {
            const deltaRow = Math.floor(index / 8) - row, deltaColumn = (index % 8) - column;
            return deltaRow * direction[0] + deltaColumn * direction[1] > 0;
        });
        if (!directional.length) return current;
        return directional.sort((first, second) => {
            const firstRow = Math.floor(first / 8) - row, firstColumn = (first % 8) - column;
            const secondRow = Math.floor(second / 8) - row, secondColumn = (second % 8) - column;
            const firstPrimary = Math.abs(firstRow * direction[0] + firstColumn * direction[1]);
            const secondPrimary = Math.abs(secondRow * direction[0] + secondColumn * direction[1]);
            const firstDistance = Math.abs(firstRow) + Math.abs(firstColumn);
            const secondDistance = Math.abs(secondRow) + Math.abs(secondColumn);
            return firstPrimary - secondPrimary || firstDistance - secondDistance;
        })[0];
    }
    function render() {
        const restoreBoardFocus = board.contains(document.activeElement);
        // The same element is the locked setup preview and the active board.
        // Mark it for the shared mobile stage only while setup is shown.
        board.classList.toggle("setup-board-preview", !document.body.classList.contains("game-active"));
        board.innerHTML = "";
        const savedPreview = savedPreviewState();
        const displayState = state || (savedPreview ? savedPreview.state : core.initialState());
        const displayMatch = savedPreview?.settings?.match || matchSelect.value;
        const displayMode = savedPreview?.settings?.mode || mode;
        const displayRound = savedPreview
            ? displayRoundForState(savedPreview.state, Math.max(1, Number(savedPreview.matchRound) || 1), Boolean(savedPreview.matchRunning))
            : displayRoundForState(displayState);
        const actions = legal();
        const keyboardEnabled = Boolean(state && !state.winner && !state.draw && !(mode === "bot" && state.currentPlayer === 2));
        board.classList.toggle("keyboard-active", keyboardActive && keyboardEnabled);
        const activeSource = selectedFrom !== null ? selectedFrom : (state && state.chainFrom !== null ? state.chainFrom : null);
        const selectedSource = activeSource;
        const focusableIndices = keyboardEnabled
            ? [...new Set(activeSource !== null
                ? actions.filter(action => action.from === activeSource).map(action => action.to)
                : actions.map(action => action.from))]
            : [];
        const focusableSet = new Set(focusableIndices);
        if (focusableIndices.length && !focusableSet.has(keyboardIndex)) keyboardIndex = focusableIndices[0];
        const targets = new Set(actions.filter(action => activeSource !== null && action.from === activeSource).map(action => action.to));
        const captureTargets = new Set(actions.filter(action => activeSource !== null && action.from === activeSource && action.type === "capture").map(action => action.to));
        const pathActions = pathPreview ? [pathPreview] : actions.filter(action => action.type === "capture" && action.from === activeSource);
        const captureSteps = new Set();
        for (const action of pathActions) {
            for (const cell of capturePath(action.from, action.to)) {
                if (cell !== action.over && cell !== action.to) captureSteps.add(cell);
            }
        }
        const sources = new Set(actions.map(action => action.from));
        board.classList.toggle("turn-player-two", state && colorForPlayer(state.currentPlayer, displayRound, displayMatch) === "black");
        for (let i = 0; i < 64; i += 1) {
            const cell = document.createElement("button");
            cell.type = "button";
            cell.className = "cell " + (((Math.floor(i / 8) + i) % 2) ? "dark" : "light");
            const piece = displayState && displayState.board[i];
            const row = Math.floor(i / 8) + 1, column = (i % 8) + 1;
            const pieceKey = piece ? (colorForPlayer(piece.player, displayRound, displayMatch) === "white" ? (piece.king ? "dd.whiteKing" : "dd.whiteMan") : (piece.king ? "dd.blackKing" : "dd.blackMan")) : "dd.free";
            const stateKey = sources.has(i) ? (selectedSource === i ? "dd.selected" : "dd.selectable") : targets.has(i) ? "dd.destination" : null;
            cell.setAttribute("aria-label", `${t("dd.field", { row, column })}, ${t(pieceKey)}${stateKey ? `, ${t(stateKey)}` : ""}`);
            cell.tabIndex = focusableSet.has(i) && i === keyboardIndex ? 0 : -1;
            if (keyboardActive && focusableSet.has(i) && i === keyboardIndex) cell.classList.add("keyboard-focus");
            if (targets.has(i)) cell.classList.add("target");
            if (captureTargets.has(i)) cell.classList.add("capture-target");
            if (captureSteps.has(i)) cell.classList.add("capture-step");
            if (lastMove && lastMove.to === i) cell.classList.add(lastMove.type === "capture" ? "capture-arrival" : "move-arrival");
            if (botPreview && botPreview.from === i) cell.classList.add("bot-source");
            if (botPreview && botPreview.to === i) cell.classList.add(botPreview.type === "capture" ? "bot-target" : "target");
            if (botPreview && botPreview.over === i) cell.classList.add("capture-over");
            if (pathPreview && pathPreview.from === i) cell.classList.add("bot-source");
            if (pathPreview && pathPreview.to === i) {
                cell.classList.add("bot-target");
                if (automaticPathPreview) cell.classList.add("automatic-path-target");
            }
            if (pathPreview && pathPreview.over === i) cell.classList.add("capture-over");
            if (sources.has(i)) cell.classList.add(selectedSource === i ? "selected-source" : "available-source");
            if (piece) { cell.classList.add(colorForPlayer(piece.player, displayRound, displayMatch) === "white" ? "player-one" : "player-two"); const stone = document.createElement("span"); stone.className = "muehle-stone" + (piece.king ? " king" : ""); cell.appendChild(stone); }
            cell.addEventListener("focus", () => {
                if (!keyboardActive) return;
                keyboardIndex = i;
                board.querySelectorAll(".cell").forEach(candidate => { candidate.tabIndex = candidate === cell ? 0 : -1; });
                board.classList.add("keyboard-active");
                board.querySelectorAll(".keyboard-focus").forEach(candidate => candidate.classList.remove("keyboard-focus"));
                cell.classList.add("keyboard-focus");
            });
            cell.addEventListener("pointerdown", () => {
                keyboardActive = false;
                board.classList.remove("keyboard-active");
                board.querySelectorAll(".keyboard-focus").forEach(candidate => candidate.classList.remove("keyboard-focus"));
            });
            cell.addEventListener("keydown", event => {
                const offsets = { ArrowUp: -8, ArrowDown: 8, ArrowLeft: -1, ArrowRight: 1 };
                if (Object.prototype.hasOwnProperty.call(offsets, event.key)) {
                    event.preventDefault();
                    keyboardActive = true;
                    board.classList.add("keyboard-active");
                    cell.classList.add("keyboard-focus");
                    const next = keyboardNeighbor(i, event.key, focusableIndices);
                    if (next === i) return;
                    keyboardIndex = next;
                    board.children[next]?.focus({ preventScroll: true });
                    return;
                }
                if (event.key === "Enter" || event.key === " " || event.key === "Spacebar") {
                    event.preventDefault();
                    handleCell(i);
                }
            });
            cell.addEventListener("click", () => { keyboardIndex = i; handleCell(i); });
            board.appendChild(cell);
        }
        if (restoreBoardFocus) {
            if (keyboardEnabled && focusableIndices.length) board.children[keyboardIndex]?.focus({ preventScroll: true });
            else if (state && !state.winner && !state.draw) board.focus({ preventScroll: true });
        }
        const playerOneColor = colorForPlayer(1, displayRound, displayMatch);
        const playerTwoColor = colorForPlayer(2, displayRound, displayMatch);
        const playerOneName = playerName(1, displayMode);
        const playerTwoName = playerName(2, displayMode);
        $("playerOneScore").classList.toggle("score-white", playerOneColor === "white");
        $("playerOneScore").classList.toggle("score-black", playerOneColor === "black");
        $("playerTwoScore").classList.toggle("score-white", playerTwoColor === "white");
        $("playerTwoScore").classList.toggle("score-black", playerTwoColor === "black");
        $("playerOneScore").setAttribute("aria-label", `${playerOneName}, ${colorLabel(1, displayRound, displayMatch)}`);
        $("playerTwoScore").setAttribute("aria-label", `${playerTwoName}, ${colorLabel(2, displayRound, displayMatch)}`);
        $("playerOneScore").title = t("dd.plays", { name: playerOneName, color: colorLabel(1, displayRound, displayMatch) });
        $("playerTwoScore").title = t("dd.plays", { name: playerTwoName, color: colorLabel(2, displayRound, displayMatch) });
        $("playerOneLabel").textContent = playerOneName;
        $("playerTwoLabel").textContent = playerTwoName;
        $("playerOneCount").textContent = String(displayState.board.filter(piece => piece && piece.player === 1).length);
        $("playerTwoCount").textContent = String(displayState.board.filter(piece => piece && piece.player === 2).length);
        $("playerOneScore").classList.toggle("winner", state?.winner === 1);
        $("playerTwoScore").classList.toggle("winner", state?.winner === 2);
        $("matchLine").textContent = displayMatch === "match" ? t("dd.round", { round: displayRound }) : t("dd.single");
        $("matchLine").title = displayMatch === "match" ? `${playerOneName} (${colorLabel(1, displayRound, displayMatch)}) · ${playerTwoName} (${colorLabel(2, displayRound, displayMatch)})` : t("dd.single");
        board.classList.toggle("is-locked", !state);
        board.dataset.previewLabel = t(savedPreview ? "dd.previewSaved" : "dd.previewNew");
        board.setAttribute("aria-label", t(savedPreview ? "dd.savedBoard" : state ? "dd.activeBoard" : "dd.previewBoard"));
        board.inert = !state;
        board.setAttribute("aria-disabled", String(!state));
        if (state) board.setAttribute("aria-describedby", "hint");
        else board.removeAttribute("aria-describedby");
        const displayWins = savedPreview?.matchWins || matchWins;
        const displaySettings = savedPreview?.settings;
        matchScore.textContent = `${displayWins[1] || 0}:${displayWins[2] || 0}`;
        matchScore.hidden = (displaySettings?.match || matchSelect.value) !== "match";
        document.querySelector(".foundry-game-badge .scoreboard")?.classList.toggle("has-match", !matchScore.hidden);
        if (savedPreview) {
            const endedSavedRound = displayMatch === "match" && (savedPreview.state.winner || savedPreview.state.draw);
            $("status").textContent = endedSavedRound
                ? t("dd.matchResult", { result: savedPreview.state.winner ? t("dd.roundWin", { player: playerLabel(savedPreview.state.winner, displayRound, displayMatch, displayMode) }) : t("dd.draw"), one: displayWins[1] || 0, two: displayWins[2] || 0 })
                : t("dd.savedPreview");
            $("hint").textContent = t("dd.savedHint", { count: savedPreview.state.board.filter(Boolean).length, player: playerLabel(savedPreview.state.currentPlayer, displayRound, displayMatch, displayMode) });
        } else if (!state) {
            $("status").textContent = t("dd.initialPreview");
            $("hint").textContent = t("dd.initialHint");
        }
        const roundEnded = Boolean(state && (state.winner || state.draw));
        if (!savedPreview) {
            $("status").textContent = roundEnded && matchSelect.value === "match" && roundResultRecorded
                ? t("dd.matchResult", { result: state.winner ? t("dd.roundWin", { player: playerLabel(state.winner, displayRound, displayMatch, displayMode) }) : t("dd.draw"), one: matchWins[1], two: matchWins[2] })
                : state && state.winner ? t("dd.win", { player: playerLabel(state.winner, displayRound, displayMatch, displayMode) }) : state && state.draw ? t("dd.draw") : state ? t("dd.turn", { player: playerLabel(state.currentPlayer, displayRound, displayMatch, displayMode) }) : t("dd.initialPreview");
            $("hint").textContent = pathPreview ? t("dd.capturePath", { from: pathPreview.from + 1, over: pathPreview.over + 1, to: pathPreview.to + 1 }) : state && state.winner ? t(state.endReason === "blockiert" ? "dd.blocked" : "dd.captured") : state && state.draw ? t(state.drawReason === "wiederholung" ? "dd.repetition" : "dd.noProgress") : state && state.chainFrom !== null ? t("dd.continueCapture") : actions.some(action => action.type === "capture") ? t("dd.mustCapture") : t(state ? "dd.choosePiece" : "dd.initialHint");
        }
        if (mobileGameAction) mobileGameAction.textContent = state && !state.winner && !state.draw
            ? t("dd.cancel")
            : (roundEnded && matchRunning) || isFinishedSavedMatchRound(DeutscheDameStorage.load())
                ? t("dd.next")
                : t("dd.new");
        if (mobileGameAction) mobileGameAction.dataset.matchAbort = String(Boolean(state && !state.winner && !state.draw));
        $("abort").dataset.matchAbort = String(Boolean(state && !state.winner && !state.draw));
        board.classList.toggle("game-over", Boolean(state && (state.winner || state.draw)));
        const winnerColor = state?.winner ? colorForPlayer(state.winner, displayRound, displayMatch) : null;
        board.classList.toggle("winner-white", winnerColor === "white");
        board.classList.toggle("winner-black", winnerColor === "black");
        const playing = Boolean(state && !roundEnded);
        const hasSavedSetup = Boolean(savedPreviewState());
        $("start").textContent = t(playing ? "dd.cancel" : roundEnded ? (matchRunning ? "dd.next" : "dd.new") : hasSavedSetup ? "dd.new" : "dd.start");
        $("start").dataset.matchAbort = String(playing);
        const computer = $("mode").value === "bot";
        const adaptive = $("botType").value === "adaptive";
        $("modeButton").textContent = t(computer ? "dd.one" : "dd.two");
        $("botButton").textContent = !computer ? t("dd.local") : `Bot – ${t(adaptive ? "dd.adaptive" : ({ 1: "dd.beginner", 2: "dd.hobby", 3: "dd.club", 4: "dd.master" }[$("botLevel").value] || "dd.beginner"))}`;
        $("adaptiveButton").textContent = computer && adaptive ? t(`dd.${$("adaptSpeed").value}`) : "-";
        const setupLocked = playing || hasSavedSetup;
        $("modeButton").disabled = setupLocked;
        matchButton.disabled = setupLocked;
        $("botButton").disabled = setupLocked || !computer;
        $("adaptiveButton").disabled = setupLocked || !computer || !adaptive;
        [$("modeButton"), matchButton, $("botButton"), $("adaptiveButton")].forEach(button => button.classList.toggle("button-disabled", button.disabled));
        updateMatchUI();
        if (savedPreview) matchScore.hidden = displaySettings?.match !== "match";
        updateAdaptiveBadge();
        updateResumeAction();
    }
    window.updateDeutscheDameSetupUI = render;
    function handleCell(index) { if (!state || state.winner || state.draw || pathPreview || (mode === "bot" && state.currentPlayer === 2)) return; const actions = legal(); if (selectedFrom === null && state.chainFrom !== null) { const continuation = actions.find(candidate => candidate.from === state.chainFrom && candidate.to === index); if (continuation) scheduleCapture(continuation); return; } if (selectedFrom === null) { const sourceActions = actions.filter(action => action.from === index); if (sourceActions.length === 1 && sourceActions[0].type === "capture") { playUiSound(); scheduleCapture(sourceActions[0], true); return; } if (sourceActions.length) { playUiSound(); selectedFrom = index; render(); } return; } const action = actions.find(candidate => candidate.from === selectedFrom && candidate.to === index); if (action) { selectedFrom = null; if (action.type === "capture") scheduleCapture(action); else perform(action); } else if (actions.some(candidate => candidate.from === index)) { playUiSound(); selectedFrom = index; render(); } }
    function scheduleBotTurn() {
        if (!state || state.winner || state.draw || mode !== "bot" || state.currentPlayer !== 2) return;
        const currentToken = token;
        const thinkTime = roundAdaptive ? adaptiveBot.getThinkTime() : manualBot.getThinkTime(Number($("botLevel").value) || 1);
        const budget = window.createBotThinkBudget(window.getBotMoveDelay(thinkTime, state.moves === 0));
        let chosen;
        try { chosen = roundAdaptive ? adaptiveBot.chooseAction(state) : manualBot.chooseAction(state, 2, Number($("botLevel").value) || 1); }
        catch (error) { console.error("Dame-Bot konnte keinen Zug berechnen:", error); }
        const actions = legal();
        if (!chosen || !actions.some(action => action.type === chosen.type && action.from === chosen.from && action.to === chosen.to && action.over === chosen.over)) chosen = actions[0];
        botTimer = setTimeout(() => {
            if (currentToken !== token) return;
            botTimer = null;
            if (!chosen) { state = core.evaluateOutcome(state); render(); if (state.winner || state.draw) finishRound(); else $("hint").textContent = t("dd.botFailed"); return; }
            botPreview = chosen;
            render();
            botTimer = setTimeout(() => {
                if (currentToken !== token) return;
                botTimer = null;
                botPreview = null;
                perform(chosen);
            }, 850);
        }, budget.remaining());
    }
    function finishRound() {
        if (!state || (!state.winner && !state.draw)) return;
        if (roundAdaptive && !adaptiveResultRecorded) {
            if (!adaptiveBot.isRoundActive()) adaptiveBot.beginRound({ adaptSpeed: $("adaptSpeed").value });
            adaptiveBot.recordRoundResult(state.winner === 1 ? "playerWin" : state.winner === 2 ? "botWin" : "draw");
            adaptiveResultRecorded = true;
        }
        if (matchSelect.value === "match") {
            if (!roundResultRecorded && state.winner) matchWins[state.winner] += 1;
            roundResultRecorded = true;
            const endedRound = matchRound;
            matchRound += 1;
            matchRunning = true;
            $("status").textContent = `${state.winner ? `${playerLabel(state.winner, endedRound)} gewinnt die Runde` : "Remis"} · Zwischenstand ${matchWins[1]}:${matchWins[2]}`;
            $("start").textContent = "Neue Runde";
        } else {
            matchRunning = false;
            $("start").textContent = "Neues Spiel";
        }
        render();
        save();
    }
    function perform(action) { const before = state; const next = core.applyAction(state, action); if (!next) return; if (mode === "bot" && before.currentPlayer === 1) core.trackPlayerAction?.(window.deutscheDamePlayerProfile, before, action, next); playMoveSound(); selectedFrom = null; lastMove = action; state = next; setTimeout(() => { if (lastMove === action) { lastMove = null; render(); } }, 380); if (state.winner || state.draw) { finishRound(); return; } render(); save(); if (state.chainFrom !== null) { const continuations = core.legalActions(state); if (continuations.length === 1) { scheduleCapture(continuations[0], true); return; } } scheduleBotTurn(); }
    function startRound() { cancelBot(); adaptiveBot.cancelRound?.(); adaptiveResultRecorded = false; roundResultRecorded = false; savedInSetup = false; returningToSetup = false; leavingToMenu = false; newGameSetupActive = false; lastMove = null; mode = $("mode").value; roundAdaptive = mode === "bot" && $("botType").value === "adaptive"; if (mode === "bot") window.deutscheDamePlayerProfile.gamesAgainstBot += 1; state = core.initialState(); state.currentPlayer = whitePlayerForRound(); state.positionHistory = [core.positionKey(state)]; document.body.classList.add("game-active"); if (roundAdaptive) adaptiveBot.beginRound({ adaptSpeed: $("adaptSpeed").value }); if (isMobile()) { screens?.showGame?.(); fullscreen?.requestIfChosen?.(); } else { setup.hidden = false; game.hidden = false; } render(); save(); updateResumeAction(); scheduleBotTurn(); }
    function start() { const continueMatch = matchSelect.value === "match" && matchRunning && state && (state.winner || state.draw); if (!continueMatch) { if (!state && isResumable(DeutscheDameStorage.load())) DeutscheDameStorage.clear(); matchWins = { 1: 0, 2: 0 }; matchRound = 1; matchRunning = matchSelect.value === "match"; } startRound(); }
    function handleMainAction() {
        if (state && !state.winner && !state.draw) { abort(); return; }
        const saved = DeutscheDameStorage.load();
        if (!state && isFinishedSavedMatchRound(saved)) {
            restoreSavedGame(saved);
            start();
            return;
        }
        if (!state && !newGameSetupActive && isResumable(DeutscheDameStorage.load())) {
            const previousStartRect = $("start").getBoundingClientRect();
            newGameSetupActive = true;
            DeutscheDameStorage.clear();
            render();
            window.AndisSetupActions.animateStartButtonToCenter($("start"), previousStartRect);
            return;
        }
        start();
    }
    function abort() { cancelBot(); adaptiveBot.cancelRound?.(); adaptiveResultRecorded = false; savedInSetup = false; returningToSetup = false; leavingToMenu = false; matchWins = { 1: 0, 2: 0 }; matchRound = 1; matchRunning = false; roundResultRecorded = false; state = null; document.body.classList.remove("game-active"); if (isMobile()) screens?.showSetup?.(); else { setup.hidden = false; game.hidden = false; } DeutscheDameStorage.clear(); window.AndisSavedGameNotice?.hide?.(); render(); updateResumeAction(); }
    function showSetupAfterSavedGame() {
        const keepFinishedMatchRound = Boolean(state && (state.winner || state.draw)
            && matchRunning && matchSelect.value === "match");
        if (!keepFinishedMatchRound) state = null;
        savedInSetup = false;
        returningToSetup = false;
        leavingToMenu = false;
        document.body.classList.remove("game-active");
        if (isMobile()) screens?.showSetup?.(); else { setup.hidden = false; game.hidden = false; }
        render();
        updateResumeAction();
    }
    function returnToSetup() {
        if (returningToSetup) return;
        if (!hasSavableGame()) { cancelBot(); showSetupAfterSavedGame(); return; }
        if (writeSavedGame() === false) { window.AndisSavedGameNotice?.show?.(t("dd.saveFailed"), 3000); return; }
        cancelBot();
        savedInSetup = true;
        returningToSetup = true;
        window.AndisSavedGameNotice?.show?.(t("dd.saved"), 1000, showSetupAfterSavedGame);
    }
    function leaveToMenu() {
        if (leavingToMenu) return;
        if (hasSavableGame()) {
            if (writeSavedGame() === false) { window.AndisSavedGameNotice?.show?.(t("dd.saveFailed"), 3000); return; }
            leavingToMenu = true;
            cancelBot();
            fullscreen?.exit?.();
            window.AndisSavedGameNotice?.show?.(t("dd.saved"), 1000, () => { window.location.href = "../index.html?menu=1"; });
            return;
        }
        leavingToMenu = true;
        DeutscheDameStorage.clear();
        window.location.href = "../index.html?menu=1";
    }
    function restoreSavedGame(saved) {
        saved = normalizeSavedState(saved);
        if (!saved) return false;
        cancelBot();
        newGameSetupActive = false;
        savedInSetup = false;
        returningToSetup = false;
        leavingToMenu = false;
        const settings = saved.settings || { mode: saved.mode, botType: saved.botType };
        mode = settings.mode || "bot";
        $("mode").value = mode;
        $("modeButton").textContent = mode === "human" ? "2 Spieler" : "1 Spieler";
        $("botType").value = settings.botType || "manual";
        $("botLevel").value = String([1, 2, 3, 4].includes(Number(settings.botLevel)) ? Number(settings.botLevel) : 1);
        $("match").value = settings.match === "match" ? "match" : "single";
        matchWins = { 1: Number(saved.matchWins?.[1]) || 0, 2: Number(saved.matchWins?.[2]) || 0 };
        matchRound = Math.max(1, Number(saved.matchRound) || 1);
        matchRunning = Boolean(saved.matchRunning);
        roundResultRecorded = Boolean(saved.roundResultRecorded);
        $("adaptSpeed").value = ["slow", "normal", "fast"].includes(settings.adaptSpeed) ? settings.adaptSpeed : "normal";
        $("botButton").textContent = mode !== "bot" ? "2 Spieler lokal" : `Bot – ${settings.botType === "adaptive" ? "Adaptiv" : ({ 1: "Anfänger", 2: "Hobbyspieler", 3: "Vereinsspieler", 4: "Meister" }[$("botLevel").value] || "Anfänger")}`;
        $("adaptiveButton").disabled = settings.botType !== "adaptive" || mode !== "bot";
        $("adaptiveButton").textContent = settings.botType === "adaptive" ? ({ slow: "Langsam", normal: "Normal", fast: "Schnell" }[$("adaptSpeed").value] || "Normal") : "—";
        adaptiveResultRecorded = false;
        roundAdaptive = mode === "bot" && settings.botType === "adaptive";
        if (roundAdaptive && !saved.state.winner && !saved.state.draw) adaptiveBot.beginRound({ adaptSpeed: $("adaptSpeed").value, roundSnapshot: saved.adaptiveRoundSnapshot });
        state = core.evaluateOutcome(core.clone(saved.state));
        document.body.classList.add("game-active");
        if (isMobile()) { screens?.showGame?.(); fullscreen?.requestIfChosen?.(); } else { setup.hidden = false; game.hidden = false; }
        if ((state.winner || state.draw) && !saved.state.winner && !saved.state.draw) { finishRound(); updateResumeAction(); return true; }
        render();
        board.focus({ preventScroll: true });
        updateResumeAction();
        if (state.chainFrom !== null && !(mode === "bot" && state.currentPlayer === 2) && core.legalActions(state).length === 1) scheduleCapture(core.legalActions(state)[0], true);
        else scheduleBotTurn();
        return true;
    }
    function checkForSavedGame() {
        if (state) return;
        updateResumeAction();
        render();
    }
    $("start").addEventListener("click", () => { playUiSound(); handleMainAction(); });
    resumeSavedButton?.addEventListener("click", () => { playUiSound(); const saved = DeutscheDameStorage.load(); if (isResumable(saved)) restoreSavedGame(saved); });
    document.addEventListener("keydown", event => {
        if (["Tab", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter", " ", "Spacebar"].includes(event.key)) keyboardActive = true;
    }, true);
    document.addEventListener("pointerdown", () => {
        keyboardActive = false;
        board.classList.remove("keyboard-active");
        board.querySelectorAll(".keyboard-focus").forEach(candidate => candidate.classList.remove("keyboard-focus"));
    }, true);
    $("fullscreen").addEventListener("click", playUiSound);
    [$("abort"), mobileGameAction].filter(Boolean).forEach(button => button.addEventListener("click", () => { playUiSound(); if (state && !state.winner && !state.draw) abort(); else if (button === mobileGameAction) start(); }));
    [$("modeButton"), $("matchButton"), $("botButton"), $("helpIcon"), $("backIcon"), mobileSettingsBack].filter(Boolean).forEach(element => element.addEventListener("click", playUiSound));
    const fullscreen = screens?.bindFullscreen?.({ button: $("fullscreen"), isMobile: () => mobilePrototype });
    screens?.applyMode?.(mobilePrototype, false);
    if (mobilePrototype) screens?.showSetup?.();
    else { setup.hidden = false; game.hidden = false; }
    const boardStageController = window.AndisMobileLayout?.createBoardStageController?.({ board, stage: mobileBoardStage, body: document.body });
    function applyMobileBoardLayout() { boardStageController?.apply(mobilePrototype); }
    applyMobileBoardLayout();
    screens?.watchResponsiveMode?.(isMobileDetected => {
        mobilePrototype = isMobileDetected;
        if (mobilePrototype) {
            if (state) screens?.showGame?.();
            else screens?.showSetup?.();
            applyMobileBoardLayout();
        } else {
            applyMobileBoardLayout();
            setup.hidden = false;
            game.hidden = false;
        }
        updateResumeAction();
        render();
    });
    window.AndisBoardLayout?.bindBoardLayout?.({ element: board, update: render });
    const navigationState = { isGameActive: () => document.body.classList.contains("game-active") || Boolean(state), isMatchRunning: () => Boolean(state && !state.winner && !state.draw) };
    window.AndisNavigation?.bindBackButton?.({ button: backIcon, ...navigationState, onActiveBack: leaveToMenu, onAbortConfirmed: leaveToMenu, onMenuBack: () => { window.location.href = "../index.html?menu=1"; } });
    window.AndisNavigation?.bindBackButton?.({ button: mobileSettingsBack, ...navigationState, onActiveBack: returnToSetup, onAbortConfirmed: abort, onMenuBack: returnToSetup });
    window.AndisNavigation?.bindBrowserBack?.({ ...navigationState, onAbortConfirmed: leaveToMenu });
    function saveOnPageExit() { if (hasSavableGame()) writeSavedGame(); }
    window.addEventListener("beforeunload", saveOnPageExit);
    updateResumeAction();
    render();
    checkForSavedGame();
    window.addEventListener("pageshow", checkForSavedGame);
    window.addEventListener("storage", checkForSavedGame);
    function updateLanguage() {
        window.AndisI18n.apply();
        document.title = t("dd.title");
        $("helpIcon").href = window.AndisI18n.getLanguage() === "en" ? "Anleitung-en.html" : "Anleitung.html";
        render();
    }
    window.addEventListener("foundry:languagechange", updateLanguage);
    updateLanguage();
})();
