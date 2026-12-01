'use strict';

/* =========================================================================
   MODULE 5: FloorProgressSystem — 레벨·EXP 폐지, 탑 도달 층수가 곧 기사의 성장 단계!
   ========================================================================= */
const FloorProgressSystem = {
  onFloorCleared(state, clearedFloor) {
    if (!state.clearedStages) state.clearedStages = [];
    const isFirstClear = !state.clearedStages.includes(clearedFloor);
    if (isFirstClear) state.clearedStages.push(clearedFloor);

    const prevTier = state.player.level;
    const targetTier = Math.min(GameConfig.MAX_LEVEL, Math.max(prevTier, clearedFloor + 1));
    const tiersGained = [];
    for (let lv = prevTier + 1; lv <= targetTier; lv++) {
      state.player.level = lv;
      tiersGained.push(lv);
      CharacterStats.recalculate(state, true);
    }
    return {
      isFirstClear,
      poweredUp: tiersGained.length > 0,
      tiersGained,
      currentTier: state.player.level
    };
  }
};

/* =========================================================================
   MODULE 6: CharacterStats — 기사 능력치 계산
   ========================================================================= */
const CharacterStats = {
  recalculate(state, healOnLevelUp = false) {
    const p = state.player;
    const lvDiff = p.level - 1;
    let maxHp = GameConfig.KNIGHT_BASE.hp + lvDiff * GameConfig.KNIGHT_PER_LEVEL.hp;
    let atk = GameConfig.KNIGHT_BASE.atk + lvDiff * GameConfig.KNIGHT_PER_LEVEL.atk;
    let def = GameConfig.KNIGHT_BASE.def + lvDiff * GameConfig.KNIGHT_PER_LEVEL.def;

    // 성장 계열 보너스 (Lv 5 이후 성장분에 적용)
    if (p.path && p.level >= GameConfig.PATH_SELECT_LEVEL) {
      const pathLevels = p.level - GameConfig.PATH_SELECT_LEVEL + 1;
      const b = GameConfig.PATH_LEVEL_BONUS[p.path];
      maxHp += pathLevels * b.hp;
      atk += pathLevels * b.atk;
      def += pathLevels * b.def;
    }

    // 성장 계열 보너스가 스탯에 반영됨

    const hpDiff = Math.max(0, maxHp - p.maxHp);
    p.maxHp = maxHp;
    p.atk = atk;
    p.def = def;

    if (healOnLevelUp) {
      p.hp = Math.min(p.maxHp, p.hp + hpDiff + Math.round(p.maxHp * 0.30));
    } else {
      p.hp = Math.min(p.maxHp, p.hp);
    }
  },

  getGuardDamageReduction(state) {
    if (state.battle.fortressActive) return 0.85;
    if (state.battle.ironGuardActive) return 0.75;
    if (state.battle.citadelGuardActive) return 0.70;
    if (state.battle.reinforcedGuardActive) return 0.55;
    return GameConfig.BASE_GUARD_DAMAGE_REDUCTION;
  },

};

/* =========================================================================
   MODULE 7: BoardSizeManager — 레벨별 퍼즐판 크기 관리
   ========================================================================= */
const BoardSizeManager = {
  getActiveSkillCommands(state) {
    const list = [];
    for (const skillId of state.player.skills) {
      const cid = `skill_${skillId}`;
      if (SkillData[skillId] && !list.includes(cid)) list.push(cid);
    }
    if (state.devForcedBlocks) {
      for (const cid of state.devForcedBlocks) {
        if (!list.includes(cid)) list.push(cid);
      }
    }
    return list;
  },

  // Lv.15, Lv.25 도달 시마다 보드 위 1번과 2번 명령이 1개씩 증가! (3→4→5, 방어는 3개 고정)
  getSlotMarkCount(level = 1) {
    let cnt = 3;
    for (const lv of GameConfig.SLOT_EXPAND_LEVELS) {
      if (level >= lv) cnt += 1;
    }
    return cnt;
  },

  buildNineCommandDeck(level = 1) {
    const slotCnt = this.getSlotMarkCount(level);
    const deck = [];
    for (let i = 0; i < slotCnt; i++) deck.push('slot1');
    for (let i = 0; i < slotCnt; i++) deck.push('slot2');
    for (let i = 0; i < 3; i++) deck.push('pearl');
    return deck;
  }
};



/* =========================================================================
   MODULE 10: PuzzleSystem — 7×6 (가로 7열 × 세로 6행 = 42칸) 6종 보석 균등 생성 + 9명령 랜덤 배치
   ========================================================================= */
