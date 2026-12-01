'use strict';

/* =========================================================================
   MODULE 2: BlockData — 8가지 색깔 블록 + 블록 위 명령(기본 3종 각 3개, 스킬 각 1개)
   ========================================================================= */
const BlockColors = [
  { id: 'square',  name: '사각(주황)', gemKey: 'gem6_square',  dot: '#f97316' },
  { id: 'circle',  name: '원(빨강)',   gemKey: 'gem6_circle',  dot: '#ef4444' },
  { id: 'hex',     name: '육각(보라)', gemKey: 'gem6_hex',     dot: '#a855f7' },
  { id: 'star',    name: '별(노랑)',   gemKey: 'gem6_star',    dot: '#facc15' },
  { id: 'diamond', name: '다이아(파랑)', gemKey: 'gem6_diamond', dot: '#3b82f6' },
  { id: 'heart',   name: '하트(분홍)', gemKey: 'gem6_heart',   dot: '#ec4899' }
];
const BlockColorMap = Object.fromEntries(BlockColors.map(c => [c.id, c]));

const BlockData = {

  sword:  { id: 'sword',  name: '공격', type: 'basic', border: '#f87171', desc: '기본 물리 공격' },
  shield: { id: 'shield', name: '방어', type: 'basic', border: '#38bdf8', desc: '방어 발동 (피해 50% 감소 + 보호막 10%)' },

  getColor(colorId) {
    return BlockColorMap[colorId] || BlockColors[0];
  },

  getCommandInfo(cmdId) {
    if (!cmdId) return null;
    if (this[cmdId]) return this[cmdId];
    if (cmdId.startsWith('skill_')) {
      const skillId = cmdId.slice(6);
      const sk = SkillData[skillId];
      if (sk) {
        return {
          id: cmdId,
          skillId,
          name: sk.name,
          type: 'skill',
          path: sk.path,
          border: sk.path === 'attack' ? '#fb923c' : sk.path === 'defense' ? '#60a5fa' : '#c084fc',
          desc: `[스킬] ${sk.name} — ${sk.effect} (보드에 1개 생성)`
        };
      }
    }
    return null;
  }
};

/* =========================================================================
   MODULE 3: SkillData — 공격형 / 방어형 2대 트리 (1단계 1종 → 2단계 2종 → 3단계 4종)
   ========================================================================= */
