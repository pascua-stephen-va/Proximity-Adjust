import React, { useState } from 'react';
import { Lock, Eye, EyeOff, ShieldCheck, ArrowRight, AlertCircle, FileText, Clock } from 'lucide-react';
import { motion } from 'motion/react';
import { ProximityLogoIcon, ProximityFullLogo } from './ProximityLogo';

interface LoginPageProps {
  onLoginSuccess: () => void;
  timedOut?: boolean;
}

const REQUIRED_PASSWORD = '1nt3rn@l0p3r@t10n$';

export function LoginPage({ onLoginSuccess, timedOut = false }: LoginPageProps) {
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
    <div className="min-h-screen w-full flex flex-col justify-between bg-[#001B3A] text-white px-4 sm:px-6 py-6 sm:py-8 relative overflow-hidden select-none">
      
      {/* Top Header Bar */}
      <motion.div 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.2, 0, 0, 1] }}
        className="w-full max-w-7xl mx-auto flex items-center justify-between"
      >
        {/* Top Left Proximity Outsourcing Logo */}
        <div className="flex items-center gap-2.5">
          <ProximityLogoIcon className="w-10 h-6.5" />
          <div className="flex flex-col">
            <span className="text-xs font-black tracking-widest text-white leading-none">PROXIMITY</span>
            <span className="text-[8px] font-bold tracking-widest text-sky-200/80 leading-none mt-0.5">OUTSOURCING</span>
          </div>
        </div>

        {/* Top Right Gateway Badge */}
        <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/15 text-sky-200 text-xs font-semibold backdrop-blur-sm shadow-xs">
          <ShieldCheck size={14} className="text-[#00B2FF]" />
          <span>Internal Operations Gateway</span>
        </div>
      </motion.div>

      {/* Main Centered Login Card */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 350, damping: 28 }}
        className="max-w-[440px] mx-auto w-full my-auto py-4"
      >
        <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-2xl shadow-black/40 text-slate-900 relative">
          
          {/* Centered Logo in Card */}
          <div className="flex flex-col items-center text-center">
            <ProximityFullLogo variant="dark" className="mb-4" />

            {/* Internal Tool Notice Pill */}
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#EBF5FF] border border-[#D0E7FF] text-[#0066CC] text-[11px] sm:text-xs font-bold mb-4 shadow-2xs">
              <FileText size={13} className="text-[#0066CC] shrink-0" />
              <span>This is an internal tool of Proximity Outsourcing</span>
            </div>

            {/* App Title & Subtitle */}
            <h2 className="text-2xl sm:text-[26px] font-black text-[#0A2540] tracking-tight font-display">
              Proximity Adjust
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 font-semibold mt-1">
              Interactive Settlement, Refund & Overtime Engine
            </p>

            {/* Session Timeout Reassurance Banner */}
            {timedOut && (
              <motion.div 
                initial={{ opacity: 0, y: -4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className="mt-4 w-full flex items-start gap-2.5 text-xs font-semibold text-amber-900 bg-amber-50/90 border border-amber-200/90 p-3 rounded-2xl text-left shadow-2xs"
              >
                <Clock size={16} className="text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block text-amber-950 mb-0.5">Session Timed Out (5m Inactivity)</span>
                  <span className="text-amber-800 leading-relaxed block">
                    Your computation inputs have been preserved. Re-enter the operations password to continue directly where you left off.
                  </span>
                </div>
              </motion.div>
            )}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label className="block text-xs font-extrabold text-[#0A2540] mb-2">
                Internal Operations Password
              </label>
              
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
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
                  className="w-full pl-10 pr-11 py-3 bg-white border-2 border-[#38B6FF] focus:border-[#0094FF] focus:ring-4 focus:ring-[#38B6FF]/20 rounded-2xl text-xs sm:text-sm font-medium text-slate-800 placeholder:text-slate-400 outline-none transition-all"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                  tabIndex={-1}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {error && (
                <motion.div 
                  initial={{ opacity: 0, y: -4, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className="mt-2.5 flex items-start gap-2 text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200/70 p-3 rounded-2xl"
                >
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </motion.div>
              )}
            </div>

            {/* Subtext: Proximity Staff Only */}
            <p className="text-center text-xs font-medium text-slate-400 pt-1">
              Proximity Staff Only
            </p>

            {/* Login Button */}
            <motion.button
              type="submit"
              disabled={isLoading}
              whileHover={{ scale: password ? 1.02 : 1 }}
              whileTap={{ scale: password ? 0.98 : 1 }}
              transition={{ type: 'spring', stiffness: 450, damping: 25 }}
              className={`w-full py-3.5 px-5 rounded-2xl text-xs sm:text-sm font-black tracking-widest uppercase transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md ${
                password 
                  ? 'bg-[#38B6FF] hover:bg-[#0094FF] text-white shadow-[#38B6FF]/30' 
                  : 'bg-[#D2DFEE] hover:bg-[#c2d5e8] text-white cursor-pointer'
              } disabled:opacity-75`}
            >
              {isLoading ? (
                <span>AUTHENTICATING...</span>
              ) : (
                <>
                  <span>LOGIN</span>
                  <ArrowRight size={15} className="stroke-[2.5]" />
                </>
              )}
            </motion.button>
          </form>

          {/* Card Footer: NDA Protected */}
          <div className="mt-7 pt-5 border-t border-slate-100 flex items-center justify-center gap-2 text-xs font-semibold text-slate-500">
            <span className="flex items-center gap-1.5 text-emerald-600 font-bold">
              <ShieldCheck size={15} className="text-emerald-500" />
              NDA Protected
            </span>
            <span className="text-slate-300">&bull;</span>
            <span className="text-slate-400">Proximity Outsourcing &copy; 2026</span>
          </div>

        </div>
      </motion.div>

      {/* Bottom Page Footer */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="w-full text-center space-y-1 py-2 text-xs text-sky-200/80 font-medium"
      >
        <p>&copy; 2026 Proximity Outsourcing LLC. All Rights Reserved.</p>
        <p className="text-sky-300/60 text-[11px]">Secure internal dashboard for Client Success &amp; Operations Management.</p>
      </motion.div>

    </div>
  );
}

