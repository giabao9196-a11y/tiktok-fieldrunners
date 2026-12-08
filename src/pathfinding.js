(function (global) {
  'use strict';

  const TFR = (global.TFR = global.TFR || {});

  const DIRS = [
    { dx: 1, dy: 0 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: 0, dy: -1 }
  ];

  function tileKey(x, y) {
    return x + ',' + y;
  }

  function inBounds(cols, rows, x, y) {
    return x >= 0 && x < cols && y >= 0 && y < rows;
  }

  /**
   * Computes a BFS distance field from all exitTiles.
   * Returns a 2D array dist[y][x] where Infinity means unreachable/blocked.
   */
  function computeFlowField(cols, rows, blockedSet, exitTiles) {
    const dist = Array.from({ length: rows }, () => new Array(cols).fill(Infinity));
    const queueX = [];
    const queueY = [];

    for (let i = 0; i < exitTiles.length; i++) {
      const ex = exitTiles[i];
      if (!inBounds(cols, rows, ex.x, ex.y)) continue;
      if (blockedSet && blockedSet.has(tileKey(ex.x, ex.y))) continue;
      if (dist[ex.y][ex.x] !== 0) {
        dist[ex.y][ex.x] = 0;
        queueX.push(ex.x);
        queueY.push(ex.y);
      }
    }

    let head = 0;
    while (head < queueX.length) {
      const cx = queueX[head];
      const cy = queueY[head];
      head++;
      const nextDist = dist[cy][cx] + 1;

      for (let d = 0; d < 4; d++) {
        const nx = cx + DIRS[d].dx;
        const ny = cy + DIRS[d].dy;
        if (!inBounds(cols, rows, nx, ny)) continue;
        if (blockedSet && blockedSet.has(tileKey(nx, ny))) continue;
        if (dist[ny][nx] > nextDist) {
          dist[ny][nx] = nextDist;
          queueX.push(nx);
          queueY.push(ny);
        }
      }
    }

    return dist;
  }

  function computeAllFlowFields(map, cols, rows, blockedSet) {
    const fields = {};
    for (let i = 0; i < map.routes.length; i++) {
      const route = map.routes[i];
      fields[route.id] = computeFlowField(cols, rows, blockedSet, route.exits);
    }
    return fields;
  }

  function isObstacleTile(map, gx, gy) {
    if (!map.obstacles) return false;
    for (let i = 0; i < map.obstacles.length; i++) {
      if (map.obstacles[i].x === gx && map.obstacles[i].y === gy) return true;
    }
    return false;
  }

  function isReservedTile(map, gx, gy) {
    if (isObstacleTile(map, gx, gy)) return true;
    for (let i = 0; i < map.routes.length; i++) {
      const route = map.routes[i];
      for (let s = 0; s < route.spawns.length; s++) {
        if (route.spawns[s].x === gx && route.spawns[s].y === gy) return true;
      }
      for (let e = 0; e < route.exits.length; e++) {
        if (route.exits[e].x === gx && route.exits[e].y === gy) return true;
      }
    }
    return false;
  }

  /**
   * Checks whether placing a tower at (gx, gy) is legal:
   * - Inside grid
   * - Not a spawn, exit, or fixed obstacle tile
   * - Not already occupied
   * - No active ground enemy currently standing in tile (gx, gy)
   * - Every route's spawn tiles still reach their exit
   * - Every active ground enemy can still reach its route's exit
   */
  function canPlaceTower(map, cols, rows, blockedSet, gx, gy, activeGroundEnemies, tileSize) {
    if (!inBounds(cols, rows, gx, gy)) {
      return { ok: false, reason: 'Ngoài phạm vi bản đồ!' };
    }
    if (isObstacleTile(map, gx, gy)) {
      return { ok: false, reason: 'Không thể đặt trụ lên vật cản sân khấu!' };
    }
    if (isReservedTile(map, gx, gy)) {
      return { ok: false, reason: 'Không thể đặt trụ lên cổng ra/vào!' };
    }
    const key = tileKey(gx, gy);
    if (blockedSet.has(key)) {
      return { ok: false, reason: 'Ô này đã có trụ!' };
    }

    const size = tileSize || 48;
    if (activeGroundEnemies && activeGroundEnemies.length > 0) {
      for (let i = 0; i < activeGroundEnemies.length; i++) {
        const enemy = activeGroundEnemies[i];
        const ex = Math.floor(enemy.x / size);
        const ey = Math.floor(enemy.y / size);
        if (ex === gx && ey === gy) {
          return { ok: false, reason: 'Đang có quân địch đi qua ô này!' };
        }
      }
    }

    const testBlocked = new Set(blockedSet);
    testBlocked.add(key);

    const testFields = computeAllFlowFields(map, cols, rows, testBlocked);

    // Check all route spawns still have a valid path to exit
    for (let r = 0; r < map.routes.length; r++) {
      const route = map.routes[r];
      const field = testFields[route.id];
      for (let s = 0; s < route.spawns.length; s++) {
        const sp = route.spawns[s];
        if (!Number.isFinite(field[sp.y][sp.x])) {
          return { ok: false, reason: 'Không thể bịt kín đường đi!' };
        }
      }
    }

    // Check no active ground enemy becomes trapped
    if (activeGroundEnemies && activeGroundEnemies.length > 0) {
      for (let i = 0; i < activeGroundEnemies.length; i++) {
        const enemy = activeGroundEnemies[i];
        const field = testFields[enemy.routeId];
        if (!field) continue;
        const ex = Math.max(0, Math.min(cols - 1, Math.floor(enemy.x / size)));
        const ey = Math.max(0, Math.min(rows - 1, Math.floor(enemy.y / size)));
        if (!Number.isFinite(field[ey][ex])) {
          return { ok: false, reason: 'Không thể nhốt kín quân địch!' };
        }
      }
    }

    return { ok: true, fields: testFields };
  }

  /**
   * Picks the best next neighbor tile from (gx, gy) on a flow field.
   * Tie-breaks gently toward continuing previous direction or moving toward exits' centroid.
   */
  function getNextStepTile(flowField, cols, rows, gx, gy, prevDir, exitTiles) {
    if (!inBounds(cols, rows, gx, gy)) return null;
    const currentDist = flowField[gy][gx];
    if (!Number.isFinite(currentDist) || currentDist === 0) return null;

    let exitCx = 0;
    let exitCy = 0;
    if (exitTiles && exitTiles.length > 0) {
      for (let i = 0; i < exitTiles.length; i++) {
        exitCx += exitTiles[i].x;
        exitCy += exitTiles[i].y;
      }
      exitCx /= exitTiles.length;
      exitCy /= exitTiles.length;
    }

    let bestTile = null;
    let bestScore = Infinity;

    for (let d = 0; d < 4; d++) {
      const nx = gx + DIRS[d].dx;
      const ny = gy + DIRS[d].dy;
      if (!inBounds(cols, rows, nx, ny)) continue;
      const nd = flowField[ny][nx];
      if (!Number.isFinite(nd) || nd >= currentDist) continue;

      // Primary metric is distance; small tie-breaker keeps paths natural and avoids zigzagging
      let tieScore = nd * 100;
      if (prevDir && prevDir.dx === DIRS[d].dx && prevDir.dy === DIRS[d].dy) {
        tieScore -= 2;
      }
      if (exitTiles && exitTiles.length > 0) {
        tieScore += (Math.abs(nx - exitCx) + Math.abs(ny - exitCy)) * 0.05;
      }

      if (tieScore < bestScore) {
        bestScore = tieScore;
        bestTile = { x: nx, y: ny, dx: DIRS[d].dx, dy: DIRS[d].dy };
      }
    }

    return bestTile;
  }

  /**
   * Traces a full preview path from startTile to any exit tile for canvas rendering.
   */
  function tracePreviewPath(flowField, cols, rows, startTile, exitTiles) {
    const path = [];
    if (!startTile || !inBounds(cols, rows, startTile.x, startTile.y)) return path;
    if (!Number.isFinite(flowField[startTile.y][startTile.x])) return path;

    let cur = { x: startTile.x, y: startTile.y };
    let prevDir = null;
    const visited = new Set();
    const maxSteps = cols * rows + 2;

    for (let step = 0; step < maxSteps; step++) {
      path.push({ x: cur.x, y: cur.y });
      if (flowField[cur.y][cur.x] === 0) break;

      const k = tileKey(cur.x, cur.y);
      if (visited.has(k)) break;
      visited.add(k);

      const next = getNextStepTile(flowField, cols, rows, cur.x, cur.y, prevDir, exitTiles);
      if (!next) break;
      prevDir = { dx: next.dx, dy: next.dy };
      cur = { x: next.x, y: next.y };
    }

    return path;
  }

  TFR.Pathfinding = {
    tileKey,
    inBounds,
    computeFlowField,
    computeAllFlowFields,
    isObstacleTile,
    isReservedTile,
    canPlaceTower,
    getNextStepTile,
    tracePreviewPath
  };
})(typeof window !== 'undefined' ? window : globalThis);
