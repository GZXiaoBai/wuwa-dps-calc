import React from 'react';
import { Echo, StatType } from '../types';
import { Disc3, Plus, Trash2, Sparkles } from 'lucide-react';
import { ECHO_SETS, ECHO_PRESETS } from '../data/dataSources';
import Image from 'next/image';

interface Props {
  echoes: Echo[];
  selectedSetId: string;
  onChangeSet: (id: string) => void;
  onChangeEcho: (index: number, echo: Echo) => void;
  onApplyPreset: (presetId: string) => void;
}

const STAT_OPTIONS: StatType[] = [
  'ATK', 'ATK%', 'HP', 'HP%', 'DEF', 'DEF%',
  'CRIT Rate', 'CRIT DMG', 'Energy Regen',
  'Aero DMG Bonus', 'Glacio DMG Bonus', 'Electro DMG Bonus', 'Fusion DMG Bonus', 'Havoc DMG Bonus', 'Spectro DMG Bonus', 'Physical DMG Bonus'
];

// Helper to translate stats for display
const getStatLabel = (stat: string) => {
  const map: Record<string, string> = {
    'ATK': '攻击力', 'ATK%': '攻击力%', 'HP': '生命值', 'HP%': '生命值%', 'DEF': '防御力', 'DEF%': '防御力%',
    'CRIT Rate': '暴击率', 'CRIT DMG': '暴击伤害', 'Energy Regen': '共鸣效率',
    'Aero DMG Bonus': '气动伤害加成', 'Glacio DMG Bonus': '冷凝伤害加成',
    'Electro DMG Bonus': '导电伤害加成', 'Fusion DMG Bonus': '热熔伤害加成',
    'Havoc DMG Bonus': '湮灭伤害加成', 'Spectro DMG Bonus': '衍射伤害加成',
    'Physical DMG Bonus': '物理伤害加成'
  };
  return map[stat] || stat;
};

