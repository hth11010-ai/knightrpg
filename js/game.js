'use strict';

/* =========================================================================
   MODULE 11: GameState & BattleSystem — 전체 전투/성장/저장 관리
   ========================================================================= */
const GameApp = {
  state: null,
  busy: false,
  selectedCell: null,
  pointerStart: null,
  hintPair: null,
  idleHintTimer: null,
  devModeUnlocked: false,
  pendingChoices: [], // 레벨업 후 순차적으로 띄울 모달 큐 ('path' | {type:'skill', level})

  createInitialState(mode) {
    const st = {
      mode,
      wave: 1,
      clearedStages: [],
      player: {
        level: 1,
        exp: 0,
        maxHp: GameConfig.KNIGHT_BASE.hp,
        hp: GameConfig.KNIGHT_BASE.hp,
        atk: GameConfig.KNIGHT_BASE.atk,
        def: GameConfig.KNIGHT_BASE.def,
        path: null,       // 'attack' | 'defense' | 'magic'
        skills: [],       // array of SkillData ids
        skillHistory: [], // [{ level: 10, skillId: '...' }]
        equippedSlots: ['sword', 'shield'], // 1번 슬롯, 2번 슬롯 지정 명령 (중복 가능)
        shieldPool: 0
      },
      battle: {
        turn: 'player',
        guardActive: false,
        reinforcedGuardActive: false,
        citadelGuardActive: false,
        ironGuardActive: false,
        fortressActive: false,
        counterActive: false,
        counterAoeActive: false,
        nextTurnBonusMoves: 0,     // 진주 실행 횟수만큼 다음 턴 이동 수 +1 누적 (1회→2이동, 2회→3이동, 3회→4이동)
        movesLeftThisTurn: 1,      // 이번 턴 남은 이동 횟수 (기본 1, 방어 다음 턴 2)
        totalMovesThisTurn: 1,
        slotChangedThisTurn: false,
        targetIndex: 0
      },
      board: [],
      monsters: [],
      devForcedBlocks: []
    };
    st.monsters = StageData.createStageMonsters(1);
    st.board = PuzzleSystem.createBoard(6, BoardSizeManager.getActiveSkillCommands(st));
    return st;
  },

  saveGame() {
    if (!this.state) return;
    const key = GameConfig.MODE_SETTINGS[this.state.mode].saveKey;
    try {
      localStorage.setItem(key, JSON.stringify(this.state));
    } catch (_) {}
  },

  loadGame(mode) {
    const key = GameConfig.MODE_SETTINGS[mode].saveKey;
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.player || !parsed.board) return null;
      return parsed;
    } catch (_) {
      return null;
    }
  },

  startMode(mode) {
    SoundEngine.init();
    try {
      if (screen.orientation && screen.orientation.lock) {
        screen.orientation.lock('landscape').catch(() => {});
      }
    } catch (_) {}
    const saved = this.loadGame(mode);
    if (saved) {
      this.state = saved;
      
      if (!this.state.board || this.state.board.length !== GameConfig.BOARD_ROWS || !this.state.board[0] || this.state.board[0].length !== GameConfig.BOARD_COLS || !this.state.board[0][0] || !BlockColorMap[this.state.board[0][0].color]) {
        this.state.board = PuzzleSystem.createBoard(6, BoardSizeManager.getActiveSkillCommands(this.state));
      }
      if (!Array.isArray(this.state.player.equippedSlots) || this.state.player.equippedSlots.length !== 2) {
        this.state.player.equippedSlots = ['sword', 'shield'];
      }
      if (this.state.player.path === 'magic') this.state.player.path = 'attack';
      this.state.player.skills = (this.state.player.skills || []).filter(id => !!SkillData[id]);
      this.syncAutoEquippedSlots(this.state);
      if (typeof this.state.battle.slotChangedThisTurn !== 'boolean') this.state.battle.slotChangedThisTurn = false;
      if (typeof this.state.battle.nextTurnBonusMoves !== 'number') this.state.battle.nextTurnBonusMoves = 0;
      // 구버전 보드에 shield/potion 등 예전 마크가 남아있으면 1번/2번/진주로 즉시 갱신
      const hasLegacyMark = this.state.board && this.state.board.flat().some(c => c && c.cmd && !['slot1', 'slot2', 'pearl'].includes(c.cmd));
      if (hasLegacyMark) PuzzleSystem.randomizeAllCommands(this.state.board);
      if (typeof this.state.battle.movesLeftThisTurn !== 'number') {
        this.state.battle.nextTurnBonusMoves = 0;
        this.state.battle.movesLeftThisTurn = 1;
        this.state.battle.totalMovesThisTurn = 1;
      }
      CharacterStats.recalculate(this.state, false);
    } else {
      this.state = this.createInitialState(mode);
    }

    this.busy = false;
    this.selectedCell = null;
    this.hintPair = null;
    this.pendingChoices = [];

    if (!this.state.clearedStages) this.state.clearedStages = [];
    document.getElementById('title-screen').classList.add('hidden');
    this.saveGame();
    this.openStageSelect();
  },

  openStageSelect() {
    this.clearIdleHintTimer();
    this.busy = false;
    document.getElementById('modal-ending').classList.add('hidden');
    document.getElementById('modal-victory').classList.add('hidden');
    document.getElementById('modal-defeat').classList.add('hidden');
    document.getElementById('game-shell').classList.add('hidden');
    UIManager.renderStageSelect(this.state);
    document.getElementById('stage-select-screen').classList.remove('hidden');
  },

  startStage(stageId) {
    const st = this.state;
    document.getElementById('modal-ending').classList.add('hidden');
    st.wave = stageId;
    st.player.hp = st.player.maxHp;
    st.player.shieldPool = 0;
    st.battle.guardActive = false;
    st.battle.reinforcedGuardActive = false;
    st.battle.citadelGuardActive = false;
    st.battle.ironGuardActive = false;
    st.battle.fortressActive = false;
    st.battle.counterActive = false;
    st.battle.counterAoeActive = false;
    st.battle.nextTurnBonusMoves = 0;
    st.battle.movesLeftThisTurn = 1;
    st.battle.totalMovesThisTurn = 1;
    st.battle.slotChangedThisTurn = false;

    st.battle.turn = 'player';
    st.battle.targetIndex = 0;
    this.syncAutoEquippedSlots(st);
    st.monsters = StageData.createStageMonsters(stageId, false);
    st.board = PuzzleSystem.createBoard(6, BoardSizeManager.getActiveSkillCommands(st));

    this.busy = false;
    this.selectedCell = null;
    this.hintPair = null;

    document.getElementById('stage-select-screen').classList.add('hidden');
    document.getElementById('modal-victory').classList.add('hidden');
    document.getElementById('modal-defeat').classList.add('hidden');
    document.getElementById('game-shell').classList.remove('hidden');

    const devPanel = document.getElementById('dev-panel');
    if (st.mode === 'dev' && !st.devPanelClosed && GameConfig.ENABLE_DEV_TEST_MODE) {
      devPanel.classList.remove('hidden');
    } else {
      devPanel.classList.add('hidden');
    }

    const stg = StageData.getStage(stageId);
    AssetRenderer.setStageBackground(stageId);
    UIManager.renderAll(st);
    this.saveGame();
    this.resetIdleHintTimer();
  },

  async handleCellInteraction(r, c) {
    if (this.busy || this.state.battle.turn !== 'player') return;
    this.hintPair = null;
    this.resetIdleHintTimer();

    if (!this.selectedCell) {
      this.selectedCell = { r, c };
      SoundEngine.playSelect();
      UIManager.renderBoard(this.state, this.selectedCell, null);
      return;
    }

    if (this.selectedCell.r === r && this.selectedCell.c === c) {
      this.selectedCell = null;
      UIManager.renderBoard(this.state, null, null);
      return;
    }

    const dr = Math.abs(this.selectedCell.r - r);
    const dc = Math.abs(this.selectedCell.c - c);
    if (dr + dc === 1) {
      const from = this.selectedCell;
      this.selectedCell = null;
      await this.trySwap(from.r, from.c, r, c);
    } else {
      this.selectedCell = { r, c };
      SoundEngine.playSelect();
      UIManager.renderBoard(this.state, this.selectedCell, null);
    }
  },

  async trySwap(r1, c1, r2, c2) {
    if (this.busy) return;
    this.clearIdleHintTimer();
    this.hintPair = null;
    this.busy = true;
    const st = this.state;
    const grid = st.board;

    SoundEngine.playSwap();
    [grid[r1][c1], grid[r2][c2]] = [grid[r2][c2], grid[r1][c1]];
    UIManager.renderBoard(st, null, null);

    // 방어 보상 연속 이동 턴의 중간 이동: 발동 없이 위치만 이동하고 다음 이동 안내 메시지 출력!
    if (st.battle.movesLeftThisTurn > 1) {
      st.battle.movesLeftThisTurn -= 1;
      UIManager.toast(`⚡ 한 번 더 이동하세요! (남은 이동 ${st.battle.movesLeftThisTurn}회)`, 'info');
      UIManager.renderAll(st);
      this.busy = false;
      this.resetIdleHintTimer();
      return;
    }

    // 최종 이동(일반 1회 이동 또는 2회 이동 중 마지막 이동) 후 보드 결과 판정
    const matchCheck = PuzzleSystem.findMatches(grid);
    if (matchCheck.groups.length === 0) {
      await this.delay(170);
      SoundEngine.playInvalid();
      [grid[r1][c1], grid[r2][c2]] = [grid[r2][c2], grid[r1][c1]];
      UIManager.renderBoard(st, null, null);
      UIManager.toast('같은 색깔 블록 3개 이상이 연결되어야 깨집니다.', 'warn');
      this.busy = false;
      this.resetIdleHintTimer();
      return;
    }

    await this.resolveMatchChain();
  },

  async resolveMatchChain() {
    const st = this.state;
    const grid = st.board;
    const skillCmds = BoardSizeManager.getActiveSkillCommands(st);

    let combo = 0;
    const commandQueue = [];
    let matchedTilesCount = 0;

    // 1회 조작 = 1회 매치 판정 + 중력 낙하 리필 (낙하 후 3매치 잔존 0% 보장)
    const { matchedSet, groups } = PuzzleSystem.findMatches(grid);
    if (groups.length > 0) {
      combo = 1;
      SoundEngine.playMatch(groups.length);
      const maxLen = Math.max(...groups.map(g => g.count));
      if (groups.length >= 2 || maxLen >= 4) combo = 2;

      matchedTilesCount = matchedSet.size;

      // 깨지는 보석들을 (행 → 열) 순서대로 스캔해 안에 들어있는 모든 명령을 순서대로 큐에 수집!
      const sortedKeys = Array.from(matchedSet).sort((a, b) => {
        const [r1, c1] = a.split(',').map(Number);
        const [r2, c2] = b.split(',').map(Number);
        return r1 !== r2 ? r1 - r2 : c1 - c2;
      });
      for (const key of sortedKeys) {
        const [r, c] = key.split(',').map(Number);
        const cell = grid[r][c];
        if (cell && cell.cmd) {
          if (cell.cmd === 'slot1') commandQueue.push(st.player.equippedSlots[0] || 'sword');
          else if (cell.cmd === 'slot2') commandQueue.push(st.player.equippedSlots[1] || 'shield');
          else commandQueue.push(cell.cmd);
        }
      }

      // 깨지는 연출
      UIManager.animatePopCells(matchedSet);
      await this.delay(320);

      // 깨진 칸 비우기
      for (const key of matchedSet) {
        const [r, c] = key.split(',').map(Number);
        grid[r][c] = null;
      }

      // 위에서 아래로 중력 낙하 + 3매치 잔존 완전 제거 + 균등 비율 유지
      const dropped = PuzzleSystem.applyGravityAndRefill(grid, skillCmds);
      UIManager.renderBoard(st, null, dropped);
      await this.delay(380);
    }

    // Check dead board
    if (!PuzzleSystem.findAnyValidMove(grid)) {
      PuzzleSystem.ensureValidMove(grid);
      PuzzleSystem.eliminateResidualMatches(grid);
      UIManager.toast('가능한 3매치가 없어 6종 보석판을 재배치했습니다!', 'info');
      UIManager.renderBoard(st, null, null);
    }

    // 깨진 블록 안에 있던 모든 명령을 하나씩 순차적으로 발동!
    await this.executePlayerActions(commandQueue, combo, matchedTilesCount);
  },

  getActiveTarget() {
    const aliveList = this.state.monsters.filter(m => m.alive);
    if (aliveList.length === 0) return null;
    const cur = this.state.monsters[this.state.battle.targetIndex];
    if (cur && cur.alive) return cur;
    const idx = this.state.monsters.findIndex(m => m.alive);
    this.state.battle.targetIndex = idx;
    return this.state.monsters[idx];
  },

  calcDamage(baseMult, target, opts = {}) {
    const p = this.state.player;
    let dmg = p.atk * baseMult;

    let enemyDef = target.def;
    if (target.defBreakTurns > 0) {
      const breakPct = target.defBreakPct || 0.30;
      enemyDef *= (1 - breakPct);
    }
    if (opts.ignoreDef) enemyDef = 0;

    dmg = Math.max(4, dmg - enemyDef * 0.65);

    const hasComboBonus = !!(opts.combo && opts.combo >= 2);
    if (hasComboBonus) dmg *= 1.20;

    const isCrit = Math.random() < 0.10;
    if (isCrit) dmg *= 1.45;

    return { amount: Math.round(dmg), isCrit, hasComboBonus };
  },

  applyAttackSkillSustain(tier, totalDmgDealt) {
    if (tier < 2 || totalDmgDealt <= 0) return;
    const p = this.state.player;
    const leechRate = tier >= 3 ? 0.20 : 0.15;
    const maxHeal = Math.round(p.maxHp * (tier >= 3 ? 0.15 : 0.12));
    const healAmt = Math.min(maxHeal, Math.max(4, Math.round(totalDmgDealt * leechRate)));
    p.hp = Math.min(p.maxHp, p.hp + healAmt);
    UIManager.spawnFloatText('knight', `🩸+${healAmt} HP`, 'text-emerald-300');
    if (tier >= 3) {
      const sh = Math.round(p.maxHp * 0.10);
      p.shieldPool = Math.min(Math.round(p.maxHp * 0.70), p.shieldPool + sh);
      UIManager.spawnFloatText('knight', `🛡️+${sh} 투지`, 'text-amber-300');
    }
  },

  async executePlayerActions(commandQueue, combo, matchedTilesCount = 0) {
    const st = this.state;
    const p = st.player;

    // ============================================================
    // 0) 모든 회복은 순수하게 '깨진 블록 개수'를 기준으로 자동 발동!
    //    3개: 4% / 4개: 8% / 5개: 12% / 6개: 16% / 7개+: 20%
    // ============================================================
    if (matchedTilesCount >= 3) {
      const healPct = Math.min(0.22, 0.04 * (matchedTilesCount - 2));
      const healAmt = Math.max(4, Math.round(p.maxHp * healPct));
      p.hp = Math.min(p.maxHp, p.hp + healAmt);
      SoundEngine.playHeal();
      UIManager.spawnEffect('knight', 'fx_potion_heal_sheet');
      UIManager.spawnFloatText('knight', `+${healAmt} HP (${matchedTilesCount}매치)`, 'text-emerald-300');
      if (!commandQueue || commandQueue.length === 0) {
        UIManager.showActionCutin(`✨ ${matchedTilesCount}매치 체력 회복!`, `HP +${healAmt} 회복 (${Math.round(healPct * 100)}%)`, 'heal', 'mark_pearl');
        UIManager.renderAll(st);
        await this.delay(700);
      } else {
        UIManager.renderAll(st);
        await this.delay(340);
      }
    }

    if (!commandQueue || commandQueue.length === 0) {
      st.battle.movesLeftThisTurn = 0;
      st.battle.turn = 'enemy';
      UIManager.renderAll(st);
      await this.delay(420);
      await this.executeEnemyTurn();
      return;
    }

    const totalCmds = commandQueue.length;

    // 깨진 블록 안에 들어있던 모든 명령(1번 슬롯, 2번 슬롯, 진주)을 순서대로 하나씩 발동!
    for (let i = 0; i < totalCmds; i++) {
      const cmd = commandQueue[i];
      const stepBadge = totalCmds > 1 ? `[${i + 1}/${totalCmds}] ` : '';

      const allDead = st.monsters.every(m => !m.alive);
      const isUtility = cmd === 'pearl' || cmd === 'shield' || (cmd.startsWith('skill_') && SkillData[cmd.slice(6)] && SkillData[cmd.slice(6)].path === 'defense' && cmd !== 'skill_def_3d');
      if (allDead && !isUtility) break;

      // --- A) 흰색 진주 (다음 턴 이동 횟수 +1 추가 전용!) ---
      if (cmd === 'pearl') {
        st.battle.nextTurnBonusMoves = (st.battle.nextTurnBonusMoves || 0) + 1;
        const nextMoves = 1 + st.battle.nextTurnBonusMoves;
        UIManager.showActionCutin(`${stepBadge}⚪ 진주 발동!`, `다음 턴 ${nextMoves}회 연속 이동 예약!`, 'defense', 'mark_pearl');
        SoundEngine.playGuard();
        UIManager.spawnFloatText('knight', `⚪ 다음 턴 ${nextMoves}회 이동!`, 'text-white');
        UIManager.renderAll(st);
        await this.delay(760);
        continue;
      }

      // --- B) 기본 방어 (1번/2번 슬롯 장착 명령 — 순수 방어 + 보호막!) ---
      if (cmd === 'shield') {
        st.battle.guardActive = true;
        const sh = Math.round(p.maxHp * 0.10);
        p.shieldPool = Math.min(Math.round(p.maxHp * 0.7), p.shieldPool + sh);
        const drPct = Math.round(CharacterStats.getGuardDamageReduction(st) * 100);
        UIManager.showActionCutin(`${stepBadge}🛡️ 방어 발동!`, `피해 ${drPct}% 감소 · 보호막 +${sh}`, 'defense', 'cmd_shield');
        SoundEngine.playGuard();
        UIManager.spawnEffect('knight', 'fx_shield_block_sheet');
        UIManager.spawnFloatText('knight', `🛡️ 방어 ${drPct}%`, 'text-sky-300');
        UIManager.renderAll(st);
        await this.delay(820);
        continue;
      }

      // --- C) 기본 공격 (검) ---
      if (cmd === 'sword') {
        const target = this.getActiveTarget();
        if (!target) break;
        const res = this.calcDamage(1.0, target, { combo });
        const tag = [res.hasComboBonus ? '콤보+20%' : '', res.isCrit ? '치명타!' : ''].filter(Boolean).join(' ');
        UIManager.showActionCutin(`${stepBadge}⚔️ 기본 공격!`, `${target.name}에게 ${res.amount} 피해!${res.hasComboBonus ? ' (콤보+20%)' : ''}`, 'attack', 'cmd_sword');
        await this.delay(220);
        UIManager.triggerKnightAnim('anim-knight-attack');
        SoundEngine.playAttack();
        UIManager.triggerArenaShake();
        await this.delay(220);
        UIManager.spawnEffect(target.uid, 'fx_sword_slash_sheet');
        this.applyDamageToMonster(target, res.amount, tag, 'text-amber-300');
        UIManager.renderAll(st);
        await this.delay(720);
        continue;
      }

      // --- D) 습득 스킬 명령 (공격형 7종 / 방어형 7종) ---
      if (cmd.startsWith('skill_')) {
        const skillId = cmd.slice(6);
        const skInfo = SkillData[skillId];
        if (!skInfo) continue;

        // ===================== 공격형 스킬 =====================
        if (skInfo.path === 'attack') {
          if (skillId === 'atk_3b') {
            const alive = st.monsters.filter(m => m.alive);
            UIManager.showActionCutin(`${stepBadge}🌀 회전 베기!`, '모든 몬스터에게 175% 광역 검격!', 'attack', skInfo.iconAsset);
            await this.delay(220);
            UIManager.triggerKnightAnim('anim-knight-attack');
            SoundEngine.playAttack();
            UIManager.triggerArenaShake();
            await this.delay(220);
            let totalDealt = 0;
            for (const m of alive) {
              const res = this.calcDamage(1.75, m, { combo });
              totalDealt += res.amount;
              UIManager.spawnEffect(m.uid, 'fx_sword_slash_sheet');
              this.applyDamageToMonster(m, res.amount, '🌀회전베기', 'text-rose-300');
            }
            this.applyAttackSkillSustain(skInfo.tier, totalDealt);
            UIManager.renderAll(st);
            await this.delay(760);
          } else if (skillId === 'atk_2a' || skillId === 'atk_3a') {
            const hits = skillId === 'atk_3a' ? [0.95, 0.95, 0.95] : [1.20, 0.85];
            const target = this.getActiveTarget();
            if (!target) break;
            UIManager.showActionCutin(`${stepBadge}${skInfo.icon} ${skInfo.name}!`, `${hits.length}연속 검격!`, 'attack', skInfo.iconAsset);
            await this.delay(220);
            let totalDealt = 0;
            for (let h = 0; h < hits.length; h++) {
              const curT = this.getActiveTarget();
              if (!curT) break;
              const res = this.calcDamage(hits[h], curT, { combo });
              totalDealt += res.amount;
              UIManager.triggerKnightAnim('anim-knight-attack');
              SoundEngine.playAttack();
              if (h === 0) UIManager.triggerArenaShake();
              await this.delay(180);
              UIManager.spawnEffect(curT.uid, 'fx_sword_slash_sheet');
              this.applyDamageToMonster(curT, res.amount, `${h + 1}타!`, 'text-orange-300');
              UIManager.renderAll(st);
              await this.delay(340);
            }
            this.applyAttackSkillSustain(skInfo.tier, totalDealt);
            UIManager.renderAll(st);
            await this.delay(300);
          } else {
            const target = this.getActiveTarget();
            if (!target) break;
            let mult = 1.65;
            let ignoreDef = false;
            if (skillId === 'atk_2b') { mult = 1.65; ignoreDef = true; }
            else if (skillId === 'atk_3c') {
              mult = (target.hp / target.maxHp <= 0.5) ? 3.00 : 2.40;
              ignoreDef = true;
            } else if (skillId === 'atk_3d') { mult = 2.10; }

            const res = this.calcDamage(mult, target, { combo, ignoreDef });
            UIManager.showActionCutin(`${stepBadge}${skInfo.icon} ${skInfo.name}!`, `${target.name}에게 ${res.amount} 피해!`, 'attack', skInfo.iconAsset);
            await this.delay(220);
            UIManager.triggerKnightAnim('anim-knight-attack');
            SoundEngine.playAttack();
            UIManager.triggerArenaShake();
            await this.delay(220);
            UIManager.spawnEffect(target.uid, 'fx_sword_slash_sheet');
            this.applyDamageToMonster(target, res.amount, `${skInfo.name}!`, 'text-orange-400');

            if (skillId === 'atk_2b') {
              target.defBreakTurns = 2;
              target.defBreakPct = 0.30;
              target.defBreakJustApplied = true;
            } else if (skillId === 'atk_3d') {
              st.monsters.filter(m => m.alive).forEach(m => {
                m.defBreakTurns = 3;
                m.defBreakPct = 0.40;
                m.defBreakJustApplied = true;
              });
            }
            this.applyAttackSkillSustain(skInfo.tier, res.amount);

            UIManager.renderAll(st);
            await this.delay(720);
          }
          continue;
        }

        // ===================== 방어형 스킬 (회복/이동보너스 없음 · 순수 방어/보호막/반격/약화) =====================
        if (skInfo.path === 'defense') {
          st.battle.guardActive = true;
          let sub = '방어 태세 발동!';

          if (skillId === 'def_1') {
            st.battle.reinforcedGuardActive = true;
            const sh = Math.round(p.maxHp * 0.24);
            p.shieldPool = Math.min(Math.round(p.maxHp * 0.75), p.shieldPool + sh);
            sub = `피해감소 55% · 보호막 +${sh}`;
            UIManager.spawnFloatText('knight', `보호막 +${sh}`, 'text-cyan-300');
          } else if (skillId === 'def_2a') {
            st.battle.ironGuardActive = true;
            const sh = Math.round(p.maxHp * 0.30);
            p.shieldPool = Math.min(Math.round(p.maxHp * 0.80), p.shieldPool + sh);
            sub = `피해감소 75% · 보호막 +${sh}`;
            UIManager.spawnFloatText('knight', `철벽 보호막 +${sh}`, 'text-sky-300');
          } else if (skillId === 'def_2b') {
            st.battle.counterActive = true;
            const sh = Math.round(p.maxHp * 0.18);
            p.shieldPool = Math.min(Math.round(p.maxHp * 0.75), p.shieldPool + sh);
            sub = `보호막 +${sh} · 피격 시 125% 반격!`;
            UIManager.spawnFloatText('knight', '🔁 반격 준비!', 'text-sky-300');
          } else if (skillId === 'def_3a') {
            st.battle.fortressActive = true;
            const sh = Math.round(p.maxHp * 0.45);
            p.shieldPool = Math.min(Math.round(p.maxHp * 0.90), p.shieldPool + sh);
            sub = `DR 85% · 초대형 보호막 +${sh}`;
            UIManager.spawnFloatText('knight', `💎 절대 요새 +${sh}!`, 'text-cyan-300');
          } else if (skillId === 'def_3b') {
            st.battle.citadelGuardActive = true;
            const sh = Math.round(p.maxHp * 0.32);
            p.shieldPool = Math.min(Math.round(p.maxHp * 0.85), p.shieldPool + sh);
            st.monsters.filter(m => m.alive).forEach(m => { m.atkWeakenTurns = 3; });
            sub = `DR 70% · 보호막 +${sh} · 적 ATK 3턴 -35%!`;
            UIManager.spawnFloatText('knight', '🏯 적 공격력 약화!', 'text-sky-300');
          } else if (skillId === 'def_3c') {
            st.battle.counterActive = true;
            st.battle.counterAoeActive = true;
            const sh = Math.round(p.maxHp * 0.24);
            p.shieldPool = Math.min(Math.round(p.maxHp * 0.80), p.shieldPool + sh);
            sub = `보호막 +${sh} · 피격 시 전체 150% 광역 반격!`;
            UIManager.spawnFloatText('knight', '⚖️ 심판의 반격!', 'text-amber-300');
          } else if (skillId === 'def_3d') {
            const target = this.getActiveTarget();
            if (target) {
              const bashDmg = Math.max(12, Math.round(p.def * 2.8 + p.atk * 1.2 - target.def * 0.5));
              UIManager.triggerKnightAnim('anim-knight-attack');
              UIManager.triggerArenaShake();
              UIManager.spawnEffect(target.uid, 'fx_sword_slash_sheet');
              this.applyDamageToMonster(target, bashDmg, '🏇돌진!', 'text-sky-300');
              target.defBreakTurns = 2;
              target.defBreakPct = 0.30;
              target.defBreakJustApplied = true;
              sub = `방패 강타 ${bashDmg} + 방깎 + 방어!`;
            }
          }

          UIManager.showActionCutin(`${stepBadge}${skInfo.icon} ${skInfo.name}!`, sub, 'defense', skInfo.iconAsset);
          SoundEngine.playGuard();
          UIManager.spawnEffect('knight', 'fx_shield_block_sheet');
          UIManager.renderAll(st);
          await this.delay(820);
          continue;
        }
      }
    }

    UIManager.renderAll(st);

    if (st.monsters.every(m => !m.alive)) {
      await this.handleWaveVictory();
      return;
    }

    st.battle.movesLeftThisTurn = 0;
    st.battle.turn = 'enemy';
    UIManager.renderAll(st);
    await this.delay(520);
    await this.executeEnemyTurn();
  },

  applyDamageToMonster(monster, amount, prefix, colorClass) {
    monster.hp = Math.max(0, monster.hp - amount);
    UIManager.triggerMonsterAnim(monster.uid, 'anim-hit');
    UIManager.spawnFloatText(monster.uid, `${prefix ? prefix + ' ' : ''}-${amount}`, colorClass);
    if (monster.hp <= 0) {
      monster.alive = false;
    }
  },

  async executeEnemyTurn() {
    const st = this.state;
    const p = st.player;
    const aliveMonsters = st.monsters.filter(m => m.alive);

    for (const m of aliveMonsters) {
      if (p.hp <= 0) break;
      if (!m.alive) continue; // 광역 반격 등으로 이미 쓰러진 몬스터는 공격하지 않음

      // 몬스터 공격 실행 (보스는 묵직한 준비→강타 임팩트 타이밍 동기화!)
      UIManager.triggerMonsterAnim(m.uid, 'anim-monster-attack');
      await this.delay(m.isBoss ? 340 : 220);
      SoundEngine.playHit();
      if (m.isBoss) UIManager.triggerArenaShake();

      let rawAtk = m.atk;
      if (m.isBoss) {
        m.bossTurnCount = (m.bossTurnCount || 0) + 1;
        if (m.chargingHeavy) {
          rawAtk *= 1.65;
          m.chargingHeavy = false;
          UIManager.showActionCutin(`💥 ${m.name} 강공격!`, '강력한 일격이 쏟아집니다!', 'attack', 'cmd_slash');
          UIManager.triggerArenaShake();
        }
      }
      if (m.atkWeakenTurns > 0) { rawAtk *= 0.65; m.atkWeakenTurns -= 1; }
      if (m.defBreakJustApplied) {
        m.defBreakJustApplied = false;
      } else if (m.defBreakTurns > 0) {
        m.defBreakTurns -= 1;
      }

      let dmg = Math.max(3, rawAtk - p.def * 0.55);


      // 방어 모드 적용
      if (st.battle.guardActive) {
        const dr = CharacterStats.getGuardDamageReduction(st);
        dmg *= (1 - dr);
      }

      let finalDmg = Math.max(1, Math.round(dmg));

      // 보호막 먼저 차감
      if (p.shieldPool > 0) {
        const absorbed = Math.min(p.shieldPool, finalDmg);
        p.shieldPool -= absorbed;
        finalDmg -= absorbed;
        if (absorbed > 0) {
          UIManager.spawnFloatText('knight', `보호막 -${absorbed}`, 'text-cyan-300');
        }
      }

      if (finalDmg > 0) {
        p.hp = Math.max(0, p.hp - finalDmg);
        UIManager.spawnEffect('knight', 'fx_hit_spark_sheet');
        UIManager.triggerKnightAnim('anim-hit');
        UIManager.spawnFloatText('knight', `-${finalDmg}`, 'text-rose-400');
      }


      // 반격 태세 / 심판의 반격 발동
      if (st.battle.guardActive && st.battle.counterActive && p.hp > 0) {
        await this.delay(200);
        if (st.battle.counterAoeActive) {
          const counterDmg = Math.max(10, Math.round((p.atk + p.def) * 1.50));
          for (const enemy of st.monsters.filter(x => x.alive)) {
            UIManager.spawnEffect(enemy.uid, 'fx_sword_slash_sheet');
            this.applyDamageToMonster(enemy, counterDmg, '⚖️심판반격', 'text-amber-300');
          }
        } else if (m.alive) {
          const counterDmg = Math.max(8, Math.round((p.atk + p.def) * 1.25));
          UIManager.spawnEffect(m.uid, 'fx_sword_slash_sheet');
          this.applyDamageToMonster(m, counterDmg, '🔁반격', 'text-sky-300');
        }
      }

      if (m.isBoss && m.alive && (m.bossTurnCount % 3 === 2)) {
        m.chargingHeavy = true;
        UIManager.spawnFloatText(m.uid, '⚠️ 강공격 준비!', 'text-rose-400');
      }
      UIManager.renderAll(st);
      await this.delay(680);
    }

    // 방어 상태 종료
    st.battle.guardActive = false;
    st.battle.reinforcedGuardActive = false;
    st.battle.citadelGuardActive = false;
    st.battle.ironGuardActive = false;
    st.battle.fortressActive = false;
    st.battle.counterActive = false;
    st.battle.counterAoeActive = false;

    // 반격/화상으로 몬스터가 전멸했는지 체크
    if (st.monsters.every(m => !m.alive)) {
      await this.handleWaveVictory();
      return;
    }

    // 패배 체크
    if (p.hp <= 0) {
        this.clearIdleHintTimer();
      this.busy = false;
      document.getElementById('modal-defeat').classList.remove('hidden');
      this.saveGame();
      return;
    }

    // 다시 플레이어 턴 (이전 턴 방어 횟수만큼 이동 수 증가: 1회→2이동, 2회→3이동, 3회→4이동!)
    st.battle.turn = 'player';
    st.battle.slotChangedThisTurn = false;
    const bonus = st.battle.nextTurnBonusMoves || 0;
    st.battle.nextTurnBonusMoves = 0;
    if (bonus > 0) {
      const totalM = 1 + bonus;
      st.battle.totalMovesThisTurn = totalM;
      st.battle.movesLeftThisTurn = totalM;
      UIManager.toast(`⚪ 진주 보상! 총 ${totalM}회 연속 이동이 가능합니다. 한 번 더 이동하세요!`, 'success');
    } else {
      st.battle.totalMovesThisTurn = 1;
      st.battle.movesLeftThisTurn = 1;
      }
    UIManager.renderAll(st);
    this.saveGame();
    this.busy = false;
    this.resetIdleHintTimer();
  },

  async handleWaveVictory() {
    const st = this.state;
    const prevTier = st.player.level;
    const res = FloorProgressSystem.onFloorCleared(st, st.wave);

    UIManager.renderAll(st);

    if (res.poweredUp) {
      SoundEngine.playLevelUp();
      UIManager.showLevelUpBanner();
      await this.delay(850);

      for (const floorTier of res.tiersGained) {
        if (floorTier === GameConfig.PATH_SELECT_LEVEL && !st.player.path) {
          this.pendingChoices.push({ type: 'path', level: floorTier });
        }
        if (GameConfig.SLOT_EXPAND_LEVELS.includes(floorTier)) {
          const cnt = BoardSizeManager.getSlotMarkCount(floorTier);
          UIManager.toast(`🎉 ${floorTier}층 도달! 보드 위 1번·2번 명령이 각각 ${cnt}개로 늘어났습니다!`, 'success');
          PuzzleSystem.randomizeAllCommands(st.board);
        }
        if (GameConfig.SKILL_SELECT_LEVELS.includes(floorTier)) {
          this.pendingChoices.push({ type: 'skill', level: floorTier });
        }
      }
    } else {
      await this.delay(550);
    }

    st.battle.guardActive = false;
    st.battle.reinforcedGuardActive = false;
    st.battle.citadelGuardActive = false;
    st.battle.ironGuardActive = false;
    st.battle.fortressActive = false;
    st.battle.counterActive = false;
    st.battle.counterAoeActive = false;
    st.battle.nextTurnBonusMoves = 0;
    st.battle.turn = 'player';

    this.lastVictoryInfo = {
      stageId: st.wave,
      poweredUp: res.poweredUp,
      prevTier,
      newTier: res.currentTier
    };
    UIManager.renderAll(st);
    this.saveGame();

    this.pendingChoices.push({ type: 'victory' });
    this.processNextChoiceModal();
  },

  processNextChoiceModal() {
    if (this.pendingChoices.length === 0) {
      this.busy = false;
      UIManager.renderAll(this.state);
      this.saveGame();
      return;
    }
    const next = this.pendingChoices.shift();
    if (next.type === 'path') {
      document.getElementById('modal-path').classList.remove('hidden');

    } else if (next.type === 'skill') {
      this.openSkillSelectionModal(next.level);
    } else if (next.type === 'victory') {
      this.showVictoryModal();
    }
  },

  selectPath(pathId) {
    this.state.player.path = pathId;
    CharacterStats.recalculate(this.state, false);
    document.getElementById('modal-path').classList.add('hidden');
    const baseId = pathId === 'defense' ? 'def_1' : 'atk_1';
    const baseSk = SkillData[baseId];
    if (!this.state.player.skillHistory) this.state.player.skillHistory = [];
    if (baseSk && !this.state.player.skills.includes(baseId)) {
      this.state.player.skills.push(baseId);
      this.state.player.skillHistory.push({ level: 5, skillId: baseId });
    }
    this.syncAutoEquippedSlots(this.state);
    UIManager.renderAll(this.state);
    const slotLabel = pathId === 'defense' ? '2번 방어' : '1번 공격';
    UIManager.toast(`성장 계열 [${PATH_NAMES[pathId]}] 확정! [${baseSk ? baseSk.name : ''}] → ${slotLabel} 슬롯 자동 적용!`, 'success');
    SoundEngine.playLevelUp();
    this.processNextChoiceModal();
  },

  openSkillSelectionModal(triggerLevel) {
    const st = this.state;
    this.currentSkillTriggerLevel = triggerLevel;
    const owned = new Set(st.player.skills);
    const myPath = st.player.path || 'attack';
    const targetTier = triggerLevel >= 25 ? 3 : 2;

    // 선택한 계열의 해당 단계(Lv.20=2단계, Lv.30=3단계) 중 선행 스킬을 보유한 2가지 제시!
    let choices = Object.values(SkillData).filter(
      s => s.path === myPath && s.tier === targetTier && !owned.has(s.id) && (!s.prereq || owned.has(s.prereq))
    );
    if (choices.length === 0) {
      choices = Object.values(SkillData).filter(
        s => s.path === myPath && !owned.has(s.id) && (!s.prereq || owned.has(s.prereq))
      ).slice(0, 2);
    }
    if (choices.length === 0) {
      this.processNextChoiceModal();
      return;
    }

    document.getElementById('modal-skill-subtitle').textContent = `${triggerLevel}층 도달 · ${PATH_NAMES[myPath]} ${targetTier}단계 스킬 선택 (2택 1)`;
    const gridEl = document.getElementById('skill-choices-grid');
    gridEl.innerHTML = choices.map(sk => {
      const pathColor = sk.path === 'attack'
        ? 'border-rose-500/75 bg-rose-950/45 text-rose-300'
        : 'border-sky-500/75 bg-sky-950/45 text-sky-300';
      const prereqText = sk.prereq ? `선행 스킬: ${SkillData[sk.prereq].name}` : '기본 해금';

      return `
        <button data-pick-skill="${sk.id}" class="flex flex-col text-left p-4 rounded-xl border-2 ${pathColor} hover:brightness-125 transition active:scale-95">
          <div class="flex items-center justify-between w-full mb-2">
            ${AssetRenderer.skillIconHTML(sk.id, "w-12 h-12")}
            <span class="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/25 text-amber-200 font-extrabold border border-amber-400/40">${sk.tierLabel}</span>
          </div>
          <div class="font-extrabold text-white text-lg">${sk.name}</div>
          <div class="text-xs font-bold text-amber-300 mt-0.5">${sk.valueText}</div>
          <p class="text-xs text-slate-200 mt-2 leading-relaxed flex-1">${sk.desc}</p>
          <div class="text-[11px] text-sky-300 mt-2 font-semibold">${prereqText}</div>
        </button>
      `;
    }).join('');

    gridEl.querySelectorAll('[data-pick-skill]').forEach(btn => {
      btn.addEventListener('click', () => this.acquireSkill(btn.dataset.pickSkill, triggerLevel));
    });

    document.getElementById('modal-skill').classList.remove('hidden');
  },

  acquireSkill(skillId, triggerLevel = null) {
    const st = this.state;
    const sk = SkillData[skillId];
    if (!sk) return;

    if (!st.player.skillHistory) st.player.skillHistory = [];
    if (!st.player.skills.includes(skillId)) {
      st.player.skills.push(skillId);
      st.player.skillHistory.push({
        level: triggerLevel || this.currentSkillTriggerLevel || st.player.level,
        skillId
      });
    }
    CharacterStats.recalculate(st, false);
    this.syncAutoEquippedSlots(st);
    UIManager.renderAll(st);

    const slotLabel = sk.path === 'defense' ? '2번 방어' : '1번 공격';
    UIManager.toast(`✨ [${sk.name}] 업그레이드! ${slotLabel} 슬롯에 자동 적용되었습니다.`, 'success');

    SoundEngine.playLevelUp();
    document.getElementById('modal-skill').classList.add('hidden');
    this.processNextChoiceModal();
  },

  showVictoryModal() {
    this.clearIdleHintTimer();
    const st = this.state;
    const info = this.lastVictoryInfo || { stageId: st.wave, expGained: 0 };
    const stg = StageData.getStage(info.stageId);

    if (stg.id >= 30) {
      const p = st.player;
      const skillNames = (p.skills || []).map(id => SkillData[id] ? SkillData[id].name : '').filter(Boolean).join(', ') || '없음';
      document.getElementById('ending-summary').innerHTML = `
        <div class="flex justify-between"><span class="text-slate-400">최종 단계</span><span class="font-extrabold text-amber-300">30F 정복</span></div>
        <div class="flex justify-between"><span class="text-slate-400">성장 계열</span><span class="font-bold text-white">${p.path ? PATH_NAMES[p.path] : '미선택'}</span></div>
        <div class="flex justify-between"><span class="text-slate-400">최종 능력치</span><span class="font-bold text-sky-300">HP ${p.maxHp} · ATK ${p.atk} · DEF ${p.def}</span></div>
        <div class="flex justify-between gap-2"><span class="text-slate-400 shrink-0">습득 스킬</span><span class="font-semibold text-emerald-300 text-right">${skillNames}</span></div>
      `;
      SoundEngine.playLevelUp();
      document.getElementById('modal-ending').classList.remove('hidden');
      this.busy = false;
      return;
    }

    document.getElementById('victory-stage-name').textContent = `${stg.id}F · ${stg.name}`;
    document.getElementById('victory-growth-info').textContent = info.poweredUp
      ? `${info.prevTier}F → ${info.newTier}F 성장! (HP·공격·방어 상승)`
      : '재도전 클리어 완료!';
    document.getElementById('victory-level-info').textContent = `${st.player.level}F / 30F`;

    const nextBtn = document.getElementById('btn-victory-next');
    if (stg.id >= StageData.STAGES.length) {
      nextBtn.classList.add('hidden');
    } else {
      nextBtn.classList.remove('hidden');
      nextBtn.textContent = `➡️ 다음 스테이지 (STAGE ${stg.id + 1})`;
    }
    document.getElementById('modal-victory').classList.remove('hidden');
    this.busy = false;
  },

  retryWave() {
    this.startStage(this.state.wave);
  },

  syncAutoEquippedSlots(st = this.state) {
    if (!st || !st.player) return;
    const allSkillIds = [];
    for (const sid of (st.player.skills || [])) {
      if (SkillData[sid] && !allSkillIds.includes(sid)) allSkillIds.push(sid);
    }
    for (const cid of (st.devForcedBlocks || [])) {
      const sid = cid.startsWith('skill_') ? cid.slice(6) : cid;
      if (SkillData[sid] && !allSkillIds.includes(sid)) allSkillIds.push(sid);
    }

    let bestAtk = null;
    let bestDef = null;
    for (const sid of allSkillIds) {
      const sk = SkillData[sid];
      if (sk.path === 'attack') {
        if (!bestAtk || sk.tier >= bestAtk.tier) bestAtk = sk;
      } else if (sk.path === 'defense') {
        if (!bestDef || sk.tier >= bestDef.tier) bestDef = sk;
      }
    }

    st.player.equippedSlots = [
      bestAtk ? `skill_${bestAtk.id}` : 'sword',
      bestDef ? `skill_${bestDef.id}` : 'shield'
    ];
  },

  inspectSlot(slotIdx) {
    if (!this.state) return;
    const cid = (this.state.player.equippedSlots || ['sword', 'shield'])[slotIdx];
    const info = BlockData.getCommandInfo(cid);
    const role = slotIdx === 0 ? '1번 공격' : '2번 방어';
    SoundEngine.playSelect();
    if (info && info.type === 'skill' && SkillData[info.skillId]) {
      const sk = SkillData[info.skillId];
      UIManager.toast(`[${role}] ${sk.name} (${sk.tierLabel}) — ${sk.effect}`, 'info');
    } else if (info) {
      UIManager.toast(`[${role}] ${info.name} — ${info.desc}`, 'info');
    }
  },

  clearIdleHintTimer() {
    if (this.idleHintTimer) {
      clearTimeout(this.idleHintTimer);
      this.idleHintTimer = null;
    }
  },

  resetIdleHintTimer() {
    this.clearIdleHintTimer();
    if (!this.state || this.busy || this.state.battle.turn !== 'player') return;
    const gameShell = document.getElementById('game-shell');
    if (!gameShell || gameShell.classList.contains('hidden')) return;
    this.idleHintTimer = setTimeout(() => {
      if (!this.busy && this.state && this.state.battle.turn === 'player') {
        this.showHint();
      }
    }, 10000); // 10초 이상 조작이 없으면 자동 힌트 표시!
  },

  showHint() {
    if (this.busy || !this.state) return;
    const move = PuzzleSystem.findAnyValidMove(this.state.board);
    if (move) {
      this.hintPair = move;
      UIManager.renderBoard(this.state, this.selectedCell, null, this.hintPair);
    }
  },

  delay(ms) { return new Promise(r => setTimeout(r, ms)); }
};

