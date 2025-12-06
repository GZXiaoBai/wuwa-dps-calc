import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(__dirname, '../src/data');
const CHAR_FILE = path.join(DATA_DIR, 'crawled_characters_detailed.json');
const WEAPON_FILE = path.join(DATA_DIR, 'crawled_weapons_detailed.json');
const ECHO_FILE = path.join(DATA_DIR, 'crawled_echoes_detailed.json');
const MOCK_DATA_FILE = path.join(DATA_DIR, 'mockData.ts');

// ID Mappings
const CHAR_ID_MAP: Record<string, string> = {
  '忌炎': 'jiyan', '吟霖': 'yinlin', '今汐': 'jinhsi', '长离': 'changli',
  '折枝': 'zhezhi', '相里要': 'xiangli_yao', '卡卡罗': 'calcharo', '安可': 'encore',
  '鉴心': 'jianxin', '凌阳': 'lingyang', '维里奈': 'verina', '白芷': 'baizhi',
  '炽霞': 'chixia', '丹瑾': 'danjin', '莫特斐': 'mortefi', '散华': 'sanhua',
  '桃祈': 'taoqi', '秧秧': 'yangyang', '渊武': 'yuanwu', '秋水': 'aalto',
  '漂泊者-男-衍射': 'rover_spectro_male', '漂泊者-女-衍射': 'rover_spectro_female',
  '漂泊者-男-湮灭': 'rover_havoc_male', '漂泊者-女-湮灭': 'rover_havoc_female',
  '守岸人': 'shorekeeper', '椿': 'camellya', '釉瑚': 'youhu', '灯灯': 'lumi',
  '珂莱塔': 'carlotta', '洛可可': 'roccia', '赞妮': 'zani', '布兰特': 'brant',
  '坎特蕾拉': 'cantarella', '夏空': 'ciaccona', '卡提希娅': 'cartethyia', '露帕': 'lupa',
  '弗洛洛': 'phrolova', '尤诺': 'iuno', '奥古斯塔': 'augusta', '嘉贝莉娜': 'galbrena',
  '仇远': 'qiuyuan', '卜灵': 'buling', '莫宁': 'mourning', '琳奈': 'rinne',
  '菲比': 'phoebe', '千咲': 'chisa'
};

const WEAPON_ID_MAP: Record<string, string> = {
  '苍鳞千嶂': 'verdant_summit',
  '浩境粼光': 'lustrous_razor',
  '千古洑流': 'emerald_of_genesis',
  '掣傀之手': 'stringmaster',
  '赫奕流明': 'blazing_brilliance',
  '时和岁稔': 'ages_of_harvest',
  '静谧之雾': 'static_mist',
  '深渊之潮': 'abyss_surges',
  '宇宙涟漪': 'cosmic_ripples',
  '霜凝枝': 'rime_draped_sprouts',
  '东落': 'broadblade_4star',
  '不归孤军': 'commando_conviction',
  '纹秋': 'autumntrace',
  '清音': 'augment',
  '奇幻变奏': 'variation',
  '不羁夜行': 'dauntless_evernight',
  '虚空蜃意': 'hollow_mirage',
  '无眠烈火': 'novaburst',
  '月华': 'lunar_cutter'
};

const ECHO_SET_MAP: Record<string, string> = {
  '凝夜白霜': 'glacio', '熔山裂谷': 'fusion', '彻空冥雷': 'electro',
  '啸谷长风': 'aero', '浮星祛暗': 'spectro', '沉日劫明': 'havoc',
  '隐世回光': 'healing', '轻云出月': 'energy', '不绝余音': 'atk'
};

const ECHO_SET_DEFS = [
  { id: 'glacio', name: '凝夜白霜 (Freezing Frost)', twoPieceEffect: "冷凝伤害提升10%", fivePieceEffect: "使用普攻或重击后，冷凝伤害提升10%，该效果可叠加3层，持续15秒。", iconUrl: "https://placehold.co/200x200/E0FFFF/000000?text=Glacio+Set" },
  { id: 'fusion', name: '熔山裂谷 (Molten Rift)', twoPieceEffect: "热熔伤害提升10%", fivePieceEffect: "使用共鸣技能后，热熔伤害提升30%，持续15秒。", iconUrl: "https://placehold.co/200x200/FF4500/FFFFFF?text=Fusion+Set" },
  { id: 'electro', name: '彻空冥雷 (Void Thunder)', twoPieceEffect: "导电伤害提升10%", fivePieceEffect: "使用重击或共鸣技能后，导电伤害提升15%，该效果可叠加2层，持续15秒。", iconUrl: "https://placehold.co/200x200/8A2BE2/FFFFFF?text=Electro+Set" },
  { id: 'aero', name: '啸谷长风 (Sierra Gale)', twoPieceEffect: "气动伤害提升10%", fivePieceEffect: "使用变奏技能后，气动伤害提升30%，持续15秒。", iconUrl: "https://placehold.co/200x200/98FB98/000000?text=Aero+Set" },
  { id: 'spectro', name: '浮星祛暗 (Celestial Light)', twoPieceEffect: "衍射伤害提升10%", fivePieceEffect: "使用变奏技能后，衍射伤害提升30%，持续15秒。", iconUrl: "https://placehold.co/200x200/FFFACD/000000?text=Spectro+Set" },
  { id: 'havoc', name: '沉日劫明 (Sun-sinking Eclipse)', twoPieceEffect: "湮灭伤害提升10%", fivePieceEffect: "使用普攻或重击后，湮灭伤害提升7.5%，该效果可叠加4层，持续15秒。", iconUrl: "https://placehold.co/200x200/4B0082/FFFFFF?text=Havoc+Set" },
  { id: 'healing', name: '隐世回光 (Rejuvenating Glow)', twoPieceEffect: "治疗效果提升10%", fivePieceEffect: "使用延奏技能后，全队攻击力提升15%，持续30秒。", iconUrl: "https://placehold.co/200x200/F0FFF0/000000?text=Healing+Set" },
  { id: 'energy', name: '轻云出月 (Moonlit Clouds)', twoPieceEffect: "共鸣效率提升10%", fivePieceEffect: "使用延奏技能后，下一个登场的共鸣者攻击力提升22.5%，持续15秒。", iconUrl: "https://placehold.co/200x200/D8BFD8/000000?text=Energy+Set" },
  { id: 'atk', name: '不绝余音 (Lingering Tunes)', twoPieceEffect: "攻击力提升10%", fivePieceEffect: "在场上时，每1.5秒攻击力提升5%，可叠加4层。延奏技能伤害提升60%。", iconUrl: "https://placehold.co/200x200/FFDAB9/000000?text=Atk+Set" }
];

