'use strict';

/* =========================================================================
   MODULE 13: UIManager — HUD, 전투 화면, 퍼즐판, 도감 모달 렌더링
   ========================================================================= */
const UIManager = {
  activeMonsterAnims: new Map(),

  renderStageSelect(st) {
    const p = st.player;
    const cleared = new Set(st.clearedStages || []);
    const highestCleared = cleared.size > 0 ? Math.max(...cleared) : 0;

    const modeBadge = document.getElementById('stage-mode-badge');
    if (st.mode === 'dev' && !st.devPanelClosed) {
      modeBadge.textContent = '개발자 테스트';
      modeBadge.classList.remove('hidden');
    } else {
      modeBadge.classList.add('hidden');
    }
    const skBadge = document.getElementById('skill-count-badge');
    if (skBadge) skBadge.textContent = p.skills.length;

    document.getElementById('stage-player-lv').textContent = `${p.level}F / 30F`;

    const grid = document.getElementById('stage-grid');
    // 탑 구조: 12층(최상층)이 맨 위, 1층이 맨 아래로 쌓이는 형태 + 앞 스테이지 클리어 필수!
    const towerStages = [...StageData.STAGES].reverse();
    const currentFrontier = Math.min(StageData.STAGES.length, highestCleared + 1);

    grid.innerHTML = towerStages.map((stg, idx) => {
      const isCleared = cleared.has(stg.id);
      const isUnlocked = (st.mode === 'dev' && !st.devPanelClosed) || stg.id === 1 || stg.id <= highestCleared + 1;
      const isFrontier = stg.id === currentFrontier;
      const enemyNames = stg.enemies.map(id => MonsterData[id].name).join(' · ');
      const enemyThumbs = stg.enemies.map(id =>
        `<div class="w-9 h-9 rounded-lg ${stg.boss ? 'bg-rose-950/90 border-amber-400/70' : 'bg-slate-950/90 border-slate-700'} border overflow-hidden shrink-0 flex items-center justify-center">${AssetRenderer.monsterThumbHTML(id)}</div>`
      ).join('');

      // 탑 모양: 위층일수록 살짝 좁아지고 아래층일수록 넓어지는 석조 탑 실루엣
      const widthPct = 78 + Math.round(((StageData.STAGES.length - stg.id) / (StageData.STAGES.length - 1)) * 22);
      const connector = idx < towerStages.length - 1
        ? `<div class="w-1.5 h-3 ${isUnlocked ? 'bg-amber-400/70' : 'bg-slate-700/70'}"></div>`
        : '';

      return `
        <div class="w-full flex flex-col items-center">
          <button data-enter-stage="${stg.id}" ${isUnlocked ? '' : 'disabled'} style="width:${widthPct}%"
            class="flex items-center justify-between gap-2 text-left px-3 py-2.5 rounded-xl border-2 transition ${isFrontier
              ? 'bg-gradient-to-r from-amber-950/90 via-slate-900 to-indigo-950/90 border-amber-400 shadow-[0_0_18px_rgba(251,191,36,0.35)] cursor-pointer hover:brightness-110'
              : isCleared
              ? 'bg-slate-900/90 border-emerald-500/50 hover:border-emerald-400 cursor-pointer'
              : 'bg-slate-950/75 border-slate-800 opacity-45 cursor-not-allowed'}">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-10 h-10 rounded-lg flex flex-col items-center justify-center shrink-0 font-black ${isFrontier ? 'bg-amber-400 text-slate-950' : isCleared ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/40' : 'bg-slate-800 text-slate-500'}">
                <span class="text-[9px] leading-none">FLOOR</span>
                <span class="text-sm leading-tight">${stg.id}F</span>
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-1.5">
                  ${stg.boss ? '<span class="text-[9px] px-1.5 py-0.5 rounded bg-rose-600 text-white font-black shrink-0">👑 BOSS</span>' : ''}
                  <span class="font-bold text-xs sm:text-sm ${stg.boss ? 'text-amber-300' : 'text-white'} truncate">${stg.name}</span>
                  <span class="text-[9px] px-1.5 py-0.5 rounded font-bold shrink-0 ${isCleared ? 'bg-emerald-500/20 text-emerald-300' : isFrontier ? 'bg-amber-400/25 text-amber-300' : 'bg-slate-800 text-slate-500'}">
                    ${isCleared ? '✅ 클리어' : isFrontier ? '🔥 도전' : '🔒'}
                  </span>
                </div>
                <div class="text-[10px] text-slate-300 truncate mt-0.5">${enemyNames}</div>
              </div>
            </div>
            <div class="flex items-center gap-1 shrink-0">${enemyThumbs}</div>
          </button>
          ${connector}
        </div>
      `;
    }).join('');

    // 현재 도전 가능한 층(아래쪽 1층부터 올라가는 위치)이 바로 보이도록 자동 스크롤
    setTimeout(() => {
      const targetBtn = grid.querySelector(`[data-enter-stage="${currentFrontier}"]`);
      if (targetBtn) targetBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 40);

    grid.querySelectorAll('[data-enter-stage]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!btn.disabled) GameApp.startStage(Number(btn.dataset.enterStage));
      });
    });
  },

  renderAll(st) {
    const p = st.player;
    const modeInfo = GameConfig.MODE_SETTINGS[st.mode];

    // Update skill count badge on Stage Select Screen
    const skBadge = document.getElementById('skill-count-badge');
    if (skBadge) skBadge.textContent = p.skills.length;

    // Left Knight Panel (Floor Tier, HP + 3-part Stats)
    document.getElementById('hud-level').textContent = `${p.level}F`;
    document.getElementById('hud-atk-side').textContent = p.atk;
    document.getElementById('hud-def-side').textContent = p.def;

    // Render 1번(공격) & 2번(방어) Auto-Upgraded Command Slots
    GameApp.syncAutoEquippedSlots(st);
    const slots = p.equippedSlots || ['sword', 'shield'];
    [0, 1].forEach(idx => {
      const cid = slots[idx] || (idx === 0 ? 'sword' : 'shield');
      const info = BlockData.getCommandInfo(cid);
      const imgEl = document.getElementById(`slot${idx + 1}-cmd-img`);
      const nameEl = document.getElementById(`slot${idx + 1}-cmd-name`);
      if (imgEl) imgEl.src = AssetRenderer.get(AssetRenderer.getCommandAssetKey(cid));
      if (nameEl) nameEl.textContent = info ? info.name : cid;
    });
    // 명령 슬롯 헤더 문구 제거됨
    document.getElementById('hud-hp-text').textContent = `${p.hp}/${p.maxHp}`;
    document.getElementById('hud-hp-bar').style.width = `${Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100))}%`;

    const shieldText = document.getElementById('hud-shield-text');
    if (p.shieldPool > 0) {
      shieldText.textContent = `🛡️+${p.shieldPool}`;
      shieldText.classList.remove('hidden');
    } else {
      shieldText.classList.add('hidden');
    }





    // Knight Guard Visual (idle <-> defend sprite sheet sync)
    const guardBadge = document.getElementById('knight-guard-badge');
    const knightWrap = document.getElementById('knight-sprite-wrap');
    const desiredAction = st.battle.guardActive ? 'defend' : 'idle';
    if (knightWrap.dataset.action !== desiredAction && !knightWrap.classList.contains('anim-knight-attack') && !knightWrap.classList.contains('anim-hit')) {
      this.setKnightSpriteAction(desiredAction);
    }
    if (st.battle.guardActive) {
      document.getElementById('knight-dr-val').textContent = Math.round(CharacterStats.getGuardDamageReduction(st) * 100);
      guardBadge.classList.remove('hidden');
      knightWrap.classList.add('anim-guard');
    } else {
      guardBadge.classList.add('hidden');
      knightWrap.classList.remove('anim-guard');
    }



    // Monsters
    this.renderMonsters(st);



    // Puzzle Board
    this.renderBoard(st, GameApp.selectedCell, null, GameApp.hintPair);
  },

  renderMonsters(st) {
    const container = document.getElementById('monsters-container');
    const activeTarget = GameApp.getActiveTarget();
    const multi = st.monsters.length > 1;

    container.innerHTML = st.monsters.map((m, idx) => {
      const isTargeted = activeTarget && activeTarget.uid === m.uid;
      const hpPct = Math.max(0, Math.min(100, (m.hp / m.maxHp) * 100));
      const statusIcons = [
        m.defBreakTurns > 0 ? `<span class="px-1 rounded bg-rose-600/80 text-white text-[9px]">💔${m.defBreakTurns}</span>` : '',
        m.atkWeakenTurns > 0 ? `<span class="px-1 rounded bg-indigo-600/80 text-white text-[9px]">⬇️${m.atkWeakenTurns}</span>` : '',
        m.chargingHeavy ? `<span class="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black animate-pulse shadow">⚠️ 강공격 예고! (방어 추천)</span>` : ''
      ].join('');

      if (m.isBoss) {
        return `
          <div data-monster-idx="${idx}" id="monster-card-${m.uid}"
            class="monster-card boss-card relative w-full flex flex-col items-center p-1.5 sm:p-2 rounded-xl border backdrop-blur-sm ${m.alive ? 'bg-slate-950/72 border-slate-600/75 cursor-pointer' : 'bg-slate-950/35 border-slate-800 opacity-35 grayscale pointer-events-none'} ${isTargeted ? 'targeted' : ''}">
            <div class="w-full flex items-center justify-center ui-m-title mb-1 px-0.5">
              <span class="font-extrabold text-amber-300 truncate">👑 ${m.name}</span>
            </div>
            <div class="w-full ui-bar-track bg-slate-800 rounded-full overflow-hidden border border-slate-700">
              <div class="h-full bg-gradient-to-r from-emerald-500 to-lime-400 transition-all duration-300" style="width:${hpPct}%"></div>
            </div>
            <div class="w-full flex justify-between ui-m-sub font-bold text-slate-200 mt-1 px-0.5">
              <span>${m.hp}/${m.maxHp}</span>
              <span class="text-amber-200">⚔️ ${m.atk}</span>
            </div>
            <div id="monster-sprite-${m.uid}" class="monster-sprite-box flex items-center justify-center mx-auto ${this.activeMonsterAnims.has(m.uid) ? this.activeMonsterAnims.get(m.uid).cls : ''}">
              ${AssetRenderer.monsterSpriteHTML(m.typeId, this.activeMonsterAnims.has(m.uid) ? this.activeMonsterAnims.get(m.uid).action : 'idle')}
            </div>
            <div class="flex items-center gap-1 min-h-[14px]">${statusIcons}</div>
          </div>
        `;
      }

      return `
        <div data-monster-idx="${idx}" id="monster-card-${m.uid}"
          class="monster-card relative w-full grid grid-cols-[3fr_2fr] items-stretch p-1.5 sm:p-2 rounded-xl border backdrop-blur-sm ${m.alive ? 'bg-slate-950/72 border-slate-600/75 cursor-pointer' : 'bg-slate-950/35 border-slate-800 opacity-35 grayscale pointer-events-none'} ${isTargeted ? 'targeted' : ''}">
          <div class="min-w-0 h-full min-h-0 flex items-center justify-center pr-1 overflow-hidden">
            <div id="monster-sprite-${m.uid}" class="monster-sprite-box w-full h-full flex items-center justify-center ${this.activeMonsterAnims.has(m.uid) ? this.activeMonsterAnims.get(m.uid).cls : ''}">
              ${AssetRenderer.monsterSpriteHTML(m.typeId, this.activeMonsterAnims.has(m.uid) ? this.activeMonsterAnims.get(m.uid).action : 'idle')}
            </div>
          </div>
          <div class="min-w-0 h-full min-h-0 flex flex-col justify-center gap-1 pl-2 border-l border-slate-700/60 text-left overflow-hidden">
            <div class="font-extrabold text-white ui-m-card-name break-keep line-clamp-2" title="${m.name}">${m.name}</div>
            <div class="w-full h-1.5 sm:h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-700 shrink-0">
              <div class="h-full bg-gradient-to-r from-emerald-500 to-lime-400 transition-all duration-300" style="width:${hpPct}%"></div>
            </div>
            <div class="ui-m-card-stat font-bold text-slate-200 truncate">${m.hp}/${m.maxHp}</div>
            <div class="ui-m-card-stat font-extrabold text-amber-200 truncate">⚔️ ${m.atk}</div>
            ${statusIcons ? `<div class="flex flex-wrap items-center gap-0.5 min-h-[10px]">${statusIcons}</div>` : ''}
          </div>
        </div>
      `;
    }).join('');

    container.querySelectorAll('[data-monster-idx]').forEach(el => {
      el.addEventListener('click', () => {
        const idx = Number(el.dataset.monsterIdx);
        if (st.monsters[idx] && st.monsters[idx].alive) {
          st.battle.targetIndex = idx;
          SoundEngine.playSelect();
          this.renderMonsters(st);
        }
      });
    });
  },

  renderBoard(st, selectedCell = null, droppedCells = null, hintPair = null) {
    const boardEl = document.getElementById('puzzle-board');
    const rows = st.board.length;
    const cols = st.board[0].length;
    boardEl.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
    boardEl.style.gridTemplateRows = `repeat(${rows}, minmax(0, 1fr))`;
    boardEl.style.gap = '4px';

    const hintSet = new Set((hintPair || []).map(p => `${p.r},${p.c}`));

    const frag = document.createDocumentFragment();
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cellData = st.board[r][c];
        const col = BlockData.getColor(cellData && cellData.color);
        const cmdId = cellData ? cellData.cmd : null;
        const cell = document.createElement('div');
        const key = `${r},${c}`;

        cell.className = 'puzzle-cell' +
          (selectedCell && selectedCell.r === r && selectedCell.c === c ? ' selected' : '') +
          (droppedCells && droppedCells.has(key) ? ' anim-tile-drop' : '') +
          (hintSet.has(key) ? ' anim-hint' : '');

        cell.dataset.r = r;
        cell.dataset.c = c;
        cell.innerHTML = AssetRenderer.cellHTML(col, cmdId);

        // Pointer swipe + tap support (PC mouse & Mobile touch)
        cell.addEventListener('pointerdown', (e) => {
          if (GameApp.busy) return;
          GameApp.pointerStart = { r, c, x: e.clientX, y: e.clientY, swiped: false };
        });

        cell.addEventListener('pointermove', (e) => {
          const ps = GameApp.pointerStart;
          if (!ps || ps.swiped || GameApp.busy) return;
          const rawDx = e.clientX - ps.x;
          const rawDy = e.clientY - ps.y;
          const isRotated = window.matchMedia('(orientation: portrait)').matches;
          const dx = isRotated ? rawDy : rawDx;
          const dy = isRotated ? -rawDx : rawDy;
          if (Math.abs(dx) > 20 || Math.abs(dy) > 20) {
            ps.swiped = true;
            let nr = ps.r, nc = ps.c;
            if (Math.abs(dx) > Math.abs(dy)) nc += dx > 0 ? 1 : -1;
            else nr += dy > 0 ? 1 : -1;
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
              GameApp.selectedCell = null;
              GameApp.trySwap(ps.r, ps.c, nr, nc);
            }
          }
        });

        cell.addEventListener('pointerup', () => {
          const ps = GameApp.pointerStart;
          GameApp.pointerStart = null;
          if (ps && !ps.swiped) {
            GameApp.handleCellInteraction(r, c);
          }
        });

        frag.appendChild(cell);
      }
    }
    boardEl.innerHTML = '';
    boardEl.appendChild(frag);
  },

  animatePopCells(matchedSet) {
    const boardEl = document.getElementById('puzzle-board');
    for (const key of matchedSet) {
      const [r, c] = key.split(',');
      const el = boardEl.querySelector(`[data-r="${r}"][data-c="${c}"]`);
      if (el) el.classList.add('anim-tile-pop');
    }
  },

  setKnightSpriteAction(action = 'idle') {
    const el = document.getElementById('knight-sprite-wrap');
    if (!el) return;
    el.dataset.action = action;
    el.innerHTML = AssetRenderer.knightSpriteHTML(action);
  },

  triggerKnightAnim(cls) {
    const el = document.getElementById('knight-sprite-wrap');
    if (!el) return;
    const action = cls === 'anim-knight-attack' ? 'attack' : (cls === 'anim-hit' ? 'hit' : 'idle');
    this.setKnightSpriteAction(action);
    el.classList.remove('anim-knight-attack', 'anim-hit');
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(() => {
      el.classList.remove(cls);
      const backAction = (GameApp.state && GameApp.state.battle.guardActive) ? 'defend' : 'idle';
      this.setKnightSpriteAction(backAction);
    }, 640);
  },

  triggerMonsterAnim(uid, cls) {
    const m = GameApp.state && GameApp.state.monsters.find(x => x.uid === uid);
    const action = cls === 'anim-monster-attack' ? 'attack' : (cls === 'anim-hit' ? 'hit' : 'idle');
    const prev = this.activeMonsterAnims.get(uid);
    if (prev && prev.timer) clearTimeout(prev.timer);

    const duration = (m && m.isBoss && action === 'attack') ? 740 : 620;
    const timer = setTimeout(() => {
      this.activeMonsterAnims.delete(uid);
      const curEl = document.getElementById(`monster-sprite-${uid}`);
      const curM = GameApp.state && GameApp.state.monsters.find(x => x.uid === uid);
      if (curEl) {
        curEl.classList.remove('anim-monster-attack', 'anim-hit');
        if (curM && curM.alive) {
          curEl.innerHTML = AssetRenderer.monsterSpriteHTML(curM.typeId, 'idle');
        }
      }
    }, duration);

    this.activeMonsterAnims.set(uid, { action, cls, timer });

    const el = document.getElementById(`monster-sprite-${uid}`);
    if (!el) return;
    if (m) el.innerHTML = AssetRenderer.monsterSpriteHTML(m.typeId, action);
    el.classList.remove('anim-monster-attack', 'anim-hit');
    void el.offsetWidth;
    el.classList.add(cls);
  },

  getArenaLocalCenter(targetEl, yOffsetRatio = 0.5) {
    const arena = document.getElementById('battle-arena');
    const arenaRect = arena.getBoundingClientRect();
    if (!targetEl) {
      return { x: arena.clientWidth * 0.25, y: arena.clientHeight * 0.5 };
    }
    const rect = targetEl.getBoundingClientRect();
    const isRotated = window.matchMedia('(orientation: portrait)').matches;
    if (isRotated) {
      const cx = (rect.top - arenaRect.top) + rect.height * 0.5;
      const cy = (arenaRect.right - rect.right) + rect.width * yOffsetRatio;
      return { x: cx, y: cy };
    }
    return {
      x: (rect.left - arenaRect.left) + rect.width * 0.5,
      y: (rect.top - arenaRect.top) + rect.height * yOffsetRatio
    };
  },

  spawnEffect(targetKey, fxSheetKey) {
    const url = AssetRenderer.get(fxSheetKey);
    if (!url) return;
    const layer = document.getElementById('fx-layer');
    const targetEl = targetKey === 'knight'
      ? document.getElementById('knight-sprite-wrap')
      : document.getElementById(`monster-card-${targetKey}`);
    const { x, y } = this.getArenaLocalCenter(targetEl, 0.5);
    const fx = document.createElement('div');
    fx.className = 'fx-sprite';
    fx.style.left = `${x}px`;
    fx.style.top = `${y}px`;
    fx.style.backgroundImage = `url("${url}")`;
    layer.appendChild(fx);
    setTimeout(() => fx.remove(), 760);
  },

  triggerArenaShake() {
    const arena = document.getElementById('battle-arena');
    if (!arena) return;
    arena.classList.remove('anim-arena-shake');
    void arena.offsetWidth;
    arena.classList.add('anim-arena-shake');
    setTimeout(() => arena.classList.remove('anim-arena-shake'), 380);
  },

  showActionCutin(title, subtitle, theme = 'attack', iconKey = null) {
    const layer = document.getElementById('action-cutin-layer');
    if (!layer) return;
    const themeStyles = {
      attack:  'from-rose-900/95 via-red-800/95 to-amber-900/95 border-amber-400 text-amber-200',
      defense: 'from-sky-950/95 via-blue-900/95 to-cyan-950/95 border-sky-300 text-sky-200',
      heal:    'from-emerald-950/95 via-green-800/95 to-teal-950/95 border-emerald-300 text-emerald-200',
      magic:   'from-purple-950/95 via-indigo-900/95 to-fuchsia-950/95 border-purple-300 text-purple-200'
    };
    const cls = themeStyles[theme] || themeStyles.attack;
    const iconUrl = iconKey ? AssetRenderer.get(iconKey) : '';
    const iconHtml = iconUrl
      ? `<img src="${iconUrl}" alt="" class="w-9 h-9 rounded-lg object-contain border border-white/40 bg-slate-950/60 p-0.5 shrink-0" />`
      : '';

    const el = document.createElement('div');
    el.className = `absolute left-1/2 top-1/2 flex items-center gap-2.5 px-5 py-2.5 rounded-2xl border-2 bg-gradient-to-r shadow-[0_10px_30px_rgba(0,0,0,0.85)] anim-cutin whitespace-nowrap ${cls}`;
    el.innerHTML = `${iconHtml}
      <div class="text-left">
        <div class="font-extrabold text-sm sm:text-base text-white leading-tight drop-shadow">${title}</div>
        ${subtitle ? `<div class="text-[11px] font-bold opacity-95 leading-tight mt-0.5">${subtitle}</div>` : ''}
      </div>`;
    layer.innerHTML = '';
    layer.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 960);
  },

  spawnFloatText(targetKey, text, colorClass = 'text-white') {
    const layer = document.getElementById('fx-layer');
    const targetEl = targetKey === 'knight'
      ? document.getElementById('knight-sprite-wrap')
      : document.getElementById(`monster-card-${targetKey}`);
    const { x, y } = this.getArenaLocalCenter(targetEl, 0.16);

    const el = document.createElement('div');
    el.className = `absolute font-black text-base sm:text-xl drop-shadow-[0_3px_6px_rgba(0,0,0,0.98)] whitespace-nowrap anim-float-text ${colorClass}`;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.textContent = text;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 1480);
  },

  showLevelUpBanner() {
    const el = document.getElementById('level-up-banner');
    el.classList.remove('hidden');
    setTimeout(() => el.classList.add('hidden'), 1550);
  },

  renderStatsModal(st) {
    const p = st.player;
    document.getElementById('stat-modal-lv').textContent = `${p.level}F / 30F`;
    document.getElementById('stat-modal-path').textContent = p.path ? PATH_NAMES[p.path] : '미선택 (5층 도달 해금)';
    document.getElementById('stat-modal-hp').textContent = `${p.hp} / ${p.maxHp}${p.shieldPool > 0 ? ` (+보호막 ${p.shieldPool})` : ''}`;
    document.getElementById('stat-modal-atk').textContent = p.atk;
    document.getElementById('stat-modal-def').textContent = p.def;
    document.getElementById('stat-modal-dr').textContent = `${Math.round(CharacterStats.getGuardDamageReduction(st) * 100)}%`;
    document.getElementById('modal-stats').classList.remove('hidden');
  },

  // renderSlotPickerModal 제거됨 (1번 공격 / 2번 방어 최고 단계 스킬 자동 적용)

  toast(msg, type = 'info') {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    const colors = type === 'success' ? 'bg-emerald-600/95 border-emerald-300 text-white'
      : type === 'warn' ? 'bg-amber-600/95 border-amber-200 text-white'
      : 'bg-slate-800/95 border-sky-400 text-sky-100';
    el.className = `px-5 py-2.5 rounded-2xl border-2 text-xs sm:text-sm font-extrabold shadow-2xl whitespace-nowrap ${colors}`;
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => el.remove(), 1700);
  },

  renderMySkillsModal(st, activeTab = 'levels') {
    document.querySelectorAll('.skill-menu-tab').forEach(btn => {
      const isAct = btn.dataset.skillTab === activeTab;
      btn.className = isAct
        ? 'skill-menu-tab px-3 py-1.5 rounded-lg font-bold bg-amber-500/20 text-amber-300 border border-amber-400/40'
        : 'skill-menu-tab px-3 py-1.5 rounded-lg font-semibold bg-slate-800/80 text-slate-400 hover:text-slate-200 border border-slate-700';
    });

    const listEl = document.getElementById('my-skills-list');
    const p = st.player;
    const ownedSet = new Set((p.skills || []).filter(id => SkillData[id]));

    const historyMap = new Map();
    for (const item of (p.skillHistory || [])) {
      if (SkillData[item.skillId]) historyMap.set(item.level, item.skillId);
    }

    if (activeTab === 'levels') {
      const milestones = [
        { lv: 5,  kind: 'path',   title: '성장 계열 선택 + 1단계 기본 스킬 즉시 습득' },
        { lv: 10, kind: 'expand', title: '보드 업그레이드: 1번·2번 명령 각 +1개 (3→4개)' },
        { lv: 15, kind: 'skill',  title: '2단계 상위 스킬 선택 (2택 1)' },
        { lv: 20, kind: 'expand', title: '보드 업그레이드: 1번·2번 명령 각 +1개 (4→5개)' },
        { lv: 25, kind: 'skill',  title: '3단계 궁극 스킬 선택 (2택 1)' }
      ];

      listEl.innerHTML = milestones.map(m => {
        const reached = p.level >= m.lv;
        if (m.kind === 'path') {
          return `
            <div class="p-3 rounded-xl border ${p.path ? 'bg-amber-950/30 border-amber-400/50' : 'bg-slate-950/60 border-slate-800'} flex items-center justify-between gap-3">
              <div class="flex items-center gap-2.5">
                <span class="px-2 py-1 rounded-lg font-black text-xs ${p.path ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-400'}">5F</span>
                <div>
                  <div class="font-bold text-white text-sm">${m.title} ${p.path ? `— ${PATH_NAMES[p.path]}` : ''}</div>
                  <div class="text-[11px] text-slate-400">${p.path ? `${PATH_NAMES[p.path]} 확정 · 기본 스킬 [${SkillData[p.path === 'defense' ? 'def_1' : 'atk_1'].name}] 습득` : '5층 도달 시 선택'}</div>
                </div>
              </div>
              <span class="text-xs font-bold ${p.path ? 'text-emerald-300' : 'text-slate-500'}">${p.path ? '✅ 확정' : '🔒 5F'}</span>
            </div>`;
        }
        if (m.kind === 'expand') {
          return `
            <div class="p-3 rounded-xl border ${reached ? 'bg-sky-950/30 border-sky-400/50' : 'bg-slate-950/50 border-slate-800 opacity-75'} flex items-center justify-between gap-3">
              <div class="flex items-center gap-2.5">
                <span class="px-2 py-1 rounded-lg font-black text-xs ${reached ? 'bg-sky-400 text-slate-950' : 'bg-slate-800 text-slate-400'}">${m.lv}F</span>
                <div class="font-bold text-white text-xs sm:text-sm">${m.title}</div>
              </div>
              <span class="text-xs font-bold ${reached ? 'text-sky-300' : 'text-slate-500'}">${reached ? '✅ 적용됨' : `🔒 ${m.lv}F`}</span>
            </div>`;
        }
        const sid = historyMap.get(m.lv);
        const sk = sid ? SkillData[sid] : null;
        if (sk) {
          return `
            <div class="p-3 rounded-xl bg-slate-950/80 border border-emerald-500/45 flex items-start gap-3">
              <div class="flex flex-col items-center gap-1 shrink-0">
                <span class="px-2 py-0.5 rounded-lg bg-emerald-500/25 text-emerald-300 border border-emerald-400/40 font-black text-xs">${m.lv}F</span>
                ${AssetRenderer.skillIconHTML(sk.id, "w-10 h-10")}
              </div>
              <div class="flex-1 min-w-0">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <span class="font-extrabold text-white text-sm">${sk.name}</span>
                  <div class="flex items-center gap-1">
                    <span class="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">${sk.tierLabel}</span>
                    <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-sky-300 font-bold">${sk.valueText}</span>
                  </div>
                </div>
                <p class="text-slate-300 mt-1">${sk.desc}</p>
              </div>
            </div>`;
        }
        return `
          <div class="p-3 rounded-xl bg-slate-950/50 border border-slate-800 flex items-center justify-between opacity-75">
            <div class="flex items-center gap-2.5">
              <span class="px-2 py-1 rounded-lg bg-slate-800 text-slate-400 font-black text-xs">${m.lv}F</span>
              <div class="font-bold text-slate-400 text-xs">${m.title}</div>
            </div>
            <span class="text-[11px] font-bold text-slate-500">🔒 ${m.lv}F</span>
          </div>`;
      }).join('');
    } else {
      // 탭 2: 공격형 / 방어형 3단계 스킬 트리 (1단계 1개 → 2단계 2개 → 3단계 4개)
      const pathDefs = [
        { id: 'attack', title: '⚔️ 공격형 트리 (1 → 2 → 4)', color: 'text-rose-300 border-rose-500/45' },
        { id: 'defense', title: '🛡️ 방어형 트리 (1 → 2 → 4)', color: 'text-sky-300 border-sky-500/45' }
      ];
      listEl.innerHTML = pathDefs.map(pd => {
        const tiers = [1, 2, 3].map(t => {
          const list = Object.values(SkillData).filter(s => s.path === pd.id && s.tier === t);
          const gridCls = t === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2';
          const lvTag = t === 1 ? '1단계 (5F 기본)' : t === 2 ? '2단계 (15F 2택1)' : '3단계 (25F 2택1 · 총 4종)';
          const cards = list.map(sk => {
            const isOwned = ownedSet.has(sk.id);
            const isUnlocked = !sk.prereq || ownedSet.has(sk.prereq);
            const stateBadge = isOwned
              ? '<span class="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-300 font-bold">✅ 습득</span>'
              : isUnlocked
              ? '<span class="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">🔓 해금 가능</span>'
              : `<span class="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 font-bold">🔒 선행: ${SkillData[sk.prereq].name}</span>`;
            return `
              <div class="p-2 rounded-lg border ${isOwned ? 'bg-emerald-950/30 border-emerald-400/60' : isUnlocked ? 'bg-slate-900/90 border-amber-400/35' : 'bg-slate-950/60 border-slate-800 opacity-60'}">
                <div class="flex items-center justify-between gap-1">
                  <span class="font-bold text-white text-xs">${sk.icon} ${sk.name}</span>
                  ${stateBadge}
                </div>
                <div class="text-[10px] text-amber-300 font-semibold mt-0.5">${sk.valueText}</div>
                <div class="text-[10px] text-slate-400 mt-0.5">${sk.effect}</div>
              </div>`;
          }).join('');
          return `
            <div>
              <div class="text-[10px] font-extrabold text-slate-400 mb-1">${lvTag}</div>
              <div class="grid ${gridCls} gap-1.5">${cards}</div>
            </div>`;
        }).join('');

        return `
          <div class="p-3 rounded-xl bg-slate-950/70 border ${pd.color} space-y-2.5">
            <div class="font-extrabold text-sm ${pd.color.split(' ')[0]}">${pd.title} ${p.path === pd.id ? '<span class="text-[10px] px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 ml-1">★ 내 선택 계열</span>' : ''}</div>
            ${tiers}
          </div>`;
      }).join('');
    }

    document.getElementById('modal-my-skills').classList.remove('hidden');
  },

};