/* =========================================================================
   MODULE 12: DevTestModule — 개발자 테스트 전용 기능 (독립 분리)
   ========================================================================= */
const DevTestModule = {
  handleAction(action) {
    if (!GameConfig.ENABLE_DEV_TEST_MODE || !GameApp.state || GameApp.state.mode !== 'dev' || GameApp.state.devPanelClosed) return;
    const st = GameApp.state;

    if (action === 'lv1' || action === 'lv5') {
      const count = action === 'lv1' ? 1 : 5;
      const gainedLevels = [];
      for (let i = 0; i < count; i++) {
        if (st.player.level >= GameConfig.MAX_LEVEL) break;
        st.player.level += 1;
        gainedLevels.push(st.player.level);
        CharacterStats.recalculate(st, true);
      }
      if (st.player.level >= GameConfig.MAX_LEVEL) st.player.exp = 0;


      for (const lv of gainedLevels) {
        if (lv === GameConfig.PATH_SELECT_LEVEL && !st.player.path) {
          GameApp.pendingChoices.push({ type: 'path', level: lv });
        }
        if (GameConfig.SLOT_EXPAND_LEVELS.includes(lv)) {
          const cnt = BoardSizeManager.getSlotMarkCount(lv);
          UIManager.toast(`🎉 레벨 ${lv} 달성! 보드 위 1번·2번 명령이 각각 ${cnt}개로 늘어났습니다!`, 'success');
          PuzzleSystem.randomizeAllCommands(st.board);
        }
        if (GameConfig.SKILL_SELECT_LEVELS.includes(lv)) {
          GameApp.pendingChoices.push({ type: 'skill', level: lv });
        }
      }
      SoundEngine.playLevelUp();
      UIManager.showLevelUpBanner();
      UIManager.renderAll(st);
      GameApp.saveGame();
      if (GameApp.pendingChoices.length > 0) GameApp.processNextChoiceModal();
      return;
    }

    if (action.startsWith('board')) {
      
      st.board = PuzzleSystem.createBoard(6, BoardSizeManager.getActiveSkillCommands(st));
      UIManager.toast('🧪 6×7 고정 퍼즐판을 균등 비율로 재생성했습니다.', 'info');
      UIManager.renderAll(st);
      GameApp.saveGame();
      return;
    }

    if (action === 'unlock_blocks') {
      st.devForcedBlocks = ['skill_atk_1', 'skill_atk_3b', 'skill_def_1', 'skill_def_3a'];
      GameApp.syncAutoEquippedSlots(st);
      PuzzleSystem.randomizeAllCommands(st.board, BoardSizeManager.getActiveSkillCommands(st));
      UIManager.toast('🧪 최고 단계 스킬 해금! 1번(회전 베기)·2번(절대 요새) 자동 적용!', 'success');
      UIManager.renderAll(st);
      GameApp.saveGame();
      return;
    }

    if (action === 'spawn3') {
      st.monsters = MonsterData.createWave(Math.max(8, st.wave), st.player.level, 3);
      st.battle.targetIndex = 0;
      UIManager.toast('🧪 몬스터 3마리 소환! 터치해 공격 대상을 바꿔보세요.', 'info');
      UIManager.renderAll(st);
      GameApp.saveGame();
      return;
    }

    if (action === 'heal') {
      st.player.hp = st.player.maxHp;
      SoundEngine.playHeal();
      UIManager.spawnFloatText('knight', 'FULL HP!', 'text-emerald-300');
      UIManager.renderAll(st);
      GameApp.saveGame();
    }
  }
};
