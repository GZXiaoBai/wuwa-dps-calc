import { CharacterData, WeaponData, EchoSet, EchoPreset, RawCharacterData, RawWeaponData, WeaponType, ElementType, StatType } from '../types';
import crawledCharacters from './crawled_characters_detailed.json';
import crawledWeapons from './crawled_weapons_detailed.json';

const ELEMENT_CN_TO_EN: Record<string, string> = {
  '气动': 'Aero',
  '冷凝': 'Glacio',
  '导电': 'Electro',
  '热熔': 'Fusion',
  '湮灭': 'Havoc',
  '衍射': 'Spectro',
  '物理': 'Physical',
  '未知': 'Spectro'
};

const WEAPON_TYPE_CN_TO_EN: Record<string, string> = {
  '迅刀': 'Sword',
  '重刃': 'Broadblade',
  '配枪': 'Pistols',
  '臂铠': 'Gauntlets',
  '音感仪': 'Rectifier',
  '未知': 'Sword'
};

// Mapping scraped types (which might be English or Chinese mixed)
const NORMALIZE_WEAPON_TYPE = (type: string): WeaponType => {
  if (WEAPON_TYPE_CN_TO_EN[type]) return WEAPON_TYPE_CN_TO_EN[type] as WeaponType;
  if (['Sword', 'Broadblade', 'Pistols', 'Gauntlets', 'Rectifier'].includes(type)) return type as WeaponType;
  return 'Sword';
};

