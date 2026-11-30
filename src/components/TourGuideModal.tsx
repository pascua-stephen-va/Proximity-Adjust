import React, { useState, useEffect } from 'react';
import {
  X,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Calculator,
  TableProperties,
  ShieldCheck,
  Sparkles,
  DollarSign,
  Calendar,
  ListChecks,
  BookOpen
} from 'lucide-react';
import { motion, AnimatePresence, LayoutGroup } from 'motion/react';

interface TourGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTab?: (tab: 'calculator' | 'scenarios') => void;
  initialTab?: 'calculator' | 'scenarios';
  isFirstTime?: boolean;
}

interface TourStep {
  title: string;
  category: string;
  icon: React.ElementType;
  categoryColor: string;
  summary: string;
  points: {
    heading: string;
    description: string;
  }[];
  exampleBox?: {
    title: string;
    content: string;
  };
  recommendedTab?: 'calculator' | 'scenarios';
}

const TOUR_STEPS: TourStep[] = [
  {
    title: 'Welcome to Proximity Adjust',
    category: 'System Overview',
    icon: ShieldCheck,
    categoryColor: 'text-[#006AC1] dark:text-[#38B6FF]',
    summary: 'The Proximity Outsourcing internal operations tool designed for high-precision Virtual Assistant client billing tie-ups, cancellations, and plan adjustments.',
    points: [
      {
        heading: 'Internal Operations Standard',
        description: 'Eliminates manual spreadsheet formulas and ensures 100% mathematical auditability across all client accounts.'
      },
      {
        heading: 'Global Business Day Architecture',
        description: 'Calculates standard Monday–Friday business days globally for client and VA schedules worldwide.'
      },
      {
        heading: 'Integrated Workflow',
        description: 'Seamlessly transition from raw parameter calculation to a live itemized audit, editable client message preview, scenario saving, and Excel export.'
      }
    ],
    recommendedTab: 'calculator'
  },
  {
    title: 'Four Operational Settlement Modes',
    category: 'Settlement Engines',
    icon: Calculator,
    categoryColor: 'text-emerald-700 dark:text-emerald-400',
    summary: 'Switch effortlessly between four specialized calculation modules at the top of the settlement parameters panel.',
    points: [
      {
        heading: 'Cancellation Mode (Termination Tie-Up)',
        description: 'Computes earned revenue, unused coverage, and determines whether a Direct Client Refund or Balance Due applies.'
      },
      {
        heading: 'Plan Proration Mode (Upgrade / Downgrade)',
        description: 'Prorates unused portion of prior plan coverage and credits it toward the new plan adjustment or account credit.'
      },
      {
        heading: 'Active Refund / Account Credit Mode',
        description: 'Computes day-based or hour-based account credits (with 8h Full-Time / 4h Part-Time shift rates) for invoice balance or cash refund.'
      },
      {
        heading: 'Overtime (OT) Calculation Mode',
        description: 'Derives base hourly rate from plan and calculates 100% legacy straight overtime (1.0x), regular overtime (150%), and holiday overtime (200%).'
      }
    ],
    exampleBox: {
      title: 'Pro-Tip',
      content: 'Toggle between any of the 4 settlement modes in the control panel at any time.'
    },
    recommendedTab: 'calculator'
  },
  {
    title: 'Billing Cycles & Linked Working Days Basis',
    category: 'Core Formula',
    icon: Calendar,
    categoryColor: 'text-indigo-700 dark:text-indigo-400',
    summary: 'Daily pro-rates form the foundation for all financial calculations in the settlement engine.',
    points: [
      {
        heading: '28-Day Cycle (20 Working Days)',
        description: 'Standard 4-week retainer cycle automatically pairs with 20 working days basis.'
      },
      {
        heading: '30-Day Cycle (22 Working Days)',
        description: 'Standard calendar month cycle automatically pairs with standard 22 working days basis.'
      },
      {
        heading: 'Prepaid Retainer vs. Existing Credits',
        description: 'Payment Amount is the current cycle retainer used to compute daily rates. "Credits on File" represents separate historical account ledger balances applied as a final deduction.'
      }
    ],
    exampleBox: {
      title: 'Formula Reference',
      content: 'Daily Pro-Rate = Plan Payment ÷ Working Days Basis ($2,195.00 ÷ 22 working days = $99.77/day)'
    },
    recommendedTab: 'calculator'
  },
  {
    title: 'Coverage End Methods & Notice Windows',
    category: 'Timeline Control',
    icon: DollarSign,
    categoryColor: 'text-amber-700 dark:text-amber-400',
    summary: 'Control how service termination dates and notice periods interact.',
    points: [
      {
        heading: 'Calculated Coverage End',
        description: 'Automatically calculates the natural end date of the paid cycle (Coverage Start + Billing Cycle Days - 1).'
      },
      {
        heading: 'Manual Override Stop Date',
        description: 'Specify an earlier hard stop date if service ended before the paid cycle finished. The system automatically computes unused paid business days for refund.'
      },
      {
        heading: 'Input Validation Guardrails',
        description: 'Inline warnings automatically flag date conflicts or fee edge cases before you copy or export a breakdown.'
      }
    ],
    recommendedTab: 'calculator'
  },
  {
    title: 'Live Itemized Audit & Client Message Preview',
    category: 'Audit & Transparency',
    icon: ListChecks,
    categoryColor: 'text-sky-700 dark:text-sky-400',
    summary: 'Review every financial movement line-by-line and verify the client-facing explanation before sending.',
    points: [
      {
        heading: 'Detailed Line Items',
        description: 'Displays the paid retainer, daily pro-rate base, effective coverage span, and net adjustment subtotal in tabular alignment.'
      },
      {
        heading: 'Editable Client Tie-Up Preview',
        description: 'Review or tweak the generated client message directly inside the preview box before copying to email or Slack.'
      },
      {
        heading: 'One-Click Excel Audit Export',
        description: 'Download a formatted multi-sheet .xlsx workbook containing both the parameter summary and step-by-step math audit.'
      }
    ],
    recommendedTab: 'calculator'
  },
  {
    title: 'Scenario Matrix Benchmarking & Custom Saves',
    category: 'Quality Assurance',
    icon: TableProperties,
    categoryColor: 'text-teal-700 dark:text-teal-400',
    summary: 'Verify calculations against operational benchmarks or save your own recurring client scenarios.',
    points: [
      {
        heading: 'Built-in Test Cases',
        description: 'Includes verified benchmark cases like Bob ($2,195 with 30-day notice) and Acme Corp ($1,295 to $2,295 Upgrade).'
      },
      {
        heading: 'Save & Reload Custom Scenarios',
        description: 'Click "Save Scenario" in the calculator to store client tie-ups locally and reload them anytime with one click.'
      },
      {
        heading: 'Excel / CSV Bulk Import & Export',
        description: 'Export multi-sheet spreadsheets or import custom scenario sheets directly from the Scenario Matrix tab.'
      }
    ],
    recommendedTab: 'scenarios'
  }
];

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 32 : -32,
    opacity: 0,
    scale: 0.98
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    transition: {
      x: { type: 'spring' as const, stiffness: 360, damping: 30 },
      opacity: { duration: 0.22, ease: [0.2, 0, 0, 1] as const },
      scale: { type: 'spring' as const, stiffness: 360, damping: 30 },
      staggerChildren: 0.04,
      delayChildren: 0.03
    }
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -32 : 32,
    opacity: 0,
    scale: 0.98,
    transition: {
      x: { type: 'spring' as const, stiffness: 360, damping: 30 },
      opacity: { duration: 0.16, ease: [0.3, 0, 0.8, 0.15] as const },
      scale: { type: 'spring' as const, stiffness: 360, damping: 30 }
    }
  })
};

