import React from 'react';
import { Monitor, Sun, Moon } from 'lucide-react';
import { motion } from 'motion/react';
import { ThemeMode } from '../hooks/useTheme';

interface ThemeSwitcherProps {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  layoutIdPrefix?: string;
}

const OPTIONS: Array<{
  id: ThemeMode;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}> = [
  { id: 'auto', label: 'Auto', icon: Monitor },
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon }
];

export function ThemeSwitcher({
  theme,
  setTheme,
  layoutIdPrefix = 'headerThemePill'
}: ThemeSwitcherProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Theme mode"
      className="inline-flex items-center bg-[#061D3D] p-1 rounded-xl border border-[#183B6D] relative gap-0.5 shrink-0"
    >
      {OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const isActive = theme === opt.id;
        return (
          <motion.button
            key={opt.id}
            type="button"
            role="radio"
            aria-checked={isActive}
            aria-label={`${opt.label} theme`}
            title={`${opt.label} theme`}
            onClick={() => setTheme(opt.id)}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 460, damping: 28 }}
            className={`relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer z-10 select-none whitespace-nowrap shrink-0 transition-colors ${
              isActive ? 'text-white' : 'text-sky-200/75 hover:text-white'
            }`}
          >
            {isActive && (
              <motion.div
                layoutId={layoutIdPrefix}
                className="absolute inset-0 bg-[#0B2A58] border border-white/25 rounded-lg"
                style={{ zIndex: -1 }}
                transition={{ type: 'spring', stiffness: 460, damping: 32 }}
              />
            )}
            <Icon
              size={13}
              className={isActive ? 'text-[#00B2FF] shrink-0' : 'shrink-0'}
            />
            <span className="hidden xl:inline">{opt.label}</span>
          </motion.button>
        );
      })}
    </div>
  );
}
