'use strict';

/* =========================================================================
   MODULE 9: AssetRenderer — 공식 그래픽 에셋 팩(스프라이트 시트/아이콘/이펙트/배경)
   ========================================================================= */
const ASSET_MAP = {
  "bat_attack_sheet": "./assets/monsters/bat_attack_sheet.webp",
  "bat_hit_sheet": "./assets/monsters/bat_hit_sheet.webp",
  "bat_idle_sheet": "./assets/monsters/bat_idle_sheet.webp",
  "bg_floor_1": "./assets/bg/bg_floor_1.webp",
  "bg_floor_10": "./assets/bg/bg_floor_10.webp",
  "bg_floor_11": "./assets/bg/bg_floor_11.webp",
  "bg_floor_12": "./assets/bg/bg_floor_12.webp",
  "bg_floor_2": "./assets/bg/bg_floor_2.webp",
  "bg_floor_3": "./assets/bg/bg_floor_3.webp",
  "bg_floor_4": "./assets/bg/bg_floor_4.webp",
  "bg_floor_5": "./assets/bg/bg_floor_5.webp",
  "bg_floor_6": "./assets/bg/bg_floor_6.webp",
  "bg_floor_7": "./assets/bg/bg_floor_7.webp",
  "bg_floor_8": "./assets/bg/bg_floor_8.webp",
  "bg_floor_9": "./assets/bg/bg_floor_9.webp",
  "bg_growth_path": "./assets/bg/bg_growth_path.webp",
  "bg_skill_select": "./assets/bg/bg_skill_select.webp",
  "bg_title_screen": "./assets/bg/bg_title_screen.webp",
  "boss_dragon_attack_sheet": "./assets/monsters/boss_dragon_attack_sheet.webp",
  "boss_dragon_hit_sheet": "./assets/monsters/boss_dragon_hit_sheet.webp",
  "boss_dragon_idle_sheet": "./assets/monsters/boss_dragon_idle_sheet.webp",
  "boss_lich_attack_sheet": "./assets/monsters/boss_lich_attack_sheet.webp",
  "boss_lich_hit_sheet": "./assets/monsters/boss_lich_hit_sheet.webp",
  "boss_lich_idle_sheet": "./assets/monsters/boss_lich_idle_sheet.webp",
  "boss_ogre_attack_sheet": "./assets/monsters/boss_ogre_attack_sheet.webp",
  "boss_ogre_hit_sheet": "./assets/monsters/boss_ogre_hit_sheet.webp",
  "boss_ogre_idle_sheet": "./assets/monsters/boss_ogre_idle_sheet.webp",
  "cmd_shield": "./assets/skills/cmd_shield.webp",
  "cmd_slash": "./assets/skills/cmd_slash.webp",
  "cmd_sword": "./assets/skills/cmd_sword.webp",
  "dark_knight_attack_sheet": "./assets/monsters/dark_knight_attack_sheet.webp",
  "dark_knight_hit_sheet": "./assets/monsters/dark_knight_hit_sheet.webp",
  "dark_knight_idle_sheet": "./assets/monsters/dark_knight_idle_sheet.webp",
  "fx_hit_spark_sheet": "./assets/fx/fx_hit_spark_sheet.webp",
  "fx_level_up_sheet": "./assets/fx/fx_level_up_sheet.webp",
  "fx_potion_heal_sheet": "./assets/fx/fx_potion_heal_sheet.webp",
  "fx_shield_block_sheet": "./assets/fx/fx_shield_block_sheet.webp",
  "fx_sword_slash_sheet": "./assets/fx/fx_sword_slash_sheet.webp",
  "gargoyle_attack_sheet": "./assets/monsters/gargoyle_attack_sheet.webp",
  "gargoyle_hit_sheet": "./assets/monsters/gargoyle_hit_sheet.webp",
  "gargoyle_idle_sheet": "./assets/monsters/gargoyle_idle_sheet.webp",
  "gem6_circle": "./assets/gems/gem6_circle.webp",
  "gem6_diamond": "./assets/gems/gem6_diamond.webp",
  "gem6_heart": "./assets/gems/gem6_heart.webp",
  "gem6_hex": "./assets/gems/gem6_hex.webp",
  "gem6_square": "./assets/gems/gem6_square.webp",
  "gem6_star": "./assets/gems/gem6_star.webp",
  "goblin_attack_sheet": "./assets/monsters/goblin_attack_sheet.webp",
  "goblin_hit_sheet": "./assets/monsters/goblin_hit_sheet.webp",
  "goblin_idle_sheet": "./assets/monsters/goblin_idle_sheet.webp",
  "golem_attack_sheet": "./assets/monsters/golem_attack_sheet.webp",
  "golem_hit_sheet": "./assets/monsters/golem_hit_sheet.webp",
  "golem_idle_sheet": "./assets/monsters/golem_idle_sheet.webp",
  "knight_attack_sheet": "./assets/knight/knight_attack_sheet.webp",
  "knight_defend_sheet": "./assets/knight/knight_defend_sheet.webp",
  "knight_hit_sheet": "./assets/knight/knight_hit_sheet.webp",
  "knight_idle_sheet": "./assets/knight/knight_idle_sheet.webp",
  "mark_pearl": "./assets/gems/mark_pearl.webp",
  "mark_slot1": "./assets/gems/mark_slot1.webp",
  "mark_slot2": "./assets/gems/mark_slot2.webp",
  "orc_attack_sheet": "./assets/monsters/orc_attack_sheet.webp",
  "orc_hit_sheet": "./assets/monsters/orc_hit_sheet.webp",
  "orc_idle_sheet": "./assets/monsters/orc_idle_sheet.webp",
  "skeleton_attack_sheet": "./assets/monsters/skeleton_attack_sheet.webp",
  "skeleton_hit_sheet": "./assets/monsters/skeleton_hit_sheet.webp",
  "skeleton_idle_sheet": "./assets/monsters/skeleton_idle_sheet.webp",
  "skill_atk_1": "./assets/skills/skill_atk_1.webp",
  "skill_atk_2a": "./assets/skills/skill_atk_2a.webp",
  "skill_atk_2b": "./assets/skills/skill_atk_2b.webp",
  "skill_atk_3a": "./assets/skills/skill_atk_3a.webp",
  "skill_atk_3b": "./assets/skills/skill_atk_3b.webp",
  "skill_atk_3c": "./assets/skills/skill_atk_3c.webp",
  "skill_atk_3d": "./assets/skills/skill_atk_3d.webp",
  "skill_def_1": "./assets/skills/skill_def_1.webp",
  "skill_def_2a": "./assets/skills/skill_def_2a.webp",
  "skill_def_2b": "./assets/skills/skill_def_2b.webp",
  "skill_def_3a": "./assets/skills/skill_def_3a.webp",
  "skill_def_3b": "./assets/skills/skill_def_3b.webp",
  "skill_def_3c": "./assets/skills/skill_def_3c.webp",
  "skill_def_3d": "./assets/skills/skill_def_3d.webp",
  "slime_attack_sheet": "./assets/monsters/slime_attack_sheet.webp",
  "slime_hit_sheet": "./assets/monsters/slime_hit_sheet.webp",
  "slime_idle_sheet": "./assets/monsters/slime_idle_sheet.webp",
  "ui_crest_royal": "./assets/ui/ui_crest_royal.webp",
  "ui_divider_wings": "./assets/ui/ui_divider_wings.webp",
  "wolf_attack_sheet": "./assets/monsters/wolf_attack_sheet.webp",
  "wolf_hit_sheet": "./assets/monsters/wolf_hit_sheet.webp",
  "wolf_idle_sheet": "./assets/monsters/wolf_idle_sheet.webp"
};

