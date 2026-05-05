/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum AbilityType {
  STRIKER = "Striker",
  TANK = "Tank",
  SPEEDSTER = "Speedster",
  VAMPIRE = "Vampire",
  BOMBER = "Bomber",
  GHOST = "Ghost",
}

export enum SkillCategory {
  UTILITY = "Utilidade",
  DEFENSIVE = "Defesa",
  OFFENSIVE = "Ataque",
  SPECIAL = "Especial",
}

export enum SkillId {
  GRAVITY_FIELD = "gravity_field",
  REPULSOR = "repulsor",
  MASS_SWAP = "mass_swap",
  SLOW_ZONE = "slow_zone",
  CHAOTIC_TELEPORT = "teleport",
  ADAPTIVE_SHELL = "shell",
  INERTIAL_REGEN = "regen",
  GHOST_PHASE = "ghost_phase",
  SPEED_ARMOR = "speed_armor",
  IMPACT_ABSORPTION = "absorption",
  GROWING_IMPACT = "impact",
  KINETIC_SPIKES = "spikes",
  RICOCHET_PROJ = "projectile",
  EXPLOSIVE_CHARGE = "explosion",
  HUNTER_MARK = "mark",
  FLAMING_TRAIL = "trail",
  PROTECTION_RING = "protection_ring",
  POISON_EXPLOSION = "poison_explosion",
  MINE_TRAP = "mine_trap",
  CELLULAR_MULTIPLICATION = "clone",
  ASSIMILATION = "assimilation",
  CRITICAL_DIVISION = "division",
  EVOLUTION = "evolution",
  RESURRECTION = "resurrection",
}

export interface ExtraSkill {
  id: SkillId;
  name: string;
  category: SkillCategory;
  description: string;
  details?: string;
}

export interface Ability {
  type: AbilityType;
  description: string;
  color: string;
  baseDamage: number;
  baseHp: number;
  baseSpeed: number;
}

