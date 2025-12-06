'use client';

import React, { useState, useMemo } from 'react';
import { CHARACTERS, WEAPONS, ECHO_PRESETS } from '../data/dataSources';
import { UserConfiguration, Echo, StatType } from '../types';
import { calculateStats, calculateDPS } from '../utils/calculator';
import { CharacterCard } from '../components/CharacterCard';
import { WeaponCard } from '../components/WeaponCard';
import { EchoGroup } from '../components/EchoGroup';
import { StatsPanel } from '../components/StatsPanel';

// Initial Default State
const INITIAL_ECHOES: Echo[] = [
  { id: 'e1', cost: 4, mainStat: { type: 'CRIT DMG', value: 44.0 }, subStats: [{ type: 'CRIT Rate', value: 6.9 }, { type: 'ATK%', value: 8.6 }] },
  { id: 'e2', cost: 3, mainStat: { type: 'Aero DMG Bonus', value: 30.0 }, subStats: [{ type: 'CRIT DMG', value: 13.8 }, { type: 'ATK', value: 40 }] },
  { id: 'e3', cost: 3, mainStat: { type: 'Aero DMG Bonus', value: 30.0 }, subStats: [{ type: 'CRIT Rate', value: 6.9 }] },
  { id: 'e4', cost: 1, mainStat: { type: 'ATK%', value: 18.0 }, subStats: [{ type: 'Energy Regen', value: 8.4 }] },
  { id: 'e5', cost: 1, mainStat: { type: 'ATK%', value: 18.0 }, subStats: [] },
];

// Helper to get max value for a main stat (simplified)
const getStandardMainStatValue = (type: string): number => {
  switch (type) {
    case 'CRIT Rate': return 22.0;
    case 'CRIT DMG': return 44.0;
    case 'ATK%': return 18.0; // Cost 1
    case 'HP%': return 30.0; // Cost 1 ~22-30? Using standard 4/3/1 logic implies scaling.
    // Simplified for presets:
    // Cost 4: Crit 22/44, Atk 33, HP 33, Def ?
    // Cost 3: Ele 30, Atk 30?
    // Cost 1: Atk 18
    // We'll just map broadly.
    case 'Aero DMG Bonus':
    case 'Glacio DMG Bonus':
    case 'Electro DMG Bonus':
    case 'Fusion DMG Bonus':
    case 'Havoc DMG Bonus':
    case 'Spectro DMG Bonus':
      return 30.0;
    case 'Energy Regen': return 32.0;
    default: return 18.0;
  }
};

