import React from 'react';
import { CharacterData } from '../types';
import { User, UserPlus } from 'lucide-react';
import Image from 'next/image';

interface Props {
  selectedId: string;
  characters: CharacterData[];
  level: number;
  chain: number;
  onChangeCharacter: (id: string) => void;
  onChangeLevel: (lvl: number) => void;
  onChangeChain: (chain: number) => void;
}

const getElementStyle = (element: string) => {
  switch (element) {
    case 'Aero': return 'bg-teal-950 text-teal-300 border-teal-800';
    case 'Glacio': return 'bg-cyan-950 text-cyan-300 border-cyan-800';
    case 'Fusion': return 'bg-rose-950 text-rose-300 border-rose-800';
    case 'Electro': return 'bg-violet-950 text-violet-300 border-violet-800';
    case 'Spectro': return 'bg-yellow-950 text-yellow-300 border-yellow-800';
    case 'Havoc': return 'bg-fuchsia-950 text-fuchsia-300 border-fuchsia-800';
    default: return 'bg-slate-900 text-slate-300 border-slate-700';
  }
};

const Badge = ({ type, value }: { type: 'element' | 'weapon', value: string }) => {
  const style = type === 'element' ? getElementStyle(value) : 'bg-slate-700 text-slate-200 border-slate-600';
  return (
    <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold border ${style}`}>
      {value}
    </span>
  );
};

export const CharacterCard: React.FC<Props> = ({
  selectedId, characters, level, chain, onChangeCharacter, onChangeLevel, onChangeChain
}) => {
  const currentCharacter = characters.find(c => c.id === selectedId);

  return (
    <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-lg">
      <div className="flex items-center gap-2 mb-4 text-teal-400">
        <User className="w-6 h-6" />
        <h2 className="text-xl font-bold">共鸣者 (Resonator)</h2>
      </div>

      <div className="flex flex-col items-center mb-4">
        {currentCharacter && (
          <>
            <div className="relative w-24 h-24 rounded-full overflow-hidden border-2 border-teal-500 shadow-lg mb-3 bg-slate-900">
              {currentCharacter.iconUrl ? (
                <Image
                  src={currentCharacter.iconUrl}
                  alt={currentCharacter.name}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  className="object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-slate-800 text-teal-500 font-bold text-xs">
                  {currentCharacter.name.substring(0, 2)}
                </div>
              )}
            </div>
            <div className="flex gap-2 mb-1">
              <Badge type="element" value={currentCharacter.element} />
              <Badge type="weapon" value={currentCharacter.weaponType} />
            </div>
          </>
        )}
      </div>

      <div className="space-y-4">
        {/* Selector */}
        <div>
          <label className="block text-sm text-slate-400 mb-1">选择共鸣者</label>
          <select
            value={selectedId}
            onChange={(e) => onChangeCharacter(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 text-white rounded p-2 focus:ring-2 focus:ring-teal-500 outline-none"
          >
            {characters.map(c => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.element})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {/* Level */}
          <div>
            <label className="block text-sm text-slate-400 mb-1">等级 (Level)</label>
            <select
              value={level}
              onChange={(e) => onChangeLevel(Number(e.target.value))}
              className="w-full bg-slate-900 border border-slate-700 text-white rounded p-2 focus:ring-2 focus:ring-teal-500 outline-none"
            >
              {[1, 20, 40, 50, 60, 70, 80, 90].map(lvl => (
                <option key={lvl} value={lvl}>Lv. {lvl}</option>
              ))}
            </select>
          </div>

          {/* Chain */}
          <div>
            <label className="flex items-center gap-1 text-sm text-slate-400 mb-1">
              <UserPlus className="w-3 h-3" /> 共鸣链 (0-6)
            </label>
            <select
              value={chain}
              onChange={(e) => onChangeChain(Number(e.target.value))}
              className="w-full bg-slate-900 border border-slate-700 text-white rounded p-2 focus:ring-2 focus:ring-teal-500 outline-none"
            >
              {[0, 1, 2, 3, 4, 5, 6].map(n => (
                <option key={n} value={n}>{n} 链</option>
              ))}
            </select>
          </div>
        </div>

        {/* Chain Description Display */}
        <div className="bg-slate-900 p-3 rounded border border-slate-700 text-sm mt-2">
          <span className="block text-teal-400 font-bold mb-1">
            {chain === 0 ? "下一级效果预览 (1链):" : `当前 ${chain} 链效果:`}
          </span>
          <p className="text-slate-300 leading-relaxed">
            {chain === 0
              ? (currentCharacter?.resonanceChain[0] || "暂无数据")
              : (currentCharacter?.resonanceChain[chain - 1] || "暂无数据")
            }
          </p>
        </div>
      </div>
    </div>
  );
};