const PuzzleSystem = {
  ALL_COLORS: BlockColors.map(c => c.id),

  getColorCounts(grid) {
    const counts = {};
    for (const cid of this.ALL_COLORS) counts[cid] = 0;
    const rows = grid.length;
    const cols = grid[0].length;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = grid[r][c];
        if (cell && cell.color && counts[cell.color] !== undefined) counts[cell.color]++;
      }
    }
    return counts;
  },

  wouldFormColorMatchAt(grid, r, c, colorId) {
    const rows = grid.length;
    const cols = grid[0].length;
    const same = (cell) => cell && cell.color === colorId;

    let hCount = 1;
    for (let cc = c - 1; cc >= 0 && same(grid[r][cc]); cc--) hCount++;
    for (let cc = c + 1; cc < cols && same(grid[r][cc]); cc++) hCount++;
    if (hCount >= 3) return true;

    let vCount = 1;
    for (let rr = r - 1; rr >= 0 && same(grid[rr][c]); rr--) vCount++;
    for (let rr = r + 1; rr < rows && same(grid[rr][c]); rr++) vCount++;
    return vCount >= 3;
  },

  syncCommands(grid, skillCommands = []) {
    this.randomizeAllCommands(grid, skillCommands);
  },

  // 7×6 (가로 7열 × 세로 6행 = 42칸) 보드를 6종 보석 각 7개씩 정확히 균등 생성
  createBoard(rows = GameConfig.BOARD_ROWS, cols = GameConfig.BOARD_COLS, skillCommands = []) {
    // 기존 호출 호환: createBoard(6, skillCommandsArray) 형태로 들어온 경우 처리
    if (Array.isArray(cols)) {
      skillCommands = cols;
      rows = GameConfig.BOARD_ROWS;
      cols = GameConfig.BOARD_COLS;
    }
    const total = rows * cols;
    const k = this.ALL_COLORS.length; // 6종
    const baseEach = Math.floor(total / k); // 42 / 6 = 7개씩
    const remainder = total % k;

    const colorPool = [];
    const shuffledColors = [...this.ALL_COLORS].sort(() => Math.random() - 0.5);
    for (let i = 0; i < k; i++) {
      const cnt = baseEach + (i < remainder ? 1 : 0);
      for (let j = 0; j < cnt; j++) colorPool.push(shuffledColors[i]);
    }

    for (let attempt = 0; attempt < 30; attempt++) {
      const bag = [...colorPool];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }

      const grid = Array.from({ length: rows }, () => Array(cols).fill(null));
      let ok = true;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          let pickedIdx = -1;
          for (let i = 0; i < bag.length; i++) {
            if (!this.wouldFormColorMatchAt(grid, r, c, bag[i])) {
              pickedIdx = i;
              break;
            }
          }
          if (pickedIdx === -1) { pickedIdx = 0; ok = false; }
          grid[r][c] = { color: bag.splice(pickedIdx, 1)[0], cmd: null };
        }
      }

      if (ok && this.findMatches(grid).groups.length === 0 && this.findAnyValidMove(grid)) {
        this.syncCommands(grid, skillCommands);
        return grid;
      }
    }

    const fallbackGrid = Array.from({ length: rows }, () => Array(cols).fill(null));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        fallbackGrid[r][c] = { color: colorPool[r * cols + c], cmd: null };
      }
    }
    this.ensureValidMove(fallbackGrid);
    this.eliminateResidualMatches(fallbackGrid);
    this.syncCommands(fallbackGrid, skillCommands);
    return fallbackGrid;
  },

  // 위에서 아래로 중력 낙하 + 1순위 3매치 회피 / 2순위 균등 비율 새 보석 생성
  applyGravityAndRefill(grid, skillCommands = []) {
    const rows = grid.length;
    const cols = grid[0].length;
    const droppedCells = new Set();
    const newlySpawned = new Set();
    const counts = this.getColorCounts(grid);

    for (let c = 0; c < cols; c++) {
      let writeRow = rows - 1;
      for (let r = rows - 1; r >= 0; r--) {
        if (grid[r][c] !== null) {
          if (writeRow !== r) {
            grid[writeRow][c] = grid[r][c];
            grid[r][c] = null;
            droppedCells.add(`${writeRow},${c}`);
          }
          writeRow--;
        }
      }
      for (let r = writeRow; r >= 0; r--) {
        const sortedColors = [...this.ALL_COLORS].sort((a, b) => {
          if (counts[a] !== counts[b]) return counts[a] - counts[b];
          return Math.random() - 0.5;
        });
        const safeChosen = sortedColors.find(cid => !this.wouldFormColorMatchAt(grid, r, c, cid));
        const chosen = safeChosen || sortedColors[0];
        grid[r][c] = { color: chosen, cmd: null };
        counts[chosen] = (counts[chosen] || 0) + 1;
        droppedCells.add(`${r},${c}`);
        newlySpawned.add(`${r},${c}`);
      }
    }

    this.eliminateResidualMatches(grid, newlySpawned);
    this.randomizeAllCommands(grid, skillCommands);
    return droppedCells;
  },

  randomizeAllCommands(grid, skillCommands = []) {
    const rows = grid.length;
    const cols = grid[0].length;
    const allCoords = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c]) {
          grid[r][c].cmd = null;
          allCoords.push({ r, c });
        }
      }
    }
    for (let i = allCoords.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [allCoords[i], allCoords[j]] = [allCoords[j], allCoords[i]];
    }
    const curLv = (typeof GameApp !== 'undefined' && GameApp.state && GameApp.state.player) ? GameApp.state.player.level : 1;
    const cmdList = BoardSizeManager.buildNineCommandDeck(curLv);
    for (let i = 0; i < cmdList.length && i < allCoords.length; i++) {
      const { r, c } = allCoords[i];
      grid[r][c].cmd = cmdList[i];
    }
  },

  eliminateResidualMatches(grid, newlySpawned = null) {
    const counts = this.getColorCounts(grid);
    for (let guard = 0; guard < 40; guard++) {
      const { groups } = this.findMatches(grid);
      if (groups.length === 0) break;

      for (const g of groups) {
        let targetCell = g.cells.find(pt => newlySpawned && newlySpawned.has(`${pt.r},${pt.c}`));
        if (!targetCell) targetCell = g.cells[Math.floor(g.cells.length / 2)];
        const { r, c } = targetCell;
        const oldColor = grid[r][c].color;

        const candidates = [...this.ALL_COLORS]
          .filter(cid => cid !== oldColor)
          .sort((a, b) => (counts[a] - counts[b]) || (Math.random() - 0.5));

        const safe = candidates.find(cid => !this.wouldFormColorMatchAt(grid, r, c, cid));
        const nextColor = safe || candidates[0];
        counts[oldColor] = Math.max(0, (counts[oldColor] || 1) - 1);
        grid[r][c].color = nextColor;
        counts[nextColor] = (counts[nextColor] || 0) + 1;
      }
    }
  },

  findMatches(grid) {
    const rows = grid.length;
    const cols = grid[0].length;
    const matchedSet = new Set();
    const groups = [];

    // Horizontal
    for (let r = 0; r < rows; r++) {
      let c = 0;
      while (c < cols) {
        const cell = grid[r][c];
        if (!cell) { c++; continue; }
        const col = cell.color;
        let end = c;
        while (end + 1 < cols && grid[r][end + 1] && grid[r][end + 1].color === col) end++;
        const len = end - c + 1;
        if (len >= 3) {
          const cells = [];
          for (let k = c; k <= end; k++) {
            matchedSet.add(`${r},${k}`);
            cells.push({ r, c: k });
          }
          groups.push({ color: col, count: len, cells });
        }
        c = end + 1;
      }
    }

    // Vertical
    for (let c = 0; c < cols; c++) {
      let r = 0;
      while (r < rows) {
        const cell = grid[r][c];
        if (!cell) { r++; continue; }
        const col = cell.color;
        let end = r;
        while (end + 1 < rows && grid[end + 1][c] && grid[end + 1][c].color === col) end++;
        const len = end - r + 1;
        if (len >= 3) {
          const cells = [];
          for (let k = r; k <= end; k++) {
            matchedSet.add(`${k},${c}`);
            cells.push({ r: k, c });
          }
          groups.push({ color: col, count: len, cells });
        }
        r = end + 1;
      }
    }

    return { matchedSet, groups };
  },

  findAnyValidMove(grid) {
    const rows = grid.length;
    const cols = grid[0].length;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const dirs = [[0, 1], [1, 0]];
        for (const [dr, dc] of dirs) {
          const nr = r + dr, nc = c + dc;
          if (nr < rows && nc < cols && grid[r][c].color !== grid[nr][nc].color) {
            [grid[r][c], grid[nr][nc]] = [grid[nr][nc], grid[r][c]];
            const hasMatch = this.findMatches(grid).groups.length > 0;
            [grid[r][c], grid[nr][nc]] = [grid[nr][nc], grid[r][c]];
            if (hasMatch) return [{ r, c }, { r: nr, c: nc }];
          }
        }
      }
    }
    return null;
  },

  ensureValidMove(grid) {
    const rows = grid.length;
    const cols = grid[0].length;
    for (let attempt = 0; attempt < 25; attempt++) {
      const flat = grid.flat();
      for (let i = flat.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [flat[i], flat[j]] = [flat[j], flat[i]];
      }
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          grid[r][c] = flat[r * cols + c];
        }
      }
      if (this.findMatches(grid).groups.length === 0 && this.findAnyValidMove(grid)) {
        return grid;
      }
    }
    const c0 = grid[0][0].color;
    grid[0][1].color = c0;
    grid[1][2].color = c0;
    if (grid[0][2].color === c0) {
      grid[0][2].color = this.ALL_COLORS.find(x => x !== c0);
    }
    return grid;
  }
};