const AssetRenderer = {
  get(key) {
    return ASSET_MAP[key] || '';
  },

  setStageBackground(stageId = 1) {
    const arenaEl = document.getElementById('battle-arena');
    if (!arenaEl) return;
    const sId = Math.max(1, Math.min(30, Number(stageId) || 1));
    const bgIdx = Math.max(1, Math.min(12, Math.ceil(sId / 2.5)));
    const url = this.get(`bg_floor_${bgIdx}`) || this.get('bg_floor_1');
    if (url) {
      arenaEl.style.backgroundImage = `linear-gradient(180deg, rgba(8,12,24,0.20) 0%, rgba(10,15,30,0.12) 60%, rgba(9,13,24,0.70) 100%), url("${url}")`;
    }
  },

  initStaticVisuals() {
    const titleEl = document.getElementById('title-screen');
    const stageEl = document.getElementById('stage-select-screen');
    if (this.get('bg_title_screen')) {
      const bgCss = `linear-gradient(180deg, rgba(8,12,24,0.35), rgba(8,12,24,0.72)), url("${this.get('bg_title_screen')}")`;
      if (titleEl) titleEl.style.backgroundImage = bgCss;
      if (stageEl) stageEl.style.backgroundImage = bgCss;
    }
    this.setStageBackground(1);
    const pathCard = document.getElementById('modal-path-card');
    if (pathCard && this.get('bg_growth_path')) {
      pathCard.style.backgroundImage = `linear-gradient(180deg, rgba(10,15,30,0.82), rgba(10,15,30,0.92)), url("${this.get('bg_growth_path')}")`;
    }
    const skillCard = document.getElementById('modal-skill-card');
    if (skillCard && this.get('bg_skill_select')) {
      skillCard.style.backgroundImage = `linear-gradient(180deg, rgba(10,15,30,0.82), rgba(10,15,30,0.92)), url("${this.get('bg_skill_select')}")`;
    }
    const crest = document.getElementById('ui-crest-img');
    if (crest) crest.src = this.get('ui_crest_royal');
    const eCrest = document.getElementById('ending-crest-img');
    if (eCrest) eCrest.src = this.get('ui_crest_royal');
    const divider = document.getElementById('ui-divider-img');
    if (divider) divider.src = this.get('ui_divider_wings');
    const lvlFx = document.getElementById('level-up-fx-sprite');
    if (lvlFx && this.get('fx_level_up_sheet')) {
      lvlFx.style.backgroundImage = `url("${this.get('fx_level_up_sheet')}")`;
    }
    const s1b = document.getElementById('slot1-badge-img');
    if (s1b) s1b.src = this.get('mark_slot1');
    const s2b = document.getElementById('slot2-badge-img');
    if (s2b) s2b.src = this.get('mark_slot2');
  },

  knightSpriteHTML(action = 'idle') {
    const key = `knight_${action}_sheet`;
    const url = this.get(key) || this.get('knight_idle_sheet');
    const animClass = action === 'idle' ? 'sprite-loop-idle'
      : action === 'defend' ? 'sprite-loop-defend'
      : 'sprite-oneshot';
    return `<div class="sprite-sheet ${animClass}" style="background-image:url('${url}')"></div>`;
  },

  monsterSpriteHTML(typeId, action = 'idle') {
    const tpl = MonsterData[typeId];
    if (tpl && tpl.hasSheet) {
      const key = `${typeId}_${action}_sheet`;
      const url = this.get(key) || this.get(`${typeId}_idle_sheet`);
      const animClass = action === 'idle' ? 'sprite-loop-idle' : 'sprite-oneshot';
      return `<div class="sprite-sheet ${animClass}" style="background-image:url('${url}')"></div>`;
    }
    const url = this.get(`mon_${typeId}`) || this.get('mon_orc');
    const idleCls = action === 'idle' ? 'anim-idle' : '';
    return `<img src="${url}" alt="${tpl ? tpl.name : typeId}" draggable="false" class="w-full h-full object-contain pointer-events-none drop-shadow-[0_6px_10px_rgba(0,0,0,0.75)] ${idleCls}" />`;
  },

  monsterThumbHTML(typeId) {
    const tpl = MonsterData[typeId];
    if (tpl && tpl.hasSheet) {
      return `<div class="sprite-sheet" style="background-image:url('${this.get(typeId + '_idle_sheet')}'); background-position:0% 0%;"></div>`;
    }
    return `<img src="${this.get('mon_' + typeId)}" alt="${tpl ? tpl.name : typeId}" class="w-full h-full object-contain p-0.5" />`;
  },

  knightSVG() {
    return this.knightSpriteHTML('idle');
  },

  monsterSVG(typeId) {
    return this.monsterSpriteHTML(typeId, 'idle');
  },

  // 신규 생성된 투명 배경 명령 아이콘 에셋 매핑 (보석 위에 자연스럽게 얹힘!)
  getCommandAssetKey(cmdId) {
    if (cmdId === 'sword') return 'cmd_sword';
    if (cmdId === 'shield') return 'cmd_shield';
    if (cmdId && cmdId.startsWith('skill_')) {
      const sk = SkillData[cmdId.slice(6)];
      return (sk && (sk.iconAsset || sk.cmdAsset)) || 'cmd_slash';
    }
    return 'cmd_sword';
  },

  cellHTML(colorObj, cmdId) {
    const gemUrl = this.get(colorObj.gemKey);
    const gemImg = `<img src="${gemUrl}" alt="${colorObj.name}" draggable="false" class="pointer-events-none w-[90%] h-[90%] object-contain drop-shadow-[0_3px_5px_rgba(0,0,0,0.75)]" />`;
    if (!cmdId) {
      return gemImg;
    }
    const markKey = cmdId === 'slot1' ? 'mark_slot1' : cmdId === 'slot2' ? 'mark_slot2' : 'mark_pearl';
    const markUrl = this.get(markKey);
    const altLabel = cmdId === 'slot1' ? '1번' : cmdId === 'slot2' ? '2번' : '이동추가';
    return `${gemImg}
      <img src="${markUrl}" alt="${altLabel}" draggable="false" class="pointer-events-none absolute z-[2] w-[46%] h-[46%] object-contain drop-shadow-[0_2px_5px_rgba(0,0,0,0.98)]" />`;
  },

  skillIconHTML(skillId, sizeClass = 'w-10 h-10') {
    const sk = SkillData[skillId];
    const key = (sk && sk.iconAsset) || 'skill_atk_1';
    const url = this.get(key);
    return `<img src="${url}" alt="${skillId}" class="${sizeClass} rounded-lg object-contain border border-amber-400/40 bg-slate-950/70 p-0.5 shadow" />`;
  }
};
