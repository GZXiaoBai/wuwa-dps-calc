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
    iconUrl: c.iconUrl
  };
});

// Helper to clean names for generic usage if needed, but we use strict mapping for assets
const getAssetPath = (name: string, folder: string) => {
  const cleanName = name.replace(/\//g, '-').replace(/\s+/g, '_');
  return `/assets/${folder}/${cleanName}.png`;
};

export const WEAPONS: WeaponData[] = crawledWeapons.map((w: RawWeaponData) => {
  const enType = NORMALIZE_WEAPON_TYPE(w.type);
  return {
    id: w.name,
    name: w.name,
    type: enType,
    baseAtk: w.baseAtk || 400, // Should be Lv 1 stats usually if from detailed json
    subStat: w.subStat ? { type: w.subStat.type as StatType, value: w.subStat.value } : { type: 'ATK%', value: 30 },
    stats: (w as any).stats as Record<number, { atk: number; subStat: { type: string; value: number } }>,
    passive: w.passive || { name: "神兵技能", description: "暂无详细描述" },
    iconUrl: getAssetPath(w.name, 'weapons')
  };
});

export const ECHO_SETS: EchoSet[] = [
  {
    "id": "glacio",
    "name": "凝夜白霜 (Freezing Frost)",
    "twoPieceEffect": "冷凝伤害提升10%",
    "fivePieceEffect": "使用普攻或重击后，冷凝伤害提升10%，该效果可叠加3层，持续15秒。",
    "iconUrl": "/assets/echoes/glacio.png"
  },
  {
    "id": "fusion",
    "name": "熔山裂谷 (Molten Rift)",
    "twoPieceEffect": "热熔伤害提升10%",
    "fivePieceEffect": "使用共鸣技能后，热熔伤害提升30%，持续15秒。",
    "iconUrl": "/assets/echoes/fusion.png"
  },
  {
    "id": "electro",
    "name": "彻空冥雷 (Void Thunder)",
    "twoPieceEffect": "导电伤害提升10%",
    "fivePieceEffect": "使用重击或共鸣技能后，导电伤害提升15%，该效果可叠加2层，持续15秒。",
    "iconUrl": "/assets/echoes/electro.png"
  },
  {
    "id": "aero",
    "name": "啸谷长风 (Sierra Gale)",
    "twoPieceEffect": "气动伤害提升10%",
    "fivePieceEffect": "使用变奏技能后，气动伤害提升30%，持续15秒。",
    "iconUrl": "/assets/echoes/aero.png"
  },
  {
    "id": "spectro",
    "name": "浮星祛暗 (Celestial Light)",
    "twoPieceEffect": "衍射伤害提升10%",
    "fivePieceEffect": "使用变奏技能后，衍射伤害提升30%，持续15秒。",
    "iconUrl": "/assets/echoes/spectro.png"
  },
  {
    "id": "havoc",
    "name": "沉日劫明 (Sun-sinking Eclipse)",
    "twoPieceEffect": "湮灭伤害提升10%",
    "fivePieceEffect": "使用普攻或重击后，湮灭伤害提升7.5%，该效果可叠加4层，持续15秒。",
    "iconUrl": "/assets/echoes/havoc.png"
  },
  {
    "id": "healing",
    "name": "隐世回光 (Rejuvenating Glow)",
    "twoPieceEffect": "治疗效果提升10%",
    "fivePieceEffect": "使用延奏技能后，全队攻击力提升15%，持续30秒。",
    "iconUrl": "/assets/echoes/healing.png"
  },
  {
    "id": "energy",
    "name": "轻云出月 (Moonlit Clouds)",
    "twoPieceEffect": "共鸣效率提升10%",
    "fivePieceEffect": "使用延奏技能后，下一个登场的共鸣者攻击力提升22.5%，持续15秒。",
    "iconUrl": "/assets/echoes/energy.png"
  },
  {
    "id": "atk",
    "name": "不绝余音 (Lingering Tunes)",
    "twoPieceEffect": "攻击力提升10%",
    "fivePieceEffect": "在场上时，每1.5秒攻击力提升5%，可叠加4层。延奏技能伤害提升60%。",
    "iconUrl": "/assets/echoes/atk.png"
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