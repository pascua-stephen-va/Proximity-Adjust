import React, { useState } from 'react';
import { Lock, Eye, EyeOff, ShieldCheck, ArrowRight, AlertCircle, FileText, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ProximityLogoIcon, ProximityFullLogo } from './ProximityLogo';
import { ThemeSwitcher } from './ThemeSwitcher';
import { ThemeMode } from '../hooks/useTheme';

interface LoginPageProps {
  onLoginSuccess: () => void;
  timedOut?: boolean;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  resolvedTheme: 'light' | 'dark';
}

const REQUIRED_PASSWORD = '1nt3rn@l0p3r@t10n$';

export function LoginPage({
  onLoginSuccess,
  timedOut = false,
  theme,
  setTheme,
  resolvedTheme
}: LoginPageProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!password) {
      setError('Please enter the internal access password.');
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      if (password === REQUIRED_PASSWORD) {
        onLoginSuccess();
      } else {
        setError('Invalid authorization key. Please check the internal password and try again.');
        setIsLoading(false);
      }
    }, 300);
  };

  return (
    <div className="min-h-screen w-full flex flex-col justify-between bg-[#001B3A] dark:bg-[#040D1E] text-white px-4 sm:px-6 py-6 sm:py-8 relative overflow-hidden select-none">
      {/* Top Header Bar */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.2, 0, 0, 1] }}
        className="w-full max-w-7xl mx-auto flex items-center justify-between gap-3"
      >
        {/* Top Left Proximity Outsourcing Logo */}
        <div className="flex items-center gap-2.5 shrink-0">
          <ProximityLogoIcon className="w-10 h-6.5" />
          <div className="flex flex-col">
            <span className="text-xs font-black tracking-widest text-white leading-none">PROXIMITY</span>
            <span className="text-[8px] font-bold tracking-widest text-sky-200/80 leading-none mt-0.5">OUTSOURCING</span>
          </div>
        </div>

        {/* Top Right Controls: Theme Switcher + Gateway Label */}
        <div className="flex items-center gap-2.5">
          <ThemeSwitcher theme={theme} setTheme={setTheme} layoutIdPrefix="loginThemePill" />
          <div className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white/5 border border-white/15 text-sky-200 text-xs font-semibold">
            <ShieldCheck size={14} className="text-[#00B2FF] shrink-0" />
            <span className="whitespace-nowrap">Internal Operations Gateway</span>
          </div>
        </div>
      </motion.div>

      {/* Main Centered Login Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        className="max-w-[440px] mx-auto w-full my-auto py-4"
      >
        <div className="bg-white dark:bg-[#0B1B36] border border-transparent dark:border-[#1B335C] rounded-3xl p-8 sm:p-10 shadow-2xl shadow-black/40 text-slate-900 dark:text-slate-100 relative">
          {/* Centered Logo in Card */}
          <div className="flex flex-col items-center text-center">
            <ProximityFullLogo
              variant={resolvedTheme === 'dark' ? 'light' : 'dark'}
              className="mb-4"
            />

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#EBF5FF] dark:bg-[#0F2A4F] border border-[#D0E7FF] dark:border-[#1E4478] text-[#0066CC] dark:text-[#38B6FF] text-xs font-semibold mb-4">
              <FileText size={13} className="shrink-0" />
              <span>Internal tool of Proximity Outsourcing</span>
            </div>

            <h2 className="text-2xl sm:text-[26px] font-black text-[#0A2540] dark:text-white tracking-tight font-display">
              Proximity Adjust
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-semibold mt-1">
              Interactive Settlement, Refund &amp; Overtime Engine
            </p>

            {/* Session Timeout Reassurance Banner */}
            <AnimatePresence>
              {timedOut && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.98 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                  className="mt-4 w-full flex items-start gap-2.5 text-xs font-semibold text-amber-900 dark:text-amber-200 bg-amber-50/90 dark:bg-amber-950/50 border border-amber-200/90 dark:border-amber-500/30 p-3 rounded-2xl text-left"
                >
                  <Clock size={16} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block text-amber-950 dark:text-amber-100 mb-0.5">
                      Session Timed Out (5m Inactivity)
                    </span>
                    <span className="text-amber-800 dark:text-amber-200/90 leading-relaxed block">
                      Your computation inputs have been preserved. Re-enter the operations password to continue directly where you left off.
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label className="block text-xs font-extrabold text-[#0A2540] dark:text-slate-200 mb-2">
                Internal Operations Password
              </label>

              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
                  <Lock size={16} />
                </div>

                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Enter internal operations password..."
                  autoFocus
                  className="w-full pl-10 pr-11 py-3 bg-white dark:bg-[#08152B] border-2 border-[#38B6FF] dark:border-[#1E4F8A] focus:border-[#0094FF] dark:focus:border-[#38B6FF] focus:ring-4 focus:ring-[#38B6FF]/20 rounded-2xl text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none transition-colors"
                />

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.92 }}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
                  tabIndex={-1}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </motion.button>
              </div>

              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -4, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.98 }}
                    transition={{ type: 'spring', stiffness: 450, damping: 28 }}
                    className="mt-2.5 flex items-start gap-2 text-xs font-bold text-rose-600 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200/70 dark:border-rose-500/30 p-3 rounded-2xl"
                  >
                    <AlertCircle size={15} className="shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <p className="text-center text-xs font-medium text-slate-400 dark:text-slate-500 pt-1">
              Proximity Staff Only
            </p>

            {/* Login Button */}
            <motion.button
              type="submit"
              disabled={isLoading}
              whileHover={{ scale: password ? 1.02 : 1 }}
              whileTap={{ scale: password ? 0.97 : 1 }}
              transition={{ type: 'spring', stiffness: 450, damping: 25 }}
              className={`w-full py-3.5 px-5 rounded-2xl text-xs sm:text-sm font-black tracking-widest uppercase transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md ${
                password
                  ? 'bg-[#006AC1] hover:bg-[#0057A3] text-white shadow-[#006AC1]/30'
                  : 'bg-[#D2DFEE] dark:bg-[#193056] text-white/90 dark:text-slate-400'
              } disabled:opacity-75`}
            >
              {isLoading ? (
                <span>Authenticating...</span>
              ) : (
                <>
                  <span>Login</span>
                  <ArrowRight size={15} className="stroke-[2.5]" />
                </>
              )}
            </motion.button>
          </form>

          {/* Card Footer: NDA Protected */}
          <div className="mt-7 pt-5 border-t border-slate-100 dark:border-[#1B335C] flex items-center justify-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold">
              <ShieldCheck size={15} className="text-emerald-500 dark:text-emerald-400" />
              NDA Protected
            </span>
            <span className="text-slate-300 dark:text-slate-600">&bull;</span>
            <span className="text-slate-400 dark:text-slate-500">Proximity Outsourcing &copy; 2026</span>
          </div>
        </div>
      </motion.div>

      {/* Bottom Page Footer */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.15, duration: 0.3 }}
        className="w-full text-center space-y-1 py-2 text-xs text-sky-200/80 font-medium"
      >
        <p>&copy; 2026 Proximity Outsourcing LLC. All Rights Reserved.</p>
        <p className="text-sky-300/60 text-[11px]">Secure internal dashboard for Client Success &amp; Operations Management.</p>
      </motion.div>
    </div>
  );
}