export const EXTRA_SKILLS: Record<SkillId, ExtraSkill> = {
  [SkillId.GRAVITY_FIELD]: { 
    id: SkillId.GRAVITY_FIELD, 
    category: SkillCategory.UTILITY, 
    name: "Campo Gravitacional", 
    description: "Atrai bolinhas inimigas em raio curto.",
    details: "Cria um campo de força gravitacional constante que atrai todas as bolinhas inimigas em um raio curto, facilitando colisões e combos."
  },
  [SkillId.REPULSOR]: { 
    id: SkillId.REPULSOR, 
    category: SkillCategory.UTILITY, 
    name: "Repulsor", 
    description: "Repele inimigos após colisão forte.",
    details: "Emite uma onda de choque expansiva após colisões de alta velocidade, repelindo agressores e impedindo aproximações imediatas."
  },
  [SkillId.MASS_SWAP]: { 
    id: SkillId.MASS_SWAP, 
    category: SkillCategory.UTILITY, 
    name: "Troca de Massa", 
    description: "Rouba velocidade do inimigo ao colidir.",
    details: "Sifão cinético: ao colidir, absorve 15% da velocidade atual do inimigo, convertendo momentum alheio em aceleração própria."
  },
  [SkillId.SLOW_ZONE]: { 
    id: SkillId.SLOW_ZONE, 
    category: SkillCategory.UTILITY, 
    name: "Zona de Lentidão", 
    description: "Cria área que reduz velocidade inimiga.",
    details: "Gera uma distorção temporal estacionária ao redor da bolinha que reduz em 40% a velocidade de qualquer oponente que entre na área."
  },
  [SkillId.CHAOTIC_TELEPORT]: { 
    id: SkillId.CHAOTIC_TELEPORT, 
    category: SkillCategory.UTILITY, 
    name: "Teleporte Caótico", 
    description: "Chance de teleporte ao sofrer impacto crítico.",
    details: "Mecanismo de fuga quântica: 15% de chance de se teleportar para uma posição aleatória segura ao receber um impacto crítico."
  },
  
  [SkillId.ADAPTIVE_SHELL]: { 
    id: SkillId.ADAPTIVE_SHELL, 
    category: SkillCategory.DEFENSIVE, 
    name: "Carapaça Adaptativa", 
    description: "Reduz dano repetido do mesmo atacante.",
    details: "Sistemas de defesa adaptativos: reduz em 10% o dano recebido de cada golpe subsequente do mesmo atacante (acumula até 50%)."
  },
  [SkillId.INERTIAL_REGEN]: { 
    id: SkillId.INERTIAL_REGEN, 
    category: SkillCategory.DEFENSIVE, 
    name: "Regeneração Inercial", 
    description: "Cura HP após tempo sem sofrer dano.",
    details: "Nanomáquinas reparadoras que se ativam após 5 segundos sem sofrer dano, restaurando 2% do HP máximo a cada segundo."
  },
  [SkillId.GHOST_PHASE]: { 
    id: SkillId.GHOST_PHASE, 
    category: SkillCategory.DEFENSIVE, 
    name: "Fase Fantasma", 
    description: "Torna-se intangível temporariamente após dash.",
    details: "Deslocamento dimensional: torna-se intangível e imune a todo dano por 1.5s após realizar um dash ou colisão violenta (Cooldown: 10s)."
  },
  [SkillId.SPEED_ARMOR]: { 
    id: SkillId.SPEED_ARMOR, 
    category: SkillCategory.DEFENSIVE, 
    name: "Blindagem por Velocidade", 
    description: "Converte velocidade em redução de dano.",
    details: "Conversor de energia cinética: transforma a velocidade de movimento em blindagem, reduzindo o dano recebido proporcionalmente à rapidez."
  },
  [SkillId.IMPACT_ABSORPTION]: { 
    id: SkillId.IMPACT_ABSORPTION, 
    category: SkillCategory.DEFENSIVE, 
    name: "Absorção de Impacto", 
    description: "Converte impacto em aumento de tamanho.",
    details: "Massa reativa: converte o impacto recebido em aumento temporário de tamanho e inércia por 3s, dificultando ser empurrado."
  },

  [SkillId.GROWING_IMPACT]: { 
    id: SkillId.GROWING_IMPACT, 
    category: SkillCategory.OFFENSIVE, 
    name: "Impacto Crescente", 
    description: "Aumenta dano permanentemente a cada colisão.",
    details: "Acumulador de tensão: cada colisão bem-sucedida aumenta permanentemente o dano de impacto em 5% durante toda a simulação."
  },
  [SkillId.KINETIC_SPIKES]: { 
    id: SkillId.KINETIC_SPIKES, 
    category: SkillCategory.OFFENSIVE, 
    name: "Espinhos Cinéticos", 
    description: "Devolve parte do dano recebido ao atacante.",
    details: "Reflexo espinhoso: devolve automaticamente 25% do dano de colisão recebido diretamente para o atacante como dano real."
  },
  [SkillId.RICOCHET_PROJ]: { 
    id: SkillId.RICOCHET_PROJ, 
    category: SkillCategory.OFFENSIVE, 
    name: "Projétil Ricochete", 
    description: "Dispara projéteis que rebatem nas paredes.",
    details: "Lançador automático: a cada 8 segundos, dispara um pequeno projétil que rebate nas paredes e causa dano de choque aos inimigos."
  },
  [SkillId.EXPLOSIVE_CHARGE]: { 
    id: SkillId.EXPLOSIVE_CHARGE, 
    category: SkillCategory.OFFENSIVE, 
    name: "Carga Explosiva", 
    description: "Gera explosão em área após 5 colisões.",
    details: "Acúmulo térmico: após 5 colisões consecutivas, a próxima gera uma explosão de fogo em área causando 300% do dano base."
  },
  [SkillId.HUNTER_MARK]: { 
    id: SkillId.HUNTER_MARK, 
    category: SkillCategory.OFFENSIVE, 
    name: "Marca da Caçada", 
    description: "Marca alvos para aumentar dano recebido.",
    details: "Telêmetro laser: marca o último inimigo atingido por 5 segundos, aumentando em 30% todo o dano que ele receber de qualquer fonte."
  },
  [SkillId.FLAMING_TRAIL]: { 
    id: SkillId.FLAMING_TRAIL, 
    category: SkillCategory.OFFENSIVE, 
    name: "Rastro Flamejante", 
    description: "Deixa rastro de fogo que causa dano.",
    details: "Ignitor de rastro: deixa uma trilha de chamas persistentes que causa pequenos danos contínuos por segundo a quem a atravessar."
  },
  [SkillId.PROTECTION_RING]: { 
    id: SkillId.PROTECTION_RING, 
    category: SkillCategory.DEFENSIVE, 
    name: "Anel de Proteção", 
    description: "Anel rotativo que bloqueia dano frontal.",
    details: "Drones orbitais: ativa um anel rotativo de defesa que bloqueia projéteis e reduz em 60% o dano de colisões frontais."
  },
  [SkillId.POISON_EXPLOSION]: { 
    id: SkillId.POISON_EXPLOSION, 
    category: SkillCategory.OFFENSIVE, 
    name: "Explosão de Veneno", 
    description: "Libera nuvem tóxica ao ser atingido.",
    details: "Estoque viral: ao ser atingido, libera uma nuvem tóxica que aplica 'Veneno' (3% HP/s por 5s) em todos os oponentes ao redor."
  },
  [SkillId.MINE_TRAP]: { 
    id: SkillId.MINE_TRAP, 
    category: SkillCategory.OFFENSIVE, 
    name: "Mina Terrestre", 
    description: "Planta minas explosivas no campo.",
    details: "Engenharia de emboscada: planta minas camufladas a cada 15s. Inimigos que tocarem na mina recebem dano massivo e lentidão."
  },
  [SkillId.CELLULAR_MULTIPLICATION]: { 
    id: SkillId.CELLULAR_MULTIPLICATION, 
    category: SkillCategory.UTILITY, 
    name: "Multiplicação Celular", 
    description: "Gera um clone com metade do HP atual.",
    details: "Protocolo de mitose: gera uma duplicata exata com 50% de HP. Enquanto o clone estiver ativo, as funções de auto-reparo são desativadas."
  },
  
  [SkillId.ASSIMILATION]: { 
    id: SkillId.ASSIMILATION, 
    category: SkillCategory.SPECIAL, 
    name: "Assimilação", 
    description: "Rouba até 3 módulos do alvo eliminado.",
    details: "Predador lógico: ao eliminar um oponente, analisa e integra permanentemente até 3 módulos aleatórios que o alvo possuía, priorizando os que você ainda não tem."
  },
  [SkillId.CRITICAL_DIVISION]: { 
    id: SkillId.CRITICAL_DIVISION, 
    category: SkillCategory.SPECIAL, 
    name: "Divisão Crítica", 
    description: "Fracitona-se em mini-unidades com HP baixo.",
    details: "Divisão de emergência: ao atingir 25% de vida, se fragmenta em 4 mini-unidades autônomas que atacam alvos diferentes simultaneamente."
  },
  [SkillId.EVOLUTION]: { 
    id: SkillId.EVOLUTION, 
    category: SkillCategory.SPECIAL, 
    name: "Evolução", 
    description: "Ganha novos módulos ao longo do tempo.",
    details: "Otimização heurística: ganha aleatoriamente um novo módulo tático a cada 30 segundos de sobrevivência ou após 10 colisões bem-sucedidas."
  },
  [SkillId.RESURRECTION]: { 
    id: SkillId.RESURRECTION, 
    category: SkillCategory.SPECIAL, 
    name: "Ressurreição", 
    description: "Revive uma vez com integridade parcial.",
    details: "Protocolo Phoenix: no momento da destruição, ativa um núcleo reserva para reviver com 35% de integridade e escudo temporário."
  },
};