export const EchoGroup: React.FC<Props> = ({ echoes, selectedSetId, onChangeSet, onChangeEcho, onApplyPreset }) => {
  const currentSet = ECHO_SETS.find(s => s.id === selectedSetId);

  const updateMainStat = (index: number, type: StatType, value: number) => {
    const newEcho = { ...echoes[index], mainStat: { type, value } };
    onChangeEcho(index, newEcho);
  };

  const updateSubStat = (echoIndex: number, subIndex: number, type: StatType, value: number) => {
    const newSubStats = [...echoes[echoIndex].subStats];
    newSubStats[subIndex] = { type, value };
    const newEcho = { ...echoes[echoIndex], subStats: newSubStats };
    onChangeEcho(echoIndex, newEcho);
  };

  const addSubStat = (echoIndex: number) => {
    if (echoes[echoIndex].subStats.length >= 5) return;
    const newSubStats = [...echoes[echoIndex].subStats, { type: 'ATK' as StatType, value: 0 }];
    const newEcho = { ...echoes[echoIndex], subStats: newSubStats };
    onChangeEcho(echoIndex, newEcho);
  };

  const removeSubStat = (echoIndex: number, subIndex: number) => {
    const newSubStats = echoes[echoIndex].subStats.filter((_, i) => i !== subIndex);
    const newEcho = { ...echoes[echoIndex], subStats: newSubStats };
    onChangeEcho(echoIndex, newEcho);
  };

  return (
    <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-lg">
      <div className="flex items-center gap-2 mb-4 text-purple-400">
        <Disc3 className="w-6 h-6" />
        <h2 className="text-xl font-bold">声骸 (Echoes)</h2>
      </div>

      {/* Preset Selector */}
      <div className="mb-4 bg-slate-900 p-4 rounded border border-slate-700 border-l-4 border-l-purple-500">
        <div className="flex items-center gap-2 mb-2 text-purple-300">
          <Sparkles className="w-4 h-4" />
          <label className="text-sm font-bold">快速预设 (Presets)</label>
        </div>
        <select
          onChange={(e) => {
            if (e.target.value) onApplyPreset(e.target.value);
          }}
          className="w-full bg-slate-800 border border-slate-600 text-white rounded p-2 focus:ring-2 focus:ring-purple-500 outline-none"
          defaultValue=""
        >
          <option value="" disabled>-- 选择一个预设以应用 --</option>
          {ECHO_PRESETS.map(p => (
            <option key={p.id} value={p.id}>
              {p.name} - {p.description}
            </option>
          ))}
        </select>
      </div>

      {/* Set Selector */}
      <div className="mb-6 bg-slate-900 p-4 rounded border border-slate-700">
        <label className="block text-sm text-slate-400 mb-2">选择声骸套装 (Echo Set)</label>
        <select
          value={selectedSetId}
          onChange={(e) => onChangeSet(e.target.value)}
          className="w-full bg-slate-800 border border-slate-600 text-white rounded p-2 focus:ring-2 focus:ring-purple-500 outline-none mb-4"
        >
          {ECHO_SETS.map(s => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

        {currentSet && (
          <div className="flex items-start gap-4">
            <div className="relative w-16 h-16 rounded-lg overflow-hidden border border-purple-500 shrink-0 bg-slate-800">
              {currentSet.iconUrl ? (
                <Image src={currentSet.iconUrl} alt={currentSet.name} fill sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw" className="object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-slate-700 text-xs text-slate-500">Img</div>
              )}
            </div>
            <div className="text-xs text-slate-400">
              <p className="mb-1"><span className="text-purple-300 font-bold">2件套:</span> {currentSet.twoPieceEffect}</p>
              <p><span className="text-purple-300 font-bold">5件套:</span> {currentSet.fivePieceEffect}</p>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-4">
        {echoes.map((echo, index) => (
          <div key={echo.id} className="bg-slate-900 p-4 rounded border border-slate-700">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-bold text-purple-300">槽位 {index + 1} (Cost {echo.cost})</span>
            </div>

            {/* Main Stat */}
            <div className="mb-3">
              <label className="text-xs text-slate-500 uppercase font-bold">主词条</label>
              <div className="flex gap-2 mt-1">
                <select
                  className="flex-1 bg-slate-800 border border-slate-600 text-sm text-white rounded p-1"
                  value={echo.mainStat.type}
                  onChange={(e) => updateMainStat(index, e.target.value as StatType, echo.mainStat.value)}
                >
                  {STAT_OPTIONS.map(opt => <option key={opt} value={opt}>{getStatLabel(opt)}</option>)}
                </select>
                <input
                  type="number"
                  className="w-20 bg-slate-800 border border-slate-600 text-sm text-white rounded p-1"
                  value={echo.mainStat.value}
                  onChange={(e) => updateMainStat(index, echo.mainStat.type, Number(e.target.value))}
                />
              </div>
            </div>

            {/* Sub Stats */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs text-slate-500 uppercase font-bold">副词条</label>
                <button
                  onClick={() => addSubStat(index)}
                  className="text-xs flex items-center gap-1 text-purple-400 hover:text-purple-300"
                >
                  <Plus className="w-3 h-3" /> 添加
                </button>
              </div>

              {echo.subStats.map((sub, sIndex) => (
                <div key={sIndex} className="flex gap-2 mt-1 items-center">
                  <select
                    className="flex-1 bg-slate-800 border border-slate-600 text-xs text-white rounded p-1"
                    value={sub.type}
                    onChange={(e) => updateSubStat(index, sIndex, e.target.value as StatType, sub.value)}
                  >
                    {STAT_OPTIONS.map(opt => <option key={opt} value={opt}>{getStatLabel(opt)}</option>)}
                  </select>
                  <input
                    type="number"
                    className="w-16 bg-slate-800 border border-slate-600 text-xs text-white rounded p-1"
                    value={sub.value}
                    onChange={(e) => updateSubStat(index, sIndex, sub.type, Number(e.target.value))}
                  />
                  <button onClick={() => removeSubStat(index, sIndex)} className="text-red-400">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};