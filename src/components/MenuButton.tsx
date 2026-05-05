/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ReactNode } from "react";
import { motion } from "motion/react";

interface MenuButtonProps {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  primary?: boolean;
}

export default function MenuButton({ icon, label, onClick, primary = false }: MenuButtonProps) {
  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`
        flex items-center gap-4 p-5 rounded-xl border transition-all duration-300 group
        ${primary 
          ? "bg-red-500 border-red-400 text-white shadow-[0_0_20px_rgba(239,68,68,0.3)] hover:shadow-[0_0_30px_rgba(239,68,68,0.5)]" 
          : "bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600 hover:text-white"
        }
      `}
    >
      <div className={`p-2 rounded-lg ${primary ? "bg-white/10" : "bg-zinc-800"}`}>
        {icon}
      </div>
      <span className="font-bold tracking-tight uppercase italic">{label}</span>
      <div className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity">
        <div className={`w-1.5 h-1.5 rounded-full ${primary ? "bg-white" : "bg-red-500"}`} />
      </div>
    </motion.button>
  );
}