export const ABILITIES: Record<AbilityType, Ability> = {
  [AbilityType.STRIKER]: { type: AbilityType.STRIKER, description: "Alto dano por colisão.", color: "#ef4444", baseDamage: 20, baseHp: 100, baseSpeed: 1.2 },
  [AbilityType.TANK]: { type: AbilityType.TANK, description: "Muita vida, pouco dano.", color: "#3b82f6", baseDamage: 5, baseHp: 250, baseSpeed: 0.8 },
  [AbilityType.SPEEDSTER]: { type: AbilityType.SPEEDSTER, description: "Rápida e empurra inimigos.", color: "#eab308", baseDamage: 10, baseHp: 80, baseSpeed: 1.8 },
  [AbilityType.VAMPIRE]: { type: AbilityType.VAMPIRE, description: "Cura 50% do dano causado.", color: "#a855f7", baseDamage: 12, baseHp: 120, baseSpeed: 1.1 },
  [AbilityType.BOMBER]: { type: AbilityType.BOMBER, description: "Causa dano fixo alto ao atingir.", color: "#f97316", baseDamage: 35, baseHp: 60, baseSpeed: 1.3 },
  [AbilityType.GHOST]: { type: AbilityType.GHOST, description: "Recebe 50% menos dano.", color: "#10b981", baseDamage: 8, baseHp: 100, baseSpeed: 1.0 },
};

export interface BallState {
  id: string;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  ability: AbilityType;
  initialSkills: SkillId[];
  extraSkills: SkillId[];
  color: string;
  isDead: boolean;
  damageModifier: number;
  
  // State for skills
  lastCollisionTime: number;
  collisionStreak: number;
  hitCount: number;
  lastAttackerId: string | null;
  repeatedHitCount: number;
  isGhostPhasing: boolean;
  lastGhostPhase: number;
  sizeModifier: number;
  damageDealt: number;
  damageReceived: number;
  critChance: number;
  ringCooldownUntil: number;
  markedBy: string | null;
  markUntil: number;
  lastMinePlant: number;
  lastCloneTime: number;
  hasResurrected: boolean;
  evolutionHits: number;
  lastEvolutionTime: number;
  hasDivided: boolean;
  teamId: string;
  activeCloneId: string | null;
  isClone: boolean;
}

export interface BallCustomization {
  name: string;
  ability?: AbilityType;
  color?: string;
  teamId?: string;
  extraSkills: SkillId[];
  attrLevels: {
    hp: number;
    damage: number;
    speed: number;
    crit: number;
  };
}

export enum ArenaType {
  EMPTY = "Vazia",
  PILLARS = "Pilares",
  CENTRAL_CORE = "Núcleo Central",
  X_BARRIER = "Barreira em X",
}

export interface SimulationConfig {
  ballCount: number;
  pointsPerBall: number;
  uniformPoints: boolean;
  allowedAbilities: AbilityType[];
  initialArenaSize: number; // 0.5 to 1.0 (multiplier of container)
  enableShrink: boolean;
  shrinkDelay: number;    // seconds
  arenaType: ArenaType;
  obstacleCount: number;
  obstacleDensity: number; // 0 to 1
  obstacleSize: number;    // 0.5 to 2.0 multiplier
  spawnHealingItems: boolean;
  healingPotency: number; // 0.1 to 1.0 (percent of max hp)
  teams: { id: string; name: string; color: string }[];
}
