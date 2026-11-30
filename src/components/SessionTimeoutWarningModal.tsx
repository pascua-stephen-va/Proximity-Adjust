import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Clock, ShieldAlert, LogOut, RefreshCw } from 'lucide-react';
import { ProximityLogoIcon } from './ProximityLogo';

interface SessionTimeoutWarningModalProps {
  isOpen: boolean;
  secondsRemaining: number;
  onExtend: () => void;
  onSignOut: () => void;
}

export function SessionTimeoutWarningModal({
  isOpen,
  secondsRemaining,
  onExtend,
  onSignOut
}: SessionTimeoutWarningModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onExtend();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onExtend]);

  const progressPercent = Math.max(0, Math.min(100, (secondsRemaining / 30) * 100));
  const isUrgent = secondsRemaining <= 10;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md select-none"
          role="dialog"
          aria-modal="true"
          aria-labelledby="timeout-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: 'spring', damping: 26, stiffness: 360 }}
            className="bg-white dark:bg-[#0B1B36] rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 dark:border-[#1B335C] overflow-hidden relative text-slate-900 dark:text-slate-100"
          >
            {/* Top Header Bar */}
            <div className="bg-[#001736] dark:bg-[#040D1E] px-6 py-4 flex items-center justify-between text-white border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <ProximityLogoIcon className="w-8 h-5 shrink-0" />
                <div className="flex flex-col">
                  <span className="text-xs font-black tracking-wider text-white">PROXIMITY ADJUST</span>
                  <span className="text-[9px] font-bold text-sky-300 tracking-widest uppercase">Internal Security</span>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-sky-200">
                <Clock size={12} className="text-[#00B2FF]" />
                <span>5-Min Limit</span>
              </span>
            </div>

            <div className="p-6 sm:p-7">
              {/* Visual Icon with Framer Motion pulse on urgent */}
              <div className="flex items-center justify-center mb-5">
                <motion.div
                  animate={isUrgent ? { scale: [1, 1.06, 1] } : { scale: 1 }}
                  transition={isUrgent ? { repeat: Infinity, duration: 1, ease: 'easeInOut' } : { duration: 0.2 }}
                  className={`w-16 h-16 rounded-2xl flex items-center justify-center border ${
                    isUrgent
                      ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/30'
                      : 'bg-sky-50 dark:bg-[#0F2A4F] text-[#006AC1] dark:text-[#38B6FF] border-sky-200 dark:border-[#1E4478]'
                  }`}
                >
                  <Clock size={30} />
                </motion.div>
              </div>

              {/* Header Text */}
              <div className="text-center">
                <h2 id="timeout-title" className="text-xl sm:text-2xl font-black text-[#0A2540] dark:text-white tracking-tight font-display">
                  Inactivity Warning
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium mt-1.5 leading-relaxed">
                  You have been inactive for <strong className="text-slate-800 dark:text-slate-200">4 minutes and 30 seconds</strong>. Extend your session to continue working.
                </p>
              </div>

              {/* Countdown Timer Card */}
              <div className="mt-5 bg-slate-50 dark:bg-[#08152B] border border-slate-200/80 dark:border-[#1B335C] rounded-2xl p-4 text-center">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
                  Auto-redirect in
                </span>
                <div
                  className={`text-4xl font-black font-mono tracking-tight tabular-nums ${
                    isUrgent ? 'text-rose-600 dark:text-rose-400' : 'text-[#0A2540] dark:text-white'
                  }`}
                >
                  00:{secondsRemaining.toString().padStart(2, '0')}
                </div>
                <p className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 mt-1 tabular-nums">
                  {secondsRemaining} {secondsRemaining === 1 ? 'second' : 'seconds'} remaining before redirect
                </p>

                {/* Framer Motion Progress Bar */}
                <div className="w-full bg-slate-200 dark:bg-[#14294A] rounded-full h-2 mt-3 overflow-hidden">
                  <motion.div
                    className={`h-full rounded-full ${
                      isUrgent ? 'bg-rose-500' : 'bg-[#00B2FF]'
                    }`}
                    initial={false}
                    animate={{ width: `${progressPercent}%` }}
                    transition={{ duration: 0.3, ease: 'linear' }}
                  />
                </div>
              </div>

              {/* Inactivity Note */}
              <div className="mt-3.5 flex items-center justify-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 text-center font-medium">
                <ShieldAlert size={13} className="text-slate-400 shrink-0" />
                <span>Your current calculations will be preserved if redirect occurs.</span>
              </div>

              {/* Actions */}
              <div className="mt-6 flex flex-col gap-2.5">
                <motion.button
                  type="button"
                  onClick={onExtend}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ type: 'spring', stiffness: 450, damping: 25 }}
                  autoFocus
                  className="w-full py-3.5 px-5 rounded-2xl font-bold text-sm text-white bg-[#006AC1] hover:bg-[#0057A3] shadow-lg shadow-[#006AC1]/25 flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <RefreshCw size={16} />
                  <span>Extend Computation Session</span>
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={onSignOut}
                  className="w-full py-2.5 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors flex items-center justify-center gap-1.5 cursor-pointer rounded-xl hover:bg-slate-100 dark:hover:bg-white/5"
                >
                  <LogOut size={13} />
                  <span>Sign Out Now</span>
                </motion.button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
