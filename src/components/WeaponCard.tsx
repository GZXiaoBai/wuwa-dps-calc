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

  return (
    <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-lg">
      <div className="flex items-center gap-2 mb-4 text-amber-400">
        <Sword className="w-6 h-6" />
        <h2 className="text-xl font-bold">武器 (Weapon)</h2>
      </div>

      <div className="flex flex-col items-center mb-4">
        {currentWeapon && (
          <div className="relative w-24 h-24 rounded-lg overflow-hidden border-2 border-amber-500 shadow-lg mb-3 bg-slate-900">
            {currentWeapon.iconUrl ? (
              <Image 
                src={currentWeapon.iconUrl} 
                alt={currentWeapon.name}
                fill // fills the parent div
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw" // Example sizes, can be refined
                className="object-cover" // Ensure object-cover is applied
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
                副词条: {currentWeapon.subStat.type} (+
                {currentWeapon.stats && currentWeapon.stats[level] && currentWeapon.stats[level].subStat 
                  ? currentWeapon.stats[level].subStat.value 
                  : currentWeapon.subStat.value}
                %)
             </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          {/* Level */}
          <div>
            <label className="block text-sm text-slate-400 mb-1">等级 (Level)</label>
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
            <label className="block text-sm text-slate-400 mb-1">谐振等级 (1-5)</label>
            <select 
              value={rank} 
              onChange={(e) => onChangeRank(Number(e.target.value))}
              className="w-full bg-slate-900 border border-slate-700 text-white rounded p-2 focus:ring-2 focus:ring-amber-500 outline-none"
            >
              {[1,2,3,4,5].map(n => (
                <option key={n} value={n}>{n} 阶</option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  );
};