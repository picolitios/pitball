/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState, useMemo } from "react";
import { X, Trophy, Activity, Shield, Zap, Heart } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { AbilityType, ABILITIES, BallState as Ball, EXTRA_SKILLS, SkillId, SkillCategory, SimulationConfig, BallCustomization, ArenaType } from "../types.ts";

interface Obstacle {
  x: number;
  y: number;
  radius?: number;
  width?: number;
  height?: number;
  type: "circle" | "rect";
}

interface SimulationProps {
  config: SimulationConfig;
  customConfigs: Record<number, BallCustomization>;
  onExit: () => void;
}

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  ownerId: string;
  teamId: string;
  damage: number;
  bounces: number;
}

interface TrailSegment {
  x: number;
  y: number;
  ownerId: string;
  teamId: string;
  timestamp: number;
  strength: number;
}

interface PoisonArea {
  x: number;
  y: number;
  radius: number;
  ownerId: string;
  teamId: string;
  startTime: number;
  duration: number;
}

interface Mine {
  x: number;
  y: number;
  ownerId: string;
  teamId: string;
  color: string;
  plantedAt: number;
  radius: number;
}

interface HealingItem {
  id: string;
  x: number;
  y: number;
  radius: number;
  spawnedAt: number;
}

interface VisualEffect {
  x: number;
  y: number;
  type: "repulse" | "teleport" | "explosion";
  startTime: number;
  duration: number;
  color?: string;
  radius?: number;
  targetX?: number;
  targetY?: number;
}

