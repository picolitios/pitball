/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Play, Settings, BookOpen, CircleDot, ChevronLeft } from "lucide-react";
import { AbilityType, ABILITIES, BallState, SimulationConfig, SkillId, BallCustomization, ArenaType } from "./types.ts";
import Simulation from "./components/Simulation";
import BallManager from "./components/BallManager";
import MenuButton from "./components/MenuButton";

type Screen = "home" | "settings" | "how-to-play" | "ball-manager" | "simulation";

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [ballConfig, setBallConfig] = useState<SimulationConfig>({
    ballCount: 8,
    pointsPerBall: 10,
    uniformPoints: true,
    allowedAbilities: Object.values(AbilityType),
    initialArenaSize: 1.0,
    enableShrink: false,
    shrinkDelay: 30,
    arenaType: ArenaType.EMPTY,
    obstacleCount: 10,
    obstacleDensity: 0.5,
    obstacleSize: 1.0,
    spawnHealingItems: true,
    healingPotency: 0.25,
    teams: [],
  });
  const [customBallConfigs, setCustomBallConfigs] = useState<Record<number, BallCustomization>>({});

  const goTo = (s: Screen) => setScreen(s);

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-[#e0e0e0] font-sans selection:bg-red-500/30 overflow-hidden">
      <AnimatePresence mode="wait">
        {screen === "home" && (
          <motion.div
            key="home"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="flex flex-col items-center justify-center h-screen space-y-12"
          >
            <div className="text-center space-y-2">
              <motion.h1 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="text-8xl font-black tracking-tighter text-white uppercase italic skew-x-[-4deg]"
              >
                Pit<span className="text-red-500">Ball</span>
              </motion.h1>
              <p className="text-zinc-500 font-mono text-sm tracking-widest uppercase">Simulation Engine v2.0</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-xl px-6">
              <MenuButton 
                icon={<Play className="w-5 h-5 fill-current" />} 
                label="Iniciar" 
                onClick={() => goTo("simulation")} 
                primary
              />
              <MenuButton 
                icon={<CircleDot className="w-5 h-5" />} 
                label="Bolinhas" 
                onClick={() => goTo("ball-manager")} 
              />
              <MenuButton 
                icon={<Settings className="w-5 h-5" />} 
                label="Configurações" 
                onClick={() => goTo("settings")} 
              />
              <MenuButton 
                icon={<BookOpen className="w-5 h-5" />} 
                label="Como Jogar" 
                onClick={() => goTo("how-to-play")} 
              />
            </div>
          </motion.div>
        )}

        {screen === "ball-manager" && (
          <motion.div
            key="ball-manager"
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            className="p-8 h-screen overflow-auto"
          >
            <button onClick={() => goTo("home")} className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors mb-8 group">
              <ChevronLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
              Voltar ao Menu
            </button>
            <BallManager 
              config={ballConfig} 
              setConfig={setBallConfig} 
              customConfigs={customBallConfigs}
              setCustomConfigs={setCustomBallConfigs}
            />
          </motion.div>
        )}

        {screen === "simulation" && (
          <motion.div
            key="simulation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="relative h-screen bg-black"
          >
            <Simulation 
              config={ballConfig} 
              customConfigs={customBallConfigs}
              onExit={() => goTo("home")} 
            />
          </motion.div>
        )}

        {(screen === "settings" || screen === "how-to-play") && (
          <motion.div
            key="overlay"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm"
          >
            <div className="bg-[#151619] border border-zinc-800 p-8 rounded-2xl max-w-2xl w-full relative">
              <button 
                onClick={() => goTo("home")}
                className="absolute top-4 right-4 text-zinc-500 hover:text-white"
              >
                <CircleDot className="rotate-45" />
              </button>
              
              {screen === "settings" ? (
                <div className="space-y-6">
                  <h2 className="text-3xl font-bold italic tracking-tight uppercase">Configurações</h2>
                  <div className="space-y-4">
                    <p className="text-zinc-400">Preferências do Sistema:</p>
                    <div className="bg-black/40 p-4 rounded-lg border border-zinc-800/50 font-mono text-sm space-y-2">
                      <div className="flex justify-between">
                        <span>FPS Limit</span>
                        <span className="text-red-500">60</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Engine Mode</span>
                        <span className="text-red-500">Deterministic</span>
                      </div>
                      <div className="flex justify-between">
                        <span>V-Sync</span>
                        <span className="text-red-500">Enabled</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <h2 className="text-3xl font-bold italic tracking-tight uppercase">Como Jogar</h2>
                  <div className="space-y-4 text-zinc-300">
                    <p>PitBall é uma arena de combate autônoma. Seu papel é configurar os combatentes e observar a física agir.</p>
                    <ul className="list-disc list-inside space-y-2 opacity-80">
                      <li>Configure as habilidades (como a nova Mina Terrestre) no menu de Bolinhas.</li>
                      <li>Inicie a simulação para ver as colisões em tempo real.</li>
                      <li>Colete itens de cura na arena para recuperar vida.</li>
                      <li>A morte é permanente. A última bolinha viva vence.</li>
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