export default function Home() {
  const [config, setConfig] = useState<UserConfiguration>({
    characterId: '忌炎',
    characterLevel: 90,
    characterResonanceChain: 0,
    weaponId: '苍鳞千嶂',
    weaponLevel: 90,
    weaponResonanceRank: 1,
    echoSetId: 'aero',
    echoes: INITIAL_ECHOES
  });

  // Real-time Calculation
  const calculatedStats = useMemo(() => calculateStats(config), [config]);
  const dps = useMemo(() => calculateDPS(calculatedStats), [calculatedStats]);

  // Handlers
  const updateConfig = <K extends keyof UserConfiguration>(key: K, value: UserConfiguration[K]) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  const handleEchoChange = (index: number, newEcho: Echo) => {
    const newEchoes = [...config.echoes];
    newEchoes[index] = newEcho;
    updateConfig('echoes', newEchoes);
  };

  const handleCharacterChange = (newCharacterId: string) => {
    const newChar = CHARACTERS.find(c => c.id === newCharacterId);
    if (!newChar) return;

    let newWeaponId = config.weaponId;
    const currentWeapon = WEAPONS.find(w => w.id === config.weaponId);

    // Auto-switch weapon if type doesn't match
    if (!currentWeapon || currentWeapon.type !== newChar.weaponType) {
      const matchingWeapon = WEAPONS.find(w => w.type === newChar.weaponType);
      if (matchingWeapon) {
        newWeaponId = matchingWeapon.id;
      }
    }

    setConfig(prev => ({
      ...prev,
      characterId: newCharacterId,
      weaponId: newWeaponId
    }));
  };

  const handleApplyPreset = (presetId: string) => {
    const preset = ECHO_PRESETS.find(p => p.id === presetId);
    if (!preset) return;

    const character = CHARACTERS.find(c => c.id === config.characterId);

    // Determine Element and Set based on Character
    // Default to Aero/aero if unknown
    const element = character ? character.element : 'Aero';
    const elementToSetMap: Record<string, string> = {
      'Aero': 'aero',
      'Glacio': 'glacio',
      'Fusion': 'fusion',
      'Electro': 'electro',
      'Havoc': 'havoc',
      'Spectro': 'spectro'
    };

    // If the preset has a hardcoded set that isn't one of the elemental sets (like energy), keep it.
    // But "standard" presets usually imply elemental set.
    // For now, if preset.echoSetId is 'aero' (default in generic preset), we try to match character.
    let targetSetId = preset.echoSetId;
    if (preset.echoSetId === 'aero' && elementToSetMap[element]) {
      targetSetId = elementToSetMap[element];
    }

    const newEchoes: Echo[] = [];
    let idCounter = Date.now();

    // Helper to create echo with dynamic element type
    const createEcho = (cost: 1 | 3 | 4, typeInput: string): Echo => {
      let type = typeInput;
      if (type === 'Elemental DMG') {
        type = `${element} DMG Bonus`;
      }

      return {
        id: `preset-${idCounter++}`,
        cost,
        mainStat: { type: type as StatType, value: getStandardMainStatValue(type) },
        subStats: []
      };
    };

    // Cost 4
    if (preset.cost4.length > 0) newEchoes.push(createEcho(4, preset.cost4[0]));
    // Cost 3 (2 slots)
    if (preset.cost3.length > 0) newEchoes.push(createEcho(3, preset.cost3[0]));
    if (preset.cost3.length > 1) newEchoes.push(createEcho(3, preset.cost3[1]));
    else if (preset.cost3.length > 0) newEchoes.push(createEcho(3, preset.cost3[0]));

    // Cost 1 (2 slots)
    if (preset.cost1.length > 0) newEchoes.push(createEcho(1, preset.cost1[0]));
    if (preset.cost1.length > 1) newEchoes.push(createEcho(1, preset.cost1[1]));
    else if (preset.cost1.length > 0) newEchoes.push(createEcho(1, preset.cost1[0]));

    // Ensure we have 5 echoes
    while (newEchoes.length < 5) {
      newEchoes.push(createEcho(1, 'ATK%'));
    }

    setConfig(prev => ({
      ...prev,
      echoSetId: targetSetId,
      echoes: newEchoes
    }));
  };

  return (
    <main className="min-h-screen p-8 bg-slate-950 text-slate-200">
      <header className="mb-8 text-center">
        <h1 className="text-4xl font-black bg-gradient-to-r from-teal-400 to-purple-500 bg-clip-text text-transparent mb-2">
          鸣潮 (Wuthering Waves) DPS 计算器
        </h1>
        <p className="text-slate-500">配置您的共鸣者以估算战斗表现</p>
      </header>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">

        {/* Left Column: Character & Weapon (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          <CharacterCard
            selectedId={config.characterId}
            characters={CHARACTERS}
            level={config.characterLevel}
            chain={config.characterResonanceChain}
            onChangeCharacter={handleCharacterChange}
            onChangeLevel={(lvl) => updateConfig('characterLevel', lvl)}
            onChangeChain={(c) => updateConfig('characterResonanceChain', c)}
          />

          <WeaponCard
            selectedId={config.weaponId}
            weapons={WEAPONS}
            level={config.weaponLevel}
            rank={config.weaponResonanceRank}
            onChangeWeapon={(id) => updateConfig('weaponId', id)}
            onChangeLevel={(lvl) => updateConfig('weaponLevel', lvl)}
            onChangeRank={(r) => updateConfig('weaponResonanceRank', r)}
          />
        </div>

        {/* Middle Column: Echoes (4 cols) */}
        <div className="lg:col-span-5">
          <EchoGroup
            echoes={config.echoes}
            selectedSetId={config.echoSetId}
            onChangeSet={(id) => updateConfig('echoSetId', id)}
            onChangeEcho={handleEchoChange}
            onApplyPreset={handleApplyPreset}
          />
        </div>

        {/* Right Column: Stats & Result (4 cols) */}
        <div className="lg:col-span-3">
          <StatsPanel stats={calculatedStats} dps={dps} characterId={config.characterId} />
        </div>
      </div>
    </main>
  );
}
