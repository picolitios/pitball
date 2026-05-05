/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ABILITIES, AbilityType, EXTRA_SKILLS, ExtraSkill, SkillId, SkillCategory, SimulationConfig, BallCustomization, ArenaType } from "../types.ts";
import { Check, Circle, Info, Plus, Trash2, Zap, Shield, Activity, User, Layout, Maximize, Clock, Hexagon, Grid3X3, Target, Square, Heart, Trophy, Dices } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useState } from "react";

const ARENA_DESCRIPTIONS: Record<ArenaType, string> = {
  [ArenaType.EMPTY]: "Amplo campo aberto sem obstáculos. Total foco no combate direto.",
  [ArenaType.PILLARS]: "Cinco pilares circulares distribuídos que desviam projéteis e unidades.",
  [ArenaType.CENTRAL_CORE]: "Um grande núcleo circular no centro, criando um anel de combate.",
  [ArenaType.X_BARRIER]: "Quatro barreiras retangulares criando gargalos táticos nos eixos.",
};

const ARENA_ICONS: Record<ArenaType, any> = {
  [ArenaType.EMPTY]: <Maximize className="w-5 h-5" />,
  [ArenaType.PILLARS]: <Grid3X3 className="w-5 h-5" />,
  [ArenaType.CENTRAL_CORE]: <Target className="w-5 h-5" />,
  [ArenaType.X_BARRIER]: <Square className="w-5 h-5" />,
};

interface BallManagerProps {
  config: SimulationConfig;
  setConfig: (c: SimulationConfig) => void;
  customConfigs: Record<number, BallCustomization>;
  setCustomConfigs: (s: Record<number, BallCustomization>) => void;
}

type Tab = "balls" | "arena";

function CustomizationSkillItem({ 
  skill, 
  isEquipped, 
  canAfford, 
  cost, 
  onToggle 
}: { 
  skill: ExtraSkill; 
  isEquipped: boolean; 
  canAfford: boolean; 
  cost: number; 
  onToggle: () => void;
  key?: any;
}) {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <div className="space-y-1">
      <button
        disabled={!isEquipped && !canAfford}
        onClick={onToggle}
        className={`w-full p-3 rounded-xl border text-left flex items-start gap-3 transition-all ${isEquipped ? "bg-white text-black border-white" : "bg-black/20 border-zinc-800 hover:border-zinc-600 disabled:opacity-20 disabled:cursor-not-allowed"}`}
      >
        <div className="flex-1">
          <div className="flex justify-between items-center mb-1">
            <span className="text-[10px] font-black uppercase tracking-tight">{skill.name}</span>
            <div className="flex items-center gap-2">
               <button 
                 onClick={(e) => { e.stopPropagation(); setShowDetails(!showDetails); }}
                 className={`w-4 h-4 rounded-full border flex items-center justify-center text-[8px] font-black transition-colors ${isEquipped ? "border-black/20 text-black/40 hover:border-black hover:text-black" : "border-zinc-700 text-zinc-600 hover:border-zinc-500 hover:text-white"}`}
               >
                 !
               </button>
               {!isEquipped && <span className="text-[10px] font-mono font-bold text-yellow-500">{cost}P</span>}
            </div>
          </div>
          <p className={`text-[10px] leading-tight ${isEquipped ? "text-black/60" : "text-zinc-500"}`}>
            {showDetails ? (skill.details || skill.description) : skill.description}
          </p>
        </div>
        {isEquipped && <Check className="w-3 h-3 mt-1 shrink-0" />}
      </button>
      {showDetails && (
        <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="px-3 pb-2 pt-1 border-x border-b border-zinc-800/30 rounded-b-xl -mt-2 bg-black/10">
          <p className="text-[8px] text-zinc-600 uppercase font-bold tracking-tighter">Nota: {skill.category}</p>
        </motion.div>
      )}
    </div>
  );
}

