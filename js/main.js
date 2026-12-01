'use strict';

/* =========================================================================
   INITIALIZATION & EVENT BINDINGS
   ========================================================================= */
function refreshTitleBadges() {
  const nSave = GameApp.loadGame('normal');
  const dSave = GameApp.loadGame('dev');
  const nEl = document.getElementById('normal-save-badge');
  const dEl = document.getElementById('dev-save-badge');
  if (nSave) {
    nEl.textContent = `이어하기: ${nSave.player.level}F / 30F`;
    nEl.classList.remove('hidden');
  } else {
    nEl.classList.add('hidden');
  }
  if (dSave) {
    dEl.textContent = `이어하기: ${dSave.player.level}F / 30F`;
    dEl.classList.remove('hidden');
  } else {
    dEl.classList.add('hidden');
  }
  const devBtn = document.getElementById('btn-start-dev');
  if (GameConfig.ENABLE_DEV_TEST_MODE && GameApp.devModeUnlocked) {
    devBtn.classList.remove('hidden');
  } else {
    devBtn.classList.add('hidden');
  }
}

// 첫 화면(타이틀)에서 게임 제목 위 금색 방패를 10번 터치/클릭 시 개발자 테스트 모드 ON/OFF 토글!
let crestTapCount = 0;

window.addEventListener('DOMContentLoaded', () => {
  AssetRenderer.initStaticVisuals();
  // 금색 방패 10회 터치/클릭 시 테스트 모드 토글
  const crestEl = document.getElementById('ui-crest-img');
  if (crestEl) {
    crestEl.addEventListener('click', () => {
      if (!GameConfig.ENABLE_DEV_TEST_MODE) return;
      crestTapCount += 1;
      if (crestTapCount >= 10) {
        crestTapCount = 0;
        GameApp.devModeUnlocked = !GameApp.devModeUnlocked;
        refreshTitleBadges();
        SoundEngine.playSelect();
        UIManager.toast(
          GameApp.devModeUnlocked ? '🧪 개발자 테스트 모드가 활성화되었습니다!' : '⚔️ 개발자 테스트 모드가 해제되었습니다.',
          GameApp.devModeUnlocked ? 'success' : 'info'
        );
      }
    });
  }
  document.getElementById('knight-sprite-wrap').innerHTML = AssetRenderer.knightSVG();
  refreshTitleBadges();

  document.getElementById('btn-battle-exit').addEventListener('click', () => {
    GameApp.saveGame();
    GameApp.openStageSelect();
  });
  document.getElementById('btn-ending-stages').addEventListener('click', () => {
    GameApp.openStageSelect();
  });
  document.getElementById('btn-ending-replay').addEventListener('click', () => {
    document.getElementById('modal-ending').classList.add('hidden');
    GameApp.startStage(30);
  });

  // Title buttons
  document.getElementById('btn-start-normal').addEventListener('click', () => GameApp.startMode('normal'));
  document.getElementById('btn-start-dev').addEventListener('click', () => {
    GameApp.startMode('dev');
    if (GameApp.state) {
      GameApp.state.devPanelClosed = false;
      GameApp.saveGame();
      UIManager.renderStageSelect(GameApp.state);
    }
  });
  document.getElementById('btn-reset-saves').addEventListener('click', () => {
    try {
      localStorage.removeItem(GameConfig.MODE_SETTINGS.normal.saveKey);
      localStorage.removeItem(GameConfig.MODE_SETTINGS.dev.saveKey);
    } catch (_) {}
    refreshTitleBadges();
    UIManager.toast('정식/테스트 저장 데이터를 모두 초기화했습니다.', 'info');
  });

  // Stage Select & Victory buttons
  document.getElementById('btn-stage-back-title').addEventListener('click', () => {
    GameApp.saveGame();
    refreshTitleBadges();
    document.getElementById('stage-select-screen').classList.add('hidden');
    document.getElementById('title-screen').classList.remove('hidden');
  });

  document.getElementById('btn-victory-next').addEventListener('click', () => {
    const nextId = Math.min(StageData.STAGES.length, GameApp.state.wave + 1);
    document.getElementById('modal-victory').classList.add('hidden');
    GameApp.startStage(nextId);
  });
  document.getElementById('btn-victory-replay').addEventListener('click', () => {
    document.getElementById('modal-victory').classList.add('hidden');
    GameApp.startStage(GameApp.state.wave);
  });
  document.getElementById('btn-victory-stages').addEventListener('click', () => {
    GameApp.openStageSelect();
  });
  document.getElementById('btn-defeat-stages').addEventListener('click', () => {
    GameApp.openStageSelect();
  });

  // Stage Select bar buttons
  document.getElementById('btn-open-stats').addEventListener('click', () => {
    if (GameApp.state) UIManager.renderStatsModal(GameApp.state);
  });
  document.getElementById('btn-slot-1').addEventListener('click', () => GameApp.inspectSlot(0));
  document.getElementById('btn-slot-2').addEventListener('click', () => GameApp.inspectSlot(1));
  document.getElementById('btn-close-stats').addEventListener('click', () => {
    document.getElementById('modal-stats').classList.add('hidden');
  });
  document.getElementById('btn-open-skills').addEventListener('click', () => {
    if (GameApp.state) UIManager.renderMySkillsModal(GameApp.state);
  });
  document.querySelectorAll('.skill-menu-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      if (GameApp.state) UIManager.renderMySkillsModal(GameApp.state, btn.dataset.skillTab);
    });
  });
  document.getElementById('btn-close-my-skills').addEventListener('click', () => {
    document.getElementById('modal-my-skills').classList.add('hidden');
  });
  document.getElementById('btn-mute').addEventListener('click', (e) => {
    SoundEngine.muted = !SoundEngine.muted;
    e.currentTarget.textContent = SoundEngine.muted ? '🔇' : '🔊';
  });
  // 일반 모드 단일 진행
  window.addEventListener('pointerup', () => { GameApp.pointerStart = null; });
  window.addEventListener('pointercancel', () => { GameApp.pointerStart = null; });

  // Path selection (Lv 5)
  document.querySelectorAll('[data-select-path]').forEach(btn => {
    btn.addEventListener('click', () => GameApp.selectPath(btn.dataset.selectPath));
  });

  // Defeat modal
  document.getElementById('btn-retry-wave').addEventListener('click', () => GameApp.retryWave());
  document.getElementById('btn-defeat-title').addEventListener('click', () => {
    document.getElementById('modal-defeat').classList.add('hidden');
    document.getElementById('game-shell').classList.add('hidden');
    document.getElementById('title-screen').classList.remove('hidden');
    refreshTitleBadges();
  });

  // Dev Test controls (접기 클릭 시 패널 완전 숨김 & 테스트 모드 종료 · 정식 세이브 보호!)
  document.getElementById('btn-toggle-dev-controls').addEventListener('click', () => {
    document.getElementById('dev-panel').classList.add('hidden');
    GameApp.devModeUnlocked = false;
    if (GameApp.state && GameApp.state.mode === 'dev') {
      GameApp.state.devPanelClosed = true;
      GameApp.saveGame();
    }
    refreshTitleBadges();
    SoundEngine.playSelect();
    UIManager.toast('⚔️ 개발자 테스트 모드가 종료되었습니다. (정식 세이브 데이터 보호됨)', 'info');
  });
  document.querySelectorAll('[data-dev]').forEach(btn => {
    btn.addEventListener('click', () => DevTestModule.handleAction(btn.dataset.dev));
  });
});
