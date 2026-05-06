<div align="center">
  <h1 align="center">PitBall</h1>
  <p align="center">
    <strong>An autonomous, physics-based combat arena simulation.</strong>
  </p>
</div>

## Overview

**PitBall** is a highly interactive, autonomous combat simulation engine built with **React**, **Vite**, **Tailwind CSS v4**, and **Framer Motion**. Watch as customizable entities ("Bolinhas") battle it out in a closed arena governed by realistic physics, unique abilities, and strategic skills. 

Configure your combatants, tweak the simulation rules, and let the physics engine take over. The last ball rolling wins!

## Features

- **Advanced Physics Simulation:** Real-time physics engine handling collisions, mass, speed, and momentum.
- **Classes & Abilities:** Choose from 6 base classes (Striker, Tank, Speedster, Vampire, Bomber, Ghost), each with unique attributes (Base Damage, HP, Speed) and passive behaviors.
- **Rich Skill System:** Equip your combatants with over 20 unique extra skills across multiple categories (Offensive, Defensive, Utility, and Special).
  - *Examples:* Gravity Field, Ricochet Projectiles, Mine Traps, Cellular Multiplication, and more.
- **Arena Customization:** Play in different arena types (Empty, Pillars, Central Core, X Barrier), tweak obstacle density, enable healing items, or even activate an ever-shrinking "Battle Royale" zone.
- **Team Matches:** Group combatants into teams and watch them collaborate for victory.
- **Ball Manager:** A comprehensive interface to customize each combatant's attributes, abilities, and skills before the match starts.
- **High-Performance UI:** Sleek, dark-themed user interface with smooth transitions powered by Framer Motion.

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- npm (or yarn/pnpm)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/pitball.git
   cd pitball
   ```

2. Install the dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open your browser and navigate to `http://localhost:3000` (or the URL provided in your terminal).

## How to Play

1. **Configure:** Head to the **Bolinhas (Ball Manager)** menu from the home screen to create and customize your combatants. Allocate points to HP, Damage, Speed, and Critical Chance, and equip them with special skills.
2. **Setup Arena:** Go to **Configurações (Settings)** or use the pre-simulation options to tweak the environment (obstacles, healing items, arena shrink).
3. **Simulate:** Click **Iniciar (Start)** to watch the combatants fight automatically.
4. **Survive:** The combat is fully autonomous. The simulation ends when only one ball (or team) remains standing.

## Tech Stack

- **Core:** [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- **Build Tool:** [Vite](https://vitejs.dev/)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
- **Animations:** [Framer Motion](https://motion.dev/)
- **Icons:** [Lucide React](https://lucide.dev/)

## License

This project is licensed under the MIT License.
