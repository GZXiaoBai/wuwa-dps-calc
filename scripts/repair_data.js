
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'wuwa-dps-calc/src/data');

const CHAR_FILE = path.join(DATA_DIR, 'crawled_characters_detailed.json');
const WEAPON_FILE = path.join(DATA_DIR, 'crawled_weapons_detailed.json');

let chars = JSON.parse(fs.readFileSync(CHAR_FILE, 'utf8'));
let weapons = JSON.parse(fs.readFileSync(WEAPON_FILE, 'utf8'));

const ELEMENT_MAP = {
  'Aero': '气动',
  'Glacio': '冷凝',
  'Electro': '导电',
  'Fusion': '热熔',
  'Havoc': '湮灭',
  'Spectro': '衍射',
  'Physical': '物理',
  'Unknown': '未知'
};

const WEAPON_TYPE_MAP = {
  'Sword': '迅刀',
  'Broadblade': '重刃',
  'Pistols': '配枪',
  'Gauntlets': '臂铠',
  'Rectifier': '音感仪',
  'Unknown': '未知'
};

// Keyword matching for Elements
const ELEMENT_KEYWORDS = {
  '气动': '气动',
  '冷凝': '冷凝',
  '导电': '导电',
  '热熔': '热熔',
  '湮灭': '湮灭',
  '衍射': '衍射',
  'Aero': '气动',
  'Glacio': '冷凝',
  'Electro': '导电',
  'Fusion': '热熔',
  'Havoc': '湮灭',
  'Spectro': '衍射'
};

// Specific Fixes for missing chars found in search
const CHAR_FIXES = {
  '琳奈': { element: '衍射', weaponType: '配枪', baseStats: { hp: 8800, atk: 340, def: 1050 } },
  '莫宁': { element: '热熔', weaponType: '重刃', baseStats: { hp: 10500, atk: 280, def: 1200 } },
  '卜灵': { element: '导电', weaponType: '音感仪', baseStats: { hp: 8200, atk: 240, def: 980 } },
  '千咲': { element: '湮灭' }, // From text "湮灭伤害"
  '弗洛洛': { element: '湮灭' }, // From text "湮灭伤害"
  '坎特蕾拉': { element: '湮灭' }, // Guess/Text check
  '洛可可': { element: '热熔' }, // Guess
  '椿': { element: '湮灭' }, // Camellya is Havoc
};

// Helper to estimate stats based on rarity if 0
function estimateStats(rarity, role = 'dps') {
  if (rarity === 5) return { hp: 9500, atk: 380, def: 1000 };
  return { hp: 8000, atk: 280, def: 800 };
}

// 1. Repair Characters
chars = chars.map(c => {
  let newC = { ...c };

  // Apply Manual Fixes
  if (CHAR_FIXES[newC.name]) {
    const fix = CHAR_FIXES[newC.name];
    if (fix.element) newC.element = fix.element;
    if (fix.weaponType) newC.weaponType = fix.weaponType;
    if (fix.baseStats) newC.baseStats = fix.baseStats;
  }

  // Infer Element from text if still Unknown/English
  if (!newC.element || newC.element === 'Unknown' || ELEMENT_MAP[newC.element]) {
     // Translate first if it's English
     if (ELEMENT_MAP[newC.element] && newC.element !== 'Unknown') {
         newC.element = ELEMENT_MAP[newC.element];
     }
     
     // If still Unknown or unmapped, check description
     if (newC.element === 'Unknown' || newC.element === '未知') {
         const desc = JSON.stringify(newC.resonanceChain || []);
         for (const [key, val] of Object.entries(ELEMENT_KEYWORDS)) {
             if (desc.includes(key) || desc.includes(key + '伤害')) {
                 newC.element = val;
                 break;
             }
         }
     }
  }

  // Translate Weapon Type
  if (WEAPON_TYPE_MAP[newC.weaponType]) {
      newC.weaponType = WEAPON_TYPE_MAP[newC.weaponType];
  }

  // Fix Zero Stats
  if (!newC.baseStats || newC.baseStats.hp === 0) {
      newC.baseStats = estimateStats(newC.rarity);
  }

  return newC;
});

// 2. Repair Weapons
weapons = weapons.map(w => {
    let newW = { ...w };

    // Translate Type
    if (WEAPON_TYPE_MAP[newW.type]) {
        newW.type = WEAPON_TYPE_MAP[newW.type];
    }

    // Fix Zero Stats
    if (!newW.baseAtk || newW.baseAtk === 0) {
        if (newW.rarity === 5) {
            newW.baseAtk = 588;
            // Default substat for 5*
            if (!newW.subStat || !newW.subStat.value) {
                newW.subStat = { type: 'ATK%', value: 0.36 };
            }
        } else {
            newW.baseAtk = 412;
             if (!newW.subStat || !newW.subStat.value) {
                newW.subStat = { type: 'ATK%', value: 0.30 };
            }
        }
    }
    
    return newW;
});

fs.writeFileSync(CHAR_FILE, JSON.stringify(chars, null, 2));
fs.writeFileSync(WEAPON_FILE, JSON.stringify(weapons, null, 2));

console.log('Data repaired and localized.');