const pointVariants = {
  enter: {
    opacity: 0,
    y: 8
  },
  center: {
    opacity: 1,
    y: 0,
    transition: {
      type: 'spring' as const,
      stiffness: 420,
      damping: 28
    }
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: {
      duration: 0.14
    }
  }
};

export function TourGuideModal({ isOpen, onClose, onSelectTab, initialTab, isFirstTime }: TourGuideModalProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [direction, setDirection] = useState<number>(1);

  useEffect(() => {
    if (isOpen) {
      setCurrentStepIndex(0);
      setDirection(1);
    }
  }, [isOpen]);

  const currentStep = TOUR_STEPS[currentStepIndex];
  const isFirst = currentStepIndex === 0;
  const isLast = currentStepIndex === TOUR_STEPS.length - 1;

  const returnToDestinationTab = () => {
    if (onSelectTab) {
      if (isFirstTime) {
        onSelectTab('calculator');
      } else if (initialTab) {
        onSelectTab(initialTab);
      }
    }
  };

  const handleNext = () => {
    if (isLast) {
      localStorage.setItem('proximity_tour_completed', 'true');
      returnToDestinationTab();
      onClose();
    } else {
      setDirection(1);
      setCurrentStepIndex(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (!isFirst) {
      setDirection(-1);
      setCurrentStepIndex(prev => prev - 1);
    }
  };

  const handleJumpToStep = (index: number) => {
    if (index === currentStepIndex) return;
    setDirection(index > currentStepIndex ? 1 : -1);
    setCurrentStepIndex(index);
  };

  const handleFinish = () => {
    localStorage.setItem('proximity_tour_completed', 'true');
    returnToDestinationTab();
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleFinish();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, currentStepIndex]);

  const StepIcon = currentStep.icon;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-hidden select-none">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
            onClick={handleFinish}
            className="absolute inset-0 bg-[#040D1E]/70 backdrop-blur-xs"
          />

          {/* Modal Surface */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            className="relative bg-white dark:bg-[#0B1B36] w-full max-w-2xl rounded-3xl shadow-2xl border border-gray-200 dark:border-[#1B335C] overflow-hidden flex flex-col max-h-[92vh] z-10"
            role="dialog"
            aria-modal="true"
          >
            {/* Top Header Bar */}
            <div className="px-6 py-4 border-b border-gray-100 dark:border-[#1B335C] bg-[#F0F8FF]/60 dark:bg-[#08152B] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-white dark:bg-[#0F2A4F] rounded-lg border border-gray-200 dark:border-[#1E4478] text-[#006AC1] dark:text-[#38B6FF] flex items-center justify-center">
                  <BookOpen size={16} />
                </div>
                <div>
                  <span className="text-[11px] font-bold text-[#006AC1] dark:text-[#38B6FF] block">
                    Internal Operations Tour
                  </span>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-slate-400 tabular-nums">
                    <span>Step</span>
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={currentStepIndex}
                        initial={{ opacity: 0, y: direction > 0 ? 6 : -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: direction > 0 ? -6 : 6 }}
                        transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
                        className="text-[#0A2A5E] dark:text-white font-black"
                      >
                        {currentStepIndex + 1}
                      </motion.span>
                    </AnimatePresence>
                    <span>of {TOUR_STEPS.length}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.95 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                  onClick={handleFinish}
                  className="text-xs font-semibold text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-white px-2.5 py-1 rounded-lg hover:bg-gray-100/80 dark:hover:bg-white/5 transition-colors cursor-pointer"
                >
                  Skip Tour
                </motion.button>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.08, rotate: 90 }}
                  whileTap={{ scale: 0.92 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                  onClick={handleFinish}
                  className="p-1.5 text-gray-400 hover:text-[#0A2A5E] dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/5 rounded-full transition-colors cursor-pointer"
                  aria-label="Close tour"
                >
                  <X size={18} />
                </motion.button>
              </div>
            </div>

            {/* Linear Progress Indicator */}
            <div className="w-full bg-gray-100 dark:bg-[#14294A] h-1.5 overflow-hidden">
              <motion.div
                className="bg-gradient-to-r from-[#00B2FF] via-[#0088E0] to-[#006AC1] h-1.5 rounded-r-full"
                initial={false}
                animate={{ width: `${((currentStepIndex + 1) / TOUR_STEPS.length) * 100}%` }}
                transition={{ type: 'spring', stiffness: 240, damping: 28 }}
              />
            </div>

            {/* Step Body */}
            <div className="relative p-6 sm:p-8 overflow-y-auto flex-1 min-h-[340px]">
              <AnimatePresence custom={direction} mode="wait" initial={false}>
                <motion.div
                  key={currentStepIndex}
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="space-y-6"
                >
                  {/* Step Header */}
                  <div className="flex items-start gap-4">
                    <motion.div
                      initial={{ scale: 0.85 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                      className="p-3.5 bg-[#F0F8FF] dark:bg-[#0F2A4F] text-[#006AC1] dark:text-[#38B6FF] rounded-2xl border border-[#00B2FF]/30 dark:border-[#1E4478] shrink-0"
                    >
                      <StepIcon size={24} />
                    </motion.div>

                    <div className="space-y-1">
                      <span className={`block text-xs font-bold ${currentStep.categoryColor}`}>
                        {currentStep.category}
                      </span>
                      <h2 className="text-lg sm:text-xl font-black text-[#0A2A5E] dark:text-white tracking-tight font-display">
                        {currentStep.title}
                      </h2>
                      <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-300 font-medium leading-relaxed">
                        {currentStep.summary}
                      </p>
                    </div>
                  </div>

                  {/* Detailed Points */}
                  <div className="space-y-3 pt-2 border-t border-gray-100 dark:border-[#1B335C]">
                    {currentStep.points.map((pt, idx) => (
                      <motion.div
                        key={idx}
                        variants={pointVariants}
                        whileHover={{ x: 2 }}
                        transition={{ type: 'spring', stiffness: 450, damping: 28 }}
                        className="bg-gray-50/90 dark:bg-[#08152B] p-3.5 sm:p-4 rounded-2xl border border-gray-100 dark:border-[#1B335C] flex items-start gap-3"
                      >
                        <div className="p-1 bg-white dark:bg-[#0B1B36] rounded-full border border-gray-200 dark:border-[#1E4478] text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5">
                          <CheckCircle2 size={13} />
                        </div>
                        <div className="space-y-0.5">
                          <h3 className="text-xs sm:text-sm font-bold text-[#0A2A5E] dark:text-slate-100">
                            {pt.heading}
                          </h3>
                          <p className="text-xs text-gray-600 dark:text-slate-300 leading-relaxed font-normal">
                            {pt.description}
                          </p>
                        </div>
                      </motion.div>
                    ))}
                  </div>

                  {/* Optional Tip Box */}
                  {currentStep.exampleBox && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.12, type: 'spring', stiffness: 360, damping: 26 }}
                      className="bg-[#F0F8FF] dark:bg-[#0F2A4F]/70 p-4 rounded-2xl border border-[#7FA3D8]/30 dark:border-[#1E4478] flex items-start gap-3"
                    >
                      <motion.div
                        animate={{ opacity: [0.65, 1, 0.65] }}
                        transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
                        className="shrink-0 mt-0.5"
                      >
                        <Sparkles size={16} className="text-[#00B2FF]" />
                      </motion.div>
                      <div className="text-xs">
                        <span className="font-bold text-[#006AC1] dark:text-[#38B6FF] block">
                          {currentStep.exampleBox.title}
                        </span>
                        <p className="text-gray-600 dark:text-slate-300 font-medium mt-0.5 tabular-nums">
                          {currentStep.exampleBox.content}
                        </p>
                      </div>
                    </motion.div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Step Dots & Footer Controls */}
            <div className="px-6 py-4 bg-gray-50/90 dark:bg-[#08152B] border-t border-gray-100 dark:border-[#1B335C] flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-1.5">
                <LayoutGroup id="tour-step-indicators">
                  {TOUR_STEPS.map((step, idx) => {
                    const isActive = idx === currentStepIndex;
                    const isPassed = idx < currentStepIndex;

                    return (
                      <motion.button
                        key={idx}
                        type="button"
                        onClick={() => handleJumpToStep(idx)}
                        aria-label={`Go to step ${idx + 1}: ${step.title}`}
                        whileHover={{ scale: 1.2 }}
                        whileTap={{ scale: 0.9 }}
                        transition={{ type: 'spring', stiffness: 450, damping: 25 }}
                        className="relative h-6 flex items-center justify-center p-1 rounded-full cursor-pointer group"
                      >
                        {isActive ? (
                          <motion.div
                            layoutId="activePillIndicator"
                            className="w-7 h-2.5 bg-gradient-to-r from-[#00B2FF] to-[#006AC1] rounded-full"
                            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                          />
                        ) : (
                          <div
                            className={`h-2 w-2 rounded-full transition-colors ${
                              isPassed
                                ? 'bg-[#7FA3D8]/70 group-hover:bg-[#00B2FF]'
                                : 'bg-gray-300 dark:bg-slate-600 group-hover:bg-gray-400 dark:group-hover:bg-slate-400'
                            }`}
                          />
                        )}
                      </motion.button>
                    );
                  })}
                </LayoutGroup>
              </div>

              <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                <AnimatePresence>
                  {!isFirst && (
                    <motion.button
                      type="button"
                      initial={{ opacity: 0, scale: 0.9, x: 8 }}
                      animate={{ opacity: 1, scale: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0.9, x: 8 }}
                      whileHover={{ scale: 1.03, x: -2 }}
                      whileTap={{ scale: 0.95 }}
                      transition={{ type: 'spring', stiffness: 450, damping: 25 }}
                      onClick={handlePrev}
                      className="px-4 py-2.5 bg-white dark:bg-[#0B1B36] border border-gray-200 dark:border-[#1B335C] hover:bg-gray-50 dark:hover:bg-[#10264B] text-gray-700 dark:text-slate-200 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <ChevronLeft size={16} />
                      <span>Back</span>
                    </motion.button>
                  )}
                </AnimatePresence>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03, y: -1 }}
                  whileTap={{ scale: 0.95 }}
                  transition={{ type: 'spring', stiffness: 450, damping: 25 }}
                  onClick={handleNext}
                  className={`px-5 py-2.5 text-white text-xs font-bold rounded-xl shadow-md transition-colors flex items-center gap-2 cursor-pointer ml-auto sm:ml-0 ${
                    isLast
                      ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/25'
                      : 'bg-[#006AC1] hover:bg-[#0057A3] shadow-[#006AC1]/25'
                  }`}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {isLast ? (
                      <motion.div
                        key="get-started"
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.14 }}
                        className="flex items-center gap-1.5"
                      >
                        <span>Get Started</span>
                        <CheckCircle2 size={15} />
                      </motion.div>
                    ) : (
                      <motion.div
                        key="next-step"
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.14 }}
                        className="flex items-center gap-1.5"
                      >
                        <span>Next Step</span>
                        <ChevronRight size={15} />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
