(function () {
    "use strict";

    const directions = [
        [1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]
    ];
    const groupAxes = [[1, 0], [0, 1], [1, -1]];
    // Board coordinates recur throughout the search. Reuse their strings and
    // parsed values instead of allocating them at every node.
    const coordinateKeys = Array.from({ length: 19 }, (_, q) =>
        Array.from({ length: 19 }, (_, r) => `${q - 9},${r - 9}`));
    const coordinateValues = new Map();
    coordinateKeys.forEach((row, q) => row.forEach((cell, r) =>
        coordinateValues.set(cell, [q - 9, r - 9])));
    const key = (q, r) => coordinateKeys[q + 9]?.[r + 9] ?? `${q},${r}`;
    const parse = (value) => coordinateValues.get(value) || value.split(",").map(Number);
    const inside = (q, r) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= 4;
    const captureEdges = ["top", "topRight", "bottomRight", "bottom", "bottomLeft", "topLeft"];
    const PLAYER_PROFILE_KEY = "andis-game-foundry-abalone-player-profile-v1";
    const MIN_PROFILE_MOVES = 12;
    const MATURE_PROFILE_MOVES = 48;
    const manualProfileOverrides = Object.create(null);

    function createEmptyPlayerProfile() {
        return {
            totalMoves: 0,
            observationReady: false,
            groupSizes: [0, 0, 0],
            movement: {
                single: 0, inline: 0, broadside: 0, pushes: 0,
                axes: [0, 0, 0], sourceRings: [0, 0, 0, 0, 0],
                edgeRetreats: 0, edgeApproaches: 0,
                mobilityBefore: 0, mobilityAfter: 0, mobilityImproved: 0, mobilityReduced: 0
            },
            tactics: {
                pushOpportunities: 0, pushesChosen: 0, pushedMarbles: 0,
                ejectionOpportunities: 0, ejections: 0, missedEjections: 0,
                immediateWinsAvailable: 0, missedWins: 0,
                immediateEjectionThreatsAllowed: 0, missedBlocks: 0, successfulBlocks: 0
            }
        };
    }

    function mergePlayerProfile(target, source) {
        if (!source || typeof source !== "object") return target;
        for (const [name, current] of Object.entries(target)) {
            const stored = source[name];
            if (Array.isArray(current)) {
                if (Array.isArray(stored)) target[name] = current.map((value, index) => {
                    const number = Number(stored[index]);
                    return Number.isFinite(number) && number >= 0 ? number : value;
                });
            } else if (current && typeof current === "object") {
                mergePlayerProfile(current, stored);
            } else if (typeof current === "number") {
                const number = Number(stored);
                if (Number.isFinite(number) && number >= 0) target[name] = number;
            } else if (typeof current === "boolean") {
                target[name] = Boolean(stored);
            }
        }
        target.observationReady = target.totalMoves >= MIN_PROFILE_MOVES;
        return target;
    }

    function createPlayerProfile() {
        const profile = createEmptyPlayerProfile();
        try {
            const stored = window.localStorage.getItem(PLAYER_PROFILE_KEY);
            if (stored) mergePlayerProfile(profile, JSON.parse(stored));
        } catch (_) {}
        return profile;
    }

    function savePlayerProfile(profile) {
        try { window.localStorage.setItem(PLAYER_PROFILE_KEY, JSON.stringify(profile)); }
        catch (_) { return false; }
        return true;
    }

    function clearPlayerProfile(profile = window.abalonePlayerProfile) {
        try { window.localStorage.removeItem(PLAYER_PROFILE_KEY); } catch (_) {}
        const fresh = createEmptyPlayerProfile();
        if (!profile) return fresh;
        Object.keys(fresh).forEach((name) => { profile[name] = fresh[name]; });
        return profile;
    }

    function getPlayerProfileMaturity(profile = window.abalonePlayerProfile) {
        if (!profile || Number(profile.totalMoves) < MIN_PROFILE_MOVES) return 0;
        return Math.max(0, Math.min(1, Number(profile.totalMoves) / MATURE_PROFILE_MOVES));
    }

    function edgeForExit(q, r, dq, dr) {
        const nextQ = q + dq, nextR = r + dr;
        const nextSum = nextQ + nextR;
        const candidates = [];
        if (nextR < -4) candidates.push(["top", 0, -1]);
        if (nextQ > 4) candidates.push(["topRight", Math.sqrt(3) / 2, -0.5]);
        if (nextSum > 4) candidates.push(["bottomRight", Math.sqrt(3) / 2, 0.5]);
        if (nextR > 4) candidates.push(["bottom", 0, 1]);
        if (nextQ < -4) candidates.push(["bottomLeft", -Math.sqrt(3) / 2, 0.5]);
        if (nextSum < -4) candidates.push(["topLeft", -Math.sqrt(3) / 2, -0.5]);
        if (!candidates.length) return null;
        const moveX = dq + dr / 2;
        const moveY = dr * Math.sqrt(3) / 2;
        return candidates.reduce((best, candidate) =>
            candidate[1] * moveX + candidate[2] * moveY > best[1] * moveX + best[2] * moveY
                ? candidate : best
        )[0];
    }

    function createInitialState() {
        const cells = {};
        for (let r = -4; r <= 4; r++) {
            for (let q = -4; q <= 4; q++) {
                if (inside(q, r)) cells[key(q, r)] = null;
            }
        }
        const rows = new Map();
        for (const cell of Object.keys(cells)) {
            const [, row] = parse(cell);
            if (!rows.has(row)) rows.set(row, []);
            rows.get(row).push(cell);
        }
        for (const row of rows.values()) row.sort((a, b) => parse(a)[0] - parse(b)[0]);
        const place = (row, count, color) => {
            const cellsInRow = rows.get(row);
            const start = Math.floor((cellsInRow.length - count) / 2);
            cellsInRow.slice(start, start + count).forEach((cell) => { cells[cell] = color; });
        };
        place(-4, 5, "black"); place(-3, 6, "black"); place(-2, 3, "black");
        place(2, 3, "white"); place(3, 6, "white"); place(4, 5, "white");
        return {
            cells,
            turn: "black",
            pushed: { black: 0, white: 0 },
            captured: Object.fromEntries(captureEdges.map((edge) => [edge, []])),
            winner: null
        };
    }

    function selectedLine(state, selected, direction) {
        if (!selected?.length || selected.length > 3) return null;
        const set = new Set(selected);
        if (set.size !== selected.length || selected.some((cell) => state.cells[cell] !== state.turn)) return null;
        const [dq, dr] = direction;
        const aligned = selected.length === 1 || selected.every((cell) => {
            const [q, r] = parse(cell);
            return [...set].some((other) => {
                if (other === cell) return false;
                const [oq, or_] = parse(other);
                return (q - oq) * dr === (r - or_) * dq;
            });
        });
        if (!aligned) return null;
        const coords = selected.map(parse);
        const head = coords.find(([q, r]) => !set.has(key(q - dq, r - dr)));
        if (!head) return null;
        const ordered = [];
        let [q, r] = head;
        while (set.has(key(q, r))) {
            ordered.push(key(q, r)); q += dq; r += dr;
        }
        return ordered.length === selected.length ? ordered : null;
    }

    function selectedAxis(state, selected) {
        if (selected.length === 1) return null;
        for (const [dq, dr] of [[1, 0], [0, 1], [1, -1]]) {
            const [baseQ, baseR] = parse(selected[0]);
            const aligned = selected.every((cell) => {
                const [q, r] = parse(cell);
                return (q - baseQ) * dr === (r - baseR) * dq;
            });
            if (aligned) {
                const contiguous = new Set(selected);
                let [headQ, headR] = parse(selected[0]);
                while (contiguous.has(key(headQ - dq, headR - dr))) {
                    headQ -= dq;
                    headR -= dr;
                }
                let q = headQ, r = headR;
                for (let i = 0; i < selected.length; i++, q += dq, r += dr) {
                    if (!contiguous.has(key(q, r))) break;
                    if (i === selected.length - 1) return [Math.abs(dq), Math.abs(dr)];
                }
            }
        }
        return null;
    }

    function isValidGroup(state, selected) {
        if (!selected?.length || selected.length > 3) return false;
        if (new Set(selected).size !== selected.length) return false;
        if (selected.some((cell) => state.cells[cell] !== state.turn)) return false;
        return selected.length === 1 || selectedAxis(state, selected) !== null;
    }

    function getMove(state, selected, direction) {
        if (state.winner || !isValidGroup(state, selected) || !Array.isArray(direction)) return null;
        const [dq, dr] = direction;
        if (!directions.some(([q, r]) => q === dq && r === dr)) return null;
        const originCoords = selected.map(parse);
        if (selected.length === 1) {
            const [q, r] = originCoords[0];
            const destination = key(q + dq, r + dr);
            return state.cells[destination] === null
                ? { kind: "move", from: [selected[0]], to: [destination], pushed: [] }
                : null;
        }

        const axis = selectedAxis(state, selected);
        if (!axis) return null;
        const inline = Math.abs(dq) === axis[0] && Math.abs(dr) === axis[1];
        if (!inline) {
            const to = selected.map((cell) => {
                const [q, r] = parse(cell); return key(q + dq, r + dr);
            });
            return to.every((cell) => state.cells[cell] === null)
                ? { kind: "move", from: selected.slice(), to, pushed: [] }
                : null;
        }

        const line = selectedLine(state, selected, [dq, dr]);
        if (!line) return null;
        const from = line;
        const ownFront = from[from.length - 1];
        const [fq, fr] = parse(ownFront);
        const beyond = key(fq + dq, fr + dr);
        const occupant = state.cells[beyond];
        if (occupant === null) {
            const to = from.map((cell) => {
                const [q, r] = parse(cell); return key(q + dq, r + dr);
            });
            return { kind: "move", from, to, pushed: [] };
        }
        if (occupant === state.turn) return null;

        const opponent = state.turn === "black" ? "white" : "black";
        const pushed = [];
        let q = fq + dq, r = fr + dr;
        while (Object.hasOwn(state.cells, key(q, r)) && state.cells[key(q, r)] === opponent) {
            pushed.push(key(q, r)); q += dq; r += dr;
        }
        if (!pushed.length || pushed.length >= from.length) return null;
        if (inside(q, r) && state.cells[key(q, r)] !== null) return null;
        const to = from.map((cell) => {
            const [x, y] = parse(cell); return key(x + dq, y + dr);
        });
        return { kind: "push", from, to, pushed, ejected: !inside(q, r) };
    }

    function listMoves(state, selected) {
        return directions.map((direction) => ({ direction, move: getMove(state, selected, direction) }))
            .filter((entry) => entry.move);
    }

    function positionKey(state) {
        const cells = cellOrder.map((cell) => {
            const value = state.cells[cell];
            return value === "black" ? "b" : value === "white" ? "w" : ".";
        }).join("");
        return `${cells}|${state.turn}|${state.pushed.black},${state.pushed.white}|${state.winner || "-"}`;
    }

    const cellOrder = Object.keys(createInitialState().cells).sort();
    const cellIndices = new Map(cellOrder.map((cell, index) => [cell, index]));
    const cellGeometry = new Map(cellOrder.map((cell, index) => {
        const [q, r] = parse(cell);
        return [cell, {
            index,
            distance: Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)),
            neighbors: directions.map(([dq, dr]) => key(q + dq, r + dr)),
            neighborIndices: directions.map(([dq, dr]) => cellIndices.get(key(q + dq, r + dr)) ?? -1)
        }];
    }));
    const cellNeighborIndices = cellOrder.map((cell) => cellGeometry.get(cell).neighborIndices);
    const candidateGroups = new Map(cellOrder.map((cell) => {
        const [q, r] = parse(cell);
        return [cell, groupAxes.map(([dq, dr]) => [2, 3].map((length) =>
            Array.from({ length }, (_, index) => key(q + dq * index, r + dr * index))))];
    }));
    function statePositionKey(state, cache) {
        if (cache?.stateKeys.has(state)) return cache.stateKeys.get(state);
        const result = positionKey(state);
        if (cache) cache.stateKeys.set(state, result);
        return result;
    }

    function createSearchCache({ transposition = false } = {}) {
        return {
            stateKeys: new WeakMap(),
            actions: new WeakMap(),
            nextStates: new WeakMap(),
            evaluations: new WeakMap(),
            features: new WeakMap(),
            groupAnalysis: {
                owners: new Uint8Array(cellOrder.length),
                visited: new Uint8Array(cellOrder.length),
                libertyMarks: new Uint8Array(cellOrder.length),
                stack: new Uint8Array(cellOrder.length)
            },
            transposition: transposition ? new Map() : null,
            stats: { actionHits: 0, nextStateHits: 0, evaluationHits: 0, transpositionHits: 0, nodes: 0 }
        };
    }

    function moveKey(move) {
        return `${move.kind}|${move.from.slice().sort().join(";")}|${move.to.slice().sort().join(";")}|${move.pushed.slice().sort().join(";")}`;
    }

    function listLegalMoves(state, cache = null) {
        if (state.winner) return [];
        if (cache?.actions.has(state)) {
            cache.stats.actionHits++;
            return cache.actions.get(state);
        }

        const groups = [];
        const ownCells = Object.keys(state.cells).filter((cell) => state.cells[cell] === state.turn).sort();
        ownCells.forEach((cell) => groups.push([cell]));
        groupAxes.forEach((_, axis) => ownCells.forEach((cell) => {
            for (const group of candidateGroups.get(cell)[axis]) {
                if (group.every((item) => state.cells[item] === state.turn)) groups.push(group);
            }
        }));

        const moves = new Map();
        groups.forEach((group) => directions.forEach((direction) => {
            const move = getMove(state, group, direction);
            if (move) moves.set(moveKey(move), move);
        }));
        const result = [...moves.values()];
        if (cache) cache.actions.set(state, result);
        return result;
    }

    function hasLegalMove(state, cache = null) {
        if (state.winner) return false;
        const cached = cache?.actions.get(state);
        if (cached) return cached.length > 0;
        const ownCells = Object.keys(state.cells).filter((cell) => state.cells[cell] === state.turn);
        for (const cell of ownCells) {
            for (const direction of directions) {
                if (getMove(state, [cell], direction)) return true;
            }
        }
        for (let axis = 0; axis < groupAxes.length; axis++) {
            for (const cell of ownCells) {
                for (const group of candidateGroups.get(cell)[axis]) {
                    if (group.every((item) => state.cells[item] === state.turn)
                        && directions.some((direction) => getMove(state, group, direction))) return true;
                }
            }
        }
        return false;
    }

    function cachedApplyMove(state, move, cache) {
        if (!cache) return applyMove(state, move);
        let nextByMove = cache.nextStates.get(state);
        if (!nextByMove) { nextByMove = new Map(); cache.nextStates.set(state, nextByMove); }
        const key_ = moveKey(move);
        if (nextByMove.has(key_)) {
            cache.stats.nextStateHits++;
            return nextByMove.get(key_);
        }
        const next = applyMove(state, move, true);
        nextByMove.set(key_, next);
        return next;
    }

    function listMovesForPlayer(state, player, cache = null) {
        return listLegalMoves(state.turn === player ? state : { ...state, turn: player }, cache);
    }

    function ringForCell(cell) {
        const [q, r] = parse(cell);
        return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
    }

    function moveAxis(move) {
        const [fromQ, fromR] = parse(move.from[0]);
        const [toQ, toR] = parse(move.to[0]);
        const dq = toQ - fromQ, dr = toR - fromR;
        if (dr === 0) return 0;
        if (dq === 0) return 1;
        return 2;
    }

    function isInlineMove(move) {
        if (move.from.length < 2) return false;
        const [fromQ, fromR] = parse(move.from[0]);
        const [toQ, toR] = parse(move.to[0]);
        const moveQ = toQ - fromQ, moveR = toR - fromR;
        return move.from.slice(1).some((cell) => {
            const [q, r] = parse(cell);
            return (q - fromQ) * moveR === (r - fromR) * moveQ;
        });
    }

    function trackPlayerMove(profile, before, move, after) {
        if (!profile || !before || !move || !after || before.winner || before.turn === after.turn) return false;
        const actor = before.turn;
        const opponent = actor === "black" ? "white" : "black";
        const cache = createSearchCache();
        const legalMoves = listLegalMoves(before, cache);
        if (!legalMoves.some((candidate) => moveKey(candidate) === moveKey(move))) return false;

        profile.totalMoves++;
        profile.observationReady = profile.totalMoves >= MIN_PROFILE_MOVES;
        profile.groupSizes[move.from.length - 1]++;
        if (move.from.length === 1) profile.movement.single++;
        else if (isInlineMove(move)) profile.movement.inline++;
        else profile.movement.broadside++;
        profile.movement.axes[moveAxis(move)]++;
        move.from.forEach((cell) => { profile.movement.sourceRings[ringForCell(cell)]++; });

        const destinationBySource = new Map(move.from.map((cell, index) => [cell, move.to[index]]));
        move.from.forEach((cell) => {
            if (ringForCell(cell) === 4 && ringForCell(destinationBySource.get(cell)) < 4) profile.movement.edgeRetreats++;
            if (ringForCell(cell) < 4 && ringForCell(destinationBySource.get(cell)) === 4) profile.movement.edgeApproaches++;
        });
        if (move.kind === "push") {
            profile.movement.pushes++;
            profile.tactics.pushesChosen++;
            profile.tactics.pushedMarbles += move.pushed.length;
        }

        const pushOptions = legalMoves.filter((candidate) => candidate.kind === "push");
        profile.tactics.pushOpportunities += pushOptions.length;
        const ejectionOptions = legalMoves.filter((candidate) => candidate.ejected);
        profile.tactics.ejectionOpportunities += ejectionOptions.length;
        if (move.ejected) {
            profile.tactics.ejections += Math.max(1, Number(after.pushed?.[actor]) - Number(before.pushed?.[actor]));
        } else if (ejectionOptions.length) {
            profile.tactics.missedEjections++;
        }

        if (Number(before.pushed?.[actor]) >= 5 && ejectionOptions.length) {
            profile.tactics.immediateWinsAvailable += ejectionOptions.length;
            if (!move.ejected) profile.tactics.missedWins++;
        }

        const opponentThreatsBefore = listMovesForPlayer(before, opponent, cache).filter((candidate) => candidate.ejected);
        const opponentThreatsAfter = after.winner ? [] : listLegalMoves(after, cache).filter((candidate) => candidate.ejected);
        profile.tactics.immediateEjectionThreatsAllowed += opponentThreatsAfter.length;
        if (opponentThreatsBefore.length && !opponentThreatsAfter.length) profile.tactics.successfulBlocks++;
        if (opponentThreatsAfter.length) {
            const hasSafeAlternative = legalMoves.some((candidate) => {
                if (moveKey(candidate) === moveKey(move)) return false;
                const alternative = cachedApplyMove(before, candidate, cache);
                return Boolean(alternative.winner === actor
                    || !listLegalMoves(alternative, cache).some((reply) => reply.ejected));
            });
            if (hasSafeAlternative) profile.tactics.missedBlocks++;
        }

        const mobilityBefore = legalMoves.length;
        const mobilityAfter = after.winner ? 0 : listMovesForPlayer(after, actor, cache).length;
        profile.movement.mobilityBefore += mobilityBefore;
        profile.movement.mobilityAfter += mobilityAfter;
        if (mobilityAfter > mobilityBefore) profile.movement.mobilityImproved++;
        else if (mobilityAfter < mobilityBefore) profile.movement.mobilityReduced++;

        savePlayerProfile(profile);
        return true;
    }

    function getStrategyWeights(curve) {
        const bands = window.AbaloneSettings.strategyWeightBands;
        const strength = Math.max(0, Math.min(1, Number(curve) || 0));
        const interpolate = (name) => {
            const band = bands[name];
            return Number(band.min) + (Number(band.max) - Number(band.min)) * strength;
        };
        return {
            center: interpolate("center"),
            cohesion: interpolate("cohesion"),
            edgeSafety: interpolate("edgeSafety"),
            mobility: interpolate("mobility"),
            pushPotential: interpolate("pushPotential"),
            isolation: interpolate("isolation"),
            confinement: interpolate("confinement"),
            attackSetup: interpolate("attackSetup"),
            groupSeparation: interpolate("groupSeparation"),
            groupEscape: interpolate("groupEscape"),
            attackFlexibility: interpolate("attackFlexibility"),
            threatInterruption: interpolate("threatInterruption")
        };
    }

    function getPositionFeatures(state, cache = null) {
        const cached = cache?.features.get(state);
        if (cached) return cached;
        const features = {
            center: { black: 0, white: 0 },
            cohesion: { black: 0, white: 0 },
            edgeRisk: { black: 0, white: 0 },
            mobility: { black: new Set(), white: new Set() },
            isolation: { black: 0, white: 0 },
            confinement: { black: 0, white: 0 },
            attackSetup: { black: 0, white: 0 },
            pushPotential: { black: 0, white: 0 },
            groupSeparation: { black: 0, white: 0 },
            groupEscape: { black: 0, white: 0 },
            attackFlexibility: { black: 0, white: 0 },
            threatInterruption: { black: 0, white: 0 },
            attackAxisMask: { black: 0, white: 0 }
        };

        for (const [cell, owner] of Object.entries(state.cells)) {
            if (!owner) continue;
            const geometry = cellGeometry.get(cell);
            const distance = geometry.distance;
            features.center[owner] += (4 - distance) * 2 - (distance === 4 ? 1 : 0);

            let allies = 0, enemies = 0, emptyNeighbors = 0;
            for (let index = 0; index < directions.length; index++) {
                const neighbor = geometry.neighbors[index];
                const neighborOwner = state.cells[neighbor];
                if (neighborOwner === owner) {
                    allies++;
                    if (index === 0 || index === 2 || index === 4) features.cohesion[owner] += 3;
                } else if (neighborOwner && neighborOwner !== owner) {
                    enemies++;
                } else if (neighborOwner === null) {
                    emptyNeighbors++;
                    features.mobility[owner].add(neighbor);
                }
            }
            if (allies === 0) features.isolation[owner] += distance === 4 ? 1.5 : 1;
            if (emptyNeighbors < 2) {
                features.confinement[owner] += (2 - emptyNeighbors)
                    * (distance === 4 ? 1.25 : 1);
            }
            if (distance === 4) {
                features.edgeRisk[owner] += Math.max(0, enemies - allies) + (allies === 0 ? 0.5 : 0);
            }
        }

        // Count connected groups and their shared escape spaces. This makes
        // splitting an enemy formation and trapping a whole group visible to
        // the evaluator instead of relying only on pairwise neighbour bonds.
        const groupAnalysis = cache?.groupAnalysis || {
            owners: new Uint8Array(cellOrder.length),
            visited: new Uint8Array(cellOrder.length),
            libertyMarks: new Uint8Array(cellOrder.length),
            stack: new Uint8Array(cellOrder.length)
        };
        const { owners: ownerByIndex, visited: visitedGroups,
            libertyMarks, stack: groupStack } = groupAnalysis;
        ownerByIndex.fill(0);
        visitedGroups.fill(0);
        libertyMarks.fill(0);
        for (let index = 0; index < cellOrder.length; index++) {
            const owner = state.cells[cellOrder[index]];
            ownerByIndex[index] = owner === "black" ? 1 : owner === "white" ? 2 : 0;
        }
        let nextGroupMark = 0;
        for (const [player, ownerId] of [["black", 1], ["white", 2]]) {
            for (let index = 0; index < cellOrder.length; index++) {
                if (ownerByIndex[index] !== ownerId || visitedGroups[index]) continue;
                features.groupSeparation[player]++;
                let stackLength = 1, groupSize = 0, liberties = 0;
                const libertyMark = ++nextGroupMark;
                groupStack[0] = index;
                visitedGroups[index] = 1;
                while (stackLength) {
                    const current = groupStack[--stackLength];
                    groupSize++;
                    for (const neighborIndex of cellNeighborIndices[current]) {
                        if (neighborIndex < 0) continue;
                        if (ownerByIndex[neighborIndex] === ownerId && !visitedGroups[neighborIndex]) {
                            visitedGroups[neighborIndex] = 1;
                            groupStack[stackLength++] = neighborIndex;
                        } else if (ownerByIndex[neighborIndex] === 0
                            && libertyMarks[neighborIndex] !== libertyMark) {
                            libertyMarks[neighborIndex] = libertyMark;
                            liberties++;
                        }
                    }
                }
                if (liberties < 3) {
                    features.groupEscape[player] += (3 - liberties) * (groupSize >= 3 ? 1.25 : 1);
                }
            }
            features.groupSeparation[player] = Math.max(0, features.groupSeparation[player] - 1);
        }

        // Count supported immediate Sumito opportunities for each side without
        // relying on whose turn it is. Edge pushes count more than pushes into
        // an empty interior cell, but actual ejections remain worth material.
        for (const player of ["black", "white"]) {
            const opponent = player === "black" ? "white" : "black";
            for (const [cell, owner] of Object.entries(state.cells)) {
                if (owner !== player) continue;
                const [q, r] = parse(cell);
                for (let directionIndex = 0; directionIndex < directions.length; directionIndex++) {
                    const [dq, dr] = directions[directionIndex];
                    if (state.cells[key(q + dq, r + dr)] === opponent) {
                        let ownCount = 1;
                        while (state.cells[key(q - dq * ownCount, r - dr * ownCount)] === player) ownCount++;
                        let enemyCount = 0;
                        while (state.cells[key(q + dq * (enemyCount + 1), r + dr * (enemyCount + 1))] === opponent) enemyCount++;
                        if (enemyCount <= 2 && ownCount > enemyCount) {
                            const beyondQ = q + dq * (enemyCount + 1);
                            const beyondR = r + dr * (enemyCount + 1);
                            const formationBonus = (ownCount >= 3 ? 0.25 : 0) + enemyCount * 0.1;
                            if (!inside(beyondQ, beyondR)) {
                                features.pushPotential[player] += 2 + formationBonus;
                                features.threatInterruption[player] += 1 + Math.min(5, state.pushed[player] || 0) * 0.4;
                                features.attackAxisMask[player] |= 1 << Math.floor(directionIndex / 2);
                            }
                            else if (state.cells[key(beyondQ, beyondR)] === null) {
                                features.pushPotential[player] += 1 + formationBonus;
                                features.attackAxisMask[player] |= 1 << Math.floor(directionIndex / 2);
                            }
                        }
                    }

                    // A one-space gap can be closed by an inline move. Count
                    // only the longest group at its trailing end so a triple
                    // does not receive duplicate credit for its embedded pair.
                    let groupLength = 0;
                    if (state.cells[key(q + dq, r + dr)] === player) {
                        if (state.cells[key(q + 2 * dq, r + 2 * dr)] === player
                            && state.cells[key(q + 3 * dq, r + 3 * dr)] === null) {
                            groupLength = 3;
                        } else if (state.cells[key(q + 2 * dq, r + 2 * dr)] === null
                            && state.cells[key(q - dq, r - dr)] !== player) {
                            groupLength = 2;
                        }
                    }
                    if (!groupLength) continue;
                    let enemyCount = 0;
                    while (enemyCount < groupLength
                        && state.cells[key(q + dq * (groupLength + enemyCount + 1), r + dr * (groupLength + enemyCount + 1))] === opponent) enemyCount++;
                    if (!enemyCount || enemyCount >= groupLength) continue;
                    const afterEnemyQ = q + dq * (groupLength + enemyCount + 1);
                    const afterEnemyR = r + dr * (groupLength + enemyCount + 1);
                    if (inside(afterEnemyQ, afterEnemyR)
                        && state.cells[key(afterEnemyQ, afterEnemyR)] !== null) continue;
                    features.attackSetup[player] = Math.min(4, features.attackSetup[player]
                        + (groupLength === 3 ? 1 : 0.65));
                    features.attackAxisMask[player] |= 1 << Math.floor(directionIndex / 2);
                }
            }
            const axisMask = features.attackAxisMask[player];
            features.attackFlexibility[player] = Number(Boolean(axisMask & 1))
                + Number(Boolean(axisMask & 2)) + Number(Boolean(axisMask & 4));
        }

        features.mobility.black = features.mobility.black.size;
        features.mobility.white = features.mobility.white.size;
        if (cache) cache.features.set(state, features);
        return features;
    }

    function strategyWeightKey(weights) {
        return [weights.center, weights.cohesion, weights.edgeSafety, weights.mobility,
            weights.pushPotential, weights.isolation, weights.confinement, weights.attackSetup,
            weights.groupSeparation, weights.groupEscape, weights.attackFlexibility,
            weights.threatInterruption]
            .map((value) => Number(value).toFixed(4)).join(",");
    }

    function getTerminalOutcome(state, cache = null) {
        if (state.draw) return { type: "draw", winner: null, reason: "draw" };
        if (state.winner) {
            return {
                type: "win",
                winner: state.winner,
                reason: state.winReason || "ejection"
            };
        }
        if (!hasLegalMove(state, cache)) {
            return {
                type: "win",
                winner: state.turn === "black" ? "white" : "black",
                reason: "blocked"
            };
        }
        return null;
    }

    function terminalScore(outcome, player) {
        if (!outcome || outcome.type === "draw") return 0;
        return outcome.winner === player ? 1_000_000 : -1_000_000;
    }

    function evaluateState(state, player, cache = null, profile = null) {
        const outcome = getTerminalOutcome(state, cache);
        if (outcome) return terminalScore(outcome, player);
        const weights = profile?.strategyWeights || getStrategyWeights(1);
        const cacheKey = `${player}|${strategyWeightKey(weights)}`;
        let values = cache?.evaluations.get(state);
        if (values?.has(cacheKey)) {
            cache.stats.evaluationHits++;
            return values.get(cacheKey);
        }
        const opponent = player === "black" ? "white" : "black";

        const features = getPositionFeatures(state, cache);
        const score = (state.pushed[player] - state.pushed[opponent]) * 1500
            + (features.center[player] - features.center[opponent]) * weights.center
            + (features.cohesion[player] - features.cohesion[opponent]) * weights.cohesion
            + (features.edgeRisk[opponent] - features.edgeRisk[player]) * 2.5 * weights.edgeSafety
            + (features.mobility[player] - features.mobility[opponent]) * weights.mobility
            + (features.isolation[opponent] - features.isolation[player]) * weights.isolation
            + (features.confinement[opponent] - features.confinement[player]) * weights.confinement
            + (features.attackSetup[player] - features.attackSetup[opponent]) * weights.attackSetup
            + (features.groupSeparation[opponent] - features.groupSeparation[player]) * weights.groupSeparation
            + (features.groupEscape[opponent] - features.groupEscape[player]) * weights.groupEscape
            + (features.attackFlexibility[player] - features.attackFlexibility[opponent]) * weights.attackFlexibility
            + (features.threatInterruption[player] - features.threatInterruption[opponent]) * weights.threatInterruption
            + (features.pushPotential[player] - features.pushPotential[opponent]) * 8 * weights.pushPotential;
        if (cache) {
            if (!values) { values = new Map(); cache.evaluations.set(state, values); }
            values.set(cacheKey, score);
        }
        return score;
    }

    function minimax(state, player, depth, alpha, beta, cache, profile) {
        if (cache) cache.stats.nodes++;
        if (depth <= 0 || state.winner || state.draw) return evaluateState(state, player, cache, profile);
        const key_ = cache?.transposition
            ? `${statePositionKey(state, cache)}|search|${player}|${depth}|${strategyWeightKey(profile?.strategyWeights || getStrategyWeights(1))}` : null;
        const originalAlpha = alpha, originalBeta = beta;
        const cached = key_ === null ? null : cache.transposition.get(key_);
        if (cached) {
            cache.stats.transpositionHits++;
            if (cached.flag === "exact") return cached.value;
            if (cached.flag === "lower") alpha = Math.max(alpha, cached.value);
            if (cached.flag === "upper") beta = Math.min(beta, cached.value);
            if (alpha >= beta) return cached.value;
        }

        const actions = listLegalMoves(state, cache);
        if (!actions.length) return evaluateState(state, player, cache, profile);
        const maximizing = state.turn === player;
        // An der letzten Suchtiefe direkt bewerten, damit Alpha-Beta bereits
        // vor der Erstellung weiterer Folgestellungen abbrechen kann.
        if (depth === 1) {
            let best = maximizing ? -Infinity : Infinity;
            for (const move of actions) {
                const next = cachedApplyMove(state, move, cache);
                const value = evaluateState(next, player, cache, profile);
                if (maximizing) { best = Math.max(best, value); alpha = Math.max(alpha, best); }
                else { best = Math.min(best, value); beta = Math.min(beta, best); }
                if (beta <= alpha) break;
            }
            const flag = best <= originalAlpha ? "upper" : best >= originalBeta ? "lower" : "exact";
            if (key_ !== null) cache.transposition.set(key_, { value: best, flag });
            return best;
        }
        const ordered = actions.map((move, index) => {
            const next = cachedApplyMove(state, move, cache);
            return { move, index, state: next, score: evaluateState(next, player, cache, profile) };
        }).sort((a, b) => maximizing ? b.score - a.score || a.index - b.index : a.score - b.score || a.index - b.index);
        let best = maximizing ? -Infinity : Infinity;
        for (const candidate of ordered) {
            const value = minimax(candidate.state, player, depth - 1, alpha, beta, cache, profile);
            if (maximizing) { best = Math.max(best, value); alpha = Math.max(alpha, best); }
            else { best = Math.min(best, value); beta = Math.min(beta, best); }
            if (beta <= alpha) break;
        }
        const flag = best <= originalAlpha ? "upper" : best >= originalBeta ? "lower" : "exact";
        if (key_ !== null) cache.transposition.set(key_, { value: best, flag });
        return best;
    }

    function chooseDifficultyMove(state, player, profile, cache = null) {
        cache = cache === false ? null : cache || createSearchCache();
        const actions = listLegalMoves(state, cache);
        if (!actions.length) return null;
        const reference = profile?.mode === "reference";
        const shouldSearch = Number(profile?.depth) > 0
            && (reference || (Math.random() < Number(profile.searchChance ?? 0)
                && Math.random() >= Number(profile.errorRate ?? 0)));
        const lowDepth = Math.max(0, Math.floor(Number(profile?.lowDepth ?? profile?.depth ?? 0)));
        const highDepth = Math.max(lowDepth, Math.ceil(Number(profile?.highDepth ?? profile?.depth ?? 0)));
        const fraction = Math.max(0, Math.min(1, Number(profile?.fraction ?? 0)));
        const ordered = actions.map((move, index) => {
            const next = cachedApplyMove(state, move, cache);
            return { action: move, index, next, score: evaluateState(next, player, cache, profile) };
        }).sort((a, b) => b.score - a.score || a.index - b.index);
        const searchRoot = (depth) => {
            const scores = new Map();
            for (const candidate of ordered) {
                const value = minimax(candidate.next, player, Math.max(0, depth - 1), -Infinity, Infinity, cache, profile);
                scores.set(candidate.action, value);
            }
            return scores;
        };
        const lowScores = shouldSearch ? searchRoot(lowDepth) : null;
        const highScores = shouldSearch && highDepth !== lowDepth ? searchRoot(highDepth) : lowScores;
        const tacticalAccuracy = Math.max(0, Math.min(1, Number(profile?.tacticalAccuracy) || 0.3));
        const scored = ordered.map((candidate) => {
            let score = candidate.score;
            if (shouldSearch) {
                const lowScore = lowScores.get(candidate.action) ?? candidate.score;
                const highScore = highScores.get(candidate.action) ?? lowScore;
                score = fraction > 0 && highDepth > lowDepth
                    ? (window.SharedDifficulty.resolveFractionalDepth(fraction, () => lowScore, () => highScore) ?? lowScore)
                    : lowScore;
            }
            // Actual ejections already change material by 1500 per marble;
            // reserve the terminal score for the six-marble win condition.
            if (candidate.action.kind === "push" && !candidate.action.ejected) score += 18 * tacticalAccuracy;
            return { action: candidate.action, index: candidate.index, score };
        });

        if (!reference && Math.random() < Number(profile?.randomChance ?? 0)) {
            return scored[Math.floor(Math.random() * scored.length)].action;
        }
        return window.SharedDifficulty.selectSoftCandidate(scored, Number(profile?.curve) || 0, !reference)?.action
            ?? scored[0].action;
    }

    function getManualProfile(level = 1) {
        const settings = window.AbaloneSettings;
        const manualProfiles = settings.manualStrengths;
        const numeric = Number(level);
        const profileKey = level === "reference" ? "reference"
            : Number.isInteger(numeric) && manualProfiles[numeric] ? numeric : 1;
        const strength = manualProfileOverrides[profileKey] ?? manualProfiles[profileKey];
        const profile = {
            level: profileKey,
            ...window.SharedDifficulty.createProfile({
                mode: profileKey === "reference" ? "reference" : "manual",
                strength,
                ...settings.difficulty,
                searchConfig: settings.searchConfig
            })
        };
        profile.strategyWeights = getStrategyWeights(profile.curve);
        return profile;
    }

    function setManualProfileStrength(level, value) {
        const key = Number(level), strength = Number(value);
        if (![1, 2, 3, 4].includes(key) || !Number.isFinite(strength)) return false;
        manualProfileOverrides[key] = Math.max(0, Math.min(0.999, strength));
        return true;
    }

    function clearManualProfileOverrides() {
        Object.keys(manualProfileOverrides).forEach((key_) => delete manualProfileOverrides[key_]);
    }

    function applyMove(state, move, searchOnly = false) {
        // Search only mutates these fields. Keep the public move API's deep
        // clone so extra game and save-state metadata remains independent.
        const next = searchOnly ? {
            ...state,
            cells: { ...state.cells },
            pushed: { ...state.pushed },
            captured: state.captured && Object.fromEntries(
                Object.entries(state.captured).map(([edge, marbles]) => [edge, marbles.slice()])
            )
        } : structuredClone(state);
        next.captured ??= Object.fromEntries(captureEdges.map((edge) => [edge, []]));
        const player = state.turn;
        const opponent = player === "black" ? "white" : "black";
        const dq = parse(move.to[0])[0] - parse(move.from[0])[0];
        const dr = parse(move.to[0])[1] - parse(move.from[0])[1];
        let ejectedCount = 0;
        for (const cell of move.from) next.cells[cell] = null;
        for (const cell of move.pushed) next.cells[cell] = null;
        for (let i = move.pushed.length - 1; i >= 0; i--) {
            const [q, r] = parse(move.pushed[i]);
            const target = key(q + dq, r + dr);
            if (inside(...parse(target))) next.cells[target] = opponent;
            else {
                const edge = edgeForExit(q, r, dq, dr);
                if (edge) {
                    next.captured[edge].push(opponent);
                    ejectedCount++;
                }
            }
        }
        move.to.forEach((cell) => { next.cells[cell] = player; });
        next.pushed[player] += ejectedCount;
        if (next.pushed[player] >= 6) {
            next.winner = player;
            next.winReason = "ejection";
        }
        next.turn = opponent;
        return next;
    }

    window.AbaloneAICore = {
        directions, key, inside, createInitialState, isValidGroup, getMove, listMoves,
        listLegalMoves, getTerminalOutcome, positionKey, createSearchCache, evaluateState, chooseDifficultyMove,
        getManualProfile, getManualReferenceProfile: () => getManualProfile("reference"),
        setManualProfileStrength, clearManualProfileOverrides,
        getStrategyWeights, getPositionFeatures, applyMove, createPlayerProfile, savePlayerProfile, clearPlayerProfile,
        trackPlayerMove, getPlayerProfileMaturity,
        MIN_PROFILE_MOVES, MATURE_PROFILE_MOVES
    };
    window.abalonePlayerProfile = createPlayerProfile();
})();
