import { CharacterData, WeaponData, UserConfiguration, CalculatedStats, Echo } from '../types';
import { CHARACTERS, WEAPONS } from '../data/dataSources';

// Helper to estimate set bonuses (assuming full 5pc stack)
const getSetBonus = (setId: string) => {
  const bonuses = {
    atkPercent: 0,
    elementalBonus: 0, // We will apply this generally or match element
    energyRegen: 0,
    healingBonus: 0
  };

  switch (setId) {
    case 'glacio':
    case 'fusion':
    case 'electro':
    case 'aero':
    case 'spectro':
    case 'havoc':
      // 2pc: 10% Element, 5pc: ~30-40% Element. We use 40% total for full stack.
      bonuses.elementalBonus = 0.40;
      break;
    case 'healing':
      // 2pc: 10% Heal. 5pc is Team ATK. We'll add 15% ATK assuming self-buff for simplicity or ignore? 
      // Usually support set. Let's give 10% Heal.
      bonuses.healingBonus = 0.10;
      // bonuses.atkPercent = 0.15; // Optional: if we assume they buff themselves (rare)
      break;
    case 'energy':
      // 2pc: 10% ER. 5pc: Next char buff.
      bonuses.energyRegen = 0.10;
      break;
    case 'atk':
      // 2pc: 10% ATK. 5pc: ~20% ATK (on field).
      bonuses.atkPercent = 0.30;
      break;
  }
  return bonuses;
};

