'use strict';

/* =========================================================================
   MODULE 1: GameConfig — 모든 밸런스 수치 및 규칙 상수 (수정 용이)
   ========================================================================= */
const GameConfig = {
  MAX_LEVEL: 30,
  PATH_SELECT_LEVEL: 5,
  SKILL_SELECT_LEVELS: [15, 25],
  SLOT_EXPAND_LEVELS: [10, 20],
  ENABLE_DEV_TEST_MODE: true, // 출시 전 false로 변경하면 개발자 테스트 모드 완전 비활성화

  MODE_SETTINGS: {
    normal: {
      id: 'normal',
      label: '정식 플레이',
      expMultiplier: 1,
      saveKey: 'knight_rpg_save_normal_v1'
    },
    dev: {
      id: 'dev',
      label: '개발자 테스트',
      expMultiplier: 20,
      saveKey: 'knight_rpg_save_dev_v1'
    }
  },

  // 퍼즐판 크기: 가로 6열 × 세로 7행 (6×7 = 42칸) 고정
  BOARD_COLS: 6,
  BOARD_ROWS: 7,

  // 방어 시스템 기본 수치
  BASE_GUARD_DAMAGE_REDUCTION: 0.50, // 초기 피해 감소 50%

  // 기사 초기 능력치 및 레벨업 성장치
  KNIGHT_BASE: { hp: 120, atk: 18, def: 6 },
  KNIGHT_PER_LEVEL: { hp: 18, atk: 4, def: 2 },
  PATH_LEVEL_BONUS: {
    attack:  { hp: 0, atk: 2, def: 0 },
    defense: { hp: 8, atk: 0, def: 1 }
  }
};