export default function BallManager({ config, setConfig, customConfigs, setCustomConfigs }: BallManagerProps) {
  const [editingBallIndex, setEditingBallIndex] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("balls");
  const [customTab, setCustomTab] = useState<"id" | "attr" | "skills">("id");

  const toggleAllowedAbility = (type: AbilityType) => {
    const newAbilities = config.allowedAbilities.includes(type)
      ? config.allowedAbilities.filter((a) => a !== type)
      : [...config.allowedAbilities, type];
    
    if (newAbilities.length > 0) {
      setConfig({ ...config, allowedAbilities: newAbilities });
    }
  };

  const getCategoryCount = (skills: SkillId[], category: SkillCategory) => {
    return skills.filter(id => EXTRA_SKILLS[id].category === category).length;
  };

  const getSkillCost = (skills: SkillId[], category: SkillCategory) => {
    const count = getCategoryCount(skills, category);
    if (category === SkillCategory.SPECIAL) {
      return 5 * Math.pow(2, count);
    }
    return count + 1;
  };

  const getAttrLevelCost = (level: number) => {
    return level + 1;
  };

  const getTotalAttrCost = (attrLevels: BallCustomization['attrLevels']) => {
    if (!attrLevels) return 0;
    const calc = (L: number) => (L * (L + 1)) / 2;
    return calc(attrLevels.hp) + calc(attrLevels.damage) + calc(attrLevels.speed) + calc(attrLevels.crit);
  };

  const getTotalCost = (skills: SkillId[], attrLevels: BallCustomization['attrLevels']) => {
    let total = getTotalAttrCost(attrLevels);
    const catCounts: Record<string, number> = {};
    
    // Logic must match getSkillCost accumulation
    skills.forEach(id => {
      const cat = EXTRA_SKILLS[id].category;
      const countBefore = catCounts[cat] || 0;
      if (cat === SkillCategory.SPECIAL) {
        total += 5 * Math.pow(2, countBefore);
      } else {
        total += countBefore + 1;
      }
      catCounts[cat] = countBefore + 1;
    });
    
    return total;
  };

  const updateBallConfig = (idx: number, patch: Partial<BallCustomization>) => {
    const current = customConfigs[idx] || { 
      name: "", 
      extraSkills: [], 
      attrLevels: { hp: 0, damage: 0, speed: 0, crit: 0 } 
    };
    
    // Auto-sync color if team is assigned
    if (patch.teamId) {
      const team = config.teams.find(t => t.id === patch.teamId);
      if (team) {
        patch.color = team.color;
      }
    } else if (patch.teamId === "") {
        // If team is removed, color stays as last team color or default?
    }
    
    setCustomConfigs({
      ...customConfigs,
      [idx]: { ...current, ...patch }
    });
  };

  const addTeam = () => {
    const newTeam = {
      id: Math.random().toString(36).substr(2, 9),
      name: `Equipe ${config.teams.length + 1}`,
      color: ["#ef4444", "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ffffff"][config.teams.length % 6]
    };
    setConfig({ ...config, teams: [...config.teams, newTeam] });
  };

  const removeTeam = (id: string) => {
    setConfig({ ...config, teams: config.teams.filter(t => t.id !== id) });
    // Also remove team from all balls that had it
    const newCustoms = { ...customConfigs };
    Object.keys(newCustoms).forEach(k => {
      const idx = parseInt(k);
      if (newCustoms[idx].teamId === id) {
        newCustoms[idx] = { ...newCustoms[idx], teamId: undefined };
      }
    });
    setCustomConfigs(newCustoms);
  };

  const updateTeam = (id: string, patch: Partial<{ name: string; color: string }>) => {
    const newTeams = config.teams.map(t => {
      if (t.id === id) {
        const updated = { ...t, ...patch };
        // Sync color to all balls in this team
        if (patch.color) {
          const newCustoms = { ...customConfigs };
          Object.keys(newCustoms).forEach(k => {
             const idx = parseInt(k);
             if (newCustoms[idx].teamId === id) {
               newCustoms[idx] = { ...newCustoms[idx], color: patch.color };
             }
          });
          setCustomConfigs(newCustoms);
        }
        return updated;
      }
      return t;
    });
    setConfig({ ...config, teams: newTeams });
  };

  const randomizeBall = (idx: number) => {
    const points = config.pointsPerBall;
    let spent = 0;
    
    const palette = ["#ef4444", "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4", "#ffffff"];
    const usedColors = Object.entries(customConfigs)
      .filter(([key]) => parseInt(key) !== idx)
      .map(([_, cfg]) => cfg.color)
      .filter(Boolean) as string[];
    
    const unusedColors = palette.filter(c => !usedColors.includes(c));
    const pickColor = unusedColors.length > 0 
      ? unusedColors[Math.floor(Math.random() * unusedColors.length)]
      : palette[Math.floor(Math.random() * palette.length)];

    // Start with blank slate
    const newConfig: BallCustomization = {
      name: customConfigs[idx]?.name || `Ball #${idx + 1}`,
      color: customConfigs[idx]?.teamId 
        ? (config.teams.find(t => t.id === customConfigs[idx].teamId)?.color || "#ffffff")
        : pickColor,
      teamId: customConfigs[idx]?.teamId,
      extraSkills: [],
      ability: customConfigs[idx]?.ability,
      attrLevels: { hp: 0, damage: 0, speed: 0, crit: 0 }
    };

    const allSkillIds = Object.keys(EXTRA_SKILLS) as SkillId[];
    const attrs = ["hp", "damage", "speed", "crit"] as const;

    while (spent < points) {
      const canBuySkill = allSkillIds.some(id => {
        if (newConfig.extraSkills.includes(id)) return false;
        const cat = EXTRA_SKILLS[id].category;
        const count = newConfig.extraSkills.filter(s => EXTRA_SKILLS[s].category === cat).length;
        const cost = cat === SkillCategory.SPECIAL ? 5 * Math.pow(2, count) : count + 1;
        return spent + cost <= points;
      });

      const canBuyAttr = attrs.some(a => {
        const level = newConfig.attrLevels[a];
        return level < 10 && spent + (level + 1) <= points;
      });

      if (!canBuySkill && !canBuyAttr) break;

      // Randomly choose between skill and attribute if both possible
      const mode = (canBuySkill && canBuyAttr) 
        ? (Math.random() > 0.5 ? "skill" : "attr")
        : (canBuySkill ? "skill" : "attr");

      if (mode === "skill") {
        const affordable = allSkillIds.filter(id => {
          if (newConfig.extraSkills.includes(id)) return false;
          const cat = EXTRA_SKILLS[id].category;
          const count = newConfig.extraSkills.filter(s => EXTRA_SKILLS[s].category === cat).length;
          const cost = cat === SkillCategory.SPECIAL ? 5 * Math.pow(2, count) : count + 1;
          return spent + cost <= points;
        });
        const chosen = affordable[Math.floor(Math.random() * affordable.length)];
        const cat = EXTRA_SKILLS[chosen].category;
        const count = newConfig.extraSkills.filter(s => EXTRA_SKILLS[s].category === cat).length;
        spent += cat === SkillCategory.SPECIAL ? 5 * Math.pow(2, count) : count + 1;
        newConfig.extraSkills.push(chosen);
      } else {
        const affordable = attrs.filter(a => {
          const level = newConfig.attrLevels[a];
          return level < 10 && spent + (level + 1) <= points;
        });
        const chosen = affordable[Math.floor(Math.random() * affordable.length)];
        spent += (newConfig.attrLevels[chosen] + 1);
        newConfig.attrLevels[chosen]++;
      }
    }

    setCustomConfigs({ ...customConfigs, [idx]: newConfig });
  };

  const addSkill = (ballIdx: number, skillId: SkillId) => {
    const config_ball = customConfigs[ballIdx] || { 
      name: "", 
      extraSkills: [], 
      attrLevels: { hp: 0, damage: 0, speed: 0, crit: 0 } 
    };
    const current = config_ball.extraSkills;
    if (current.includes(skillId)) return;
    
    const cat = EXTRA_SKILLS[skillId].category;
    const nextCost = getSkillCost(current, cat);
    const total = getTotalCost(current, config_ball.attrLevels);
    
    if (total + nextCost <= config.pointsPerBall) {
      updateBallConfig(ballIdx, { extraSkills: [...current, skillId] });
    }
  };

  const removeSkill = (ballIdx: number, skillId: SkillId) => {
    const config_ball = customConfigs[ballIdx] || { name: "", extraSkills: [], attrLevels: { hp: 0, damage: 0, speed: 0, crit: 0 } };
    const current = config_ball.extraSkills;
    updateBallConfig(ballIdx, { extraSkills: current.filter(id => id !== skillId) });
  };

  const upgradeAttr = (ballIdx: number, key: keyof BallCustomization['attrLevels']) => {
    const ball = customConfigs[ballIdx] || { name: "", extraSkills: [], attrLevels: { hp: 0, damage: 0, speed: 0, crit: 0 } };
    const levels = ball.attrLevels || { hp: 0, damage: 0, speed: 0, crit: 0 };
    const currentLevel = levels[key];
    const cost = getAttrLevelCost(currentLevel);
    const total = getTotalCost(ball.extraSkills, levels);

    if (total + cost <= config.pointsPerBall) {
      updateBallConfig(ballIdx, { 
        attrLevels: { ...levels, [key]: currentLevel + 1 } 
      });
    }
  };

  const downgradeAttr = (ballIdx: number, key: keyof BallCustomization['attrLevels']) => {
    const ball = customConfigs[ballIdx] || { name: "", extraSkills: [], attrLevels: { hp: 0, damage: 0, speed: 0, crit: 0 } };
    const levels = ball.attrLevels || { hp: 0, damage: 0, speed: 0, crit: 0 };
    if (levels[key] > 0) {
      updateBallConfig(ballIdx, { 
        attrLevels: { ...levels, [key]: levels[key] - 1 } 
      });
    }
  };

  const categoryIcons = {
    [SkillCategory.UTILITY]: <Zap className="w-3 h-3" />,
    [SkillCategory.DEFENSIVE]: <Shield className="w-3 h-3" />,
    [SkillCategory.OFFENSIVE]: <Activity className="w-3 h-3" />,
    [SkillCategory.SPECIAL]: <Hexagon className="w-3 h-3 text-red-500" />,
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-20">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <h2 className="text-4xl font-black uppercase italic tracking-tighter text-white">
            Configuração da <span className="text-red-500">Simulação</span>
          </h2>
          <p className="text-zinc-500 font-mono text-sm uppercase tracking-widest leading-none">Ajuste os parâmetros de combate e ambiente</p>
        </div>

        <div className="flex bg-zinc-900 p-1 rounded-xl border border-zinc-800">
           <button 
             onClick={() => setActiveTab("balls")}
             className={`px-6 py-2 rounded-lg font-black uppercase italic text-xs transition-all ${activeTab === "balls" ? "bg-red-500 text-white shadow-lg" : "text-zinc-500 hover:text-white"}`}
           >
             Combatentes
           </button>
           <button 
             onClick={() => setActiveTab("arena")}
             className={`px-6 py-2 rounded-lg font-black uppercase italic text-xs transition-all ${activeTab === "arena" ? "bg-red-500 text-white shadow-lg" : "text-zinc-500 hover:text-white"}`}
           >
             Arena
           </button>
        </div>
      </header>

      {activeTab === "balls" ? (
        <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {/* Configurações Globais */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 bg-zinc-900/30 p-8 rounded-2xl border border-zinc-800">
            <section className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold uppercase tracking-tight flex items-center gap-2">
                  <Plus className="text-red-500 w-5 h-5" /> Quantidade
                </h3>
                <span className="text-3xl font-black text-red-500 font-mono">{config.ballCount}</span>
              </div>
              <input 
                type="range" min="2" max="30" value={config.ballCount}
                onChange={(e) => setConfig({ ...config, ballCount: parseInt(e.target.value) })}
                className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-red-500"
              />
            </section>

            <section className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold uppercase tracking-tight flex items-center gap-2">
                  <Zap className="text-yellow-500 w-5 h-5" /> Pontos de Skill
                </h3>
                <span className="text-3xl font-black text-yellow-500 font-mono">{config.pointsPerBall}</span>
              </div>
              <input 
                type="range" min="0" max="100" value={config.pointsPerBall}
                onChange={(e) => setConfig({ ...config, pointsPerBall: parseInt(e.target.value) })}
                className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-yellow-500"
              />
            </section>
          </div>

          {/* Gestão de Equipes */}
          <section className="space-y-6">
            <div className="flex items-center justify-between">
               <h3 className="text-xl font-bold uppercase tracking-tight flex items-center gap-2">
                 <Trophy className="text-yellow-500 w-5 h-5" /> Gestão de Equipes
               </h3>
               <button 
                 onClick={addTeam}
                 className="flex items-center gap-2 px-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl hover:bg-zinc-800 transition-all text-[10px] font-black uppercase italic"
               >
                 <Plus className="w-4 h-4 text-green-500" /> Nova Equipe
               </button>
            </div>

            {config.teams.length === 0 ? (
              <div className="py-8 bg-zinc-900/20 border border-dashed border-zinc-800 rounded-2xl text-center">
                 <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">Nenhuma equipe definida</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                 {config.teams.map(team => (
                   <div key={team.id} className="p-4 bg-zinc-900/50 border border-zinc-800 rounded-2xl space-y-4">
                      <div className="flex items-center gap-3">
                         <div className="relative group">
                            <div className="w-8 h-8 rounded-full border-2 border-white/20" style={{ backgroundColor: team.color }} />
                            <input 
                              type="color" 
                              value={team.color} 
                              onChange={(e) => updateTeam(team.id, { color: e.target.value })}
                              className="absolute inset-0 opacity-0 cursor-pointer"
                            />
                         </div>
                         <input 
                           type="text" 
                           value={team.name}
                           onChange={(e) => updateTeam(team.id, { name: e.target.value })}
                           className="bg-transparent border-none focus:ring-0 text-xs font-black uppercase italic text-white flex-1 min-w-0"
                         />
                         <button 
                           onClick={() => removeTeam(team.id)}
                           className="p-1 hover:text-red-500 text-zinc-600 transition-colors"
                         >
                           <Trash2 className="w-4 h-4" />
                         </button>
                      </div>
                      <p className="text-[10px] text-zinc-500 font-mono uppercase truncate">
                        {Object.values(customConfigs).filter(b => b.teamId === team.id).length} Unidades Assignadas
                      </p>
                   </div>
                 ))}
              </div>
            )}
          </section>

          {/* Classes Base */}
          <section className="space-y-6">
            <h3 className="text-xl font-bold uppercase tracking-tight">Classes Permitidas (Pool de Aleatórios)</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {(Object.keys(ABILITIES) as AbilityType[]).map((type) => {
                const ability = ABILITIES[type];
                const isSelected = config.allowedAbilities.includes(type);
                return (
                  <button
                    key={type}
                    onClick={() => toggleAllowedAbility(type)}
                    className={`p-4 rounded-xl border transition-all text-left relative overflow-hidden group flex items-start gap-4 ${isSelected ? "bg-zinc-800/50 border-zinc-600" : "bg-transparent border-zinc-900 opacity-30 grayscale"}`}
                  >
                    <div className="w-3 h-3 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: ability.color }} />
                    <div className="space-y-1 flex-1">
                      <div className="flex justify-between items-start">
                        <span className="text-xs font-black uppercase italic block">{type}</span>
                        <div className="flex gap-2 text-[8px] font-mono text-zinc-500 uppercase">
                          <span>HP {ability.baseHp}</span>
                          <span>DMG {ability.baseDamage}</span>
                        </div>
                      </div>
                      <p className="text-[10px] text-zinc-500 leading-tight">{ability.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Seletor de Habilidades Adicionais */}
          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold uppercase tracking-tight">Customização Individual</h3>
              <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">Toque em uma bolinha para customizar</p>
            </div>
            
            <div className="grid grid-cols-4 md:grid-cols-8 gap-4">
               {Array.from({length: config.ballCount}).map((_, i) => {
                 const ballConfig = customConfigs[i];
                 const ability = ballConfig?.ability ? ABILITIES[ballConfig.ability] : null;
                 
                 return (
                   <motion.button
                     key={i}
                     whileHover={{ scale: 1.05 }}
                     whileTap={{ scale: 0.95 }}
                     onClick={() => setEditingBallIndex(editingBallIndex === i ? null : i)}
                     className={`aspect-square rounded-2xl border flex flex-col items-center justify-center gap-1 transition-all ${editingBallIndex === i ? "bg-red-500/10 border-red-500 ring-2 ring-red-500/20" : "bg-zinc-900 border-zinc-800 hover:border-zinc-700"}`}
                   >
                     <div className="w-10 h-10 rounded-full border-2 border-dashed border-zinc-700 flex items-center justify-center relative overflow-hidden">
                        {ability ? (
                          <div className="absolute inset-2 rounded-full" style={{ backgroundColor: ability.color }} />
                        ) : (
                          <span className="text-[10px] font-bold text-zinc-500">{i + 1}</span>
                        )}
                     </div>
                    <div className="flex gap-0.5">
                        {(ballConfig?.extraSkills || []).map((_, s) => (
                          <div key={s} className="w-1 h-1 rounded-full bg-yellow-500" />
                        ))}
                        {Object.values(ballConfig?.attrLevels || {}).some(v => v > 0) && (
                          <div className="w-1 h-1 rounded-full bg-blue-500" />
                        )}
                     </div>
                     {ballConfig?.name && (
                       <span className="text-[8px] font-mono uppercase text-zinc-500 truncate w-full px-1">{ballConfig.name}</span>
                     )}
                   </motion.button>
                 );
               })}
            </div>

                    <AnimatePresence>
                      {editingBallIndex !== null && (
                        <motion.div
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 20 }}
                          className="bg-[#1a1b1e] border border-red-500/30 rounded-3xl p-8 space-y-8 shadow-2xl relative overflow-hidden"
                        >
                          <div className="absolute top-0 left-0 w-1 h-full bg-red-500" />
                          
                          <div className="flex border-b border-zinc-800 overflow-x-auto no-scrollbar scroll-smooth snap-x">
                             {[
                               { id: "id", label: "Identidade", icon: <User className="w-3 h-3" /> },
                               { id: "attr", label: "Atributos", icon: <Activity className="w-3 h-3" /> },
                               { id: "skills", label: "Habilidades", icon: <Zap className="w-3 h-3" /> },
                             ].map(t => (
                               <button
                                 key={t.id}
                                 onClick={() => setCustomTab(t.id as any)}
                                 className={`px-6 py-4 flex items-center gap-2 text-[10px] font-black uppercase italic tracking-widest border-b-2 transition-all shrink-0 snap-start ${customTab === t.id ? "border-red-500 text-white bg-red-500/5" : "border-transparent text-zinc-500 hover:text-zinc-300"}`}
                               >
                                 {t.icon} {t.label}
                               </button>
                             ))}
                          </div>

                          {customTab === "id" && (
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in fade-in duration-300 text-left">
                              <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                  <h4 className="text-sm font-black uppercase italic tracking-widest text-zinc-500 text-left">Identificação</h4>
                                  <button 
                                    onClick={() => randomizeBall(editingBallIndex)}
                                    className="flex items-center gap-2 px-3 py-1.5 bg-red-600/10 border border-red-500/20 rounded-lg hover:bg-red-600/20 transition-all text-[9px] font-black uppercase italic text-red-500"
                                    title="Gastar todos os pontos aleatoriamente"
                                  >
                                    <Dices className="w-3.5 h-3.5" /> Sorteio Tático
                                  </button>
                                </div>
                                <div className="space-y-2 mb-4">
                                   <label className="text-[10px] font-mono uppercase text-zinc-600 block text-left">Equipe Tática</label>
                                   <select 
                                      value={customConfigs[editingBallIndex]?.teamId || ""}
                                      onChange={(e) => updateBallConfig(editingBallIndex, { teamId: e.target.value })}
                                      className="w-full bg-black/40 border border-zinc-800 rounded-xl px-4 py-3 text-xs font-bold tracking-tight focus:outline-none focus:border-red-500/50 transition-colors text-white appearance-none h-11"
                                   >
                                      <option value="">Sem Equipe (Solo)</option>
                                      {config.teams.map(t => (
                                        <option key={t.id} value={t.id} style={{ color: t.color }}>{t.name}</option>
                                      ))}
                                   </select>
                                </div>
                                <div className="space-y-2 mb-4">
                                   <div className="flex justify-between items-center">
                                      <label className="text-[10px] font-mono uppercase text-zinc-600 block text-left">Assinatura Cromática</label>
                                      {customConfigs[editingBallIndex]?.teamId && (
                                        <span className="text-[9px] font-bold text-red-500 uppercase tracking-tighter animate-pulse">Cor Gerenciada pela Equipe</span>
                                      )}
                                   </div>
                                   <div className={`flex flex-wrap gap-2 pt-1 transition-all ${customConfigs[editingBallIndex]?.teamId ? "opacity-40 pointer-events-none grayscale" : "opacity-100"}`}>
                                      {["#ef4444", "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4", "#ffffff", "#71717a"].map(c => (
                                        <button 
                                          key={c}
                                          onClick={() => updateBallConfig(editingBallIndex, { color: c })}
                                          className={`w-8 h-8 rounded-full border-2 transition-all ${customConfigs[editingBallIndex]?.color === c ? "border-white scale-110 shadow-lg shadow-white/20" : "border-transparent opacity-60 hover:opacity-100"}`}
                                          style={{ backgroundColor: c }}
                                        />
                                      ))}
                                      <div className="relative w-8 h-8 rounded-full border border-zinc-800 bg-zinc-900/50 flex items-center justify-center overflow-hidden">
                                        <input 
                                          type="color" 
                                          value={customConfigs[editingBallIndex]?.color || "#ffffff"}
                                          onChange={(e) => updateBallConfig(editingBallIndex, { color: e.target.value })}
                                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                        />
                                        <div className="text-[10px] pointer-events-none text-zinc-500">+</div>
                                      </div>
                                   </div>
                                </div>
                                <div className="flex gap-4">
                                  <div className="flex-1 space-y-2">
                                     <label className="text-[10px] font-mono uppercase text-zinc-600 block">Nome da Unidade</label>
                                     <div className="relative">
                                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-700" />
                                        <input 
                                          type="text" 
                                          placeholder={`Combatente #${editingBallIndex + 1}`}
                                          value={customConfigs[editingBallIndex]?.name || ""}
                                          onChange={(e) => updateBallConfig(editingBallIndex, { name: e.target.value })}
                                          className="w-full bg-black/40 border border-zinc-800 rounded-xl px-10 py-3 text-sm font-bold tracking-tight focus:outline-none focus:border-red-500/50 transition-colors"
                                        />
                                     </div>
                                  </div>
                                  <div className="space-y-2">
                                     <label className="text-[10px] font-mono uppercase text-zinc-600 block">Status</label>
                                      <button 
                                        onClick={() => setCustomConfigs({ ...customConfigs, [editingBallIndex]: { name: "", extraSkills: [], attrLevels: { hp: 0, damage: 0, speed: 0, crit: 0 } } })}
                                        className="flex items-center gap-2 px-4 py-3 bg-red-500/10 border border-red-500/20 text-red-500 rounded-xl hover:bg-red-500/20 transition-all text-[10px] font-black uppercase italic overflow-hidden"
                                      >
                                        <Trash2 className="w-4 h-4" /> Resetar
                                      </button>
                                  </div>
                                </div>
                              </div>

                              <div className="space-y-4">
                                 <h4 className="text-sm font-black uppercase italic tracking-widest text-zinc-500">Classe Base</h4>
                                 <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
                                    {(Object.keys(ABILITIES) as AbilityType[]).map(type => (
                                      <button
                                        key={type}
                                        onClick={() => updateBallConfig(editingBallIndex, { ability: type })}
                                        className={`p-3 rounded-xl border transition-all text-left flex flex-col gap-1.5 ${customConfigs[editingBallIndex]?.ability === type ? "bg-zinc-800 border-zinc-600" : "bg-black/20 border-zinc-900 opacity-50"}`}
                                      >
                                        <div className="flex items-center gap-2">
                                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: ABILITIES[type].color }} />
                                          <span className="text-[10px] font-black uppercase italic tracking-tighter truncate">{type}</span>
                                        </div>
                                        <div className="flex gap-2 text-[8px] font-mono text-zinc-600 uppercase">
                                          <span>HP {ABILITIES[type].baseHp}</span>
                                          <span>DMG {ABILITIES[type].baseDamage}</span>
                                        </div>
                                      </button>
                                    ))}
                                 </div>
                              </div>
                            </div>
                          )}

                          {customTab === "attr" && (
                            <div className="space-y-8 animate-in fade-in duration-300 text-left">
                               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  {[
                                    { key: "hp", label: "Pontos de Casco (HP)", icon: <Heart className="w-4 h-4" />, bonus: "+20", desc: "Aumenta a sobrevivência." },
                                    { key: "damage", label: "Força de Impacto", icon: <Activity className="w-4 h-4" />, bonus: "+5", desc: "Dano direto nas colisões." },
                                    { key: "speed", label: "Propulsão Inercial", icon: <Zap className="w-4 h-4" />, bonus: "+10%", desc: "Velocidade máxima base." },
                                    { key: "crit", label: "Prob. Crítica", icon: <Trophy className="w-4 h-4" />, bonus: "+5%", desc: "Chance de causar 2x dano." },
                                  ].map(attr => {
                                    const levels = customConfigs[editingBallIndex]?.attrLevels || { hp: 0, damage: 0, speed: 0, crit: 0 };
                                    const level = levels[attr.key as keyof typeof levels] || 0;
                                    const nextCost = level + 1;
                                    const total = getTotalCost(customConfigs[editingBallIndex]?.extraSkills || [], levels);
                                    const canAfford = total + nextCost <= config.pointsPerBall;

                                    return (
                                      <div key={attr.key} className="bg-black/20 border border-zinc-800 p-6 rounded-2xl flex flex-col gap-4">
                                         <div className="flex justify-between items-start">
                                            <div className="flex items-center gap-3">
                                               <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-500">
                                                  {attr.icon}
                                               </div>
                                               <div>
                                                  <h5 className="text-xs font-black uppercase italic text-white">{attr.label}</h5>
                                                  <p className="text-[10px] text-zinc-500">{attr.desc}</p>
                                               </div>
                                            </div>
                                            <div className="text-right">
                                               <span className="text-2xl font-black text-blue-500 font-mono italic">LVL {level}</span>
                                               <p className="text-[10px] font-mono text-zinc-600 uppercase">Bônus: {attr.bonus}</p>
                                            </div>
                                         </div>

                                         <div className="flex gap-2">
                                            <button 
                                              onClick={() => downgradeAttr(editingBallIndex, attr.key as any)}
                                              disabled={level === 0}
                                              className="px-4 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-white disabled:opacity-20 translate-y-0 active:translate-y-0.5 transition-all font-bold"
                                            > - </button>
                                            <button 
                                              onClick={() => upgradeAttr(editingBallIndex, attr.key as any)}
                                              disabled={!canAfford}
                                              className="flex-1 px-4 py-2 bg-blue-600 border border-blue-500 rounded-lg text-white font-black text-[10px] uppercase italic flex items-center justify-center gap-2 group disabled:opacity-20 translate-y-0 active:translate-y-0.5 transition-all"
                                            >
                                               <span>Melhorar</span>
                                               <span className="bg-white/20 px-2 py-0.5 rounded-md text-[8px]">{nextCost} PTS</span>
                                            </button>
                                         </div>
                                      </div>
                                    );
                                  })}
                               </div>
                            </div>
                          )}

                          {customTab === "skills" && (
                            <div className="space-y-8 animate-in fade-in duration-300 text-left overflow-y-auto max-h-[60vh] lg:max-h-none pr-2 custom-scrollbar">
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                {(Object.values(SkillCategory)).map(category => (
                                  <div key={category} className="space-y-4">
                                    <h5 className="text-xs font-black uppercase tracking-widest text-zinc-600 border-b border-zinc-800 pb-2 flex items-center gap-2">
                                       {categoryIcons[category]} {category}
                                    </h5>
                                    <div className="space-y-2">
                                      {Object.values(EXTRA_SKILLS).filter(s => s.category === category).map(skill => {
                                        const currentSkills = customConfigs[editingBallIndex]?.extraSkills || [];
                                        const attrLevels = customConfigs[editingBallIndex]?.attrLevels || { hp: 0, damage: 0, speed: 0, crit: 0 };
                                        const isEquipped = currentSkills.includes(skill.id);
                                        const cost = isEquipped ? 0 : getSkillCost(currentSkills, category);
                                        const total = getTotalCost(currentSkills, attrLevels);
                                        const canAfford = total + cost <= config.pointsPerBall;

                                        return (
                                          <CustomizationSkillItem 
                                            key={skill.id}
                                            skill={skill}
                                            isEquipped={isEquipped}
                                            canAfford={canAfford}
                                            cost={cost}
                                            onToggle={() => isEquipped ? removeSkill(editingBallIndex, skill.id) : addSkill(editingBallIndex, skill.id)}
                                          />
                                        );
                                      })}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="space-y-2 text-center pt-4 border-t border-zinc-800/50">
                             <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest leading-none">Status de Investimento</p>
                             <p className="text-xl font-mono text-zinc-300">
                                <span className="text-yellow-500 font-black">{getTotalCost(customConfigs[editingBallIndex]?.extraSkills || [], customConfigs[editingBallIndex]?.attrLevels || { hp: 0, damage: 0, speed: 0, crit: 0 })}</span>
                                <span className="text-zinc-700 mx-2">/</span>
                                <span className="font-black">{config.pointsPerBall} pts</span>
                             </p>
                          </div>
                          
                          <div className="flex items-center gap-3 bg-black/40 p-4 rounded-xl border border-zinc-800/50">
                             <Info className="w-4 h-4 text-zinc-500" />
                             <p className="text-[10px] font-mono text-zinc-500 uppercase leading-relaxed text-left flex-1">
                                Custo Progressivo: Habilidades por setor (1, 2, 3...) e Atributos por nível (1, 2, 3...). 
                                Pontos são restaurados ao desequipar habilidades ou diminuir níveis.
                             </p>
                             <button 
                               onClick={() => setEditingBallIndex(null)}
                               className="px-6 py-2 bg-white text-black text-[10px] font-black uppercase italic rounded-lg hover:bg-zinc-200 transition-colors"
                             >
                               Concluir
                             </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
          </section>
        </div>
      ) : (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <section className="space-y-6">
               <h3 className="text-xl font-bold uppercase tracking-tight text-left text-white">Layout da Arena</h3>
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {(Object.values(ArenaType)).map(type => {
                    const isSelected = config.arenaType === type;
                    return (
                      <button
                        key={type}
                        onClick={() => setConfig({ ...config, arenaType: type })}
                        className={`p-6 rounded-2xl border transition-all text-left flex flex-col gap-4 relative overflow-hidden group ${isSelected ? "bg-zinc-800/50 border-red-500 shadow-[0_0_30px_rgba(239,68,68,0.1)]" : "bg-black/20 border-zinc-900 hover:border-zinc-800"}`}
                      >
                         <div className={`w-12 h-12 rounded-xl flex items-center justify-center border transition-all ${isSelected ? "bg-red-500 border-red-400 text-white" : "bg-zinc-900 border-zinc-800 text-zinc-500"}`}>
                            {ARENA_ICONS[type]}
                         </div>
                         <div className="space-y-1 text-white">
                            <span className="text-xs font-black uppercase italic block">{type}</span>
                            <p className="text-[10px] text-zinc-500 leading-tight">{ARENA_DESCRIPTIONS[type]}</p>
                         </div>
                         {isSelected && (
                           <motion.div layoutId="arena-active" className="absolute top-2 right-2">
                              <Check className="w-4 h-4 text-red-500" />
                           </motion.div>
                         )}
                      </button>
                    );
                  })}
               </div>
            </section>

            {/* Arena Settings */}
           <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
             <section className="bg-zinc-900/30 p-6 rounded-2xl border border-zinc-800 space-y-6 text-left">
                <div className="flex items-center gap-4">
                   <Layout className="w-6 h-6 text-red-500" />
                   <h3 className="text-lg font-bold uppercase tracking-tight text-white">Complexidade</h3>
                </div>
                <div className="space-y-4 text-left">
                   <div className="space-y-1">
                      <div className="flex justify-between text-[10px] text-zinc-500 uppercase font-black">
                         <span>Objetos</span><span>{config.obstacleCount}</span>
                      </div>
                      <input type="range" min="0" max="60" step="1" value={config.obstacleCount} onChange={(e) => setConfig({ ...config, obstacleCount: parseInt(e.target.value) })} className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-red-500" />
                   </div>
                   <div className="space-y-1">
                      <div className="flex justify-between text-[10px] text-zinc-500 uppercase font-black">
                         <span>Densidade</span><span>{Math.round(config.obstacleDensity * 100)}%</span>
                      </div>
                      <input type="range" min="0" max="1" step="0.05" value={config.obstacleDensity} onChange={(e) => setConfig({ ...config, obstacleDensity: parseFloat(e.target.value) })} className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-red-500" />
                   </div>
                   <div className="space-y-1">
                      <div className="flex justify-between text-[10px] text-zinc-500 uppercase font-black">
                         <span>Tamanho</span><span>{config.obstacleSize.toFixed(1)}x</span>
                      </div>
                      <input type="range" min="0.3" max="3.0" step="0.1" value={config.obstacleSize} onChange={(e) => setConfig({ ...config, obstacleSize: parseFloat(e.target.value) })} className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-red-500" />
                   </div>
                </div>
             </section>
              <section className="bg-zinc-900/30 p-8 rounded-2xl border border-zinc-800 space-y-8 text-left">
                 <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
                       <Maximize className="text-blue-500 w-6 h-6" />
                    </div>
                    <div>
                       <h3 className="text-lg font-bold uppercase tracking-tight">Dimensão Inicial</h3>
                       <p className="text-xs font-mono text-zinc-500 uppercase">Tamanho absoluto da zona de combate</p>
                    </div>
                 </div>
                 
                 <div className="space-y-4">
                    <div className="flex justify-between items-end">
                       <span className="text-xs font-mono text-zinc-600 uppercase">Escala da Arena</span>
                       <span className="text-2xl font-black text-white font-mono">{Math.round(config.initialArenaSize * 100)}%</span>
                    </div>
                    <input 
                      type="range" min="50" max="100" step="5" value={config.initialArenaSize * 100}
                      onChange={(e) => setConfig({ ...config, initialArenaSize: parseInt(e.target.value) / 100 })}
                      className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                    />
                 </div>
              </section>

              <section className="bg-zinc-900/30 p-8 rounded-2xl border border-zinc-800 space-y-8 text-left">
                 <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                       <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center border border-red-500/20">
                          <Layout className="text-red-500 w-6 h-6" />
                       </div>
                       <div>
                          <h3 className="text-lg font-bold uppercase tracking-tight">Redução Progressiva</h3>
                          <p className="text-xs font-mono text-zinc-500 uppercase">A arena diminui com o tempo</p>
                       </div>
                    </div>
                    <button 
                      onClick={() => setConfig({ ...config, enableShrink: !config.enableShrink })}
                      className={`w-14 h-8 rounded-full transition-all relative ${config.enableShrink ? "bg-red-500" : "bg-zinc-800"}`}
                    >
                       <div className={`absolute top-1 w-6 h-6 rounded-full bg-white transition-all shadow-md ${config.enableShrink ? "left-7" : "left-1"}`} />
                    </button>
                 </div>

                 {config.enableShrink && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="space-y-6 pt-4 border-t border-zinc-800/50"
                    >
                       <div className="space-y-4">
                          <div className="flex justify-between items-end">
                             <div className="flex items-center gap-2 text-zinc-600">
                                <Clock className="w-4 h-4" />
                                <span className="text-xs font-mono uppercase">Início do Encolhimento</span>
                             </div>
                             <span className="text-2xl font-black text-white font-mono">{config.shrinkDelay}s</span>
                          </div>
                          <input 
                            type="range" min="5" max="120" step="5" value={config.shrinkDelay}
                            onChange={(e) => setConfig({ ...config, shrinkDelay: parseInt(e.target.value) })}
                            className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-red-500"
                          />
                       </div>
                       <p className="text-[10px] font-mono text-zinc-500 uppercase leading-relaxed">
                         O campo de batalha começará a reduzir seu tamanho após {config.shrinkDelay} segundos de simulação, forçando as unidades restantes para o centro.
                       </p>
                    </motion.div>
                 )}
              </section>

              <section className="bg-zinc-900/30 p-8 rounded-2xl border border-zinc-800 space-y-8 text-left col-span-1 lg:col-span-3">
                 <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                       <div className="w-12 h-12 rounded-full bg-green-500/10 flex items-center justify-center border border-green-500/20">
                          <Heart className="text-green-500 w-6 h-6" />
                       </div>
                       <div>
                          <h3 className="text-lg font-bold uppercase tracking-tight text-white">Sistema de Cura</h3>
                          <p className="text-xs font-mono text-zinc-500 uppercase">Spawn aleatório de itens regenerativos</p>
                       </div>
                    </div>
                    <button 
                      onClick={() => setConfig({ ...config, spawnHealingItems: !config.spawnHealingItems })}
                      className={`w-14 h-8 rounded-full transition-all relative ${config.spawnHealingItems ? "bg-green-500" : "bg-zinc-800"}`}
                    >
                       <div className={`absolute top-1 w-6 h-6 rounded-full bg-white transition-all shadow-md ${config.spawnHealingItems ? "left-7" : "left-1"}`} />
                    </button>
                 </div>

                 {config.spawnHealingItems && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4 border-t border-zinc-800/50"
                    >
                       <div className="space-y-4">
                          <div className="flex justify-between items-end">
                             <span className="text-xs font-mono text-zinc-600 uppercase">Potência da Cura</span>
                             <span className="text-2xl font-black text-white font-mono">{Math.round((config.healingPotency || 0.25) * 100)}%</span>
                          </div>
                          <input 
                            type="range" min="10" max="100" step="5" value={(config.healingPotency || 0.25) * 100}
                            onChange={(e) => setConfig({ ...config, healingPotency: parseInt(e.target.value) / 100 })}
                            className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-green-500"
                          />
                       </div>
                       <p className="text-[10px] font-mono text-zinc-500 uppercase leading-relaxed text-zinc-400 flex items-center">
                         Itens de cura aparecerão aleatoriamente no mapa. Bolinhas que os coletarem recuperam vida baseada na porcentagem da vida máxima configurada.
                       </p>
                    </motion.div>
                 )}
              </section>
           </div>
        </div>
      )}
    </div>
  );
}
