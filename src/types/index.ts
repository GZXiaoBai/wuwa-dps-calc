export type ElementType = 'Aero' | 'Glacio' | 'Electro' | 'Fusion' | 'Havoc' | 'Spectro' | 'Physical';
export type WeaponType = 'Sword' | 'Broadblade' | 'Pistols' | 'Gauntlets' | 'Rectifier';

export interface BaseStats {
  hp: number;
  atk: number;
  def: number;
}

export interface CharacterData {
  id: string;
  name: string;
  element: ElementType;
  weaponType: WeaponType;
  baseStats: BaseStats; // Base stats at lvl 90 (simplified for now)
  growth: BaseStats; // Growth per level (simplified)
  resonanceChain: string[]; // Descriptions for 1-6 chains
  iconUrl?: string;
}

export interface WeaponData {
  id: string;
  name: string;
  type: WeaponType;
  baseAtk: number; // Fallback/Base ATK
  subStat: {
    type: StatType;
    value: number; // Fallback Value
  };
  stats?: Record<number, { atk: number; subStat: { type: string; value: number } }>;
  passive: {
    name: string;
    description: string;
  };
  iconUrl?: string;
}

export interface EchoSet {
  id: string;
  name: string;
  twoPieceEffect: string;
  fivePieceEffect: string;
  iconUrl?: string;
}

export interface EchoPreset {
  id: string;
  name: string;
  echoSetId: string; // Reference to EchoSet
  cost1: string[]; // Names or IDs of Cost 1 echoes
  cost3: string[]; // Names or IDs of Cost 3 echoes
  cost4: string[]; // Names or IDs of Cost 4 echoes
  // We can simplify presets to just be a list of main stats desired for a "set"
  description: string;
}

export type StatType = 'HP' | 'HP%' | 'ATK' | 'ATK%' | 'DEF' | 'DEF%' | 'CRIT Rate' | 'CRIT DMG' | 'Energy Regen' | 'Healing Bonus' | 'Elemental DMG'
  | 'Aero DMG Bonus' | 'Glacio DMG Bonus' | 'Electro DMG Bonus' | 'Fusion DMG Bonus' | 'Havoc DMG Bonus' | 'Spectro DMG Bonus' | 'Physical DMG Bonus'
  | 'Basic Attack DMG Bonus' | 'Heavy Attack DMG Bonus' | 'Resonance Skill DMG Bonus' | 'Resonance Liberation DMG Bonus';

export interface EchoStat {
  type: StatType;
  value: number;
}

export interface Echo {
  id: string;
  cost: 1 | 3 | 4;
  mainStat: EchoStat;
  subStats: EchoStat[];
}

export interface UserConfiguration {
  characterId: string;
  characterLevel: number; // 1-90
  characterResonanceChain: number; // 0-6 (Constellation)

  weaponId: string;
  weaponLevel: number; // 1-90
  weaponResonanceRank: number; // 1-5 (Refinement)

  echoSetId: string; // Selected Echo Set
  echoes: Echo[]; // Fixed 5 slots
}

export interface CalculatedStats extends BaseStats {
  critRate: number;
  critDmg: number;
  energyRegen: number;
  elementalBonus: number; // Matching character element
  otherDmgBonus: number; // Simplified sum of other bonuses
  finalAtk: number;
  hps?: number; // Healing Per Second
}

export interface RawCharacterData {
  name: string;
  element: string; // Chinese or English string
  weaponType: string; // Chinese or English string
  baseStats?: { hp: number; atk: number; def: number; }; // Optional, as it has a fallback
  growth?: { hp: number; atk: number; def: number; }; // Optional, as it has a fallback
  resonanceChain?: string[]; // Optional
  iconUrl?: string;
}

export interface RawWeaponData {
  name: string;
  type: string; // Chinese or English string
  baseAtk?: number; // Optional, as it has a fallback
  subStat?: { type: string; value: number; }; // Optional, as it has a fallback
  passive?: { name: string; description: string; }; // Optional, as it has a fallback
  iconUrl?: string;
}