const SkillData = {
  // ===================== [공격형 트리] =====================
  // 1단계 (Lv.10 기본 지급)
  atk_1: {
    id: 'atk_1', name: '강타', path: 'attack', tier: 1, tierLabel: '공격 1단계', prereq: null,
    icon: '💥', iconAsset: 'skill_atk_1', cmdAsset: 'skill_atk_1',
    trigger: '슬롯 장착 후 해당 번호 파괴',
    effect: '대상에게 공격력 165% 강력한 일격', valueText: '피해 165%',
    desc: 'Lv.5 공격형 기본 스킬. 검기를 모아 대상에게 묵직한 일격을 가합니다.'
  },
  // 2단계 (Lv.20 2택1)
  atk_2a: {
    id: 'atk_2a', name: '연속 검격', path: 'attack', tier: 2, tierLabel: '공격 2단계', prereq: 'atk_1',
    icon: '⚔️', iconAsset: 'skill_atk_2a', cmdAsset: 'skill_atk_2a',
    trigger: '슬롯 장착 후 해당 번호 파괴',
    effect: '대상에게 120% + 85% 2연속 검격 + 피해 15% 흡혈', valueText: '2연타 (205%) · 흡혈',
    desc: '강타의 상위 2단계 스킬. 눈 깜짝할 사이에 2연속 검격을 쏟아붓고 가한 피해의 15%만큼 체력을 회복합니다.'
  },
  atk_2b: {
    id: 'atk_2b', name: '파괴 일격', path: 'attack', tier: 2, tierLabel: '공격 2단계', prereq: 'atk_1',
    icon: '🔨', iconAsset: 'skill_atk_2b', cmdAsset: 'skill_atk_2b',
    trigger: '슬롯 장착 후 해당 번호 파괴',
    effect: '방어 100% 관통 165% 피해 + 2턴 방어력 30% 파괴 + 피해 15% 흡혈', valueText: '방무 165% · 방깎 · 흡혈',
    desc: '강타의 상위 2단계 스킬. 적의 갑옷을 부수고 방어력을 무시한 일격을 날리며 피해의 15%를 회복합니다.'
  },
  // 3단계 (Lv.30 2택1 — 총 4가지!)
  atk_3a: {
    id: 'atk_3a', name: '질풍 난무', path: 'attack', tier: 3, tierLabel: '공격 3단계', prereq: 'atk_2a',
    icon: '🌪️', iconAsset: 'skill_atk_3a', cmdAsset: 'skill_atk_3a',
    trigger: '슬롯 장착 후 해당 번호 파괴',
    effect: '대상에게 95% × 3연속 초고속 검격 (총 285%) + 20% 흡혈 · 투지 보호막 10%', valueText: '3연타 (285%) · 흡혈/보호막',
    desc: '연속 검격의 궁극 3단계 스킬. 폭풍 같은 3연속 베기로 적을 제압하고 흡혈 및 투지 보호막을 얻습니다.'
  },
  atk_3b: {
    id: 'atk_3b', name: '회전 베기', path: 'attack', tier: 3, tierLabel: '공격 3단계', prereq: 'atk_2a',
    icon: '🌀', iconAsset: 'skill_atk_3b', cmdAsset: 'skill_atk_3b',
    trigger: '슬롯 장착 후 해당 번호 파괴',
    effect: '모든 몬스터에게 공격력 175% 광역 검격 + 20% 흡혈 · 투지 보호막 10%', valueText: '전체 175% · 흡혈/보호막',
    desc: '연속 검격의 궁극 3단계 스킬. 전방의 모든 몬스터를 쓸어버리고 흡혈 및 투지 보호막을 얻습니다.'
  },
  atk_3c: {
    id: 'atk_3c', name: '처형 일격', path: 'attack', tier: 3, tierLabel: '공격 3단계', prereq: 'atk_2b',
    icon: '🎯', iconAsset: 'skill_atk_3c', cmdAsset: 'skill_atk_3c',
    trigger: '슬롯 장착 후 해당 번호 파괴',
    effect: '방어 무시 240% 일격 (적 HP 50% 이하 시 300%) + 20% 흡혈 · 투지 보호막 10%', valueText: '방무 240~300% · 흡혈/보호막',
    desc: '파괴 일격의 궁극 3단계 스킬. 약해진 적을 끝내는 치명적인 처형기로 흡혈과 투지 보호막을 얻습니다.'
  },
  atk_3d: {
    id: 'atk_3d', name: '대지 분쇄', path: 'attack', tier: 3, tierLabel: '공격 3단계', prereq: 'atk_2b',
    icon: '💥', iconAsset: 'skill_atk_3d', cmdAsset: 'skill_atk_3d',
    trigger: '슬롯 장착 후 해당 번호 파괴',
    effect: '대상 210% 강타 + 모든 적 방어력 3턴간 40% 파괴 + 20% 흡혈 · 투지 보호막 10%', valueText: '210% · 광역방깎 · 흡혈',
    desc: '파괴 일격의 궁극 3단계 스킬. 대지를 가르는 충격파로 모든 적의 방어를 무너뜨리고 흡혈·보호막을 얻습니다.'
  },

  // ===================== [방어형 트리] =====================
  // 1단계 (Lv.5 기본 지급)
  def_1: {
    id: 'def_1', name: '방패 강화', path: 'defense', tier: 1, tierLabel: '방어 1단계', prereq: null,
    icon: '🛡️', iconAsset: 'skill_def_1', cmdAsset: 'skill_def_1',
    trigger: '슬롯 장착 후 해당 번호 파괴',
    effect: '방어 발동(피해감소 55%) + 최대 HP 24% 보호막 생성', valueText: 'DR 55% + 보호막 24%',
    desc: '5F 방어형 기본 스킬. 두꺼운 보호막을 생성하며 견고한 방어 태세를 갖춥니다.'
  },
  // 2단계 (15F 2택1)
  def_2a: {
    id: 'def_2a', name: '철벽 수호', path: 'defense', tier: 2, tierLabel: '방어 2단계', prereq: 'def_1',
    icon: '🏰', iconAsset: 'skill_def_2a', cmdAsset: 'skill_def_2a',
    trigger: '슬롯 장착 후 해당 번호 파괴',
    effect: '피해감소 75% + 최대 HP 30% 강력 보호막 생성', valueText: 'DR 75% + 보호막 30%',
    desc: '방패 강화의 상위 2단계 스킬. 난공불락의 철벽 수비와 두꺼운 보호막을 전개합니다.'
  },
  def_2b: {
    id: 'def_2b', name: '반격 태세', path: 'defense', tier: 2, tierLabel: '방어 2단계', prereq: 'def_1',
    icon: '🔁', iconAsset: 'skill_def_2b', cmdAsset: 'skill_def_2b',
    trigger: '슬롯 장착 후 해당 번호 파괴',
    effect: '방어 발동 + 보호막 18% + 피격 시 (ATK+DEF)×125% 반격', valueText: '보호막 18% + 반격 125%',
    desc: '방패 강화의 상위 2단계 스킬. 보호막으로 버티며 피격 즉시 매서운 반격을 가합니다.'
  },
  // 3단계 (25F 2택1 — 총 4가지!)
  def_3a: {
    id: 'def_3a', name: '절대 요새', path: 'defense', tier: 3, tierLabel: '방어 3단계', prereq: 'def_2a',
    icon: '💎', iconAsset: 'skill_def_3a', cmdAsset: 'skill_def_3a',
    trigger: '슬롯 장착 후 해당 번호 파괴',
    effect: '피해감소 85% + 최대 HP 45% 초대형 보호막 생성', valueText: 'DR 85% + 보호막 45%',
    desc: '철벽 수호의 궁극 3단계 스킬. 어떤 강공도 뚫지 못하는 절대 방벽을 세웁니다.'
  },
  def_3b: {
    id: 'def_3b', name: '불굴의 성채', path: 'defense', tier: 3, tierLabel: '방어 3단계', prereq: 'def_2a',
    icon: '🏯', iconAsset: 'skill_def_3b', cmdAsset: 'skill_def_3b',
    trigger: '슬롯 장착 후 해당 번호 파괴',
    effect: '피해감소 70% + 보호막 32% + 모든 적 공격력 3턴간 35% 약화', valueText: 'DR 70% · 보호막32% · 적약화',
    desc: '철벽 수호의 궁극 3단계 스킬. 견고한 성채를 세우고 모든 적의 공격력을 크게 약화시킵니다.'
  },
  def_3c: {
    id: 'def_3c', name: '심판의 반격', path: 'defense', tier: 3, tierLabel: '방어 3단계', prereq: 'def_2b',
    icon: '⚖️', iconAsset: 'skill_def_3c', cmdAsset: 'skill_def_3c',
    trigger: '슬롯 장착 후 해당 번호 파괴',
    effect: '방어 발동 + 보호막 24% + 피격 시 전체 적에게 (ATK+DEF)×150% 광역 반격', valueText: '보호막 24% + 광역반격 150%',
    desc: '반격 태세의 궁극 3단계 스킬. 공격을 받아내면 전방의 모든 적에게 강력한 심판을 내립니다.'
  },
  def_3d: {
    id: 'def_3d', name: '기사의 돌진', path: 'defense', tier: 3, tierLabel: '방어 3단계', prereq: 'def_2b',
    icon: '🏇', iconAsset: 'skill_def_3d', cmdAsset: 'skill_def_3d',
    trigger: '슬롯 장착 후 해당 번호 파괴',
    effect: '방어 발동 + 즉시 (DEF×280% + ATK×120%) 방패 강타 + 방어력 30% 파괴', valueText: '강력 방패강타 + 방깎 + 방어',
    desc: '반격 태세의 궁극 3단계 스킬. 방패를 앞세워 돌진해 방어와 치명적인 타격·방어 파괴를 동시에 가합니다.'
  }
};