function SkillItem({ skillId, isInitial, showTechnical = false }: { skillId: SkillId; isInitial: boolean; showTechnical?: boolean; key?: any }) {
  const [showDetails, setShowDetails] = useState(false);
  const skill = EXTRA_SKILLS[skillId];

  return (
    <div key={skillId} className={`p-2.5 rounded-lg border transition-all relative ${
      isInitial 
        ? "bg-black/20 border-zinc-800" 
        : "bg-red-500/5 border-red-500/20 hover:border-red-500/40"
    }`}>
      <div className="flex justify-between items-center mb-1">
        <span className={`text-[10px] font-black uppercase tracking-tight ${
          isInitial ? "text-zinc-200" : "text-white"
        }`}>
          {skill.name}
        </span>
        <div className="flex items-center gap-2">
          <button 
            onClick={(e) => { e.stopPropagation(); setShowDetails(!showDetails); }}
            className={`w-4 h-4 rounded-full border flex items-center justify-center text-[8px] font-black transition-colors ${
              isInitial 
                ? "border-zinc-700 text-zinc-600 hover:border-zinc-500 hover:text-white" 
                : "border-red-500/30 text-red-500/40 hover:border-red-500 hover:text-red-500"
            }`}
          >
            !
          </button>
          <span className={`text-[8px] font-mono uppercase italic ${
            isInitial ? "text-zinc-600" : "text-red-500/50"
          }`}>
            {skill.category}
          </span>
        </div>
      </div>
      <p className={`text-[9px] leading-relaxed font-medium ${
        isInitial ? "text-zinc-500" : "text-zinc-400"
      }`}>
        {showDetails ? (skill.details || skill.description) : skill.description}
      </p>
      <AnimatePresence>
        {showDetails && showTechnical && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }} 
            animate={{ opacity: 1, height: "auto" }} 
            exit={{ opacity: 0, height: 0 }}
            className="mt-2 pt-2 border-t border-zinc-800/50"
          >
            <span className="text-[7px] font-black uppercase text-zinc-700 tracking-widest mb-1 block">Relatório Técnico</span>
            <p className="text-[8px] text-zinc-600 italic">Módulo de alto desempenho instalado via hardware.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Simulation({ config, customConfigs, onExit }: SimulationProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const ballsRef = useRef<Ball[]>([]);
  const projectilesRef = useRef<Projectile[]>([]);
  const trailsRef = useRef<TrailSegment[]>([]);
  const poisonAreasRef = useRef<PoisonArea[]>([]);
  const visualEffectsRef = useRef<VisualEffect[]>([]);
  const minesRef = useRef<Mine[]>([]);
  const healingItemsRef = useRef<HealingItem[]>([]);
  const arenaCleanupRef = useRef(false);
  
  const [uiBalls, setUiBalls] = useState<Ball[]>([]);
  const [selectedBallId, setSelectedBallId] = useState<string | null>(null);
  const [winner, setWinner] = useState<Ball | null>(null);
  const [rankings, setRankings] = useState<Ball[]>([]);
  const [gameTime, setGameTime] = useState(0);
  const [speedMultiplier, setSpeedMultiplier] = useState(1);

  const deathOrderRef = useRef<Ball[]>([]);
  const speedRef = useRef(speedMultiplier);
  const obstaclesRef = useRef<Obstacle[]>([]);

  // Generate obstacles whenever config changes
  useEffect(() => {
    if (config.arenaType === ArenaType.EMPTY) {
      obstaclesRef.current = [];
      return;
    }

    const newObstacles: Obstacle[] = [];
    const count = config.obstacleCount;
    const density = config.obstacleDensity;
    const sizeMult = config.obstacleSize;

    for (let i = 0; i < count; i++) {
      let x = 0, y = 0;
      const type: "circle" | "rect" = Math.random() > 0.4 ? "circle" : "rect";
      const randomSize = (0.8 + Math.random() * 0.4) * sizeMult;
      const currentRadius = type === "circle" ? 15 * randomSize : 18 * randomSize;

      let placed = false;
      for (let attempt = 0; attempt < 30; attempt++) {
        // Generation logic based on ArenaType
        if (config.arenaType === ArenaType.CENTRAL_CORE) {
          const angle = Math.random() * Math.PI * 2;
          const spread = 0.45 * (1.1 - density);
          const dist = Math.random() * spread;
          x = 0.5 + Math.cos(angle) * dist;
          y = 0.5 + Math.sin(angle) * dist;
        } else if (config.arenaType === ArenaType.X_BARRIER) {
          const alongX = Math.random() > 0.5;
          const spread = 0.4 * (1.1 - density);
          if (alongX) {
            x = 0.1 + Math.random() * 0.8;
            y = 0.5 + (Math.random() - 0.5) * spread;
          } else {
            x = 0.5 + (Math.random() - 0.5) * spread;
            y = 0.1 + Math.random() * 0.8;
          }
        } else {
          const spread = 0.4 * (1.1 - density);
          x = 0.5 + (Math.random() - 0.5) * spread * 2;
          y = 0.5 + (Math.random() - 0.5) * spread * 2;
          x = Math.max(0.1, Math.min(0.9, x));
          y = Math.max(0.1, Math.min(0.9, y));
        }

        // Overlap check with other obstacles
        let overlap = false;
        for (const other of newObstacles) {
          const otherRadius = other.type === "circle" ? other.radius! : (other.width! / 2) * 1.4;
          // Scale normalized coords to a virtual 800px space for collision math
          const dx = (x - other.x) * 800;
          const dy = (y - other.y) * 800;
          const dist = Math.hypot(dx, dy);
          if (dist < (currentRadius + otherRadius) + 10) {
            overlap = true;
            break;
          }
        }

        if (!overlap) {
          if (type === "circle") {
            newObstacles.push({ x, y, radius: 15 * randomSize, type });
          } else {
            newObstacles.push({ x, y, width: 30 * randomSize, height: 30 * randomSize, type });
          }
          placed = true;
          break;
        }
      }
    }
    obstaclesRef.current = newObstacles;
  }, [config.arenaType, config.obstacleCount, config.obstacleDensity, config.obstacleSize]);

  useEffect(() => {
    speedRef.current = speedMultiplier;
  }, [speedMultiplier]);

  // Helper per ball initialization
  const generateRandomSkills = (points: number): SkillId[] => {
    const skills: SkillId[] = [];
    const allSkillIds = Object.keys(EXTRA_SKILLS) as SkillId[];
    let remainingPoints = points;
    
    while (remainingPoints > 0) {
      const available = allSkillIds.filter(id => {
        if (skills.includes(id)) return false;
        const skill = EXTRA_SKILLS[id];
        const countInCat = skills.filter(sid => EXTRA_SKILLS[sid].category === skill.category).length;
        let cost = countInCat + 1;
        if (skill.category === SkillCategory.SPECIAL) {
          cost = 5 * Math.pow(2, countInCat);
        }
        return cost <= remainingPoints;
      });

      if (available.length === 0) break;
      
      const skillId = available[Math.floor(Math.random() * available.length)];
      const skill = EXTRA_SKILLS[skillId];
      const countInCat = skills.filter(sid => EXTRA_SKILLS[sid].category === skill.category).length;
      let cost = countInCat + 1;
      if (skill.category === SkillCategory.SPECIAL) {
        cost = 5 * Math.pow(2, countInCat);
      }
      
      skills.push(skillId);
      remainingPoints -= cost;
    }
    return skills;
  };

  useEffect(() => {
    if (!containerRef.current) return;
    const { width: containerWidth, height: containerHeight } = containerRef.current.getBoundingClientRect();
    const arenaWidth = containerWidth * config.initialArenaSize;
    const arenaHeight = containerHeight * config.initialArenaSize;
    const arenaX = (containerWidth - arenaWidth) / 2;
    const arenaY = (containerHeight - arenaHeight) / 2;
    
    const initialBalls: Ball[] = [];
    for (let i = 0; i < config.ballCount; i++) {
      const ballCustom = customConfigs[i];
      const abilityType = ballCustom?.ability || config.allowedAbilities[Math.floor(Math.random() * config.allowedAbilities.length)];
      const ability = ABILITIES[abilityType];
      const radius = 10 + Math.random() * 8;
      
      const attrLevels = ballCustom?.attrLevels || { hp: 0, damage: 0, speed: 0, crit: 0 };
      const maxHp = ability.baseHp + (attrLevels.hp * 20);
      const speedMult = ability.baseSpeed * (1 + attrLevels.speed * 0.1);
      const critChance = attrLevels.crit * 0.05;

      const ballId = Math.random().toString(36).substr(2, 9);
      const teamId = ballCustom?.teamId || ballId;

      initialBalls.push({
        id: ballId,
        name: ballCustom?.name || `Ball #${i + 1}`,
        x: arenaX + Math.random() * (arenaWidth - radius * 2) + radius,
        y: arenaY + Math.random() * (arenaHeight - radius * 2) + radius,
        vx: (Math.random() - 0.5) * 8 * speedMult,
        vy: (Math.random() - 0.5) * 8 * speedMult,
        radius,
        hp: maxHp,
        maxHp: maxHp,
        ability: abilityType,
        initialSkills: ballCustom?.extraSkills || [],
        extraSkills: ballCustom?.extraSkills || generateRandomSkills(config.pointsPerBall),
        color: ballCustom?.color || ability.color,
        isDead: false,
        damageModifier: 1,
        lastCollisionTime: 0,
        collisionStreak: 0,
        hitCount: 0,
        lastAttackerId: null,
        repeatedHitCount: 0,
        isGhostPhasing: false,
        lastGhostPhase: 0,
        sizeModifier: 1,
        damageDealt: 0,
        damageReceived: 0,
        critChance: critChance,
        ringCooldownUntil: 0,
        markedBy: null,
        markUntil: 0,
        lastMinePlant: 0,
        lastCloneTime: 0,
        hasResurrected: false,
        evolutionHits: 0,
        lastEvolutionTime: 0,
        hasDivided: false,
        teamId: teamId,
        activeCloneId: null,
        isClone: false,
      });
    }
    ballsRef.current = initialBalls;
    deathOrderRef.current = [];
    setWinner(null);
    setRankings([]);
    setUiBalls(initialBalls);
  }, [config]);

  useEffect(() => {
    let animationFrameId: number;
    let lastUiUpdate = 0;
    const startTime = performance.now();
    let lastFrameTime = performance.now();
    let simTime = 0;

    const update = (now: number) => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dt = now - lastFrameTime;
      lastFrameTime = now;
      simTime += dt * speedRef.current;

      const { width: containerWidth, height: containerHeight } = container.getBoundingClientRect();
      
      if (canvas.width !== containerWidth || canvas.height !== containerHeight) {
        canvas.width = containerWidth;
        canvas.height = containerHeight;
      }

      // Calculate Arena Bounds
      const elapsedSeconds = simTime / 1000;
      let arenaWidth = containerWidth * config.initialArenaSize;
      let arenaHeight = containerHeight * config.initialArenaSize;

      if (config.enableShrink && elapsedSeconds > config.shrinkDelay) {
        const shrinkFactor = Math.max(0.1, 1 - (elapsedSeconds - config.shrinkDelay) * 0.02);
        arenaWidth *= shrinkFactor;
        arenaHeight *= shrinkFactor;
      }

      const arenaX = (containerWidth - arenaWidth) / 2;
      const arenaY = (containerHeight - arenaHeight) / 2;
      
      const dtMultiplier = speedRef.current;

      setGameTime(elapsedSeconds);

      const balls = ballsRef.current;
      const projectiles = projectilesRef.current;
      const trails = trailsRef.current;
      const poisonAreas = poisonAreasRef.current;
      const visualEffects = visualEffectsRef.current;
      const mines = minesRef.current;
      const healingItems = healingItemsRef.current;
      const aliveBalls = balls.filter(b => !b.isDead);
      const obstacles = obstaclesRef.current;

      // Arena cleanup when shrinking starts
      if (config.enableShrink && elapsedSeconds > config.shrinkDelay && !arenaCleanupRef.current) {
        arenaCleanupRef.current = true;
        obstaclesRef.current = [];
        minesRef.current = [];
        poisonAreasRef.current = [];
        healingItemsRef.current = [];
        projectilesRef.current = [];
        // Optional: trailsRef.current = [];
      }

      // --- PHYSICS & SKILLS LOOP ---
      for (let i = 0; i < balls.length; i++) {
        const b = balls[i];
        if (b.isDead) continue;

        // Skill: Inertial Regen
        if (b.extraSkills.includes(SkillId.INERTIAL_REGEN)) {
          const hasActiveClone = b.activeCloneId && balls.find(c => c.id === b.activeCloneId && !c.isDead);
          if (simTime - b.lastCollisionTime > 5000 && !hasActiveClone) {
            b.hp = Math.min(b.maxHp, b.hp + 0.1 * dtMultiplier);
          }
        }

        // Skill: Ghost Phase
        if (b.extraSkills.includes(SkillId.GHOST_PHASE)) {
          if (!b.isGhostPhasing && simTime - b.lastGhostPhase > 10000) {
            b.isGhostPhasing = true;
            b.lastGhostPhase = simTime;
            setTimeout(() => { b.isGhostPhasing = false; }, 1500 / speedRef.current);
          }
        }

        // Skill: Flaming Trail
        if (b.extraSkills.includes(SkillId.FLAMING_TRAIL)) {
          const step = Math.floor(simTime / 50); // Use simTime for steps
          const lastStep = Math.floor((simTime - dt * speedRef.current) / 50);
          if (step !== lastStep) {
            const existing = trails.find(t => t.ownerId === b.id && Math.hypot(t.x - b.x, t.y - b.y) < b.radius);
            if (existing) {
              existing.strength = Math.min(5, existing.strength + 0.5);
              existing.timestamp = simTime;
            } else {
              trails.push({ x: b.x, y: b.y, ownerId: b.id, teamId: b.teamId, timestamp: simTime, strength: 1 });
            }
          }
        }

        // Skill: Poison Explosion
        if (b.extraSkills.includes(SkillId.POISON_EXPLOSION)) {
          const lastBomb = Math.floor((simTime - dt * speedRef.current) / 10000);
          const currentBomb = Math.floor(simTime / 10000);
          if (currentBomb > lastBomb) {
            poisonAreas.push({ x: b.x, y: b.y, radius: 80, ownerId: b.id, teamId: b.teamId, startTime: simTime, duration: 5000 });
          }
        }

        // Skill: Mine Trap
        if (b.extraSkills.includes(SkillId.MINE_TRAP)) {
          if (simTime - b.lastMinePlant > 15000) {
             b.lastMinePlant = simTime;
             mines.push({ x: b.x, y: b.y, ownerId: b.id, teamId: b.teamId, color: b.color, plantedAt: simTime, radius: 15 });
          }
        }

        // Skill: Cellular Multiplication (Clones)
        if (b.extraSkills.includes(SkillId.CELLULAR_MULTIPLICATION)) {
          const hpPercent = b.hp / (b.maxHp || 1);
          const hasActiveClone = b.activeCloneId && balls.find(c => c.id === b.activeCloneId && !c.isDead);
          
          if (simTime - b.lastCloneTime > 20000 && hpPercent >= 0.6 && !hasActiveClone) {
            b.lastCloneTime = simTime;
            const cloneHp = b.hp * 0.5;
            b.hp = b.hp * 0.5; // Split HP
            b.maxHp = b.maxHp * 0.5; // Lock HP capacity
            
            const cloneId = `${b.id}-clone-${simTime}`;
            b.activeCloneId = cloneId;
            
            const clone: Ball = {
              ...b,
              id: cloneId,
              hp: cloneHp,
              maxHp: b.maxHp,
              x: b.x + (Math.random() - 0.5) * 40,
              y: b.y + (Math.random() - 0.5) * 40,
              lastCloneTime: simTime,
              extraSkills: b.extraSkills.filter(s => s !== SkillId.CELLULAR_MULTIPLICATION),
              hitCount: 0,
              repeatedHitCount: 0,
              collisionStreak: 0,
              damageDealt: 0,
              damageReceived: 0,
              ringCooldownUntil: 0,
              markedBy: null,
              markUntil: 0,
              lastMinePlant: simTime,
              teamId: b.teamId,
              activeCloneId: null,
              isClone: true,
            };
            balls.push(clone);
          }
        }

        // Skill: Evolution
        if (b.extraSkills.includes(SkillId.EVOLUTION)) {
          if (simTime - b.lastEvolutionTime > 30000 || b.evolutionHits >= 10) {
            b.lastEvolutionTime = simTime;
            b.evolutionHits = 0;
            const allSkillIds = Object.keys(EXTRA_SKILLS) as SkillId[];
            const available = allSkillIds.filter(id => !b.extraSkills.includes(id as SkillId));
            if (available.length > 0) {
              const newSkillId = available[Math.floor(Math.random() * available.length)];
              b.extraSkills = [...b.extraSkills, newSkillId];
              visualEffects.push({ x: b.x, y: b.y, type: "repulse", startTime: simTime, duration: 1000, radius: 50, color: b.color });
            }
          }
        }

        // Skill: Critical Division
        if (b.extraSkills.includes(SkillId.CRITICAL_DIVISION) && !b.hasDivided && b.hp < b.maxHp * 0.25) {
          b.hasDivided = true;
          const hpToSplit = b.hp;
          b.hp = -1; // Kill current
          
          for (let k = 0; k < 5; k++) {
            const angle = (k / 5) * Math.PI * 2;
            const miniBall: Ball = {
              ...b,
              id: `${b.id}-mini-${k}-${simTime}`,
              radius: b.radius * 0.5,
              hp: hpToSplit * 0.2, 
              maxHp: b.maxHp * 0.2,
              vx: Math.cos(angle) * 10,
              vy: Math.sin(angle) * 10,
              x: b.x + Math.cos(angle) * 20,
              y: b.y + Math.sin(angle) * 20,
              isDead: false,
              hasDivided: true,
              extraSkills: [...b.extraSkills].filter(s => s !== SkillId.CRITICAL_DIVISION),
              hitCount: 0,
              repeatedHitCount: 0,
              collisionStreak: 0,
              damageDealt: 0,
              damageReceived: 0,
              hasResurrected: true, // Mini balls shouldn't resurrect
              evolutionHits: 0,
              lastEvolutionTime: simTime,
              teamId: b.teamId,
            };
            balls.push(miniBall);
          }
          visualEffects.push({ x: b.x, y: b.y, type: "explosion", startTime: simTime, duration: 500, radius: 40, color: b.color });
        }

        // Skill: Gravity Field
        if (b.extraSkills.includes(SkillId.GRAVITY_FIELD)) {
          aliveBalls.forEach(other => {
            if (other.id === b.id || other.teamId === b.teamId) return;
            const dist = Math.hypot(other.x - b.x, other.y - b.y);
            if (dist < 150) {
              const force = (150 - dist) * 0.002;
              other.vx -= (other.x - b.x) / dist * force;
              other.vy -= (other.y - b.y) / dist * force;
            }
          });
        }

        // Skill: Slow Zone
        if (b.extraSkills.includes(SkillId.SLOW_ZONE)) {
          aliveBalls.forEach(other => {
            if (other.id === b.id || other.teamId === b.teamId) return;
            const dist = Math.hypot(other.x - b.x, other.y - b.y);
            if (dist < 100) {
              other.vx *= 0.98;
              other.vy *= 0.98;
            }
          });
        }

        // Speed Maintenance & Constant Motion
        const baseSpeed = ABILITIES[b.ability].baseSpeed;
        const currentSpeed = Math.hypot(b.vx, b.vy);
        const targetSpeed = baseSpeed * 4; // Reference speed based on class
        const minSpeed = targetSpeed * 0.6; // Don't let them go too slow
        const maxSpeed = targetSpeed * 2.5; // Don't let them go too fast

        if (currentSpeed < minSpeed) {
          // If too slow, accelerate towards target speed
          const ratio = (minSpeed + 0.1) / (currentSpeed + 0.001);
          b.vx *= ratio;
          b.vy *= ratio;
          
          // Emergency nudge for stationary balls
          if (currentSpeed < 0.05) {
            b.vx = (Math.random() - 0.5) * targetSpeed;
            b.vy = (Math.random() - 0.5) * targetSpeed;
          }
        } else if (currentSpeed > maxSpeed) {
          // Soft speed cap
          b.vx *= 0.98;
          b.vy *= 0.98;
        }

        // Slight constant propulsion towards their current direction
        // Adds "life" to the units
        const propulsion = 0.02;
        b.vx += (b.vx / (currentSpeed + 0.1)) * propulsion * dtMultiplier;
        b.vy += (b.vy / (currentSpeed + 0.1)) * propulsion * dtMultiplier;

        b.x += b.vx * dtMultiplier;
        b.y += b.vy * dtMultiplier;

        // Speed Armor
        const speed = Math.hypot(b.vx, b.vy);
        const dmgReduction = b.extraSkills.includes(SkillId.SPEED_ARMOR) ? Math.min(0.5, speed * 0.05) : 0;

        // Arena Boundaries
        if (b.x - b.radius < arenaX) { b.x = arenaX + b.radius; b.vx = Math.abs(b.vx); }
        else if (b.x + b.radius > arenaX + arenaWidth) { b.x = arenaX + arenaWidth - b.radius; b.vx = -Math.abs(b.vx); }
        
        if (b.y - b.radius < arenaY) { b.y = arenaY + b.radius; b.vy = Math.abs(b.vy); }
        else if (b.y + b.radius > arenaY + arenaHeight) { b.y = arenaY + arenaHeight - b.radius; b.vy = -Math.abs(b.vy); }

        // Obstacle collisions (Ball)
        obstacles.forEach(obs => {
          const ox = arenaX + (obs.x * arenaWidth);
          const oy = arenaY + (obs.y * arenaHeight);

          if (obs.type === "circle") {
            const dx = b.x - ox;
            const dy = b.y - oy;
            const dist = Math.hypot(dx, dy);
            const minD = b.radius + obs.radius!;
            if (dist < minD) {
              const nx = dx / dist;
              const ny = dy / dist;
              b.x = ox + nx * minD;
              b.y = oy + ny * minD;
              const dot = b.vx * nx + b.vy * ny;
              if (dot < 0) {
                b.vx -= 1.8 * dot * nx;
                b.vy -= 1.8 * dot * ny;
              }
            }
          } else if (obs.type === "rect") {
            const hW = obs.width! / 2;
            const hH = obs.height! / 2;
            const closestX = Math.max(ox - hW, Math.min(b.x, ox + hW));
            const closestY = Math.max(oy - hH, Math.min(b.y, oy + hH));
            const dx = b.x - closestX;
            const dy = b.y - closestY;
            const dist = Math.hypot(dx, dy);

            if (dist < b.radius) {
              const nx = dist === 0 ? 0 : dx / dist;
              const ny = dist === 0 ? 1 : dy / dist;
              b.x = closestX + nx * b.radius;
              b.y = closestY + ny * b.radius;
              // Bounce
              if (Math.abs(dx) > Math.abs(dy)) b.vx *= -1;
              else b.vy *= -1;
            }
          }
        });

        // Ball Collisions
        for (let j = i + 1; j < balls.length; j++) {
          const b2 = balls[j];
          if (b2.isDead) continue;

          const dx = b2.x - b.x;
          const dy = b2.y - b.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const minD = b.radius * b.sizeModifier + b2.radius * b2.sizeModifier;

          if (dist < minD) {
            const nx = dx / dist; const ny = dy / dist;
            const overlap = minD - dist;
            b.x -= nx * overlap / 2; b.y -= ny * overlap / 2;
            b2.x += nx * overlap / 2; b2.y += ny * overlap / 2;

            const vRelX = b.vx - b2.vx; const vRelY = b.vy - b2.vy;
            const dot = vRelX * nx + vRelY * ny;

            if (dot > 0) {
              b.vx -= dot * nx; b.vy -= dot * ny;
              b2.vx += dot * nx; b2.vy += dot * ny;

              // --- COMBAT ---
              b.lastCollisionTime = simTime;
              b2.lastCollisionTime = simTime;

              const custom1 = customConfigs[i];
              const custom2 = customConfigs[j];
              const attr1 = custom1?.attrLevels || { hp: 0, damage: 0, speed: 0, crit: 0 };
              const attr2 = custom2?.attrLevels || { hp: 0, damage: 0, speed: 0, crit: 0 };

              let dmgTo2 = ABILITIES[b.ability].baseDamage + (attr1.damage * 5);
              let dmgTo1 = ABILITIES[b2.ability].baseDamage + (attr2.damage * 5);

              // Team Check
              if (b.teamId === b2.teamId) {
                dmgTo1 = 0;
                dmgTo2 = 0;
              }

              // Skill: Protection Ring
              if (b2.extraSkills.includes(SkillId.PROTECTION_RING) && simTime > b2.ringCooldownUntil) {
                const ringAngle = (simTime / 500) % (Math.PI * 2);
                const collisionAngle = Math.atan2(-ny, -nx);
                let diff = Math.abs(ringAngle - collisionAngle);
                if (diff > Math.PI) diff = Math.PI * 2 - diff;
                if (diff < Math.PI / 3) { // 60 degrees either side = 120 deg
                   dmgTo1 = 0;
                   b2.ringCooldownUntil = simTime + 10000; // 10s cooldown
                   // Contact damage
                   b.hp -= (ABILITIES[b2.ability].baseDamage * 0.5);
                }
              }
              if (b.extraSkills.includes(SkillId.PROTECTION_RING) && simTime > b.ringCooldownUntil) {
                const ringAngle = (simTime / 500) % (Math.PI * 2);
                const collisionAngle = Math.atan2(ny, nx);
                let diff = Math.abs(ringAngle - collisionAngle);
                if (diff > Math.PI) diff = Math.PI * 2 - diff;
                if (diff < Math.PI / 3) {
                   dmgTo2 = 0;
                   b.ringCooldownUntil = simTime + 10000; // 10s cooldown
                   // Contact damage
                   b2.hp -= (ABILITIES[b.ability].baseDamage * 0.5);
                }
              }

              // Critical Hits
              if (Math.random() < b.critChance) {
                dmgTo2 *= 2;
                // Visual feedback for crit (streak can be used for scaling or temporary state)
              }
              if (Math.random() < b2.critChance) {
                dmgTo1 *= 2;
              }

              // Skills Defensive
              if (b.isGhostPhasing) dmgTo1 = 0;
              if (b2.isGhostPhasing) dmgTo2 = 0;

              // Adaptive Shell
              if (b.extraSkills.includes(SkillId.ADAPTIVE_SHELL)) {
                 if (b.lastAttackerId === b2.id) b.repeatedHitCount++;
                 else { b.lastAttackerId = b2.id; b.repeatedHitCount = 1; }
                 dmgTo1 *= Math.max(0.2, 1 - (b.repeatedHitCount * 0.1));
              }

              // Hunter Mark
              if (b.extraSkills.includes(SkillId.HUNTER_MARK)) {
                b2.markedBy = b.id;
                b2.markUntil = simTime + 5000;
              }
              if (b2.extraSkills.includes(SkillId.HUNTER_MARK)) {
                b.markedBy = b2.id;
                b.markUntil = simTime + 5000;
              }

              if (b.markedBy === b2.id && simTime < b.markUntil) dmgTo1 *= 1.4;
              if (b2.markedBy === b.id && simTime < b2.markUntil) dmgTo2 *= 1.4;

              // Growing Impact
              if (b.extraSkills.includes(SkillId.GROWING_IMPACT)) {
                b.collisionStreak++;
                dmgTo2 *= (1 + b.collisionStreak * 0.05);
              } else { b.collisionStreak = 0; }

              // Chaotic Teleport
              if (b.extraSkills.includes(SkillId.CHAOTIC_TELEPORT) && Math.random() < 0.15) {
                const oldX = b.x; const oldY = b.y;
                b.x = arenaX + Math.random() * (arenaWidth - b.radius * 2) + b.radius;
                b.y = arenaY + Math.random() * (arenaHeight - b.radius * 2) + b.radius;
                visualEffects.push({ x: oldX, y: oldY, targetX: b.x, targetY: b.y, type: "teleport", startTime: simTime, duration: 500, color: b.color });
              }
              if (b2.extraSkills.includes(SkillId.CHAOTIC_TELEPORT) && Math.random() < 0.15) {
                const oldX = b2.x; const oldY = b2.y;
                b2.x = arenaX + Math.random() * (arenaWidth - b2.radius * 2) + b2.radius;
                b2.y = arenaY + Math.random() * (arenaHeight - b2.radius * 2) + b2.radius;
                visualEffects.push({ x: oldX, y: oldY, targetX: b2.x, targetY: b2.y, type: "teleport", startTime: simTime, duration: 500, color: b2.color });
              }

              // Repulsor
              if (b.extraSkills.includes(SkillId.REPULSOR) && dot > 8) {
                visualEffects.push({ x: b.x, y: b.y, type: "repulse", startTime: simTime, duration: 400, radius: 100 });
                aliveBalls.forEach(other => {
                  if (other.id === b.id || other.teamId === b.teamId) return;
                  const d = Math.hypot(other.x - b.x, other.y - b.y);
                  if (d < 100) {
                    other.vx += (other.x - b.x) / d * 15;
                    other.vy += (other.y - b.y) / d * 15;
                  }
                });
              }
              if (b2.extraSkills.includes(SkillId.REPULSOR) && dot > 8) {
                visualEffects.push({ x: b2.x, y: b2.y, type: "repulse", startTime: simTime, duration: 400, radius: 100 });
                aliveBalls.forEach(other => {
                  if (other.id === b2.id || other.teamId === b2.teamId) return;
                  const d = Math.hypot(other.x - b2.x, other.y - b2.y);
                  if (d < 100) {
                    other.vx += (other.x - b2.x) / d * 15;
                    other.vy += (other.y - b2.y) / d * 15;
                  }
                });
              }

              // Damage application
              b2.hp -= dmgTo2;
              b.hp -= dmgTo1;
              
              b.damageDealt += dmgTo2;
              b.damageReceived += dmgTo1;
              b2.damageDealt += dmgTo1;
              b2.damageReceived += dmgTo2;

              // Kinetic Spikes
              if (b.extraSkills.includes(SkillId.KINETIC_SPIKES)) b2.hp -= dmgTo1 * 0.2;
              if (b2.extraSkills.includes(SkillId.KINETIC_SPIKES)) b.hp -= dmgTo2 * 0.2;

              // Skill: Evolution hits
              if (b.extraSkills.includes(SkillId.EVOLUTION)) b.evolutionHits++;
              if (b2.extraSkills.includes(SkillId.EVOLUTION)) b2.evolutionHits++;

              // Ricochet Projectile
              if (b.extraSkills.includes(SkillId.RICOCHET_PROJ)) {
                projectiles.push({ x: b.x, y: b.y, vx: -nx * 10, vy: -ny * 10, radius: 4, ownerId: b.id, teamId: b.teamId, damage: dmgTo2 * 0.5, bounces: 3 });
              }

              // Explosive Charge
              b.hitCount++;
              if (b.extraSkills.includes(SkillId.EXPLOSIVE_CHARGE) && b.hitCount >= 5) {
                b.hitCount = 0;
                visualEffects.push({ x: b.x, y: b.y, type: "explosion", startTime: simTime, duration: 600, radius: 80, color: b.color });
                aliveBalls.forEach(other => {
                  if (other.teamId !== b.teamId && Math.hypot(other.x - b.x, other.y - b.y) < 80) {
                    const dmg = ABILITIES[b.ability].baseDamage;
                    other.hp -= dmg;
                    other.damageReceived += dmg;
                    b.damageDealt += dmg;
                  }
                });
              }
            }
          }
        }
      }

      // Projectiles Loop
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        p.x += p.vx * dtMultiplier; p.y += p.vy * dtMultiplier;
        
        if (p.x < arenaX || p.x > arenaX + arenaWidth) { p.vx *= -1; p.bounces--; }
        if (p.y < arenaY || p.y > arenaY + arenaHeight) { p.vy *= -1; p.bounces--; }

        // Obstacle collisions (Projectile)
        obstacles.forEach(obs => {
           const ox = arenaX + (obs.x * arenaWidth);
           const oy = arenaY + (obs.y * arenaHeight);
           if (obs.type === "circle") {
              if (Math.hypot(p.x - ox, p.y - oy) < p.radius + obs.radius!) {
                 const dx = p.x - ox; const dy = p.y - oy;
                 const dist = Math.hypot(dx, dy);
                 p.vx = (dx / dist) * Math.abs(p.vx);
                 p.vy = (dy / dist) * Math.abs(p.vy);
                 p.bounces--;
              }
           } else {
              const hW = obs.width! / 2; const hH = obs.height! / 2;
              if (p.x > ox - hW && p.x < ox + hW && p.y > oy - hH && p.y < oy + hH) {
                 if (Math.abs(p.x - ox) / hW > Math.abs(p.y - oy) / hH) p.vx *= -1;
                 else p.vy *= -1;
                 p.bounces--;
              }
           }
        });
        
        const hit = aliveBalls.find(b => b.teamId !== p.teamId && Math.hypot(b.x - p.x, b.y - p.y) < b.radius + p.radius);
        if (hit) { 
          hit.hp -= p.damage; 
          hit.damageReceived += p.damage;
          const owner = balls.find(b => b.id === p.ownerId);
          if (owner) owner.damageDealt += p.damage;
          projectiles.splice(i, 1); 
          continue; 
        }
        if (p.bounces <= 0) { projectiles.splice(i, 1); }
      }

      // Trails decay
      for (let i = trails.length - 1; i >= 0; i--) {
        const t = trails[i];
        if (simTime - t.timestamp > 3000) { trails.splice(i, 1); continue; }
        // Damage from trail
        aliveBalls.forEach(b => {
          if (b.teamId !== t.teamId && Math.hypot(b.x - t.x, b.y - t.y) < b.radius) {
            const dmg = 0.05 * t.strength * dtMultiplier;
            b.hp -= dmg;
            b.damageReceived += dmg;
            const owner = balls.find(ob => ob.id === t.ownerId);
            if (owner) owner.damageDealt += dmg;
          }
        });
      }

      // Poison Areas
      for (let i = poisonAreas.length - 1; i >= 0; i--) {
        const p = poisonAreas[i];
        if (simTime - p.startTime > p.duration) { poisonAreas.splice(i, 1); continue; }
        
        aliveBalls.forEach(b => {
          if (b.teamId !== p.teamId && Math.hypot(b.x - p.x, b.y - p.y) < p.radius) {
            const owner = balls.find(ob => ob.id === p.ownerId);
            const baseDmg = owner ? (ABILITIES[owner.ability].baseDamage + ((customConfigs[balls.indexOf(owner)]?.attrLevels.damage || 0) * 5)) : 5;
            // 30% of damage over 5s (which is duration). 
            // In each 50ms tick (roughly), we apply a fraction.
            const totalDmgOverTime = baseDmg * 0.3;
            const tickDmg = (totalDmgOverTime / (p.duration / 1000)) * (dt * speedRef.current / 1000);
            b.hp -= tickDmg;
            b.damageReceived += tickDmg;
            if (owner) owner.damageDealt += tickDmg;
          }
        });
      }

      // Visual Effects Logic
      for (let i = visualEffects.length - 1; i >= 0; i--) {
        const ve = visualEffects[i];
        if (simTime - ve.startTime > ve.duration) {
          visualEffects.splice(i, 1);
        }
      }

      // Mines Trigger
      for (let i = mines.length - 1; i >= 0; i--) {
        const m = mines[i];
        const triggered = aliveBalls.find(b => b.teamId !== m.teamId && Math.hypot(b.x - m.x, b.y - m.y) < b.radius + m.radius);
        if (triggered) {
          const owner = balls.find(ob => ob.id === m.ownerId);
          const baseDmg = owner ? (ABILITIES[owner.ability].baseDamage + ((customConfigs[balls.indexOf(owner)]?.attrLevels.damage || 0) * 5)) : 20;
          const dmg = baseDmg * 2;
          triggered.hp -= dmg;
          triggered.damageReceived += dmg;
          if (owner) owner.damageDealt += dmg;
          
          visualEffects.push({ x: m.x, y: m.y, type: "explosion", startTime: simTime, duration: 500, radius: 60, color: "#f59e0b" });
          mines.splice(i, 1);
        }
      }

      // Healing Items Logic
      if (config.spawnHealingItems) {
        // Spawn chance
        if (Math.random() < 0.005 * dtMultiplier) {
          healingItems.push({
            id: Math.random().toString(),
            x: arenaX + Math.random() * arenaWidth,
            y: arenaY + Math.random() * arenaHeight,
            radius: 12,
            spawnedAt: simTime
          });
        }

        // Collection
        for (let i = healingItems.length - 1; i >= 0; i--) {
          const h = healingItems[i];
          const collector = aliveBalls.find(b => {
             // Block healing if has active clone
             const hasActiveClone = b.activeCloneId && balls.find(c => c.id === b.activeCloneId && !c.isDead);
             return !hasActiveClone && Math.hypot(b.x - h.x, b.y - h.y) < b.radius + h.radius;
          });
          if (collector) {
            const healAmount = collector.maxHp * (config.healingPotency || 0.25);
            collector.hp = Math.min(collector.maxHp, collector.hp + healAmount);
            visualEffects.push({ x: h.x, y: h.y, type: "repulse", startTime: simTime, duration: 300, radius: 30 }); // Simple aura
            healingItems.splice(i, 1);
          } else if (simTime - h.spawnedAt > 15000) {
            healingItems.splice(i, 1); // Decay
          }
        }
      }

      // --- RENDER ---
      ctx.fillStyle = "#050505"; ctx.fillRect(0, 0, containerWidth, containerHeight);

      // Arena Border
      ctx.strokeStyle = config.enableShrink && elapsedSeconds > config.shrinkDelay ? "rgba(239, 68, 68, 0.5)" : "rgba(63, 63, 70, 0.3)";
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 10]);
      ctx.strokeRect(arenaX, arenaY, arenaWidth, arenaHeight);
      ctx.setLineDash([]);

      if (config.enableShrink) {
        if (elapsedSeconds > config.shrinkDelay) {
          ctx.fillStyle = "rgba(239, 68, 68, 0.2)";
          ctx.font = "900 12px Inter";
          ctx.textAlign = "center";
          ctx.fillText("ARENA ENCOLHENDO", containerWidth / 2, arenaY + 20);
        } else if (config.shrinkDelay - elapsedSeconds < 5) {
          ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
          ctx.font = "bold 12px Inter";
          ctx.textAlign = "center";
          ctx.fillText(`ARENA ENCOLHE EM ${Math.ceil(config.shrinkDelay - elapsedSeconds)}s`, containerWidth / 2, arenaY + 20);
        }
      }

      // Render Obstacles
      obstacles.forEach(obs => {
        const ox = arenaX + (obs.x * arenaWidth);
        const oy = arenaY + (obs.y * arenaHeight);
        ctx.fillStyle = "rgba(63, 63, 70, 0.4)";
        ctx.strokeStyle = "rgba(161, 161, 170, 0.2)";
        ctx.lineWidth = 1;
        if (obs.type === "circle") {
          ctx.beginPath(); ctx.arc(ox, oy, obs.radius!, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        } else {
          ctx.fillRect(ox - obs.width!/2, oy - obs.height!/2, obs.width!, obs.height!);
          ctx.strokeRect(ox - obs.width!/2, oy - obs.height!/2, obs.width!, obs.height!);
        }
      });

      // Draw Trails
      trails.forEach(t => {
        const owner = balls.find(b => b.id === t.ownerId);
        if (!owner) return;
        const progress = 1 - (simTime - t.timestamp) / 3000;
        const radius = 8 + progress * 8;
        
        ctx.beginPath();
        ctx.arc(t.x, t.y, radius, 0, Math.PI * 2);
        const alpha = Math.floor(progress * 80).toString(16).padStart(2, '0');
        ctx.fillStyle = `${owner.color}${alpha}`;
        ctx.fill();
        
        // Ember detail
        if (progress > 0.5 && Math.random() > 0.8) {
          ctx.fillStyle = "#fff5";
          ctx.fillRect(t.x + (Math.random()-0.5)*10, t.y + (Math.random()-0.5)*10, 2, 2);
        }
      });

      // Draw Projectiles
      projectiles.forEach(p => {
        const angle = Math.atan2(p.vy, p.vx);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(angle);
        
        // Trail-like glow
        const grad = ctx.createLinearGradient(-15, 0, 5, 0);
        grad.addColorStop(0, "transparent");
        grad.addColorStop(0.5, "rgba(255, 255, 255, 0.4)");
        grad.addColorStop(1, "white");
        
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(5, 0);
        ctx.lineTo(-15, -p.radius);
        ctx.lineTo(-15, p.radius);
        ctx.closePath();
        ctx.fill();
        
        // Core
        ctx.fillStyle = "white";
        ctx.shadowBlur = 10;
        ctx.shadowColor = "white";
        ctx.beginPath(); ctx.arc(0, 0, p.radius, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });

      // Draw Poison Areas
      poisonAreas.forEach(p => {
        const owner = balls.find(b => b.id === p.ownerId);
        if (!owner) return;
        const progress = 1 - (simTime - p.startTime) / p.duration;
        const pulse = Math.sin(simTime / 150) * 0.15 + 0.85;
        const r = p.radius * pulse;

        // Main cloud
        const gradient = ctx.createRadialGradient(p.x, p.y, r * 0.1, p.x, p.y, r);
        const alpha = Math.floor(progress * 80).toString(16).padStart(2, '0');
        gradient.addColorStop(0, `#22c55e${alpha}`);
        gradient.addColorStop(0.5, `#16a34a${alpha}`);
        gradient.addColorStop(0.8, `#14532d${alpha}`);
        gradient.addColorStop(1, "transparent");
        
        ctx.fillStyle = gradient;
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
        
        // Bubbles/Particles
        for(let j=0; j<5; j++) {
          const bo = ((simTime / (1000 + j*100)) + j/5) % 1;
          const angle = (j * (Math.PI * 2 / 5)) + (simTime / 2000);
          const bx = p.x + Math.cos(angle) * p.radius * 0.6;
          const by = p.y + Math.sin(angle) * p.radius * 0.6 - (bo * 30);
          ctx.fillStyle = `#4ade80${Math.floor(progress * (1-bo) * 100).toString(16).padStart(2, '0')}`;
          ctx.beginPath(); ctx.arc(bx, by, 3 + bo*4, 0, Math.PI*2); ctx.fill();
        }
      });

      // Draw Visual Effects
      visualEffects.forEach(ve => {
        const progress = (simTime - ve.startTime) / ve.duration;
        const alpha = 1 - progress;

        ctx.save();
        if (ve.type === "repulse") {
          ctx.beginPath();
          ctx.arc(ve.x, ve.y, ve.radius! * progress, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.5})`;
          ctx.lineWidth = 4;
          ctx.stroke();
        } else if (ve.type === "teleport") {
          ctx.beginPath();
          ctx.moveTo(ve.x, ve.y);
          ctx.lineTo(ve.targetX!, ve.targetY!);
          ctx.strokeStyle = `${ve.color}${Math.floor(alpha * 255).toString(16).padStart(2, '0')}`;
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 5]);
          ctx.stroke();
          
          // Flash at end points
          ctx.fillStyle = ve.color!;
          ctx.globalAlpha = alpha;
          ctx.beginPath(); ctx.arc(ve.x, ve.y, 5, 0, Math.PI*2); ctx.fill();
          ctx.beginPath(); ctx.arc(ve.targetX!, ve.targetY!, 10 * progress, 0, Math.PI*2); ctx.fill();
        } else if (ve.type === "explosion") {
          const grad = ctx.createRadialGradient(ve.x, ve.y, 0, ve.x, ve.y, ve.radius! * (0.5 + progress * 0.5));
          grad.addColorStop(0, `${ve.color || "#ef4444"}${Math.floor(alpha * 255).toString(16).padStart(2, '0')}`);
          grad.addColorStop(0.5, `${ve.color || "#ef4444"}88`);
          grad.addColorStop(1, "transparent");
          ctx.fillStyle = grad;
          ctx.beginPath(); ctx.arc(ve.x, ve.y, ve.radius! * (0.5 + progress * 0.5), 0, Math.PI * 2); ctx.fill();
          
          ctx.strokeStyle = "white";
          ctx.globalAlpha = alpha * 0.5;
          ctx.stroke();
        }
        ctx.restore();
      });

      // Draw Mines
      mines.forEach(m => {
        const pulse = Math.sin(simTime / 200) * 0.2 + 1;
        ctx.fillStyle = m.color;
        ctx.shadowBlur = 10 * pulse;
        ctx.shadowColor = m.color;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = "white";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(m.x - m.radius, m.y); ctx.lineTo(m.x + m.radius, m.y);
        ctx.moveTo(m.x, m.y - m.radius); ctx.lineTo(m.x, m.y + m.radius);
        ctx.stroke();
        ctx.shadowBlur = 0;
      });

      // Draw Healing Items
      healingItems.forEach(h => {
        const pulse = Math.sin(simTime / 300) * 0.2 + 0.8;
        ctx.fillStyle = "#22c55e";
        ctx.shadowBlur = 15;
        ctx.shadowColor = "#22c55e";
        
        // Rotating Diamond
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.rotate(simTime / 1000);
        ctx.beginPath();
        ctx.moveTo(0, -h.radius * pulse);
        ctx.lineTo(h.radius * pulse, 0);
        ctx.lineTo(0, h.radius * pulse);
        ctx.lineTo(-h.radius * pulse, 0);
        ctx.closePath();
        ctx.fill();
        
        // Plus sign
        ctx.fillStyle = "white";
        ctx.fillRect(-2, -6, 4, 12);
        ctx.fillRect(-6, -2, 12, 4);
        
        ctx.restore();
        ctx.shadowBlur = 0;
      });

      // Draw Balls
      balls.forEach(b => {
        if (b.isDead) return;
        ctx.shadowBlur = b.isGhostPhasing ? 30 : 15;
        ctx.shadowColor = b.color;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fillStyle = b.isGhostPhasing ? `${b.color}88` : b.color;
        ctx.fill();
        ctx.shadowBlur = 0;

        // Skill: Gravity Field visual
        if (b.extraSkills.includes(SkillId.GRAVITY_FIELD)) {
          const pulse = Math.sin(simTime / 500) * 0.5 + 0.5;
          ctx.beginPath();
          ctx.arc(b.x, b.y, 100, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255, 255, 255, ${0.05 + pulse * 0.1})`;
          ctx.setLineDash([5, 5]);
          ctx.stroke();
          ctx.setLineDash([]);
          
          // Inner ring
          ctx.beginPath();
          ctx.arc(b.x, b.y, 100 * pulse, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255, 255, 255, 0.05)`;
          ctx.stroke();
        }

        // Skill: Slow Zone visual
        if (b.extraSkills.includes(SkillId.SLOW_ZONE)) {
          ctx.beginPath();
          ctx.arc(b.x, b.y, 100, 0, Math.PI * 2);
          const grad = ctx.createRadialGradient(b.x, b.y, b.radius, b.x, b.y, 100);
          grad.addColorStop(0, `${b.color}11`);
          grad.addColorStop(1, "transparent");
          ctx.fillStyle = grad;
          ctx.fill();
          
          ctx.strokeStyle = `${b.color}33`;
          ctx.lineWidth = 1;
          ctx.stroke();
          
          // Particles
          for(let k=0; k<3; k++) {
            const bo = (simTime / 2000 + k/3) % 1;
            const br = b.radius + bo * (100 - b.radius);
            const ba = (k * 2) + simTime / 1000;
            ctx.fillStyle = b.color;
            ctx.globalAlpha = 0.5 * (1 - bo);
            ctx.fillRect(b.x + Math.cos(ba) * br, b.y + Math.sin(ba) * br, 2, 2);
            ctx.globalAlpha = 1.0;
          }
        }

        // Skill: Kinetic Spikes visual
        if (b.extraSkills.includes(SkillId.KINETIC_SPIKES)) {
          const spikeCount = 8;
          const rotation = simTime / 1000;
          ctx.fillStyle = b.color;
          for(let k=0; k<spikeCount; k++) {
            const angle = rotation + (k / spikeCount) * Math.PI * 2;
            const x1 = b.x + Math.cos(angle) * (b.radius + 4);
            const y1 = b.y + Math.sin(angle) * (b.radius + 4);
            const x2 = b.x + Math.cos(angle - 0.2) * b.radius;
            const y2 = b.y + Math.sin(angle - 0.2) * b.radius;
            const x3 = b.x + Math.cos(angle + 0.2) * b.radius;
            const y3 = b.y + Math.sin(angle + 0.2) * b.radius;
            
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.lineTo(x3, y3);
            ctx.closePath();
            ctx.fill();
          }
        }

        // Skill: Protection Ring visual
        if (b.extraSkills.includes(SkillId.PROTECTION_RING) && simTime > b.ringCooldownUntil) {
          const angle = (simTime / 500) % (Math.PI * 2);
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.radius + 8, angle - Math.PI / 3, angle + Math.PI / 3);
          ctx.strokeStyle = "cyan";
          ctx.lineWidth = 4;
          ctx.lineCap = "round";
          ctx.stroke();
          
          // Glow
          ctx.shadowBlur = 10;
          ctx.shadowColor = "cyan";
          ctx.stroke();
          ctx.shadowBlur = 0;
        }

        // Skill: Hunter Mark visual
        if (simTime < b.markUntil) {
          const size = b.radius + 12;
          const rotation = simTime / 500;
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(rotation);
          
          ctx.strokeStyle = "#ef4444";
          ctx.lineWidth = 2;
          
          // Circle and crosshair
          ctx.beginPath();
          ctx.arc(0, 0, size, 0, Math.PI * 2);
          ctx.stroke();
          
          // Cross hair lines
          for (let k = 0; k < 4; k++) {
            ctx.rotate(Math.PI / 2);
            ctx.beginPath();
            ctx.moveTo(size - 5, 0);
            ctx.lineTo(size + 5, 0);
            ctx.stroke();
          }
          
          ctx.restore();
        }
        
        // HP
        const hpW = b.radius * 2;
        ctx.fillStyle = "#333"; ctx.fillRect(b.x - b.radius, b.y - b.radius - 12, hpW, 4);
        ctx.fillStyle = b.color; ctx.fillRect(b.x - b.radius, b.y - b.radius - 12, hpW * (b.hp / b.maxHp), 4);

        // Name
        ctx.fillStyle = "white";
        ctx.font = "bold 10px Inter";
        ctx.textAlign = "center";
        ctx.fillText(b.name, b.x, b.y - b.radius - 18);
      });

      // Death check
      balls.forEach(b => {
        if (!b.isDead && b.hp <= 0) {
          // Skill: Resurrection
          if (b.extraSkills.includes(SkillId.RESURRECTION) && !b.hasResurrected) {
             b.hasResurrected = true;
             b.hp = b.maxHp * 0.3;
             visualEffects.push({ x: b.x, y: b.y, type: "repulse", startTime: simTime, duration: 1000, radius: 40, color: "#fff" });
             return;
          }

          // Clone Management
          // If a clone dies, restore parent's capacity
          balls.forEach(other => {
            if (other.activeCloneId === b.id) {
              other.maxHp *= 2; // Restore capacity
              other.activeCloneId = null;
            }
          });

          // If the original dies, the clone becomes "original"
          if (b.activeCloneId) {
             const activeClone = balls.find(c => c.id === b.activeCloneId && !c.isDead);
             if (activeClone) {
                activeClone.isClone = false;
                activeClone.maxHp *= 2; // Restore its own capacity as it becomes original? 
                // Wait, if parent dies, clone takes over. 
                // Does it get parent's full HP? 
                // The user says "clone passa a ser o 'original' e pode originar outro clone e se curar de novo"
                activeClone.extraSkills = [...ballsRef.current.find(ob => ob.id === b.id)?.extraSkills || []];
             }
          }

          b.isDead = true;
          deathOrderRef.current.push({...b});

          // Skill: Assimilation
          if (b.lastAttackerId) {
             const killer = balls.find(k => k.id === b.lastAttackerId && !k.isDead);
             if (killer && killer.extraSkills.includes(SkillId.ASSIMILATION)) {
               const availableSkills = b.extraSkills.filter(s => !killer.extraSkills.includes(s));
               if (availableSkills.length > 0) {
                 const stolenSkills: SkillId[] = [];
                 const tempPool = [...availableSkills];
                 for (let k = 0; k < 3 && tempPool.length > 0; k++) {
                   const randIdx = Math.floor(Math.random() * tempPool.length);
                   stolenSkills.push(tempPool.splice(randIdx, 1)[0]);
                 }
                 killer.extraSkills = [...killer.extraSkills, ...stolenSkills];
                 visualEffects.push({ 
                   x: killer.x, 
                   y: killer.y, 
                   type: "teleport", 
                   targetX: b.x, 
                   targetY: b.y, 
                   startTime: simTime, 
                   duration: 800, 
                   color: killer.color 
                 });
               }
             }
          }
        }
      });

      const currentAlive = balls.filter(b => !b.isDead);
      const uniqueTeamsAlive = Array.from(new Set(currentAlive.map(b => b.teamId)));

      if (uniqueTeamsAlive.length <= 1 && !winner && balls.length > 0) {
        // Find the best representative if team/clones are left
        const finalWinnerCandidate = currentAlive.length > 0 
          ? currentAlive.sort((a, b) => b.hp - a.hp)[0] 
          : deathOrderRef.current[deathOrderRef.current.length - 1];
        
        if (finalWinnerCandidate) {
          setWinner(finalWinnerCandidate);
          
          const uniqueRankings: Ball[] = [];
          const addedTeams = new Set<string>();
          
          // Winner first
          uniqueRankings.push(finalWinnerCandidate);
          addedTeams.add(finalWinnerCandidate.teamId);
          
          // Then fill with deaths, keeping only latest death per team/entity
          const reversedDeaths = [...deathOrderRef.current].reverse();
          for (const deadBall of reversedDeaths) {
            if (uniqueRankings.length >= 3) break;
            if (!addedTeams.has(deadBall.teamId)) {
              uniqueRankings.push(deadBall);
              addedTeams.add(deadBall.teamId);
            }
          }
          setRankings(uniqueRankings);
        }
      }

      if (simTime - lastUiUpdate > 100) { setUiBalls([...balls]); lastUiUpdate = simTime; }
      animationFrameId = requestAnimationFrame(update);
    };

    animationFrameId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animationFrameId);
  }, [config.ballCount]); // Removed selectedBallId to prevent simulation reset on selection

  const [showScanner, setShowScanner] = useState(true);

  // Auto-hide scanner on small screens
  useEffect(() => {
    if (window.innerWidth < 1024) {
      setShowScanner(false);
    }
  }, []);

  const aliveList = useMemo(() => uiBalls.filter(b => !b.isDead).sort((a, b) => b.hp - a.hp), [uiBalls]);
  const selectedBall = useMemo(() => uiBalls.find(b => b.id === selectedBallId), [uiBalls, selectedBallId]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const getPointsSpent = (skills: SkillId[]) => {
    // We don't have access to the exact logic from BallManager here easily without duplication
    // But we can approximate or replicate: costs 1, 2, 3 per skill in category.
    // However, the requested display just asks for "total points spent".
    // Since skills were generated or custom set, I'll calculate it based on the rules.
    const categories: Record<string, number> = {};
    let total = 0;
    skills.forEach(sid => {
      const cat = EXTRA_SKILLS[sid].category;
      categories[cat] = (categories[cat] || 0) + 1;
      total += categories[cat];
    });
    return total;
  };

  return (
    <div className="flex h-full relative overflow-hidden bg-black flex-col lg:flex-row">
      {/* Simulation Area */}
      <div ref={containerRef} className="flex-1 relative cursor-crosshair border-x border-zinc-900 overflow-hidden" onClick={() => setSelectedBallId(null)}>
        <canvas ref={canvasRef} className="w-full h-full" onMouseDown={(e) => {
            const rect = canvasRef.current?.getBoundingClientRect();
            if (!rect) return;
            const hit = ballsRef.current.find(b => !b.isDead && Math.hypot(b.x - (e.clientX - rect.left), b.y - (e.clientY - rect.top)) < b.radius + 10);
            if (hit) { setSelectedBallId(hit.id); e.stopPropagation(); }
          }}
        />
        
        {/* Toggle Button for Scanner (Floating) */}
        {!showScanner && (
          <button 
            onClick={() => setShowScanner(true)}
            className="absolute top-24 right-0 z-40 p-4 pl-6 bg-zinc-900/90 border border-zinc-800 border-r-0 text-white rounded-l-2xl hover:bg-zinc-800 transition-all shadow-2xl group flex items-center gap-3 backdrop-blur-md"
            title="Abrir Scanner"
          >
            <div className="flex flex-col items-end">
               <span className="text-[8px] font-black uppercase tracking-widest text-zinc-500 group-hover:text-red-500 transition-colors">Tactical</span>
               <span className="text-[10px] font-bold uppercase tracking-tight">Scanner</span>
            </div>
            <div className="w-10 h-10 bg-red-600/10 rounded-xl flex items-center justify-center group-hover:bg-red-600/20 transition-all">
               <Activity className="w-5 h-5 text-red-500" />
            </div>
          </button>
        )}

        <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black to-transparent flex justify-between items-center z-20">
          <div className="flex items-center gap-6">
            <button onClick={onExit} className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-all"><X className="w-6 h-6" /></button>
            <div className="space-y-0.5">
               <h3 className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Pit Arena v2.0</h3>
               <div className="flex items-center gap-4">
                 <div className="flex items-center gap-2">
                   <div className="w-2 h-2 rounded-full bg-red-600 animate-pulse" />
                   <span className="font-black italic uppercase tracking-tighter text-xl">Simulação em Curso</span>
                 </div>
                 <div className="h-6 w-px bg-zinc-800" />
                 <div className="flex items-center gap-2 font-mono text-xl font-bold text-white">
                   <Activity className="w-4 h-4 text-zinc-500" />
                   {formatTime(gameTime)}
                 </div>
               </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
             <div className="flex items-center gap-3 bg-zinc-900/50 border border-zinc-800 px-4 py-2 rounded-xl backdrop-blur-md">
                <span className="text-[10px] font-black uppercase text-zinc-500 whitespace-nowrap">Velocidade</span>
                <input 
                  type="range" min="0.5" max="2" step="0.1" 
                  value={speedMultiplier} 
                  onChange={(e) => setSpeedMultiplier(parseFloat(e.target.value))}
                  className="w-24 accent-red-600 cursor-pointer"
                />
                <span className="text-xs font-mono font-bold w-12 text-center text-white">{speedMultiplier.toFixed(1)}x</span>
             </div>

             <div className="bg-zinc-900/80 border border-zinc-800 px-4 py-2 rounded-lg backdrop-blur-md">
                <p className="text-[10px] font-mono text-zinc-500 uppercase">Survivors</p>
                <p className="text-xl font-black text-red-500">{aliveList.length}</p>
             </div>
          </div>
        </div>
      </div>

      {/* Scanner Sidebar */}
      <AnimatePresence>
        {showScanner && (
          <motion.div 
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="fixed inset-0 lg:relative lg:inset-auto z-50 lg:z-0 w-full lg:w-80 bg-[#0d0e10] h-full flex flex-col border-l border-zinc-800"
          >
            <div className="p-6 border-b border-zinc-800 bg-black/40 text-sm font-black uppercase italic tracking-widest flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-red-500 animate-pulse" /> Scanner de Combate
                </div>
                <button 
                  onClick={() => setShowScanner(false)}
                  className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-500 hover:text-white transition-all border border-transparent hover:border-zinc-700"
                >
                  <X className="w-5 h-5" />
                </button>
            </div>
        <div className="flex-1 overflow-auto p-4 space-y-2">
           <AnimatePresence initial={false}>
             {aliveList.map((b) => (
               <motion.div key={b.id} layout initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, scale: 0.9 }} onClick={() => setSelectedBallId(b.id)}
                 className={`p-3 rounded-lg border cursor-pointer transition-all flex items-center gap-3 ${selectedBallId === b.id ? "bg-zinc-800 border-zinc-600" : "bg-black/40 border-zinc-900 hover:border-zinc-800"}`}
               >
                 <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: b.color }} />
                 <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-[10px] font-bold uppercase truncate">{b.name} | {b.ability}</span>
                      <span className="text-[10px] font-mono text-zinc-500">{Math.ceil(b.hp)} HP</span>
                    </div>
                    <div className="h-1 bg-zinc-900 rounded-full overflow-hidden">
                       <div className="h-full transition-all" style={{ width: `${(b.hp/b.maxHp)*100}%`, backgroundColor: b.color }} />
                    </div>
                 </div>
               </motion.div>
             ))}
           </AnimatePresence>
        </div>

        <AnimatePresence>
          {selectedBall && !selectedBall.isDead && (
            <motion.div initial={{ y: 100, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 100, opacity: 0 }} className="p-6 bg-zinc-900 border-t border-red-500/20 overflow-y-auto max-h-[60%]">
              <div className="flex items-center gap-4 mb-6">
                 <div className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-[0_0_20px_rgba(0,0,0,0.5)] border-2" style={{ backgroundColor: selectedBall.color, borderColor: `${selectedBall.color}55` }}>
                   <Shield className="text-white w-7 h-7" />
                 </div>
                 <div className="flex-1 min-w-0">
                   <h4 className="font-black uppercase italic text-xl leading-tight truncate">{selectedBall.name}</h4>
                   <div className="flex items-center gap-2">
                     <span className="text-[10px] font-mono text-zinc-500 uppercase">{selectedBall.ability}</span>
                     <span className="w-1 h-1 rounded-full bg-zinc-700" />
                     <span className="text-[10px] font-mono text-zinc-600">#{selectedBall.id.slice(0, 6)}</span>
                   </div>
                 </div>
              </div>

              <div className="space-y-6">
                 {/* Current Stats */}
                 <div className="grid grid-cols-2 gap-3 font-mono">
                    <div className="bg-black/40 p-3 rounded-xl border border-zinc-800 group hover:border-red-500/30 transition-colors">
                      <div className="text-[8px] font-black uppercase text-zinc-500 mb-1 flex justify-between items-center">
                        Integridade
                        <Heart className="w-2 h-2 text-red-500" />
                      </div>
                      <div className="flex items-baseline gap-1">
                        <span className="text-white font-black text-sm">{Math.ceil(selectedBall.hp)}</span>
                        <span className="text-zinc-600 text-[10px]">/ {Math.ceil(selectedBall.maxHp)}</span>
                      </div>
                      <div className="w-full h-1 bg-zinc-900 rounded-full mt-2 overflow-hidden">
                        <div className="h-full bg-red-500" style={{ width: `${(selectedBall.hp/selectedBall.maxHp)*100}%` }} />
                      </div>
                    </div>
                    <div className="bg-black/40 p-3 rounded-xl border border-zinc-800 group hover:border-yellow-500/30 transition-colors">
                      <div className="text-[8px] font-black uppercase text-zinc-500 mb-1 flex justify-between items-center">
                        Letalidade
                        <Zap className="w-2 h-2 text-yellow-500" />
                      </div>
                      <span className="text-white font-black text-sm">{Math.round(selectedBall.damageDealt)}</span>
                      <span className="text-zinc-600 text-[8px] block mt-1 uppercase italic tracking-tighter">Dano Total</span>
                    </div>
                    <div className="bg-black/40 p-3 rounded-xl border border-zinc-800 group hover:border-blue-500/30 transition-colors">
                      <div className="text-[8px] font-black uppercase text-zinc-500 mb-1">Impacto</div>
                      <span className="text-white font-black text-sm">{Math.round(selectedBall.damageReceived)}</span>
                      <span className="text-zinc-600 text-[8px] block mt-1 uppercase italic tracking-tighter">Recebido</span>
                    </div>
                    <div className="bg-black/40 p-3 rounded-xl border border-zinc-800 group hover:border-purple-500/30 transition-colors">
                      <div className="text-[8px] font-black uppercase text-zinc-500 mb-1">Crítico</div>
                      <span className="text-white font-black text-sm">{(selectedBall.critChance * 100).toFixed(0)}%</span>
                      <span className="text-zinc-600 text-[8px] block mt-1 uppercase italic tracking-tighter">Precisão</span>
                    </div>
                 </div>

                 {/* Skills Detailed */}
                 <div className="space-y-5">
                    {/* Initial Skills */}
                    <div className="space-y-3">
                        <p className="text-[10px] font-black uppercase text-zinc-600 tracking-widest flex items-center gap-2">
                            <Shield className="w-3 h-3" /> Configuração Inicial
                        </p>
                        <div className="space-y-2">
                           {selectedBall.extraSkills.filter(s => selectedBall.initialSkills.includes(s)).map(s => (
                             <SkillItem key={s} skillId={s} isInitial={true} showTechnical={true} />
                           ))}
                           {selectedBall.extraSkills.filter(s => selectedBall.initialSkills.includes(s)).length === 0 && (
                             <p className="text-[9px] text-zinc-700 italic px-2">Nenhuma habilidade pré-instalada</p>
                           )}
                        </div>
                    </div>

                    {/* Acquired Skills */}
                    <div className="space-y-3">
                       <p className="text-[10px] font-black uppercase text-red-500/70 tracking-widest flex items-center gap-2">
                         <Activity className="w-3 h-3" /> Módulos Adquiridos
                       </p>
                       <div className="space-y-2">
                          {selectedBall.extraSkills.filter(s => !selectedBall.initialSkills.includes(s)).map(s => (
                            <SkillItem key={s} skillId={s} isInitial={false} />
                          ))}
                          {selectedBall.extraSkills.filter(s => !selectedBall.initialSkills.includes(s)).length === 0 && (
                            <div className="py-4 text-center bg-black/10 rounded-xl border border-dashed border-zinc-800/50">
                              <p className="text-[9px] text-zinc-700 font-mono uppercase italic">Aguardando evolução...</p>
                            </div>
                          )}
                       </div>
                    </div>
                 </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    )}
  </AnimatePresence>

  <AnimatePresence>
        {winner && rankings.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4 overflow-y-auto">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="bg-[#0f1012] border border-zinc-800 p-8 md:p-12 rounded-[2rem] text-center max-w-4xl w-full relative">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2">
                 <div className="w-24 h-24 bg-zinc-900 border-4 border-yellow-500 rounded-full flex items-center justify-center shadow-[0_0_50px_rgba(234,179,8,0.3)]">
                    <Trophy className="w-12 h-12 text-yellow-500" />
                 </div>
              </div>

              <div className="mt-8 mb-12 space-y-2">
                <h2 className="text-sm font-black uppercase tracking-[0.3em] text-zinc-500">Simulação Finalizada</h2>
                <h3 className="text-5xl font-black uppercase italic tracking-tighter text-white">Domínio <span className="text-red-500">Total</span></h3>
                <p className="text-zinc-500 font-mono text-xs uppercase">Duração da Partida: {formatTime(gameTime)}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12 items-end">
                 {rankings.map((b, i) => {
                   const isWinner = i === 0;
                   const placeLabel = i === 0 ? "1º LUGAR" : i === 1 ? "2º LUGAR" : "3º LUGAR";
                   const podiumOrder = i === 0 ? "order-1 md:order-2 md:-translate-y-4" : i === 1 ? "order-2 md:order-1" : "order-3 md:order-3";

                   return (
                     <motion.div 
                       key={b.id}
                       initial={{ opacity: 0, y: 50 }}
                       animate={{ opacity: 1, y: 0 }}
                       transition={{ delay: i * 0.2 }}
                       className={`relative p-6 rounded-2xl border flex flex-col gap-4 ${podiumOrder} ${isWinner ? "bg-white text-black border-white ring-8 ring-white/10" : "bg-zinc-900/50 border-zinc-800 text-white"}`}
                     >
                       <div className={`absolute -top-4 -right-4 w-12 h-12 rounded-full border-2 flex items-center justify-center font-black italic text-xs ${isWinner ? "bg-yellow-500 border-white text-black" : "bg-zinc-800 border-zinc-700"}`}>
                          {i + 1}º
                       </div>

                       <div className="space-y-1 text-left">
                          <p className={`text-[10px] font-black uppercase tracking-widest ${isWinner ? "text-black/50" : "text-zinc-500"}`}>{placeLabel}</p>
                          <h4 className="text-xl font-black uppercase italic leading-none">{b.name}</h4>
                          <p className={`text-[9px] font-mono uppercase ${isWinner ? "text-black/40" : "text-zinc-600"}`}>{b.ability}</p>
                       </div>

                       <div className={`grid grid-cols-2 gap-2 text-[10px] font-mono uppercase text-left`}>
                          <div className={`p-2 rounded ${isWinner ? "bg-black/5" : "bg-black/40"}`}>
                             <div className="opacity-50 mb-1">Dano Dado</div>
                             <div className="font-bold">{Math.round(b.damageDealt)}</div>
                          </div>
                          <div className={`p-2 rounded ${isWinner ? "bg-black/5" : "bg-black/40"}`}>
                             <div className="opacity-50 mb-1">Dano Rec.</div>
                             <div className="font-bold">{Math.round(b.damageReceived)}</div>
                          </div>
                       </div>

                       <div className="space-y-2 text-left">
                          <div className="flex justify-between items-center">
                             <span className="text-[10px] font-bold uppercase">Habilidades ({b.extraSkills.length})</span>
                             <span className="text-[10px] font-mono font-bold opacity-60">{getPointsSpent(b.extraSkills)} PTS</span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                             {b.extraSkills.map(sid => (
                               <span key={sid} className={`px-1.5 py-0.5 rounded text-[8px] font-mono uppercase ${isWinner ? "bg-black/10 text-black border border-black/10" : "bg-zinc-800 text-zinc-400 border border-zinc-700"}`}>
                                  {EXTRA_SKILLS[sid].name}
                               </span>
                             ))}
                             {b.extraSkills.length === 0 && <span className="text-[8px] font-mono uppercase opacity-40 italic">Sem habilidades</span>}
                          </div>
                       </div>
                     </motion.div>
                   );
                 })}
              </div>

              <button 
                onClick={onExit}
                className="w-full max-w-md py-5 bg-red-600 hover:bg-red-500 text-white font-black uppercase italic rounded-2xl tracking-tighter text-xl transition-all shadow-xl hover:shadow-red-500/20"
              >
                Voltar ao Quartel
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
