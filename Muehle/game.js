(function () {
    "use strict";
    const t = (key, values) => window.AndisI18n.t(key, values);
    const core = window.MuehleAICore;
    const boardEl = document.getElementById("board");
    const statusEl = document.getElementById("status");
    const hintEl = document.getElementById("actionHint");
    const adaptivePanel = document.getElementById("adaptivePanel");
    const adaptiveStrengthTrack = document.getElementById("adaptiveStrengthTrack");
    const adaptiveStrengthFill = document.getElementById("adaptiveStrengthFill");
    const adaptiveStrengthValue = document.getElementById("adaptiveStrengthValue");
    const matchScoreEl = document.getElementById("matchScore");
    const startButton = document.getElementById("startButton");
    const modeSelect = document.getElementById("modeSelect");
    const botTypeSelect = document.getElementById("botTypeSelect");
    const botLevelSelect = document.getElementById("botLevelSelect");
    const speedSelect = document.getElementById("speedSelect");
    const modeButton = document.getElementById("modeButton");
    const matchButton = document.getElementById("matchButton");
    const botLevelButton = document.getElementById("botLevelButton");
    const adaptiveButton = document.getElementById("adaptiveButton");
    const matchSelect = document.getElementById("matchSelect");
    const gameScreen = document.getElementById("gameScreen");
    const setupScreen = document.getElementById("setupScreen");
    const mobileGameAction = document.getElementById("mobileGameAction");
    const mobileSettingsBack = document.getElementById("mobileSettingsBack");
    const backIcon = document.getElementById("backIcon");
    const resumeSavedButton = document.getElementById("resumeSavedButton");
    const boardWrapper = document.getElementById("boardWrapper");
    const mobileBoardStage = document.getElementById("mobileBoardStage");
    const pointPositions = [[10,10],[50,10],[90,10],[22,22],[50,22],[78,22],[34,34],[50,34],[66,34],[10,50],[22,50],[34,50],[66,50],[78,50],[90,50],[34,66],[50,66],[66,66],[22,78],[50,78],[78,78],[10,90],[50,90],[90,90]];
    let state = null, gameStarted = false, botTimer = null, gameToken = 0, keyboardPoint = 0, keyboardMode = false;
    let matchWins = { 1: 0, 2: 0 }, matchRound = 1, matchRunning = false, roundResultRecorded = false;
    let pendingSavedState = null, savedInSetup = false, leavingToMenu = false, returningToSetup = false, newGameSetupActive = false;
    let adaptiveStrengthIntroPending = false;
    let mobilePrototype = window.AndisMobileLayout?.detectMobileSession?.() ?? false;
    const isComputer = () => modeSelect.value === "computer";
    const botPlayer = () => 2;
    const humanPlayer = () => 1;

    function hasSavableGame() {
        return Boolean(state && (gameStarted || (matchRunning && state.roundStatus)));
    }

    function createSavedState() {
        return {
            schemaVersion: 1,
            gameId: "muehle",
            savedAt: new Date().toISOString(),
            state: core.cloneState(state),
            gameStarted,
            matchWins: { ...matchWins },
            matchRound,
            matchRunning,
            roundResultRecorded,
            keyboardPoint,
            keyboardMode,
            settings: {
                mode: modeSelect.value,
                botType: botTypeSelect.value,
                botLevel: botLevelSelect.value,
                speed: speedSelect.value,
                match: matchSelect.value
            }
        };
    }

    function isValidSavedState(saved) {
        return Boolean(saved
            && saved.gameId === "muehle"
            && saved.state
            && Array.isArray(saved.state.board)
            && saved.state.board.length === 24
            && saved.state.board.every(value => value === 0 || value === 1 || value === 2)
            && (saved.state.currentPlayer === 1 || saved.state.currentPlayer === 2)
            && ["placing", "select-source", "select-target", "flying", "remove-opponent", "round-ended", "match-ended", "draw"].includes(saved.state.phase)
            && saved.state.placed && saved.state.toPlace
            && [1, 2].every(player => Number.isInteger(saved.state.placed[player]) && saved.state.placed[player] >= 0
                && saved.state.placed[player] <= 9 && saved.state.placed[player] === saved.state.board.filter(value => value === player).length
                && Number.isInteger(saved.state.toPlace[player]) && saved.state.toPlace[player] >= 0
                && saved.state.toPlace[player] + saved.state.placed[player] <= 9)
            && (saved.state.phase !== "select-target" || (Number.isInteger(saved.state.selectedSource)
                && saved.state.board[saved.state.selectedSource] === saved.state.currentPlayer))
            && saved.settings
            && (saved.settings.mode === "computer" || saved.settings.mode === "human")
            && (saved.settings.botType === "manual" || saved.settings.botType === "adaptive")
            && ["single", "match"].includes(saved.settings.match)
            && Number.isInteger(Number(saved.settings.botLevel))
            && Number(saved.settings.botLevel) >= 1
            && Number(saved.settings.botLevel) <= 4
            && ["slow", "normal", "fast"].includes(saved.settings.speed));
    }

    function isResumableSavedState(saved) {
        return isValidSavedState(saved)
            && (saved.gameStarted || (saved.matchRunning && saved.state.roundStatus));
    }

    function isFinishedSavedMatchRound(saved) {
        return isResumableSavedState(saved)
            && saved.settings.match === "match"
            && saved.matchRunning
            && Boolean(saved.state.winner || saved.state.draw);
    }

    function savedGameBlocksSettings() {
        return !gameStarted && !newGameSetupActive
            && Boolean(pendingSavedState || isResumableSavedState(MuehleStorage.load()));
    }

    function applySavedSettings(saved) {
        if (!isValidSavedState(saved)) return;
        modeSelect.value = saved.settings.mode;
        botTypeSelect.value = saved.settings.botType;
        botLevelSelect.value = saved.settings.botLevel;
        speedSelect.value = saved.settings.speed;
        matchSelect.value = saved.settings.match;
        matchWins = { 1: Number(saved.matchWins?.[1]) || 0, 2: Number(saved.matchWins?.[2]) || 0 };
        matchRound = Math.max(1, Number(saved.matchRound) || 1);
        matchRunning = Boolean(saved.matchRunning);
        roundResultRecorded = Boolean(saved.roundResultRecorded);
    }

    function writeSavedGame() {
        if (hasSavableGame()) return MuehleStorage.save(createSavedState());
        else MuehleStorage.clear();
    }

    function saveCurrentGame() {
        if (savedInSetup || leavingToMenu) return;
        writeSavedGame();
    }

    function updateResumeAction() {
        const saved = pendingSavedState || MuehleStorage.load();
        const finishedRound = Boolean((state?.roundStatus && matchRunning)
            || isFinishedSavedMatchRound(saved));
        const showResume = !gameStarted && !newGameSetupActive
            && isResumableSavedState(saved) && !finishedRound;
        resumeSavedButton.hidden = !showResume;
        resumeSavedButton.setAttribute("aria-hidden", String(!showResume));
        startButton.parentElement.classList.toggle("has-resume", showResume);
        startButton.dataset.matchAbort = String(gameStarted);
        startButton.textContent = gameStarted
            ? t("mill.cancel")
            : finishedRound
                ? t("mill.next")
                : state?.roundStatus ? t("mill.new")
                : showResume ? t("mill.new") : t("mill.start");
        return showResume;
    }



    function playMoveSound() { window.AndisSound?.playSmallChipDrop?.(0.18); }
    function cancelBot() { if (botTimer !== null) { clearTimeout(botTimer); botTimer = null; } gameToken += 1; }
    function phaseLabel(value = state) { return t(({ placing: "mill.placing", "select-source": "mill.source", "select-target": "mill.target", flying: "mill.flying", "remove-opponent": "mill.remove", "round-ended": "mill.ended", draw: "mill.draw" })[value?.phase] || "mill.placing"); }
    function whitePlayerForRound(round = matchRound, match = matchSelect.value) {
        return match === "match" && round % 2 === 0 ? 2 : 1;
    }
    function colorForPlayer(player, round = matchRound, match = matchSelect.value) {
        return player === whitePlayerForRound(round, match) ? "white" : "black";
    }
    function colorLabel(player, round = matchRound, match = matchSelect.value) {
        return t(colorForPlayer(player, round, match) === "white" ? "mill.white" : "mill.black");
    }
    function participantName(player, computer = isComputer()) {
        return player === 1 ? t("mill.player1") : computer ? "Bot" : t("mill.player2");
    }
    function playerName(player, round = matchRound, match = matchSelect.value) {
        return `${participantName(player)} (${colorLabel(player, round, match)})`;
    }
    function displayRoundForState(value = state, round = matchRound, running = matchRunning) {
        const roundHasEnded = Boolean(value && (value.winner || value.draw));
        return roundHasEnded && running ? Math.max(1, round - 1) : round;
    }
    function updateSettings() { const computer = isComputer(); const adaptive = botTypeSelect.value === "adaptive"; const locked = gameStarted || savedGameBlocksSettings(); modeButton.textContent = t(computer ? "mill.one" : "mill.two"); matchButton.textContent = t(matchSelect.value === "match" ? "mill.alternating" : "mill.single"); botLevelButton.textContent = !computer ? t("mill.local") : `Bot - ${t(adaptive ? "mill.adaptive" : ({ 1: "mill.beginner", 2: "mill.hobby", 3: "mill.club", 4: "mill.master" }[botLevelSelect.value] || "mill.beginner"))}`; modeButton.disabled = locked; matchButton.disabled = locked; botLevelButton.disabled = locked || !computer; adaptiveButton.disabled = locked || !computer || !adaptive; [modeButton, matchButton, botLevelButton, adaptiveButton].forEach(button => button.classList.toggle("button-disabled", button.disabled)); adaptiveButton.textContent = adaptive ? t(({ slow: "mill.slow", normal: "mill.normal", fast: "mill.fast" }[speedSelect.value] || "mill.normal")) : "-"; updateAdaptiveBadge(); updateMatchScore(); }
    function updateLabels(round = displayRoundForState(), match = matchSelect.value) {
        const playerOne = document.getElementById("scorePlayer1");
        const playerTwo = document.getElementById("scorePlayer2");
        const scoreboard = document.querySelector(".game-side-panel .scoreboard");
        const oneColor = colorForPlayer(1, round, match);
        const twoColor = colorForPlayer(2, round, match);
        const oneName = participantName(1);
        const twoName = participantName(2);
        playerOne.classList.toggle("score-white", oneColor === "white");
        playerOne.classList.toggle("score-black", oneColor === "black");
        playerTwo.classList.toggle("score-white", twoColor === "white");
        playerTwo.classList.toggle("score-black", twoColor === "black");
        playerOne.setAttribute("aria-label", `${oneName}, ${colorLabel(1, round, match)}`);
        playerTwo.setAttribute("aria-label", `${twoName}, ${colorLabel(2, round, match)}`);
        playerOne.title = t("mill.plays", { name: oneName, color: colorLabel(1, round, match) });
        playerTwo.title = t("mill.plays", { name: twoName, color: colorLabel(2, round, match) });
        document.getElementById("playerOneName").textContent = oneName;
        document.getElementById("playerTwoName").textContent = twoName;
        const matchLine = document.getElementById("matchLine");
        matchLine.textContent = match === "match" ? t("mill.round", { round }) : t("mill.single");
        matchLine.title = match === "match" ? `${oneName} (${colorLabel(1, round, match)}) · ${twoName} (${colorLabel(2, round, match)})` : t("mill.single");
        scoreboard?.classList.toggle("has-match", match === "match");
    }
    function updateMobileGameAction() {
        if (!mobileGameAction) return;
        if (gameStarted) {
            mobileGameAction.textContent = t("mill.cancel");
            mobileGameAction.dataset.matchAbort = "true";
            return;
        }
        const nextRoundPending = matchSelect.value === "match"
            && matchRunning
            && (state?.winner || state?.draw);
        const saved = pendingSavedState || MuehleStorage.load();
        mobileGameAction.textContent = t(nextRoundPending || isFinishedSavedMatchRound(saved) ? "mill.next" : "mill.new");
        mobileGameAction.dataset.matchAbort = "false";
    }
    function updateMatchScore() {
        const active = matchSelect.value === "match";
        matchScoreEl.textContent = `${matchWins[1]}:${matchWins[2]}`;
        matchScoreEl.hidden = !active;
        document.querySelector(".game-side-panel .scoreboard")?.classList.toggle("has-match", active);
    }
    function statusText(value = state, round = displayRoundForState(value), match = matchSelect.value) {
        if (!value) return t("mill.startStatus");
        if (value.winner) {
            const winner = playerName(value.winner, round, match);
            return value.roundStatus && match === "match"
                ? t("mill.winRound", { player: winner, one: matchWins[1], two: matchWins[2] })
                : t("mill.win", { player: winner });
        }
        if (value.draw) {
            return value.roundStatus && match === "match"
                ? t("mill.drawScore", { one: matchWins[1], two: matchWins[2] })
                : t("mill.drawReason", { reason: t(value.drawReason === "repetition" ? "mill.repetition" : value.drawReason === "no-progress" ? "mill.noProgress" : "mill.noDecision") });
        }
        return t("mill.turn", { player: playerName(value.currentPlayer, round, match) });
    }
    function hintText(value = state, round = displayRoundForState(value), match = matchSelect.value) { if (!value) return t("mill.chooseFree"); if (value.winner) return t("mill.winner", { player: playerName(value.winner, round, match) }); if (value.draw) return t("mill.drawHint"); const key = value.phase === "placing" ? "mill.chooseFree" : value.phase === "select-source" || value.phase === "flying" ? "mill.chooseOwn" : value.phase === "select-target" ? "mill.chooseTarget" : value.phase === "remove-opponent" ? "mill.removeOpponent" : null; return key ? t("mill.phaseHint", { phase: phaseLabel(value), hint: t(key) }) : phaseLabel(value); }
    function updateAdaptiveBadge() {
        const active = isComputer() && botTypeSelect.value === "adaptive";
        const skill = Number(window.MuehleAdaptiveBot?.getAdaptiveSkill?.() ?? 35);
        const wasActive = adaptivePanel.classList.contains("active");
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const gameScreenVisible = !gameScreen.hidden;
        if (active && mobilePrototype && !gameScreenVisible) adaptiveStrengthIntroPending = true;
        if (!active) adaptiveStrengthIntroPending = false;

        adaptivePanel.classList.toggle("active", active);
        adaptivePanel.setAttribute("aria-hidden", String(!active));
        const shouldAnimate = active && !reducedMotion && ((!wasActive && (!mobilePrototype || gameScreenVisible))
            || (adaptiveStrengthIntroPending && gameScreenVisible));
        if (adaptiveStrengthIntroPending && gameScreenVisible) adaptiveStrengthIntroPending = false;

        adaptiveStrengthTrack.setAttribute("aria-valuenow", String(skill));
        adaptiveStrengthTrack.setAttribute("aria-label", t("mill.strengthValue", { skill }));
        window.FoundryAdaptiveStrength.set(adaptiveStrengthFill, skill, shouldAnimate);
        adaptiveStrengthValue.textContent = `${skill}%`;
    }
    window.updateMuehleAdaptiveBadge = updateAdaptiveBadge;
    function updateMuehleGeometry() {
        const boardWrapper = document.getElementById("boardWrapper");
        const landscapeMobile = document.body.classList.contains("mobile-prototype")
            && window.matchMedia("(orientation: landscape) and (max-height: 700px)").matches;
        if (landscapeMobile && boardWrapper) {
            const panelWidth = document.querySelector(".game-side-panel")?.getBoundingClientRect().width || 280;
            const availableBoardSize = window.AndisBoardLayout?.viewportBoard?.({
                min: 240,
                max: 600,
                aspect: 1,
                widthOffset: panelWidth + 40,
                heightOffset: 58
            });
            const boardSize = availableBoardSize
                ? Math.min(availableBoardSize, Math.floor(window.innerHeight * 0.78))
                : null;
            if (boardSize) boardWrapper.style.width = `${Math.floor(boardSize)}px`;
        } else if (boardWrapper) {
            boardWrapper.style.removeProperty("width");
        }
        const boardWidth = window.AndisBoardLayout?.elementWidth?.(boardEl, 0) || boardEl.getBoundingClientRect().width || 0;
        // Wie bei Othello und 4 Gewinnt wird aus einer tatsächlichen
        // Feldgröße skaliert: Der kleinste Punktabstand des Mühlebretts
        // beträgt 12 % der Brettbreite.
        const pointCell = Math.max(24, Math.round(boardWidth * 0.12));
        boardEl.style.setProperty("--muehle-cell-size", `${pointCell}px`);
        boardEl.style.setProperty("--muehle-half-cell", `${pointCell / 2}px`);
        boardEl.style.setProperty("--muehle-marker-size", `${Math.round(pointCell * 0.34)}px`);
        boardEl.style.setProperty("--muehle-stone-visual-size", `${Math.round(pointCell * 0.76)}px`);
        render();
    }
    function stabilizeMuehleGeometry() {
        requestAnimationFrame(() => requestAnimationFrame(updateMuehleGeometry));
    }
    function keyboardNeighbor(point, key) {
        const [x, y] = pointPositions[point];
        const horizontal = key === "ArrowLeft" || key === "ArrowRight";
        const direction = key === "ArrowLeft" || key === "ArrowUp" ? -1 : 1;
        const candidates = pointPositions.map((position, index) => ({ position, index }))
            .filter(({ position, index }) => index !== point && (horizontal ? position[1] === y : position[0] === x) && (horizontal ? (position[0] - x) * direction > 0 : (position[1] - y) * direction > 0))
            .sort((a, b) => (horizontal ? Math.abs(a.position[0] - x) - Math.abs(b.position[0] - x) : Math.abs(a.position[1] - y) - Math.abs(b.position[1] - y)));
        return candidates[0]?.index ?? point;
    }
    function focusKeyboardPoint() { boardEl.querySelector(`[data-point="${keyboardPoint}"]`)?.focus({ preventScroll: true }); }
    function handleKeyboardPointKeydown(event, point) {
        if (!gameStarted || !state || !humanTurn()) return;
        const activation = event.key === "Enter" || event.key === " " || event.key === "Spacebar";
        const direction = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key);
        if (!activation && !direction) return;
        event.preventDefault();
        event.stopPropagation();
        keyboardMode = true;
        keyboardPoint = activation ? point : keyboardNeighbor(point, event.key);
        if (activation) handlePoint(point);
        else render();
    }
    function render() {
        const restoreBoardFocus = boardEl.contains(document.activeElement);
        const keyboardEnabled = gameStarted && state && humanTurn();
        const savedCandidate = pendingSavedState || (!gameStarted ? MuehleStorage.load() : null);
        const savedPreview = !gameStarted && !state && !newGameSetupActive && isResumableSavedState(savedCandidate)
            ? savedCandidate
            : null;
        const displayState = savedPreview?.state || state || core.createInitialState(1);
        const displayMatch = savedPreview?.settings?.match || matchSelect.value;
        const displayRound = savedPreview
            ? displayRoundForState(savedPreview.state, Math.max(1, Number(savedPreview.matchRound) || 1), Boolean(savedPreview.matchRunning))
            : displayRoundForState();
        const boardLocked = !gameStarted || !state || state.winner || state.draw;
        boardEl.classList.toggle("board-disabled", boardLocked);
        const showBoardPreview = !gameStarted && (!state || Boolean(savedPreview));
        boardWrapper.classList.toggle("is-preview", showBoardPreview);
        boardWrapper.classList.toggle("is-locked", showBoardPreview);
        boardWrapper.classList.toggle("has-saved-preview", Boolean(savedPreview));
        boardWrapper.dataset.previewLabel = savedPreview
            ? t("mill.previewSaved")
            : showBoardPreview ? t("mill.previewNew") : "";
        boardWrapper.setAttribute("aria-label", savedPreview
            ? t("mill.boardSaved")
            : showBoardPreview ? t("mill.boardPreview") : t("mill.boardActive"));
        boardEl.tabIndex = keyboardEnabled ? 0 : -1;
        if (!keyboardEnabled) {
            boardEl.classList.remove("keyboard-active");
        }
        boardEl.innerHTML = "";
        core.MILLS.forEach(line => { for (let segment = 0; segment < 2; segment += 1) { const a = pointPositions[line[segment]]; const b = pointPositions[line[segment + 1]]; const length = Math.hypot(b[0] - a[0], b[1] - a[1]); const angle = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; const el = document.createElement("span"); el.className = "mill-line"; el.style.left = `${a[0]}%`; el.style.top = `${a[1]}%`; el.style.width = `${length}%`; el.style.transform = `rotate(${angle}deg)`; boardEl.appendChild(el); } });
        const legal = gameStarted && !state.winner && !state.draw ? core.getLegalActions(state) : [];
        const validPoints = new Set(legal.map(action => action.point ?? action.to));
        const pointLayer = document.createElement("div");
        pointLayer.className = "muehle-point-layer";
        boardEl.appendChild(pointLayer);
        const gridValues = [10, 22, 34, 50, 66, 78, 90];
        for (let point = 0; point < 24; point += 1) {
            const button = document.createElement("button");
            const stone = document.createElement("span");
            button.type = "button";
            button.className = "point-button";
            button.tabIndex = keyboardEnabled ? 0 : -1;
            button.setAttribute("aria-disabled", String(!keyboardEnabled));
            stone.className = "muehle-point";
            button.appendChild(stone);
            button.dataset.point = String(point);
            button.style.gridColumn = String(gridValues.indexOf(pointPositions[point][0]) + 1);
            button.style.gridRow = String(gridValues.indexOf(pointPositions[point][1]) + 1);
            const occupant = displayState.board[point];
            if (occupant) { button.classList.add(colorForPlayer(occupant, displayRound, displayMatch) === "white" ? "player-one" : "player-two"); stone.className = "muehle-stone"; }
            if (validPoints.has(point)) {
                if (state.phase === "remove-opponent") button.classList.add("removal-target");
                else if (state.phase === "select-target") button.classList.add("valid-target");
                else if (state.phase === "select-source" || state.phase === "flying") button.classList.add("available-source");
            }
            if (state?.selectedSource === point) button.classList.add("selected-source");
            if (keyboardMode && keyboardPoint === point) button.classList.add("keyboard-focus");
            button.setAttribute("aria-label", `${t("mill.point", { number: point + 1 })}, ${occupant ? playerName(occupant, displayRound, displayMatch) : t("mill.free")}`);
            button.addEventListener("pointerdown", () => { keyboardMode = false; boardEl.classList.remove("keyboard-active"); });
            button.addEventListener("focus", () => { pointLayer.querySelectorAll(".keyboard-focus").forEach(element => element.classList.remove("keyboard-focus")); if (keyboardMode) { keyboardPoint = point; boardEl.classList.add("keyboard-active"); button.classList.add("keyboard-focus"); } });
            button.addEventListener("keydown", event => handleKeyboardPointKeydown(event, point));
            button.addEventListener("click", () => { keyboardPoint = point; handlePoint(point); });
            pointLayer.appendChild(button);
        }
        if (restoreBoardFocus && gameStarted && !boardLocked) {
            if (keyboardEnabled) focusKeyboardPoint();
            else boardEl.focus({ preventScroll: true });
        }
        document.getElementById("playerOneCount").textContent = String(displayState.placed?.[1] ?? 0);
        document.getElementById("playerTwoCount").textContent = String(displayState.placed?.[2] ?? 0);
        document.getElementById("playerOneCount").parentElement.classList.toggle("winner", state?.winner === 1);
        document.getElementById("playerTwoCount").parentElement.classList.toggle("winner", state?.winner === 2);
        updateLabels(displayRound, displayMatch);
        if (savedPreview) {
            const endedSavedRound = displayMatch === "match" && (displayState.winner || displayState.draw) && displayState.roundStatus;
            statusEl.textContent = endedSavedRound ? statusText(displayState, displayRound, displayMatch) : t("mill.previewStatus");
            hintEl.textContent = t("mill.stonesHint", { count: displayState.board.filter(Boolean).length, status: statusText(displayState, displayRound, displayMatch) });
        } else if (!gameStarted && !state) {
            statusEl.textContent = t("mill.initialPreview");
            hintEl.textContent = t("mill.previewHint");
        } else {
            statusEl.textContent = statusText(state, displayRound, displayMatch);
            hintEl.textContent = hintText(state, displayRound, displayMatch);
        }        updateAdaptiveBadge();
        updateMatchScore();
        matchScoreEl.hidden = displayMatch !== "match";
        document.querySelector(".game-side-panel .scoreboard")?.classList.toggle("has-match", displayMatch === "match");
        updateMobileGameAction();
        updateResumeAction();
    }
    function humanTurn() { return !isComputer() || state.currentPlayer === humanPlayer(); }
    function handlePoint(point) { if (!gameStarted || !state || !humanTurn()) return; let action = null; if (state.phase === "placing") action = { type: "place", point }; else if (state.phase === "select-source" || state.phase === "flying") action = { type: "select", point }; else if (state.phase === "select-target") action = { type: "move", from: state.selectedSource, to: point }; else if (state.phase === "remove-opponent") action = { type: "remove", point }; if (action) perform(action); }
    function perform(action) { const before = state; const next = core.applyAction(state, action); if (!next) { statusEl.textContent = t("mill.invalid"); return; } state = next; if (isComputer() && before.currentPlayer === humanPlayer()) core.trackPlayerAction(window.muehlePlayerProfile, before, action, state, { deferSave: state.phase === core.PHASES.REMOVE }); playMoveSound(); render(); if (state.winner || state.draw) finishRound(); else if (state.currentPlayer === botPlayer() && isComputer()) scheduleBot(); saveCurrentGame(); }
    function chooseBotAction() { const level = botTypeSelect.value === "adaptive" ? null : Number(botLevelSelect.value); const action = botTypeSelect.value === "adaptive" ? window.MuehleAdaptiveBot.chooseAction(state, botPlayer(), window.muehlePlayerProfile) : window.MuehleManualBot.chooseAction(state, botPlayer(), level); return action || core.getLegalActions(state)[0]; }
    function botAction(action = null) { if (!gameStarted || !state || state.winner || state.draw || !isComputer() || state.currentPlayer !== botPlayer()) return; perform(action || chooseBotAction()); }
    function scheduleBot() { cancelBot(); const token = gameToken; const scheduledState = state; const delay = botTypeSelect.value === "adaptive" ? window.MuehleAdaptiveBot.getThinkTime() : window.MuehleManualBot.getThinkTime(Number(botLevelSelect.value)); const budget = window.createBotThinkBudget(window.getBotMoveDelay(delay, state.moveNumber === 0)); const action = chooseBotAction(); botTimer = setTimeout(() => { botTimer = null; if (token !== gameToken || state !== scheduledState) return; botAction(action); }, budget.remaining()); }
    function startRound() { const startPlayer = whitePlayerForRound(); savedInSetup = false; returningToSetup = false; newGameSetupActive = false; pendingSavedState = null; cancelBot(); state = core.createInitialState(startPlayer); gameStarted = true; matchRunning = matchSelect.value === "match" || matchRunning; roundResultRecorded = false; updateSettings(); document.body.classList.add("game-active"); if (mobilePrototype) { screens?.showGame?.(); fullscreen?.requestIfChosen?.(); } else { setupScreen.hidden = false; gameScreen.hidden = false; } render(); stabilizeMuehleGeometry(); startButton.textContent = t("mill.cancel"); window.MuehleAdaptiveBot?.beginRound?.({ enabled: isComputer() && botTypeSelect.value === "adaptive", adaptSpeed: speedSelect.value }); if (state.currentPlayer === botPlayer() && isComputer()) scheduleBot(); saveCurrentGame(); }
    function finishRound() { cancelBot(); gameStarted = false; state.roundStatus = state.draw ? "draw" : "ended"; if (isComputer() && botTypeSelect.value === "adaptive") window.MuehleAdaptiveBot.recordRoundResult(state.winner === 1 ? "playerWin" : state.winner === 2 ? "botWin" : "draw"); if (matchSelect.value === "match") { if (!roundResultRecorded && state.winner) matchWins[state.winner] += 1; roundResultRecorded = true; matchRound += 1; startButton.textContent = t("mill.next"); } else { matchRunning = false; startButton.textContent = t("mill.new"); } updateSettings(); render(); saveCurrentGame(); }
    function abortGame() {
        cancelBot();
        savedInSetup = false;
        returningToSetup = false;
        newGameSetupActive = false;
        pendingSavedState = null;
        gameStarted = false;
        matchRunning = false;
        roundResultRecorded = false;
        state = null;
        MuehleStorage.clear();
        document.body.classList.remove("game-active");
        if (mobilePrototype) screens?.showSetup?.();
        else { setupScreen.hidden = false; gameScreen.hidden = false; }
        startButton.textContent = t("mill.start");
        updateSettings();
        render();
    }

    function prepareNewGame() {
        const previousStartRect = startButton.getBoundingClientRect();
        pendingSavedState = null;
        newGameSetupActive = true;
        state = null;
        gameStarted = false;
        matchWins = { 1: 0, 2: 0 };
        matchRound = 1;
        matchRunning = false;
        roundResultRecorded = false;
        MuehleStorage.clear();
        updateSettings();
        render();
        window.AndisSetupActions.animateStartButtonToCenter(startButton, previousStartRect);
    }

    function startButtonClick() {
        if (gameStarted) { abortGame(); return; }
        const saved = pendingSavedState || MuehleStorage.load();
        if (!state && isFinishedSavedMatchRound(saved)) {
            restoreSavedGame(saved);
            startButtonClick();
            return;
        }
        const continueMatch = matchSelect.value === "match" && matchRunning && (state?.winner || state?.draw);
        if (!continueMatch && !newGameSetupActive && isResumableSavedState(saved)) {
            prepareNewGame();
            return;
        }
        if (!continueMatch) {
            matchWins = { 1: 0, 2: 0 };
            matchRound = 1;
            matchRunning = matchSelect.value === "match";
        }
        startRound();
    }

    function showSetupAfterSavedGame() {
        cancelBot();
        window.MuehleAdaptiveBot?.cancelRound?.();
        document.body.classList.remove("game-active");
        gameStarted = false;
        const finishedMatchRound = Boolean(matchRunning && state?.roundStatus && matchSelect.value === "match");
        if (!finishedMatchRound) matchRunning = false;
        newGameSetupActive = false;
        pendingSavedState = isResumableSavedState(MuehleStorage.load()) ? MuehleStorage.load() : null;
        if (mobilePrototype) screens?.showSetup?.();
        else { setupScreen.hidden = false; gameScreen.hidden = false; }
        startButton.textContent = t("mill.start");
        updateSettings();
        render();
        updateResumeAction();
    }

    function saveAndReturnToSetup() {
        if (returningToSetup) return;
        if (!hasSavableGame()) { showSetupAfterSavedGame(); return; }
        if (writeSavedGame() !== true) { window.AndisSavedGameNotice?.show?.(t("mill.saveFailed"), 3000); return; }
        cancelBot();
        savedInSetup = true;
        returningToSetup = true;
        window.AndisSavedGameNotice?.show?.(t("mill.saved"), 1000, () => {
            returningToSetup = false;
            showSetupAfterSavedGame();
        });
    }

    function leaveToMenu() {
        if (leavingToMenu) return;
        if (savedInSetup) { leavingToMenu = true; window.location.href = "../index.html?menu=1"; return; }
        if (hasSavableGame()) {
            if (writeSavedGame() !== true) { window.AndisSavedGameNotice?.show?.(t("mill.saveFailed"), 3000); return; }
            leavingToMenu = true;
            cancelBot();
            window.AndisSavedGameNotice?.show?.(t("mill.saved"), 1000, () => { window.location.href = "../index.html?menu=1"; });
            return;
        }
        leavingToMenu = true;
        MuehleStorage.clear();
        window.location.href = "../index.html?menu=1";
    }

    function restoreSavedGame(saved) {
        if (!isValidSavedState(saved)) return false;
        cancelBot();
        window.MuehleAdaptiveBot?.cancelRound?.();
        pendingSavedState = null;
        newGameSetupActive = false;
        savedInSetup = false;
        returningToSetup = false;
        leavingToMenu = false;
        modeSelect.value = saved.settings.mode;
        botTypeSelect.value = saved.settings.botType;
        botLevelSelect.value = saved.settings.botLevel;
        speedSelect.value = saved.settings.speed;
        matchSelect.value = saved.settings.match;
        state = core.cloneState(saved.state);
        gameStarted = Boolean(saved.gameStarted);
        matchWins = { 1: Number(saved.matchWins?.[1]) || 0, 2: Number(saved.matchWins?.[2]) || 0 };
        matchRound = Math.max(1, Number(saved.matchRound) || 1);
        matchRunning = Boolean(saved.matchRunning);
        roundResultRecorded = Boolean(saved.roundResultRecorded);
        keyboardPoint = Math.max(0, Math.min(23, Number(saved.keyboardPoint) || 0));
        keyboardMode = Boolean(saved.keyboardMode);
        updateSettings();
        document.body.classList.add("game-active");
        if (mobilePrototype) screens?.showGame?.();
        else { setupScreen.hidden = false; gameScreen.hidden = false; }
        startButton.textContent = t(gameStarted ? "mill.cancel" : (matchRunning ? "mill.next" : "mill.new"));
        render();
        stabilizeMuehleGeometry();
        updateResumeAction();
        if (gameStarted && state.currentPlayer === botPlayer() && isComputer()) scheduleBot();
        return true;
    }

    boardEl.addEventListener("keydown", event => { if (event.target !== boardEl || !gameStarted || !state || !humanTurn()) return; if (!["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Enter"," ","Spacebar"].includes(event.key)) return; event.preventDefault(); keyboardMode = true; boardEl.classList.add("keyboard-active"); if (event.key === "Enter" || event.key === " " || event.key === "Spacebar") { handlePoint(keyboardPoint); return; } keyboardPoint = keyboardNeighbor(keyboardPoint, event.key); render(); });
    boardEl.addEventListener("pointerdown", () => { keyboardMode = false; boardEl.classList.remove("keyboard-active"); }); startButton.addEventListener("click", startButtonClick); mobileGameAction.addEventListener("click", () => { window.AndisSound?.playUiClick?.(0.22); if (gameStarted) abortGame(); else startButtonClick(); }); modeButton.addEventListener("click", () => { modeSelect.value = isComputer() ? "human" : "computer"; updateSettings(); render(); }); matchButton.addEventListener("click", () => { matchSelect.value = matchSelect.value === "single" ? "match" : "single"; updateSettings(); render(); }); botLevelButton.addEventListener("click", () => { const current = botTypeSelect.value === "adaptive" ? 5 : Number(botLevelSelect.value); const next = current >= 5 ? 1 : current + 1; if (next === 5) botTypeSelect.value = "adaptive"; else { botTypeSelect.value = "manual"; botLevelSelect.value = String(next); } updateSettings(); }); adaptiveButton.addEventListener("click", () => { if (botTypeSelect.value !== "adaptive") return; const values = ["slow", "normal", "fast"]; speedSelect.value = values[(values.indexOf(speedSelect.value) + 1) % values.length]; window.MuehleAdaptiveBot?.setAdaptSpeed?.(speedSelect.value); updateSettings(); }); [modeButton, matchButton, botLevelButton, adaptiveButton, startButton].filter(Boolean).forEach((element) => element.addEventListener("click", () => window.AndisSound?.playUiClick?.(0.22))); updateSettings(); updateLabels();
    const screens = window.AndisMobileLayout?.createScreenController?.({ setupScreen, gameScreen, body: document.body });
    mobilePrototype = window.AndisMobileLayout?.detectMobileSession?.() ?? false;
    screens?.applyMode?.(mobilePrototype, false);
    const fullscreen = screens?.bindFullscreen?.({ button: document.getElementById("fullscreenToggle"), isMobile: () => mobilePrototype });

    const boardStageController = window.AndisMobileLayout?.createBoardStageController?.({ board: boardWrapper, stage: mobileBoardStage, body: document.body });
    function applyMobileBoardLayout() {
        boardStageController?.apply(mobilePrototype);
        if (!mobilePrototype) {
            setupScreen.hidden = false;
            gameScreen.hidden = false;
        }
    }

    applyMobileBoardLayout();
    if (mobilePrototype) screens?.showSetup?.();
    screens?.watchResponsiveMode?.((isMobile) => {
        mobilePrototype = isMobile;
        applyMobileBoardLayout();
        if (mobilePrototype) {
            if (gameStarted) screens?.showGame?.();
            else screens?.showSetup?.();
        }
        updateSettings();
        render();
        stabilizeMuehleGeometry();
    });
    window.AndisBoardLayout?.bindBoardLayout?.({ element: boardEl, update: stabilizeMuehleGeometry });
    stabilizeMuehleGeometry();
    const navigationState = {
        isGameActive: () => document.body.classList.contains("game-active") || gameStarted,
        isMatchRunning: () => gameStarted
    };
    window.AndisNavigation?.bindBackButton?.({
        button: backIcon,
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
        onAbortConfirmed: abortGame,
        onMenuBack: saveAndReturnToSetup
    });
    window.AndisNavigation?.bindBrowserBack?.({
        ...navigationState,
        onAbortConfirmed: leaveToMenu
    });
    window.muehlePlayerProfile = core.createPlayerProfile();

    resumeSavedButton?.addEventListener("click", () => {
        window.AndisSound?.playUiClick?.(0.22);
        const saved = pendingSavedState || MuehleStorage.load();
        if (isValidSavedState(saved)) restoreSavedGame(saved);
    });
    function saveOnPageExit() { if (hasSavableGame()) saveCurrentGame(); }
    window.addEventListener("beforeunload", saveOnPageExit);
    const savedMuehle = MuehleStorage.load();
    if (isResumableSavedState(savedMuehle)) {
        pendingSavedState = savedMuehle;
        applySavedSettings(savedMuehle);
        updateSettings();
        updateLabels();
        render();
    } else {
        pendingSavedState = null;
        updateSettings();
        updateLabels();
        render();
    }

    function checkForSavedGame() {
        if (gameStarted || newGameSetupActive) return;
        const saved = MuehleStorage.load();
        pendingSavedState = isResumableSavedState(saved) ? saved : null;
        if (pendingSavedState) applySavedSettings(pendingSavedState);
        updateSettings();
        render();
    }

    window.addEventListener("pageshow", checkForSavedGame);
    window.addEventListener("storage", checkForSavedGame);
    function updateLanguage() {
        window.AndisI18n.apply();
        document.title = t("mill.title");
        document.getElementById("helpIcon").href = window.AndisI18n.getLanguage() === "en" ? "Anleitung-en.html" : "Anleitung.html";
        updateSettings();
        render();
    }
    window.addEventListener("foundry:languagechange", updateLanguage);
    updateLanguage();
    window.MuehleGame = { getState: () => core.cloneState(state), startRound, reset: abortGame, cancelTimers: cancelBot };
})();