const PATH_NAMES = {
  attack: '공격형',
  defense: '방어형'
};

/* =========================================================================
   MODULE 4: MonsterData — 일반 9종 + 보스 3종 (총 12종 몬스터)
   ========================================================================= */
const MonsterData = {
  // 기존 4프레임 시트 몬스터 3종
  slime:       { id: 'slime',       name: '슬라임',         hasSheet: true,  isBoss: false, hpMult: 0.90, atkMult: 0.90, defMult: 0.70 },
  goblin:      { id: 'goblin',      name: '고블린',         hasSheet: true,  isBoss: false, hpMult: 0.95, atkMult: 1.05, defMult: 0.85 },
  skeleton:    { id: 'skeleton',    name: '해골 전사',      hasSheet: true,  isBoss: false, hpMult: 1.05, atkMult: 1.00, defMult: 1.15 },
  // 신규 일반 몬스터 6종
  bat:         { id: 'bat',         name: '흡혈 박쥐',      hasSheet: true, isBoss: false, hpMult: 0.82, atkMult: 1.12, defMult: 0.65 },
  orc:         { id: 'orc',         name: '오크 전사',      hasSheet: true, isBoss: false, hpMult: 1.15, atkMult: 1.08, defMult: 1.05 },
  wolf:        { id: 'wolf',        name: '어둠 늑대',      hasSheet: true, isBoss: false, hpMult: 0.92, atkMult: 1.15, defMult: 0.80 },
  golem:       { id: 'golem',       name: '석조 골렘',      hasSheet: true, isBoss: false, hpMult: 1.30, atkMult: 0.92, defMult: 1.35 },
  dark_knight: { id: 'dark_knight', name: '흑기사',         hasSheet: true, isBoss: false, hpMult: 1.15, atkMult: 1.12, defMult: 1.20 },
  gargoyle:    { id: 'gargoyle',    name: '가고일',         hasSheet: true, isBoss: false, hpMult: 1.08, atkMult: 1.10, defMult: 1.15 },
  // 10층 · 20층 · 30층 전용 보스 3종
  boss_ogre:   { id: 'boss_ogre',   name: '오크 대족장',    hasSheet: true, isBoss: true,  hpMult: 1.00, atkMult: 1.00, defMult: 1.05 },
  boss_lich:   { id: 'boss_lich',   name: '암흑 리치 군주', hasSheet: true, isBoss: true,  hpMult: 1.05, atkMult: 1.08, defMult: 1.00 },
  boss_dragon: { id: 'boss_dragon', name: '심연의 마왕 드래곤', hasSheet: true, isBoss: true, hpMult: 1.15, atkMult: 1.12, defMult: 1.15 },

  // 개발자 테스트용 임의 웨이브 생성
  createWave(waveNumber, playerLevel, forceCount = null) {
    const count = forceCount !== null ? forceCount : 3;
    const pool = ['slime', 'goblin', 'skeleton', 'bat', 'orc', 'wolf', 'golem', 'dark_knight', 'gargoyle'];
    const enemies = Array.from({ length: count }, () => pool[Math.floor(Math.random() * pool.length)]);
    return StageData.buildMonstersForFloor(Math.max(1, Math.min(30, playerLevel)), enemies, false);
  }
};