// Helper to clean names for generic usage if needed, but we use strict mapping for assets
const getAssetPath = (name: string, folder: string) => {
  const cleanName = name.replace(/\//g, '-').replace(/\s+/g, '_');
  return `/assets/${folder}/${cleanName}.png`;
};

export const CHARACTERS: CharacterData[] = crawledCharacters.map((c: RawCharacterData) => {
  const enElement = (ELEMENT_CN_TO_EN[c.element] || 'Spectro') as ElementType;
  const enWeapon = NORMALIZE_WEAPON_TYPE(c.weaponType);

  return {
    id: c.name,
    name: c.name,
    element: enElement,
    weaponType: enWeapon,
    baseStats: c.baseStats || { hp: 10000, atk: 300, def: 1000 },
    growth: { hp: 0, atk: 0, def: 0 },
    resonanceChain: c.resonanceChain || [],
    iconUrl: getAssetPath(c.name, 'characters')
  };
});



// Stat Name Mapping
const STAT_CN_TO_EN: Record<string, StatType> = {
  '攻击': 'ATK', '攻击力': 'ATK',
  '攻击力投入': 'ATK%', // Specific wiki weirdness?
  '生命': 'HP', '生命值': 'HP',
  '防御': 'DEF', '防御力': 'DEF',
  '暴击': 'CRIT Rate', '暴击率': 'CRIT Rate',
  '暴击伤害': 'CRIT DMG', '爆伤': 'CRIT DMG',
  '共鸣效率': 'Energy Regen', '充能': 'Energy Regen',
  '治疗效果加成': 'Healing Bonus',
  '冷凝伤害加成': 'Glacio DMG Bonus',
  '热熔伤害加成': 'Fusion DMG Bonus',
  '导电伤害加成': 'Electro DMG Bonus',
  '气动伤害加成': 'Aero DMG Bonus',
  '衍射伤害加成': 'Spectro DMG Bonus',
  '湮灭伤害加成': 'Havoc DMG Bonus'
};
const NORMALIZE_STAT = (type: string): StatType => {
  // Remove non-alphanumeric if needed or trim
  const t = type.trim();
  if (STAT_CN_TO_EN[t]) return STAT_CN_TO_EN[t];
  return t as StatType;
};

export const WEAPONS: WeaponData[] = crawledWeapons.map((w: RawWeaponData) => {
  const enType = NORMALIZE_WEAPON_TYPE(w.type);

  // Derive Substat from stats if missing
  let subStat = w.subStat ? { type: w.subStat.type as StatType, value: w.subStat.value } : { type: 'ATK%' as StatType, value: 30 };
  const statsAny = (w as any).stats;

  if (statsAny) {
    // Try to find Lv 90 or Max level
    const levels = Object.keys(statsAny).map(Number).sort((a, b) => b - a); // Descending
    if (levels.length > 0) {
      const maxLvl = levels[0];
      const s = statsAny[maxLvl].subStat;
      if (s) {
        subStat = { type: NORMALIZE_STAT(s.type), value: s.value };
      }
    }
    // Also normalize keys in stats object for calculator
    // Actually we'll just let calculator handle raw lookups but we should pass normalized types if possible.
    // But statsAny is messy. We'll rely on calculator to re-normalize if needed or do it here.
    // Let's do it here for cleanliness? No, deep clone is expensive. 
    // We will ensure subStat (the default) is correct.
  }

  return {
    id: w.name,
    name: w.name,
    type: enType,
    baseAtk: w.baseAtk || 400,
    subStat,
    stats: statsAny,
    passive: w.passive || { name: "神兵技能", description: "暂无详细描述" },
    iconUrl: getAssetPath(w.name, 'weapons')
  };
});

// Full Echo Set List (Manual Update based on user request & Wiki data)
export const ECHO_SETS: EchoSet[] = [
  // --- 1.0 Standard Sets ---
  {
    id: '凝夜白霜',
    name: '凝夜白霜 (Glacio I)',
    twoPieceEffect: '冷凝伤害提升10%',
    fivePieceEffect: '使用普攻或重击后，冷凝伤害提升10%，该效果可叠加三层，持续15秒。',
    iconUrl: ''
  },
  {
    id: '熔山裂谷',
    name: '熔山裂谷 (Fusion I)',
    twoPieceEffect: '热熔伤害提升10%',
    fivePieceEffect: '使用共鸣技能后，热熔伤害提升30%，持续15秒。',
    iconUrl: ''
  },
  {
    id: '彻空冥雷',
    name: '彻空冥雷 (Electro I)',
    twoPieceEffect: '导电伤害提升10%',
    fivePieceEffect: '使用重击或共鸣技能后，导电伤害提升15%，该效果可叠加两层，每层各持续15秒。',
    iconUrl: ''
  },
  {
    id: '啸谷长风',
    name: '啸谷长风 (Aero I)',
    twoPieceEffect: '气动伤害提升10%',
    fivePieceEffect: '使用变奏技能登场后，气动伤害提升30%，持续15秒。',
    iconUrl: ''
  },
  {
    id: '浮星祛暗',
    name: '浮星祛暗 (Spectro I)',
    twoPieceEffect: '衍射伤害提升10%',
    fivePieceEffect: '使用变奏技能登场时，衍射伤害提升30%，持续15秒。',
    iconUrl: ''
  },
  {
    id: '沉日劫明',
    name: '沉日劫明 (Havoc I)',
    twoPieceEffect: '湮灭伤害提升10%',
    fivePieceEffect: '使用普攻或重击后，湮灭伤害提升7.5%，该效果可叠加四层，持续15秒。',
    iconUrl: ''
  },
  {
    id: '隐世回光',
    name: '隐世回光 (Healing)',
    twoPieceEffect: '治疗效果提升10%',
    fivePieceEffect: '自身为友方提供治疗时，全队共鸣者攻击力提升15%，持续30秒。',
    iconUrl: ''
  },
  {
    id: '轻云出月',
    name: '轻云出月 (Energy)',
    twoPieceEffect: '共鸣效率提升10%',
    fivePieceEffect: '使用延奏技能后，下一个登场的共鸣者攻击力提升22.5%，持续15秒。',
    iconUrl: ''
  },
  {
    id: '不绝余音',
    name: '不绝余音 (ATK I)',
    twoPieceEffect: '攻击力提升10%',
    fivePieceEffect: '在场时，自身攻击力每1.5秒提升5%，该效果最多叠加四层。延奏技能伤害提升60%。',
    iconUrl: ''
  },

  // --- New / Series II Sets ---
  {
    id: '凌冽决断之心',
    name: '凌冽决断之心 (Glacio II)',
    twoPieceEffect: '共鸣技能伤害提升12%',
    fivePieceEffect: '施放共鸣技能时，自身冷凝伤害提升22.5%，持续15秒；施放共鸣解放时，共鸣技能伤害提升18%，持续5秒，可叠加2层。',
    iconUrl: ''
  },
  {
    id: '奔狼燎原之焰',
    name: '奔狼燎原之焰 (Fusion II)',
    twoPieceEffect: '热熔伤害提升10%',
    fivePieceEffect: '施放共鸣解放时，队伍中角色热熔伤害提升15%，自身共鸣解放伤害提升20%，持续35秒。',
    iconUrl: ''
  },
  {
    id: '此间永驻之光',
    name: '此间永驻之光 (Spectro II)',
    twoPieceEffect: '衍射伤害提升10%',
    fivePieceEffect: '角色为敌人添加【光噪效应】时，自身暴击提升20%（15s）；攻击存在【光噪效应】敌人时，衍射伤害提升15%（15s）。',
    iconUrl: ''
  },
  {
    id: '幽夜隐匿之帷',
    name: '幽夜隐匿之帷 (Havoc II)',
    twoPieceEffect: '湮灭伤害提升10%',
    fivePieceEffect: '延奏技能离场时，造成480%湮灭伤害（视为延奏），并使下一登场角色湮灭伤害提升15%（15s）。',
    iconUrl: ''
  },
  {
    id: '高天共奏之曲',
    name: '高天共奏之曲 (Coord/Team)',
    twoPieceEffect: '共鸣效率提升10%',
    fivePieceEffect: '协同攻击伤害提升80%；协同攻击暴击时，队伍登场角色攻击力提升20%（4s）。',
    iconUrl: ''
  },
  {
    id: '无惧浪涛之勇',
    name: '无惧浪涛之勇 (Generic ER)',
    twoPieceEffect: '共鸣效率提升10%',
    fivePieceEffect: '攻击提升15%。共鸣效率达250%时，全属性伤害提升30%。',
    iconUrl: ''
  },
  {
    id: '流云逝尽之空',
    name: '流云逝尽之空 (Aero II)',
    twoPieceEffect: '气动伤害提升10%',
    fivePieceEffect: '为敌人添加【风蚀效应】时，队伍中角色气动伤害提升15%，自身气动伤害提升15%，持续20秒。',
    iconUrl: ''
  },
  {
    id: '愿戴荣光之旅',
    name: '愿戴荣光之旅 (Aero III/Crit)',
    twoPieceEffect: '气动伤害提升10%',
    fivePieceEffect: '攻击命中【风蚀效应】敌人时，自身暴击提升10%，气动伤害提升30%，持续10秒。',
    iconUrl: ''
  },

  // --- Special / Series III Sets ---
  {
    id: '息界同调之律',
    name: '息界同调之律 (Skill/Heavy)',
    twoPieceEffect: '暂无 (3件套效果生效)',
    fivePieceEffect: '(3件套) 施放声骸技能时，重击伤害加成提升30%（4s）；队伍中角色声骸技能伤害提升4%（可叠4层）。',
    iconUrl: ''
  },
  {
    id: '荣斗铸锋之冠',
    name: '荣斗铸锋之冠 (Shield/Crit)',
    twoPieceEffect: '暂无 (3件套效果生效)',
    fivePieceEffect: '(3件套) 获得护盾时，攻击提升6%，暴击伤害提升4%（叠5层，每0.5s触发）。',
    iconUrl: ''
  },
  {
    id: '焚羽猎魔之影',
    name: '焚羽猎魔之影 (Effect Mix)',
    twoPieceEffect: '暂无 (3件套效果生效)',
    fivePieceEffect: '(3件套) 造成声骸伤害时，重击暴击+20%；造成重击伤害时，声骸暴击+20%。双效果并存时，热熔伤害+16%。',
    iconUrl: ''
  },
  {
    id: '命理崩毁之弦',
    name: '命理崩毁之弦 (Void)',
    twoPieceEffect: '暂无 (3件套效果生效)',
    fivePieceEffect: '(3件套) 为敌人添加【虚湮效应】时，攻击提升20%，共鸣解放伤害提升30%（5s）。',
    iconUrl: ''
  },
  {
    id: '失序彼岸之梦',
    name: '失序彼岸之梦 (Zero Energy)',
    twoPieceEffect: '暂无 (3件套效果生效)',
    fivePieceEffect: '(3件套) 共鸣能量为0时，暴击率提升20%，声骸技能伤害提升35%。',
    iconUrl: ''
  }
];

export const ECHO_PRESETS: EchoPreset[] = [
  {
    id: 'standard_dps_crit_rate',
    name: '标准输出 (暴击)',
    echoSetId: 'aero', // Default, user changes
    cost1: ["ATK%", "ATK%"],
    cost3: ["Elemental DMG", "Elemental DMG"],
    cost4: ["CRIT Rate"],
    description: "4-3-3-1-1 组合，Cost 4 选择暴击率，Cost 3 选择属伤。"
  },
  {
    id: 'standard_dps_crit_dmg',
    name: '标准输出 (爆伤)',
    echoSetId: 'aero',
    cost1: ["ATK%", "ATK%"],
    cost3: ["Elemental DMG", "Elemental DMG"],
    cost4: ["CRIT DMG"],
    description: "4-3-3-1-1 组合，Cost 4 选择暴击伤害，Cost 3 选择属伤。"
  }
];

// Re-map recommendations using Chinese Names
export const TEAM_RECOMMENDATIONS: Record<string, string[]> = {
  '忌炎': ['莫特斐', '维里奈'],
  '吟霖': ['卡卡罗', '维里奈'],
  '今汐': ['渊武', '维里奈'],
  '长离': ['安可', '维里奈'],
  '漂泊者-男-湮灭': ['丹瑾', '维里奈'],
  '漂泊者-女-湮灭': ['丹瑾', '维里奈'],
  '卡卡罗': ['吟霖', '维里奈'],
  '安可': ['散华', '维里奈'],
  '凌阳': ['散华', '维里奈'],
  '鉴心': ['莫特斐', '维里奈'],
  '维里奈': ['(任意主C)', '(任意副C)'],
  '守岸人': ['(任意主C)', '(任意副C)']
};