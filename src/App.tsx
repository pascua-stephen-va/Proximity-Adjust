import React, { useState, useEffect, useRef } from 'react';
import { CalculationMode, CancellationInput, ProrationInput, ActiveCreditInput, OvertimeInput, Scenario } from './types';
import { CalculatorView } from './components/CalculatorView';
import { ScenarioView } from './components/ScenarioView';
import { Footer } from './components/Footer';
import { LoginPage } from './components/LoginPage';
import { TourGuideModal } from './components/TourGuideModal';
import { SessionTimeoutWarningModal } from './components/SessionTimeoutWarningModal';
import { ProximityLogoIcon } from './components/ProximityLogo';
import { ThemeSwitcher } from './components/ThemeSwitcher';
import { useTheme } from './hooks/useTheme';
import { Calculator, TableProperties, HelpCircle, LogOut, User, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';

const CUSTOM_SCENARIOS_STORAGE_KEY = 'proximity_custom_scenarios_v1';

const DEFAULT_CANCELLATION: CancellationInput = {
  clientName: 'John Doe',
  paymentAmount: 1495,
  lastPaymentDate: '2026-07-08',
  coverageStart: '2026-07-09',
  billingCycleDays: 28,
  workingDaysInCycle: 20,
  lastWorkingDay: '2026-07-17',
  coverageEndMethod: 'Calculated',
  actualCoverageEndOverride: '2026-07-17',
  noticeStart: '2026-07-17',
  noticePeriodDays: 30,
  processingFee: 43.66,
  creditsOnFile: 0,
  calculationMethod: 'Working Days'
};

const DEFAULT_PRORATION: ProrationInput = {
  clientName: 'John Doe',
  currentPlanRate: 1295,
  newPlanRate: 2295,
  lastPaymentDate: '2026-07-11',
  coverageStart: '2026-07-09',
  billingCycleDays: 28,
  workingDaysInCycle: 20,
  planChangeEffectiveDate: '2026-07-28',
  coverageEndMethod: 'Calculated',
  actualCoverageEndOverride: '',
  creditsOnFile: 0
};

const DEFAULT_ACTIVE_CREDIT: ActiveCreditInput = {
  clientName: 'John Doe',
  billingCycleDays: 28,
  workingDaysInCycle: 20,
  planRatePaid: 1495,
  creditUnitType: 'Days',
  quantityToCredit: 3,
  shiftType: 'Full-Time',
  destination: 'Invoice Credit Balance',
  processingFee: 0
};

const DEFAULT_OVERTIME: OvertimeInput = {
  clientName: 'John Doe',
  billingCycleDays: 28,
  workingDaysInCycle: 20,
  basePlanRate: 1495,
  shiftType: 'Full-Time',
  regularOtRateType: '150%',
  regularOtHours: 5,
  holidayOtHours: 2
};

// Inactivity timer thresholds
const INACTIVITY_WARNING_MS = 4 * 60 * 1000 + 30 * 1000; // 4 minutes 30 seconds
const INACTIVITY_TOTAL_MS = 5 * 60 * 1000;               // 5 minutes

function loadSavedScenarios(): Scenario[] {
  try {
    const raw = localStorage.getItem(CUSTOM_SCENARIOS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const { theme, setTheme, resolvedTheme } = useTheme();

  // Always require login on initial open or browser reload
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isTimedOut, setIsTimedOut] = useState<boolean>(false);
  const [isTimeoutWarningOpen, setIsTimeoutWarningOpen] = useState<boolean>(false);
  const [countdownSeconds, setCountdownSeconds] = useState<number>(30);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const lastActivityRef = useRef<number>(Date.now());
  const toastTimeoutRef = useRef<number | null>(null);

  const [isTourOpen, setIsTourOpen] = useState<boolean>(false);
  const [isFirstTimeTour, setIsFirstTimeTour] = useState<boolean>(false);
  const [isSignOutConfirmOpen, setIsSignOutConfirmOpen] = useState<boolean>(false);
  const [tourOpenedFromTab, setTourOpenedFromTab] = useState<'calculator' | 'scenarios'>('calculator');
  const [activeTab, setActiveTab] = useState<'calculator' | 'scenarios'>('calculator');
  const [mode, setMode] = useState<CalculationMode>('cancellation');

  const [cancellation, setCancellation] = useState<CancellationInput>(DEFAULT_CANCELLATION);
  const [proration, setProration] = useState<ProrationInput>(DEFAULT_PRORATION);
  const [activeCredit, setActiveCredit] = useState<ActiveCreditInput>(DEFAULT_ACTIVE_CREDIT);
  const [overtime, setOvertime] = useState<OvertimeInput>(DEFAULT_OVERTIME);
  const [customScenarios, setCustomScenarios] = useState<Scenario[]>(() => loadSavedScenarios());

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimeoutRef.current) {
      window.clearTimeout(toastTimeoutRef.current);
    }
    toastTimeoutRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_SCENARIOS_STORAGE_KEY, JSON.stringify(customScenarios));
    } catch {
      // Ignore storage quota errors
    }
  }, [customScenarios]);

  useEffect(() => {
    localStorage.removeItem('proximity_auth_token');
  }, []);

  // 5-minute inactivity session tracking
  useEffect(() => {
    if (!isAuthenticated) return;

    lastActivityRef.current = Date.now();

    const handleUserActivity = () => {
      if (!isTimeoutWarningOpen) {
        lastActivityRef.current = Date.now();
      }
    };

    const activityEvents = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'click'];
    activityEvents.forEach(evt => {
      window.addEventListener(evt, handleUserActivity, { passive: true });
    });

    const intervalId = setInterval(() => {
      const elapsed = Date.now() - lastActivityRef.current;

      if (elapsed >= INACTIVITY_TOTAL_MS) {
        setIsTimeoutWarningOpen(false);
        setIsAuthenticated(false);
        setIsTimedOut(true);
      } else if (elapsed >= INACTIVITY_WARNING_MS) {
        setIsTimeoutWarningOpen(true);
        const remainingMs = INACTIVITY_TOTAL_MS - elapsed;
        const remainingSec = Math.max(0, Math.ceil(remainingMs / 1000));
        setCountdownSeconds(remainingSec);
      } else {
        if (isTimeoutWarningOpen) {
          setIsTimeoutWarningOpen(false);
        }
      }
    }, 500);

    return () => {
      activityEvents.forEach(evt => {
        window.removeEventListener(evt, handleUserActivity);
      });
      clearInterval(intervalId);
    };
  }, [isAuthenticated, isTimeoutWarningOpen]);

  const handleLoginSuccess = () => {
    setIsAuthenticated(true);
    setIsTimedOut(false);
    lastActivityRef.current = Date.now();
    const tourDone = localStorage.getItem('proximity_tour_completed');
    if (!tourDone) {
      setIsFirstTimeTour(true);
      setTourOpenedFromTab('calculator');
      setIsTourOpen(true);
    }
  };

  const handleExtendSession = () => {
    lastActivityRef.current = Date.now();
    setIsTimeoutWarningOpen(false);
    setCountdownSeconds(30);
    showToast('Computation session extended (+5 minutes)');
  };

  const handleOpenTour = () => {
    setIsFirstTimeTour(false);
    setTourOpenedFromTab(activeTab);
    setIsTourOpen(true);
  };

  const handleSignOut = () => {
    localStorage.removeItem('proximity_auth_token');
    setIsTimeoutWarningOpen(false);
    setIsAuthenticated(false);
    setIsTimedOut(false);
    setIsSignOutConfirmOpen(false);
  };

  const handleResetMode = (targetMode: CalculationMode) => {
    if (targetMode === 'cancellation') setCancellation(DEFAULT_CANCELLATION);
    else if (targetMode === 'proration') setProration(DEFAULT_PRORATION);
    else if (targetMode === 'active_credit') setActiveCredit(DEFAULT_ACTIVE_CREDIT);
    else if (targetMode === 'overtime') setOvertime(DEFAULT_OVERTIME);
    showToast('Parameters reset to defaults');
  };

  const handleSaveScenario = (scenario: Scenario) => {
    setCustomScenarios(prev => [scenario, ...prev]);
    showToast('Saved to Scenario Matrix');
  };

  const handleImportScenarios = (imported: Scenario[]) => {
    setCustomScenarios(prev => [...imported, ...prev]);
  };

  const handleDeleteCustomScenario = (id: string) => {
    setCustomScenarios(prev => prev.filter(s => s.id !== id));
    showToast('Removed saved scenario');
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isSignOutConfirmOpen) {
        setIsSignOutConfirmOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSignOutConfirmOpen]);

  const tabs: Array<{ id: 'calculator' | 'scenarios'; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }> = [
    { id: 'calculator', label: 'Calculator', icon: Calculator },
    { id: 'scenarios', label: 'Scenario Matrix', icon: TableProperties }
  ];

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        {!isAuthenticated ? (
          <motion.div
            key="login-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
          >
            <LoginPage
              onLoginSuccess={handleLoginSuccess}
              timedOut={isTimedOut}
              theme={theme}
              setTheme={setTheme}
              resolvedTheme={resolvedTheme}
            />
          </motion.div>
        ) : (
          <motion.div
            key="app-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
            className="min-h-screen flex flex-col justify-between w-full bg-[#F8F9FA] dark:bg-[#061124] text-[#0A2A5E] dark:text-slate-100 selection:bg-[#00B2FF]/20 transition-colors duration-200"
          >
            {/* Interactive Tour Guide Modal */}
            <TourGuideModal
              isOpen={isTourOpen}
              onClose={() => setIsTourOpen(false)}
              onSelectTab={setActiveTab}
              initialTab={tourOpenedFromTab}
              isFirstTime={isFirstTimeTour}
            />

            {/* Executive Top Header */}
            <header className="bg-[#001736] dark:bg-[#040D1E] text-white border-b border-white/10 sticky top-0 z-40 shadow-md shadow-black/25 print:hidden">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between gap-3 sm:gap-4">
                {/* Brand Wordmark */}
                <motion.div
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }}
                  className="flex items-center gap-2.5 sm:gap-3 shrink-0"
                >
                  <ProximityLogoIcon className="w-9 h-5.5 sm:w-10 sm:h-6 shrink-0" />
                  <div className="h-6 w-px bg-white/20" />
                  <h1 className="text-sm sm:text-lg font-black text-white tracking-tight font-display whitespace-nowrap shrink-0">
                    Proximity Adjust
                  </h1>
                </motion.div>

                {/* Center Segmented Tab Switcher (Desktop) */}
                <nav aria-label="Primary navigation" className="hidden md:flex bg-[#061D3D] p-1 rounded-xl border border-[#183B6D] relative items-center gap-1">
                  {tabs.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    return (
                      <motion.button
                        key={tab.id}
                        type="button"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.96 }}
                        transition={{ type: 'spring', stiffness: 460, damping: 28 }}
                        onClick={() => setActiveTab(tab.id)}
                        className={`relative flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold cursor-pointer z-10 select-none transition-colors whitespace-nowrap shrink-0 ${
                          isActive ? 'text-white' : 'text-sky-200/80 hover:text-white'
                        }`}
                      >
                        {isActive && (
                          <motion.div
                            layoutId="activeTabPill"
                            className="absolute inset-0 bg-[#0B2A58] border border-white/25 rounded-lg"
                            style={{ zIndex: -1 }}
                            transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                          />
                        )}
                        <Icon size={15} />
                        <span>{tab.label}</span>
                        {tab.id === 'scenarios' && customScenarios.length > 0 && (
                          <span className="text-[11px] text-[#38B6FF] font-bold tabular-nums">
                            +{customScenarios.length}
                          </span>
                        )}
                      </motion.button>
                    );
                  })}
                </nav>

                {/* Right Action Tools (Auto/Light/Dark Theme Switcher, Tour Guide, Sign Out) */}
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  <ThemeSwitcher theme={theme} setTheme={setTheme} layoutIdPrefix="headerThemePill" />

                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.03, y: -1 }}
                    whileTap={{ scale: 0.95 }}
                    transition={{ type: 'spring', stiffness: 450, damping: 26 }}
                    onClick={handleOpenTour}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-[#071F42] hover:bg-[#0C2B5B] border border-[#1E3E6F] text-white text-xs font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0"
                    title="Open Tour Guide"
                    aria-label="Open Tour Guide"
                  >
                    <HelpCircle size={14} className="text-[#00B2FF]" />
                    <span className="hidden lg:inline">Tour Guide</span>
                  </motion.button>

                  <div className="relative">
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.03, y: -1 }}
                      whileTap={{ scale: 0.95 }}
                      transition={{ type: 'spring', stiffness: 450, damping: 26 }}
                      onClick={() => setIsSignOutConfirmOpen(prev => !prev)}
                      className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl text-white text-xs font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                        isSignOutConfirmOpen
                          ? 'bg-[#0B254E] border border-white'
                          : 'bg-[#071F42] hover:bg-[#0B254E] border border-white/40 hover:border-white'
                      }`}
                      title="Sign Out"
                      aria-label="Sign Out"
                    >
                      <LogOut size={14} />
                      <span className="hidden sm:inline">Sign Out</span>
                    </motion.button>

                    <AnimatePresence>
                      {isSignOutConfirmOpen && (
                        <>
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.15 }}
                            className="fixed inset-0 z-40 bg-black/25"
                            onClick={() => setIsSignOutConfirmOpen(false)}
                          />

                          <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 6 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 4 }}
                            transition={{ type: 'spring', stiffness: 450, damping: 30 }}
                            className="absolute right-0 top-full mt-2.5 z-50 w-80 sm:w-[340px] max-w-[calc(100vw-2rem)] bg-[#041935] border border-[#0F356B] rounded-2xl p-5 shadow-2xl shadow-black/70 text-left select-none"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-[#0066FF] flex items-center justify-center text-white shrink-0">
                                <User size={18} strokeWidth={2.2} />
                              </div>
                              <div className="min-w-0">
                                <h4 className="text-white font-bold text-sm leading-tight">
                                  Proximity Team Member
                                </h4>
                                <p className="mt-0.5 text-xs font-semibold text-emerald-400">
                                  Authenticated Session
                                </p>
                              </div>
                            </div>

                            <div className="mt-4 space-y-1 text-xs text-slate-300 leading-relaxed">
                              <div>
                                Workspace: <span className="text-white">Proximity Outsourcing Global</span>
                              </div>
                              <div>
                                Department: <span className="text-white">Cross-Functional Operations</span>
                              </div>
                            </div>

                            <div className="mt-5 pt-3.5 border-t border-white/10 flex items-center justify-between gap-3">
                              <motion.button
                                type="button"
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.96 }}
                                onClick={() => {
                                  setIsSignOutConfirmOpen(false);
                                  handleSignOut();
                                }}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-950/90 hover:bg-rose-900 border border-rose-500/50 text-rose-100 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                              >
                                <LogOut size={14} className="text-rose-200" />
                                <span>Confirm Sign Out</span>
                              </motion.button>

                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.95 }}
                                onClick={() => setIsSignOutConfirmOpen(false)}
                                className="text-slate-400 hover:text-white text-xs font-medium transition-colors cursor-pointer px-2 py-1"
                              >
                                Close
                              </motion.button>
                            </div>
                          </motion.div>
                        </>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </header>

            {/* Main Content Area */}
            <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 print:p-0 print:m-0 print:max-w-none">
              {/* Mobile Tab Switcher */}
              <nav
                aria-label="Mobile navigation"
                className="md:hidden mb-6 bg-white dark:bg-[#0B1B36] p-1.5 rounded-2xl border border-gray-200 dark:border-[#1B335C] grid grid-cols-2 gap-1.5 relative"
              >
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <motion.button
                      key={tab.id}
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => setActiveTab(tab.id)}
                      className={`relative flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer z-10 whitespace-nowrap ${
                        isActive
                          ? 'text-white'
                          : 'text-gray-600 dark:text-slate-300 hover:text-[#0A2A5E] dark:hover:text-white'
                      }`}
                    >
                      {isActive && (
                        <motion.div
                          layoutId="mobileTabPill"
                          className="absolute inset-0 bg-[#001736] dark:bg-[#006AC1] rounded-xl"
                          style={{ zIndex: -1 }}
                          transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                        />
                      )}
                      <Icon size={15} />
                      <span>{tab.label}</span>
                    </motion.button>
                  );
                })}
              </nav>

              <AnimatePresence mode="wait">
                {activeTab === 'calculator' && (
                  <motion.div
                    key="calculator"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
                  >
                    <CalculatorView
                      mode={mode}
                      setMode={setMode}
                      cancellation={cancellation}
                      setCancellation={setCancellation}
                      proration={proration}
                      setProration={setProration}
                      activeCredit={activeCredit}
                      setActiveCredit={setActiveCredit}
                      overtime={overtime}
                      setOvertime={setOvertime}
                      onResetMode={handleResetMode}
                      onSaveScenario={handleSaveScenario}
                    />
                  </motion.div>
                )}

                {activeTab === 'scenarios' && (
                  <motion.div
                    key="scenarios"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
                    className="w-full flex justify-center"
                  >
                    <ScenarioView
                      customScenarios={customScenarios}
                      onImportScenarios={handleImportScenarios}
                      onDeleteCustomScenario={handleDeleteCustomScenario}
                      setCancellation={setCancellation}
                      setProration={setProration}
                      setActiveCredit={setActiveCredit}
                      setOvertime={setOvertime}
                      setMode={setMode}
                      navigateTab={setActiveTab}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </main>

            {/* 5-Minute Inactivity Warning Modal */}
            <SessionTimeoutWarningModal
              isOpen={isTimeoutWarningOpen}
              secondsRemaining={countdownSeconds}
              onExtend={handleExtendSession}
              onSignOut={handleSignOut}
            />

            {/* Floating Feedback Toast */}
            <AnimatePresence>
              {toastMessage && (
                <motion.div
                  initial={{ opacity: 0, y: -16, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -16, scale: 0.95 }}
                  transition={{ type: 'spring', stiffness: 450, damping: 28 }}
                  className="fixed top-20 right-4 sm:right-8 z-50 flex items-center gap-2.5 bg-[#001736] dark:bg-[#0D2142] text-white px-4 py-2.5 rounded-2xl shadow-xl border border-[#00B2FF]/40 text-xs font-bold"
                >
                  <CheckCircle2 size={15} className="text-[#00B2FF] shrink-0" />
                  <span>{toastMessage}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Streamlined Internal Footer */}
            <Footer />
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