export const calculateStats = (config: UserConfiguration): CalculatedStats => {
  const character: CharacterData | undefined = CHARACTERS.find(c => c.id === config.characterId);
  const weapon: WeaponData | undefined = WEAPONS.find(w => w.id === config.weaponId);

  if (!character || !weapon) {
    // Return zeroed stats if invalid
    return {
      hp: 0, atk: 0, def: 0,
      critRate: 0.05, critDmg: 1.50,
      energyRegen: 1.0,
      elementalBonus: 0, otherDmgBonus: 0,
      finalAtk: 0
    };
  }

  // --- 1. Level Scaling Logic ---

  const getLevelMultiplier = (level: number) => {
    const tiers: Record<number, number> = {
      1: 0.08,
      20: 0.25,
      40: 0.40,
      50: 0.50,
      60: 0.60,
      70: 0.70,
      80: 0.85,
      90: 1.00
    };
    return tiers[level] || (0.08 + (0.92 * ((level - 1) / 89)));
  };

  const charMult = getLevelMultiplier(config.characterLevel);
  const weapMult = getLevelMultiplier(config.weaponLevel);

  const baseHp = character.baseStats.hp * charMult;

  // Weapon ATK Logic: Prioritize exact tier stats
  // Weapon ATK Logic
  let weaponAtk = weapon.baseAtk;
  let weaponSubStatValue = weapon.subStat.value;

  if (weapon.stats) {
    // Accurate Interpolation based on provided stats
    const levels = Object.keys(weapon.stats).map(Number).sort((a, b) => a - b);
    if (levels.includes(config.weaponLevel)) {
      // Exact match
      const stat = weapon.stats[config.weaponLevel];
      weaponAtk = stat.atk;
      if (stat.subStat) weaponSubStatValue = stat.subStat.value;
    } else {
      // Interpolate
      // Find closest lower and upper bound
      const lower = levels.filter(l => l < config.weaponLevel).pop();
      const upper = levels.find(l => l > config.weaponLevel);

      if (lower && upper) {
        const lowerStat = weapon.stats[lower];
        const upperStat = weapon.stats[upper];

        const ratio = (config.weaponLevel - lower) / (upper - lower);

        weaponAtk = lowerStat.atk + (upperStat.atk - lowerStat.atk) * ratio;

        // Interpolate substat if both exist
        if (lowerStat.subStat && upperStat.subStat) {
          weaponSubStatValue = lowerStat.subStat.value + (upperStat.subStat.value - lowerStat.subStat.value) * ratio;
        }
      } else if (lower) {
        // Only lower bound (e.g. level > 90?), stick to max
        weaponAtk = weapon.stats[lower].atk;
        if (weapon.stats[lower].subStat) weaponSubStatValue = weapon.stats[lower].subStat!.value;
      } else if (upper) {
        // Only upper bound (e.g. level < 1?), stick to min
        weaponAtk = weapon.stats[upper].atk;
        if (weapon.stats[upper].subStat) weaponSubStatValue = weapon.stats[upper].subStat!.value;
      }
    }
  } else {
    // Fallback Legacy Scaling
    // Detect if baseAtk is likely Lv 1 (Small) or Lv 90 (Large)
    // Threshold: 150. (Lv 1 usually < 60, Lv 90 usually > 300)

    const isLv1Base = weapon.baseAtk < 150;

    if (isLv1Base) {
      // Scale UP behavior (Approx Linear to ~12.5x at Lv 90)
      // Formula: Base * (1 + (Level-1) * 0.13) -> Lv 1 = Base, Lv 90 = Base * 12.57
      const scaleFactor = 1 + ((config.weaponLevel - 1) * 0.13);
      weaponAtk = weapon.baseAtk * scaleFactor;
      weaponSubStatValue = weapon.subStat.value * scaleFactor; // Substats usually scale similarly? No, substats scale ~5x (e.g. 5% -> 24%)
      // Substat scale factor for Lv 1 -> 90 is approx 4.5x - 5x.
      const subScaleFactor = 1 + ((config.weaponLevel - 1) * 0.045);
      weaponSubStatValue = weapon.subStat.value * subScaleFactor;
    } else {
      // Scale DOWN behavior (Existing `getLevelMultiplier` assumes Max Base)
      weaponAtk = weapon.baseAtk * weapMult;
      weaponSubStatValue = weapon.subStat.value * weapMult;
    }
  }

  // Weapon Base ATK is added to Character Base ATK
  const baseAtk = (character.baseStats.atk * charMult) + weaponAtk;
  const baseDef = character.baseStats.def * charMult;

  // --- 2. Initialize Multipliers ---
  let atkPercent = 0;
  let hpPercent = 0;
  let defPercent = 0;
  let flatAtk = 0;
  let flatHp = 0;
  let flatDef = 0;

  let critRate = 0.05; // Base 5%
  let critDmg = 1.50; // Base 150%
  let energyRegen = 1.0; // Base 100%

  let elementalBonus = 0;
  let otherDmgBonus = 0;
  let healingBonus = 0;

  // --- 3. Apply Resonance Chain & Weapon Rank Bonuses (Generic Simulation) ---
  // Character Chain: +2% Element DMG per chain (simulating minor node upgrades or passive boosts)
  elementalBonus += config.characterResonanceChain * 0.02;

  // Weapon Rank: +4% ATK per rank (simulating refinement stats)
  atkPercent += (config.weaponResonanceRank - 1) * 0.04;

  // --- 4. Apply Echo Set Bonuses ---
  if (config.echoSetId) {
    const setBonuses = getSetBonus(config.echoSetId);
    atkPercent += setBonuses.atkPercent;
    energyRegen += setBonuses.energyRegen;
    healingBonus += setBonuses.healingBonus;

    // For Elemental Bonus, we only apply it if it matches the character's element 
    // OR if the set is specifically generic (which they aren't usually, but we simplify).
    // However, standard sets are element specific.
    // Check if set matches character element roughly.
    const setElementMap: Record<string, string> = {
      'glacio': 'Glacio', 'fusion': 'Fusion', 'electro': 'Electro',
      'aero': 'Aero', 'spectro': 'Spectro', 'havoc': 'Havoc',
      'frosty_resolve': 'Glacio', 'eternal_radiance': 'Spectro',
      'midnight_veil': 'Havoc'
    };

    if (setElementMap[config.echoSetId]) {
      if (setElementMap[config.echoSetId] === character.element) {
        elementalBonus += setBonuses.elementalBonus;
      }
    } else {
      // Non-elemental sets (Atk, Energy, Healing) - bonus already added above or here if generic dmg
      // e.g. Healing set might give team buff, ignored here.
    }
  }


  // --- 5. Add Weapon Substats ---
  const processStat = (type: string, value: number) => {
    switch (type) {
      case 'ATK%': case '攻击': case '攻击力': case '攻击力%': atkPercent += value / 100; break;
      case 'ATK': flatAtk += value; break;
      case 'HP%': case '生命': case '生命值': case '生命%': hpPercent += value / 100; break;
      case 'HP': flatHp += value; break;
      case 'DEF%': case '防御': case '防御力': case '防御%': defPercent += value / 100; break;
      case 'DEF': flatDef += value; break;
      case 'CRIT Rate': case '暴击率': critRate += value / 100; break;
      case 'CRIT DMG': case '暴击伤害': case '爆伤': critDmg += value / 100; break;
      case 'Energy Regen': case '共鸣效率': case '充能': energyRegen += value / 100; break;
      case 'Healing Bonus': case '治疗效果加成': healingBonus += value / 100; break; // New Stat Type support if needed

      // Elemental Bonuses
      case 'Aero DMG Bonus': case '气动伤害加成': if (character.element === 'Aero') elementalBonus += value / 100; break;
      case 'Electro DMG Bonus': case '导电伤害加成': if (character.element === 'Electro') elementalBonus += value / 100; break;
      case 'Spectro DMG Bonus': case '衍射伤害加成': if (character.element === 'Spectro') elementalBonus += value / 100; break;
      case 'Fusion DMG Bonus': case '热熔伤害加成': if (character.element === 'Fusion') elementalBonus += value / 100; break;
      case 'Glacio DMG Bonus': case '冷凝伤害加成': case '凌冽决断之心': if (character.element === 'Glacio') elementalBonus += value / 100; break;
      case 'Havoc DMG Bonus': case '湮灭伤害加成': if (character.element === 'Havoc') elementalBonus += value / 100; break;
      case 'Physical DMG Bonus': case '物理伤害加成': if (character.element === 'Physical') elementalBonus += value / 100; break;

      // Other Bonuses (simplified bucket)
      case 'Basic Attack DMG Bonus':
      case 'Heavy Attack DMG Bonus':
      case 'Resonance Skill DMG Bonus':
      case 'Resonance Liberation DMG Bonus':
        otherDmgBonus += value / 100; // We just add it to a generic bucket for "Effective Rating"
        break;
    }
  };

  // Use the possibly level-adjusted substat value
  processStat(weapon.subStat.type, weaponSubStatValue);

  // --- 6. Add Echo Stats ---
  config.echoes.forEach((echo: Echo) => {
    // Main Stat
    processStat(echo.mainStat.type, echo.mainStat.value);
    // Sub Stats
    echo.subStats.forEach(sub => processStat(sub.type, sub.value));
  });

  // --- 7. Calculate Finals ---
  const finalHp = baseHp * (1 + hpPercent) + flatHp;
  const finalAtk = baseAtk * (1 + atkPercent) + flatAtk;
  const finalDef = baseDef * (1 + defPercent) + flatDef;

  // --- 8. HPS Calculation ---
  let hps = 0;
  const HEALER_IDS = ['verina', 'baizhi', 'shorekeeper'];
  if (HEALER_IDS.includes(character.id)) {
    // Motion Value for Healing (Avg heal per sec in rotation)
    // Verina: scales with ATK. Avg ~15% ATK per sec (Ult + Passive regen).
    // Baizhi: scales with HP. Avg ~12% HP per sec.
    // Shorekeeper: scales with HP. Avg ~18% HP per sec.

    const healingMult = 1 + healingBonus;

    if (character.id === 'verina') {
      hps = finalAtk * 0.15 * healingMult;
    } else if (character.id === 'baizhi') {
      hps = finalHp * 0.12 * healingMult;
    } else if (character.id === 'shorekeeper') {
      hps = finalHp * 0.18 * healingMult;
    }
    hps = Math.floor(hps);
  }

  return {
    hp: Math.floor(finalHp),
    atk: Math.floor(baseAtk),
    def: Math.floor(finalDef),
    finalAtk: Math.floor(finalAtk),
    critRate: Math.min(1, critRate), // Cap visual at 100%? or keep for overflow check? Keeping cap for effective calc.
    critDmg,
    energyRegen,
    elementalBonus,
    otherDmgBonus,
    hps
  };
};

export const calculateDPS = (stats: CalculatedStats): number => {
  // Expanded "Effective Damage" Rating
  // Rating = FinalAtk * (1 + ElementBonus + OtherBonus) * CritMultiplier
  // Motion Value Assumption: ~300% MVP/sec (Generic active play)

  const MOTION_VALUE_PER_SEC = 3.0;

  const critMultiplier = 1 + (stats.critRate * (stats.critDmg - 1));

  const totalDmgBonus = 1 + stats.elementalBonus + stats.otherDmgBonus;

  // Defense/Res Mult (Approximation: Enemy same level = 0.5 def mult, 0.9 res mult -> ~0.45)
  const DEF_RES_MULT = 0.45;

  return Math.floor(stats.finalAtk * totalDmgBonus * critMultiplier * MOTION_VALUE_PER_SEC * DEF_RES_MULT);
};
