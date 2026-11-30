import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Clock, ShieldAlert, ArrowRight, LogOut, RefreshCw } from 'lucide-react';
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
  onSignOut,
}: SessionTimeoutWarningModalProps) {
  // Listen for Enter key to quickly extend session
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

  if (!isOpen) return null;

  // Percentage for countdown progress bar (30 seconds total)
  const progressPercent = Math.max(0, Math.min(100, (secondsRemaining / 30) * 100));
  const isUrgent = secondsRemaining <= 10;

  return (
    <AnimatePresence>
      <div 
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md select-none"
        role="dialog"
        aria-modal="true"
        aria-labelledby="timeout-title"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          transition={{ type: 'spring', damping: 26, stiffness: 340 }}
          className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden relative text-slate-900"
        >
          {/* Top Decorative Header Accent */}
          <div className="bg-[#001736] px-6 py-4 flex items-center justify-between text-white border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <ProximityLogoIcon className="w-8 h-5 shrink-0" />
              <div className="flex flex-col">
                <span className="text-xs font-black tracking-wider text-white">PROXIMITY ADJUST</span>
                <span className="text-[9px] font-bold text-sky-300 tracking-widest uppercase">Internal Security</span>
              </div>
            </div>
            
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/10 text-sky-200 border border-white/15">
              <Clock size={12} className="text-[#00B2FF]" />
              5-Min Inactivity Limit
            </span>
          </div>

          <div className="p-6 sm:p-7">
            {/* Visual Icon with pulsing indicator */}
            <div className="flex items-center justify-center mb-5">
              <div className="relative">
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-colors ${
                  isUrgent ? 'bg-rose-50 text-rose-600 border border-rose-200' : 'bg-sky-50 text-[#0094FF] border border-sky-200'
                }`}>
                  <Clock size={32} className={isUrgent ? 'animate-pulse text-rose-600' : 'text-[#0094FF]'} />
                </div>
                {isUrgent && (
                  <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-rose-600"></span>
                  </span>
                )}
              </div>
            </div>

            {/* Header Text */}
            <div className="text-center">
              <h2 id="timeout-title" className="text-xl sm:text-2xl font-black text-[#0A2540] tracking-tight font-display">
                Inactivity Warning
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1.5 leading-relaxed">
                You have been inactive for <strong className="text-slate-800">4 minutes and 30 seconds</strong>. To protect sensitive settlement calculations, please extend your session.
              </p>
            </div>

            {/* Big Countdown Timer Card */}
            <div className="mt-5 bg-slate-50 border border-slate-200/80 rounded-2xl p-4 text-center">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 block mb-1">
                Auto-redirect in
              </span>
              <div className={`text-4xl font-black font-mono tracking-tight tabular-nums ${
                isUrgent ? 'text-rose-600' : 'text-[#0A2540]'
              }`}>
                00:{secondsRemaining.toString().padStart(2, '0')}
              </div>
              <p className="text-[11px] font-semibold text-slate-400 mt-1">
                {secondsRemaining} {secondsRemaining === 1 ? 'second' : 'seconds'} remaining before redirect
              </p>

              {/* Progress Bar */}
              <div className="w-full bg-slate-200 rounded-full h-2 mt-3 overflow-hidden">
                <motion.div
                  className={`h-full rounded-full transition-colors ${
                    isUrgent ? 'bg-rose-500' : 'bg-gradient-to-r from-[#0094FF] to-[#00B2FF]'
                  }`}
                  animate={{ width: `${progressPercent}%` }}
                  transition={{ duration: 0.3, ease: 'linear' }}
                />
              </div>
            </div>

            {/* Inactivity Note */}
            <div className="mt-3.5 flex items-center justify-center gap-1.5 text-[11px] text-slate-500 text-center font-medium">
              <ShieldAlert size={13} className="text-slate-400 shrink-0" />
              <span>Your current calculations will be saved if redirect occurs.</span>
            </div>

            {/* Actions */}
            <div className="mt-6 flex flex-col gap-2.5">
              <motion.button
                type="button"
                onClick={onExtend}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                autoFocus
                className="w-full py-3.5 px-5 rounded-2xl font-bold text-sm text-white bg-gradient-to-r from-[#0094FF] to-[#00B2FF] hover:from-[#0080E0] hover:to-[#00A3EC] shadow-lg shadow-sky-500/25 flex items-center justify-center gap-2 cursor-pointer transition-all"
              >
                <RefreshCw size={16} />
                <span>Extend Computation Session</span>
              </motion.button>

              <button
                type="button"
                onClick={onSignOut}
                className="w-full py-2.5 px-4 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors flex items-center justify-center gap-1.5 cursor-pointer rounded-xl hover:bg-slate-100"
              >
                <LogOut size={13} />
                <span>Sign Out Now</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