function generate() {
  let output = `import { CharacterData, WeaponData, EchoSet, EchoPreset } from '../types';\n\n`;

  // 1. Characters
  output += `export const CHARACTERS: CharacterData[] = [\n`;
  if (fs.existsSync(CHAR_FILE)) {
    const chars = JSON.parse(fs.readFileSync(CHAR_FILE, 'utf-8'));
    
    // Filter valid characters (must have stats or valid element)
    const validChars = chars.filter(c => c.rarity >= 4); // Keep 4/5 stars

    // Merge Rover variants if needed, or keep them. I'll map 'rover_spectro' to one of them for backward compatibility if needed, 
    // but here I'll just output all valid crawled ones.
    
    validChars.forEach(c => {
      const id = CHAR_ID_MAP[c.name] || `char_${Math.random().toString(36).substr(2, 5)}`;
      const element = c.element === 'Unknown' ? 'Spectro' : c.element; // Fallback
      const weaponType = c.weaponType === 'Unknown' ? 'Sword' : c.weaponType; // Fallback
      
      // Clean Resonance Chain (remove newlines)
      const chain = (c.resonanceChain || []).map(r => r.replace(/\n/g, ' '));
      // Fill if empty
      while(chain.length < 6) chain.push("暂无数据");

      output += `  {
    id: '${id}',
    name: '${c.name}',
    element: '${element}',
    weaponType: '${weaponType}',
    baseStats: { hp: ${c.baseStats.hp || 10000}, atk: ${c.baseStats.atk || 300}, def: ${c.baseStats.def || 1000} },
    growth: { hp: 0, atk: 0, def: 0 },
    resonanceChain: ${JSON.stringify(chain)},
    iconUrl: "${c.iconUrl}"
  },
`;
    });
  }
  output += `];\n\n`;

  // 2. Weapons
  output += `export const WEAPONS: WeaponData[] = [\n`;
  if (fs.existsSync(WEAPON_FILE)) {
    const weapons = JSON.parse(fs.readFileSync(WEAPON_FILE, 'utf-8'));
    const validWeapons = weapons.filter(w => w.rarity >= 4); // Keep 4/5 stars

    validWeapons.forEach(w => {
        const id = WEAPON_ID_MAP[w.name] || `weapon_${Math.random().toString(36).substr(2, 5)}`; 
        let type = w.type;
        if (!['Sword', 'Broadblade', 'Pistols', 'Gauntlets', 'Rectifier'].includes(type)) {
            type = 'Sword';
        }
        
        let subStat = w.subStat || { type: 'ATK%', value: 30 };
        if (!subStat.type) subStat = { type: 'ATK', value: 0 };
        
        output += `  {
    id: '${id}',
    name: '${w.name}',
    type: '${type}',
    baseAtk: ${w.baseAtk || 400},
    subStat: { type: '${subStat.type}', value: ${subStat.value} },
    passive: {
      name: "神兵技能",
      description: "暂无详细描述"
    },
    iconUrl: "${w.iconUrl}"
  },
`;
    });
  }
  output += `];\n\n`;

  // 3. Echo Sets (Static definition for now, as crawled data isn't structured enough for Set definitions)
  output += `export const ECHO_SETS: EchoSet[] = ${JSON.stringify(ECHO_SET_DEFS, null, 2)};\n\n`;

  // 4. Echo Presets (Static)
  output += `export const ECHO_PRESETS: EchoPreset[] = [
  {
    id: 'standard_dps_crit_rate',
    name: '标准输出 (暴击)',
    echoSetId: 'aero', 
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
];\n`;

  fs.writeFileSync(MOCK_DATA_FILE, output);
  console.log('Generated mockData.ts');
}

generate();
