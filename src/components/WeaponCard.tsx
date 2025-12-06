import React from 'react';
import { WeaponData } from '../types';
import { Sword } from 'lucide-react';
import Image from 'next/image';

interface Props {
  selectedId: string;
  weapons: WeaponData[];
  level: number;
  rank: number;
  onChangeWeapon: (id: string) => void;
  onChangeLevel: (lvl: number) => void;
  onChangeRank: (rank: number) => void;
}

export const WeaponCard: React.FC<Props> = ({
  selectedId, weapons, level, rank, onChangeWeapon, onChangeLevel, onChangeRank
}) => {
  const currentWeapon = weapons.find(w => w.id === selectedId);

  const getDisplaySubStat = () => {
    if (!currentWeapon) return 0;
    // Default fallback
    let val = currentWeapon.subStat.value;

    if (currentWeapon.stats) {
      const levels = Object.keys(currentWeapon.stats).map(Number).sort((a, b) => a - b);
      if (levels.includes(level)) {
        val = currentWeapon.stats[level].subStat.value;
      } else {
        const lower = levels.filter(l => l < level).pop();
        const upper = levels.find(l => l > level);
        if (lower && upper) {
          const lowVal = currentWeapon.stats[lower].subStat.value;
          const highVal = currentWeapon.stats[upper].subStat.value;
          const ratio = (level - lower) / (upper - lower);
          val = lowVal + (highVal - lowVal) * ratio;
        } else if (lower) {
          val = currentWeapon.stats[lower].subStat.value;
        } else if (upper) {
          val = currentWeapon.stats[upper].subStat.value;
        }
      }
    } else {
      // Fallback scaling if strict logic not met (matches calculator somewhat)
      // If base is Lv 1 (<150), scale up
      if (currentWeapon.baseAtk < 150) {
        val = currentWeapon.subStat.value * (1 + (level - 1) * 0.045);
      } else {
        // scale down? UI usually just shows the 'base' value if no scaling map. 
        // But let's leave it as is if no stats.
      }
    }
    return typeof val === 'number' ? val.toFixed(1) : val;
  };

  return (
    <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-lg">
      <div className="flex items-center gap-2 mb-4 text-amber-400">
        <Sword className="w-6 h-6" />
        <h2 className="text-xl font-bold">武器</h2>
      </div>

      <div className="flex flex-col items-center mb-4">
        {currentWeapon && (
          <div className="relative w-24 h-24 rounded-lg overflow-hidden border-2 border-amber-500 shadow-lg mb-3 bg-slate-900">
            {currentWeapon.iconUrl ? (
              <Image
                src={currentWeapon.iconUrl}
                alt={currentWeapon.name}
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-slate-800 text-amber-500 font-bold text-xs">
                {currentWeapon.name.substring(0, 2)}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="space-y-4">
        {/* Selector */}
        <div>
          <label className="block text-sm text-slate-400 mb-1">选择武器</label>
          <select
            value={selectedId}
            onChange={(e) => onChangeWeapon(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 text-white rounded p-2 focus:ring-2 focus:ring-amber-500 outline-none"
          >
            {weapons.map(w => (
              <option key={w.id} value={w.id}>
                {w.name} ({w.type})
              </option>
            ))}
          </select>
          {currentWeapon && (
            <p className="text-xs text-slate-500 mt-1">
              副词条: {currentWeapon.stats && currentWeapon.stats[90] ? currentWeapon.stats[90].subStat.type : currentWeapon.subStat.type} (+{getDisplaySubStat()}%)
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          {/* Level */}
          <div>
            <label className="block text-sm text-slate-400 mb-1">等级</label>
            <select
              value={level}
              onChange={(e) => onChangeLevel(Number(e.target.value))}
              className="w-full bg-slate-900 border border-slate-700 text-white rounded p-2 focus:ring-2 focus:ring-amber-500 outline-none"
            >
              {[1, 20, 40, 50, 60, 70, 80, 90].map(lvl => (
                <option key={lvl} value={lvl}>Lv. {lvl}</option>
              ))}
            </select>
          </div>

          {/* Rank */}
          <div>
            <label className="block text-sm text-slate-400 mb-1">谐振阶数</label>
            <select
              value={rank}
              onChange={(e) => onChangeRank(Number(e.target.value))}
              className="w-full bg-slate-900 border border-slate-700 text-white rounded p-2 focus:ring-2 focus:ring-amber-500 outline-none"
            >
              {[1, 2, 3, 4, 5].map(n => (
                <option key={n} value={n}>{n} 阶</option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  );
};