/* =========================================================================
   MODULE 4B: StageData — 시련의 탑 30층 (기사 Lv = 층수 기준 적정 난도 밸런스)
   ========================================================================= */
const StageData = {
  STAGES: [
    { id: 1,  name: '성문 앞 초원',       enemies: ['slime'] },
    { id: 2,  name: '초원의 슬라임 굴',   enemies: ['slime', 'slime'] },
    { id: 3,  name: '이끼 낀 돌다리',     enemies: ['goblin'] },
    { id: 4,  name: '안개 숲 입구',       enemies: ['slime', 'bat'] },
    { id: 5,  name: '고블린 정찰로',      enemies: ['goblin', 'bat'] },
    { id: 6,  name: '버려진 감시탑',      enemies: ['orc'] },
    { id: 7,  name: '황혼의 야수길',      enemies: ['wolf', 'goblin'] },
    { id: 8,  name: '오크 전초 기지',     enemies: ['orc', 'wolf'] },
    { id: 9,  name: '족장의 관문 앞',     enemies: ['goblin', 'orc', 'bat'] },
    { id: 10, name: '오크 대족장의 요새', enemies: ['boss_ogre'], boss: true },

    { id: 11, name: '어둠의 성채 입구',   enemies: ['skeleton', 'bat'] },
    { id: 12, name: '해골 병영',          enemies: ['skeleton', 'skeleton'] },
    { id: 13, name: '늑대 무리의 협곡',   enemies: ['wolf', 'wolf'] },
    { id: 14, name: '고대 룬 석실',       enemies: ['golem'] },
    { id: 15, name: '저주받은 회랑',      enemies: ['skeleton', 'orc'] },
    { id: 16, name: '골렘 수호 구역',     enemies: ['golem', 'bat'] },
    { id: 17, name: '고블린 매복 소굴',   enemies: ['goblin', 'orc', 'skeleton'] },
    { id: 18, name: '타락한 수련장',      enemies: ['dark_knight', 'skeleton'] },
    { id: 19, name: '망자의 지하 묘지',   enemies: ['skeleton', 'golem', 'bat'] },
    { id: 20, name: '암흑 리치의 성소',   enemies: ['boss_lich'], boss: true },

    { id: 21, name: '석상의 첨탑',        enemies: ['gargoyle', 'wolf'] },
    { id: 22, name: '칠흑의 기사단실',    enemies: ['dark_knight', 'dark_knight'] },
    { id: 23, name: '가고일 감시 회랑',   enemies: ['gargoyle', 'gargoyle'] },
    { id: 24, name: '룬 거인의 제단',     enemies: ['golem', 'dark_knight'] },
    { id: 25, name: '심연의 전초지',      enemies: ['dark_knight', 'gargoyle', 'orc'] },
    { id: 26, name: '화염 용암 다리',     enemies: ['golem', 'gargoyle'] },
    { id: 27, name: '마계 근위대 초소',   enemies: ['dark_knight', 'dark_knight', 'gargoyle'] },
    { id: 28, name: '심연의 왕좌 앞',     enemies: ['golem', 'gargoyle', 'dark_knight'] },
    { id: 29, name: '마왕성 최종 관문',   enemies: ['dark_knight', 'gargoyle', 'golem'] },
    { id: 30, name: '마왕성 최상층',      enemies: ['boss_dragon'], boss: true }
  ],

  getStage(stageId) {
    return this.STAGES.find(s => s.id === stageId) || this.STAGES[0];
  },

  // 기사 레벨 = 탑 층수(L)일 때 적당한 난도로 클리어되도록 정교하게 계산된 스탯 공식
  buildMonstersForFloor(floorLv, enemyIds, isBossStage = false, hardMode = false) {
    const L = Math.max(1, Math.min(30, floorLv));
    const count = enemyIds.length;

    // 동렙 기사의 기준 스탯 (계열 보너스 평균 반영)
    const kHp  = GameConfig.KNIGHT_BASE.hp  + (L - 1) * GameConfig.KNIGHT_PER_LEVEL.hp  + (L >= 5 ? (L - 4) * 3 : 0);
    const kAtk = GameConfig.KNIGHT_BASE.atk + (L - 1) * GameConfig.KNIGHT_PER_LEVEL.atk + (L >= 5 ? (L - 4) * 1 : 0);
    const kDef = GameConfig.KNIGHT_BASE.def + (L - 1) * GameConfig.KNIGHT_PER_LEVEL.def + (L >= 5 ? (L - 4) * 0.5 : 0);

    // 초반(1~4F) 템포 개선: 스킬 해금 전 구간 HP 배수 1.45 적용, 5F 이후 2.0
    const normalHpMult = L <= 4 ? 1.45 : 2.0;
    const hardHpScale = hardMode ? 1.35 : 1.0;
    const hardDmgScale = hardMode ? 1.20 : 1.0;

    const waveHpBudget = (isBossStage
      ? kAtk * (8.8 + (L / 30) * 2.2) * 1.55
      : kAtk * (4.4 + (L / 30) * 1.5) * (count === 1 ? 1.0 : count === 2 ? 1.12 : 1.22) * normalHpMult) * hardHpScale;

    const waveNetDmgBudget = (isBossStage
      ? kHp * 0.23
      : kHp * (0.14 + (L / 30) * 0.05) * (count === 1 ? 1.0 : 1.08)) * hardDmgScale;

    const baseDef = Math.round(1.5 + (L - 1) * 0.95);

    return enemyIds.map((typeId, i) => {
      const tpl = MonsterData[typeId] || MonsterData.slime;
      const maxHp = Math.max(24, Math.round((waveHpBudget / count) * tpl.hpMult));
      const netDmgEach = (waveNetDmgBudget / count) * tpl.atkMult;
      const atk = Math.max(6, Math.round(netDmgEach + kDef * 0.55));
      const def = Math.max(1, Math.round(baseDef * tpl.defMult));

      return {
        uid: `m_f${L}_${i}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        typeId: tpl.id,
        isBoss: !!tpl.isBoss,
        name: count > 1 ? `${hardMode ? '🔥' : ''}${tpl.name} ${String.fromCharCode(65 + i)}` : `${hardMode ? '🔥' : ''}${tpl.name}`,
        level: L,
        maxHp,
        hp: maxHp,
        atk,
        def,
        defBreakTurns: 0,
        defBreakPct: 0.30,
        defBreakJustApplied: false,
        atkWeakenTurns: 0,
        bossTurnCount: 0,
        chargingHeavy: false,
        alive: true
      };
    });
  },

  createStageMonsters(stageId, hardMode = false) {
    const stg = this.getStage(stageId);
    return this.buildMonstersForFloor(stg.id, stg.enemies, !!stg.boss, hardMode);
  }
};
