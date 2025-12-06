import React from 'react';
import { CalculatedStats } from '../types';
import { Activity, Zap, Shield, Heart, Users, Sparkles } from 'lucide-react';
import { TEAM_RECOMMENDATIONS } from '../data/dataSources';

interface Props {
  stats: CalculatedStats;
  dps: number;
  characterId?: string;
}

export const StatsPanel: React.FC<Props> = ({ stats, dps, characterId }) => {
  const teamRecs = characterId ? TEAM_RECOMMENDATIONS[characterId] : undefined;

  return (
    <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-lg sticky top-4">
      <div className="flex items-center gap-2 mb-6 text-emerald-400">
        <Activity className="w-6 h-6" />
        <h2 className="text-xl font-bold">属性面板 (Stats)</h2>
      </div>

      {/* DPS / HPS Highlight */}
      <div className="bg-gradient-to-r from-teal-900 to-slate-900 p-4 rounded-lg border border-teal-700 mb-6">
        {stats.hps && stats.hps > 0 ? (
            <div className="mb-4 border-b border-teal-800 pb-4">
                 <h3 className="text-emerald-300 text-sm font-bold uppercase tracking-wider mb-1 flex items-center gap-2">
                     <Sparkles className="w-4 h-4" /> 预估治疗量 (HPS)
                 </h3>
                 <div className="text-3xl font-black text-emerald-100 tracking-tight">
                    {stats.hps.toLocaleString()}
                 </div>
                 <p className="text-xs text-slate-400 mt-1">基于: 技能倍率 × 治疗加成</p>
            </div>
        ) : null}

        <h3 className="text-teal-400 text-sm font-bold uppercase tracking-wider mb-1">预估 DPS 评分</h3>
        <div className="text-3xl font-black text-white tracking-tight">
          {dps.toLocaleString()}
        </div>
        <p className="text-xs text-slate-400 mt-1">基于: 攻击力 × 暴击期望 × 属性加成</p>
      </div>

      <div className="space-y-3 text-sm mb-6">
        {/* HP */}
        <div className="flex justify-between items-center border-b border-slate-700 pb-2">
          <span className="flex items-center gap-2 text-slate-300"><Heart className="w-4 h-4 text-red-400" /> 生命值上限 (HP)</span>
          <span className="font-mono text-white">{stats.hp.toLocaleString()}</span>
        </div>

        {/* ATK */}
        <div className="flex justify-between items-center border-b border-slate-700 pb-2">
          <span className="flex items-center gap-2 text-slate-300"><Zap className="w-4 h-4 text-yellow-400" /> 攻击力 (ATK)</span>
          <span className="font-mono text-white font-bold">{stats.finalAtk.toLocaleString()}</span>
        </div>

        {/* DEF */}
        <div className="flex justify-between items-center border-b border-slate-700 pb-2">
          <span className="flex items-center gap-2 text-slate-300"><Shield className="w-4 h-4 text-blue-400" /> 防御力 (DEF)</span>
          <span className="font-mono text-white">{stats.def.toLocaleString()}</span>
        </div>

        {/* CRIT */}
        <div className="flex justify-between items-center pt-2">
           <span className="text-slate-300">暴击率 (Crit Rate)</span>
           <span className="font-mono text-teal-300">{(stats.critRate * 100).toFixed(1)}%</span>
        </div>
        <div className="flex justify-between items-center border-b border-slate-700 pb-2">
           <span className="text-slate-300">暴击伤害 (Crit DMG)</span>
           <span className="font-mono text-teal-300">{(stats.critDmg * 100).toFixed(1)}%</span>
        </div>

        {/* Energy */}
        <div className="flex justify-between items-center border-b border-slate-700 pb-2">
           <span className="text-slate-300">共鸣效率 (Energy Regen)</span>
           <span className="font-mono text-white">{(stats.energyRegen * 100).toFixed(1)}%</span>
        </div>

        {/* Elemental */}
         <div className="flex justify-between items-center pt-2">
           <span className="text-slate-300">属性伤害加成</span>
           <span className="font-mono text-purple-300">{(stats.elementalBonus * 100).toFixed(1)}%</span>
        </div>
      </div>

      {/* Team Recommendations */}
      {teamRecs && (
          <div className="bg-slate-900 p-4 rounded border border-slate-700">
              <div className="flex items-center gap-2 mb-2 text-purple-400">
                  <Users className="w-4 h-4" />
                  <h3 className="font-bold">推荐队友 (Teammates)</h3>
              </div>
              <ul className="text-slate-300 text-sm list-disc pl-4 space-y-1">
                  {teamRecs.map((tm, i) => (
                      <li key={i}>{tm}</li>
                  ))}
              </ul>
          </div>
      )}
    </div>
  );
};