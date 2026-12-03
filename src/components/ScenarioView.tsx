import React, { useState, useRef, useEffect } from 'react';
import { CalculationMode, CancellationInput, ProrationInput, ActiveCreditInput, OvertimeInput, Scenario } from '../types';
import {
  Play,
  Download,
  Upload,
  CheckCircle2,
  Info,
  RefreshCw,
  UserX,
  Layers,
  Search,
  Check,
  FileSpreadsheet,
  FileText,
  ChevronDown,
  Coins,
  Clock,
  Trash2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { exportScenariosToXLSX, exportScenariosToCSV, importScenariosFromFile } from '../utils/spreadsheet';

export const BUILT_IN_SCENARIOS: Scenario[] = [
  // ==========================================
  // PLAN PRORATION SCENARIOS
  // ==========================================
  {
    id: 'PRO-01',
    name: 'Part-Time ($1,295) to Full-Time ($2,295) Upgrade (28-Day Cycle)',
    category: 'Upgrade Proration',
    description: 'Part-time plan ($1,295 paid July 11) covering July 9 to Aug 5 (28-day cycle, 20 working days). Full-time ($2,295) effective July 28. 13 working days used ($841.75 @ $64.75/day), $453.25 part-time credit applied. One-time invoice: $1,841.75. Recurring billing starts Aug 22.',
    mode: 'proration',
    inputs: {
      clientName: 'Acme Corp (Benchmark Upgrade - 28 Days)',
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
    },
    expectedRefund: 0,
    expectedPayment: 1841.75
  },
  {
    id: 'PRO-01B',
    name: 'Part-Time ($1,295) to Full-Time ($2,295) Upgrade (30-Day Cycle)',
    category: 'Upgrade Proration',
    description: 'Part-time plan ($1,295 paid July 11) covering July 9 to Aug 7 (30-day cycle, 22 working days). Full-time ($2,295) effective July 28. 13 working days used ($765.18 @ $58.86/day), $529.82 credit applied. One-time invoice: $1,765.18. Recurring billing starts Aug 24.',
    mode: 'proration',
    inputs: {
      clientName: 'Acme Corp (Benchmark Upgrade - 30 Days)',
      currentPlanRate: 1295,
      newPlanRate: 2295,
      lastPaymentDate: '2026-07-11',
      coverageStart: '2026-07-09',
      billingCycleDays: 30,
      workingDaysInCycle: 22,
      planChangeEffectiveDate: '2026-07-28',
      coverageEndMethod: 'Calculated',
      actualCoverageEndOverride: '',
      creditsOnFile: 0
    },
    expectedRefund: 0,
    expectedPayment: 1765.18
  },
  {
    id: 'PRO-02',
    name: 'Starter ($995) to Dedicated Assistant ($1,995) Mid-Cycle Upgrade',
    category: 'Upgrade Proration',
    description: 'Starter plan ($995 paid Aug 1) covering Aug 3 to Aug 30 (28-day cycle, 20 working days). Upgrading to Dedicated Assistant ($1,995) on Aug 17. 10 working days on old plan ($497.50 @ $49.75/day), $497.50 credit applied. One-time invoice: $1,497.50.',
    mode: 'proration',
    inputs: {
      clientName: 'Beacon Real Estate',
      currentPlanRate: 995,
      newPlanRate: 1995,
      lastPaymentDate: '2026-08-01',
      coverageStart: '2026-08-03',
      billingCycleDays: 28,
      workingDaysInCycle: 20,
      planChangeEffectiveDate: '2026-08-17',
      coverageEndMethod: 'Calculated',
      actualCoverageEndOverride: '',
      creditsOnFile: 0
    },
    expectedRefund: 0,
    expectedPayment: 1497.50
  },
  {
    id: 'PRO-03',
    name: 'Early Cycle Upgrade with $150 Client Credit Offset',
    category: 'Upgrade Proration',
    description: 'Current plan $1,495 paid Sep 1, upgrading to Premium $2,895 on Sep 8 (5 working days used @ $74.75/day = $373.75). Remaining credit $1,121.25 plus $150 credit on file applied. One-time invoice: $1,623.75.',
    mode: 'proration',
    inputs: {
      clientName: 'Horizon Creative Studio',
      currentPlanRate: 1495,
      newPlanRate: 2895,
      lastPaymentDate: '2026-09-01',
      coverageStart: '2026-09-01',
      billingCycleDays: 28,
      workingDaysInCycle: 20,
      planChangeEffectiveDate: '2026-09-08',
      coverageEndMethod: 'Calculated',
      actualCoverageEndOverride: '',
      creditsOnFile: 150
    },
    expectedRefund: 0,
    expectedPayment: 1623.75
  },

  // ==========================================
  // CANCELLATION SCENARIOS
  // ==========================================
  {
    id: 'CAN-01',
    name: 'Mid-Cycle Termination with $43.66 Processing Fee (28-Day Cycle)',
    category: 'Cancellation Tie-Up',
    description: 'Plan $1,495 paid July 8, coverage July 9 to Aug 5 (28-day cycle, 20 working days). Last working day July 17 (7 working days worked @ $74.75/day = $523.25). Gross refund $971.75 less $43.66 processing fee = $928.09 final refund.',
    mode: 'cancellation',
    inputs: {
      clientName: 'Beta Logistics (Benchmark Cancellation - 28 Days)',
      paymentAmount: 1495,
      lastPaymentDate: '2026-07-08',
      coverageStart: '2026-07-09',
      billingCycleDays: 28,
      workingDaysInCycle: 20,
      lastWorkingDay: '2026-07-17',
      coverageEndMethod: 'Override',
      actualCoverageEndOverride: '2026-07-17',
      noticeStart: '2026-07-17',
      noticePeriodDays: 30,
      processingFee: 43.66,
      creditsOnFile: 0,
      calculationMethod: 'Working Days'
    },
    expectedRefund: 928.09,
    expectedPayment: 0
  },
  {
    id: 'CAN-01B',
    name: 'Mid-Cycle Termination with $43.66 Processing Fee (30-Day Cycle)',
    category: 'Cancellation Tie-Up',
    description: 'Plan $1,495 paid July 8, coverage July 9 to Aug 7 (30-day cycle, 22 working days). Last working day July 17 (7 working days worked @ $67.95/day = $475.65). Gross refund $1,019.35 less $43.66 processing fee = $975.69 final refund.',
    mode: 'cancellation',
    inputs: {
      clientName: 'Beta Logistics (Benchmark Cancellation - 30 Days)',
      paymentAmount: 1495,
      lastPaymentDate: '2026-07-08',
      coverageStart: '2026-07-09',
      billingCycleDays: 30,
      workingDaysInCycle: 22,
      lastWorkingDay: '2026-07-17',
      coverageEndMethod: 'Override',
      actualCoverageEndOverride: '2026-07-17',
      noticeStart: '2026-07-17',
      noticePeriodDays: 30,
      processingFee: 43.66,
      creditsOnFile: 0,
      calculationMethod: 'Working Days'
    },
    expectedRefund: 975.69,
    expectedPayment: 0
  },
  {
    id: 'CAN-02',
    name: '30-Day Notice Settlement - Bob ($2,195.00 Plan)',
    category: 'Cancellation Tie-Up',
    description: 'Monthly service fee $2,195.00 billed on the 13th (June 13 to July 12, 2025). 30-day cancellation notice given June 8, setting service end date to July 8. Daily rate $99.77 ($2,195 ÷ 22 business days). 18 business days used ($1,795.86 value), 3 unused business days (July 9–12). Refund due to client: $299.31.',
    mode: 'cancellation',
    inputs: {
      clientName: 'Bob (30-Day Notice Settlement)',
      paymentAmount: 2195,
      lastPaymentDate: '2025-06-13',
      coverageStart: '2025-06-13',
      billingCycleDays: 30,
      workingDaysInCycle: 22,
      lastWorkingDay: '2025-07-08',
      coverageEndMethod: 'Override',
      actualCoverageEndOverride: '2025-07-08',
      noticeStart: '2025-06-08',
      noticePeriodDays: 30,
      processingFee: 0,
      creditsOnFile: 0,
      calculationMethod: 'Working Days'
    },
    expectedRefund: 299.31,
    expectedPayment: 1895.69
  },

  // ==========================================
  // ACTIVE REFUND / ACCOUNT CREDIT SCENARIOS
  // ==========================================
  {
    id: 'ACT-01',
    name: '3-Day Service Credit on $1,495 Retainer (28-Day Cycle)',
    category: 'Active Account Credit',
    description: 'Active Full-Time plan ($1,495, 20 working days, $74.75/day). Crediting 3 days due to scheduled maintenance downtime. Net credit due: $224.25 applied directly to Invoice Credit Balance.',
    mode: 'active_credit',
    inputs: {
      clientName: 'Apex Health Systems',
      billingCycleDays: 28,
      workingDaysInCycle: 20,
      planRatePaid: 1495,
      creditUnitType: 'Days',
      quantityToCredit: 3,
      shiftType: 'Full-Time',
      destination: 'Invoice Credit Balance',
      processingFee: 0
    },
    expectedRefund: 224.25,
    expectedPayment: 0
  },
  {
    id: 'ACT-02',
    name: '16-Hour Direct Cash Refund ($2,295 Plan, 30-Day Cycle)',
    category: 'Active Account Credit',
    description: 'Full-Time plan ($2,295 paid, 22 working days = $104.32/day, $13.04/hr). Crediting 16 hours of unused support via Direct Cash Refund less $15.00 processing fee. Final refund: $193.64.',
    mode: 'active_credit',
    inputs: {
      clientName: 'Quantum Media Corp',
      billingCycleDays: 30,
      workingDaysInCycle: 22,
      planRatePaid: 2295,
      creditUnitType: 'Hours',
      quantityToCredit: 16,
      shiftType: 'Full-Time',
      destination: 'Direct Refund (Cash)',
      processingFee: 15.00
    },
    expectedRefund: 193.64,
    expectedPayment: 0
  },

  // ==========================================
  // OVERTIME (OT) SCENARIOS
  // ==========================================
  {
    id: 'OT-01',
    name: 'Standard Overtime Settlement (8 Regular OT + 4 Holiday OT)',
    category: 'Overtime Calculation',
    description: 'Base plan $1,495 (20 working days, 8h shift = $9.34/hr base rate). 8.0 Regular OT hours (1.5x = $14.02/hr = $112.13) and 4.0 Holiday OT hours (2.0x = $18.69/hr = $74.75). Total OT Invoiced: $186.88.',
    mode: 'overtime',
    inputs: {
      clientName: 'TechFlow Labs',
      billingCycleDays: 28,
      workingDaysInCycle: 20,
      basePlanRate: 1495,
      shiftType: 'Full-Time',
      regularOtRateType: '150%',
      regularOtHours: 8,
      holidayOtHours: 4
    },
    expectedRefund: 0,
    expectedPayment: 186.88
  },
  {
    id: 'OT-02',
    name: 'Part-Time Overtime Run (12 Regular OT Hours on $1,295 Plan)',
    category: 'Overtime Calculation',
    description: 'Part-time plan $1,295 (20 working days, 4h shift = $16.19/hr base rate). 12.0 Regular OT hours (1.5x = $24.28/hr = $291.38). Total OT Invoiced: $291.38.',
    mode: 'overtime',
    inputs: {
      clientName: 'Vanguard Retail Ventures',
      billingCycleDays: 28,
      workingDaysInCycle: 20,
      basePlanRate: 1295,
      shiftType: 'Part-Time',
      regularOtRateType: '150%',
      regularOtHours: 12,
      holidayOtHours: 0
    },
    expectedRefund: 0,
    expectedPayment: 291.38
  },
  {
    id: 'OT-03',
    name: 'Legacy Account Overtime (10.0 Hours @ 100% Straight Rate)',
    category: 'Overtime Calculation',
    description: 'Legacy client agreement billed at 100% straight-time base rate (1.0x). Base plan $1,495 (20 working days, 8h shift = $9.34/hr). 10.0 regular OT hours selected with 100% legacy rate = $93.40. Total OT Invoiced: $93.40.',
    mode: 'overtime',
    inputs: {
      clientName: 'Heritage Capital Partners',
      billingCycleDays: 28,
      workingDaysInCycle: 20,
      basePlanRate: 1495,
      shiftType: 'Full-Time',
      regularOtRateType: '100%',
      regularOtHours: 10,
      holidayOtHours: 0
    },
    expectedRefund: 0,
    expectedPayment: 93.40
  }
];

interface ScenarioViewProps {
  customScenarios: Scenario[];
  onImportScenarios: (imported: Scenario[]) => void;
  onDeleteCustomScenario: (id: string) => void;
  setCancellation: (c: CancellationInput) => void;
  setProration: (p: ProrationInput) => void;
  setActiveCredit: (a: ActiveCreditInput) => void;
  setOvertime: (o: OvertimeInput) => void;
  setMode: (m: CalculationMode) => void;
  navigateTab: (tab: 'calculator') => void;
}

export function ScenarioView({
  customScenarios,
  onImportScenarios,
  onDeleteCustomScenario,
  setCancellation,
  setProration,
  setActiveCredit,
  setOvertime,
  setMode,
  navigateTab
}: ScenarioViewProps) {
  const scenarios = [...customScenarios, ...BUILT_IN_SCENARIOS];

  const [activeFilter, setActiveFilter] = useState<'all' | 'proration' | 'cancellation' | 'active_credit' | 'overtime'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const exportDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (exportDropdownRef.current && !exportDropdownRef.current.contains(event.target as Node)) {
        setIsExportMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleLoad = (scenario: Scenario) => {
    setMode(scenario.mode);
    if (scenario.mode === 'cancellation') {
      setCancellation(scenario.inputs as CancellationInput);
    } else if (scenario.mode === 'proration') {
      setProration(scenario.inputs as ProrationInput);
    } else if (scenario.mode === 'active_credit') {
      const inp = scenario.inputs;
      const billingCycleDays = inp.billingCycleDays === 30 ? 30 : 28;
      setActiveCredit({
        clientName: inp.clientName || '',
        billingCycleDays,
        workingDaysInCycle: Number(inp.workingDaysInCycle) || (billingCycleDays === 28 ? 20 : 22),
        planRatePaid: Math.max(0, Number(inp.planRatePaid) || 0),
        creditUnitType: inp.creditUnitType === 'Hours' ? 'Hours' : 'Days',
        quantityToCredit: Math.max(0, Number(inp.quantityToCredit) || 0),
        shiftType: inp.shiftType === 'Part-Time' ? 'Part-Time' : 'Full-Time',
        destination: inp.destination === 'Direct Refund (Cash)' ? 'Direct Refund (Cash)' : 'Invoice Credit Balance',
        processingFee: Math.max(0, Number(inp.processingFee) || 0)
      });
    } else if (scenario.mode === 'overtime') {
      setOvertime(scenario.inputs as OvertimeInput);
    }
    setLoadedId(scenario.id);
    navigateTab('calculator');
  };

  const filteredScenarios = scenarios.filter(s => {
    if (activeFilter !== 'all' && s.mode !== activeFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        (s.inputs.clientName || '').toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        (s.description || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const prorationCount = scenarios.filter(s => s.mode === 'proration').length;
  const cancellationCount = scenarios.filter(s => s.mode === 'cancellation').length;
  const activeCreditCount = scenarios.filter(s => s.mode === 'active_credit').length;
  const overtimeCount = scenarios.filter(s => s.mode === 'overtime').length;

  const handleExportXLSX = () => {
    exportScenariosToXLSX(scenarios, 'Proximity_Settlement_Scenarios.xlsx');
  };

  const handleExportCSV = () => {
    exportScenariosToCSV(scenarios, 'Proximity_Settlement_Scenarios.csv');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const imported = await importScenariosFromFile(file);
      if (imported.length > 0) {
        onImportScenarios(imported.map(s => ({ ...s, isCustom: true })));
        setImportStatus(`Successfully imported ${imported.length} scenarios from ${file.name}.`);
        setTimeout(() => setImportStatus(null), 4000);
      } else {
        setImportStatus(`No valid scenarios found in ${file.name}.`);
        setTimeout(() => setImportStatus(null), 4000);
      }
    } catch (err) {
      console.error('Failed to import file', err);
      setImportStatus('Error importing file. Please ensure it is a valid .xlsx or .csv.');
      setTimeout(() => setImportStatus(null), 4000);
    }

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const formatMoney = (val: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);

  const filterButtons = [
    { id: 'all' as const, label: `All (${scenarios.length})`, icon: Layers, activeClass: 'bg-[#001736] dark:bg-[#006AC1] text-white' },
    { id: 'proration' as const, label: `Proration (${prorationCount})`, icon: RefreshCw, activeClass: 'bg-[#006AC1] text-white' },
    { id: 'cancellation' as const, label: `Cancellation (${cancellationCount})`, icon: UserX, activeClass: 'bg-amber-700 text-white' },
    { id: 'active_credit' as const, label: `Active Credit (${activeCreditCount})`, icon: Coins, activeClass: 'bg-emerald-700 text-white' },
    { id: 'overtime' as const, label: `Overtime (${overtimeCount})`, icon: Clock, activeClass: 'bg-indigo-700 text-white' }
  ];

  return (
    <div className="max-w-5xl mx-auto w-full space-y-6">
      {/* Top Banner with XLSX & CSV Import/Export */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.2, 0, 0, 1] }}
        className="bg-[#001736] dark:bg-[#091830] text-white p-6 sm:p-7 rounded-3xl border border-[#123666] dark:border-[#1B335C] shadow-sm flex flex-col lg:flex-row justify-between items-start lg:items-center gap-5 relative"
      >
        <div className="space-y-1.5 relative z-10">
          <div className="flex items-center gap-2 text-xs text-sky-300 font-semibold">
            <span>Benchmark Library</span>
            <span className="text-white/30" aria-hidden="true">·</span>
            <span className="tabular-nums">{scenarios.length} Scenarios</span>
            {customScenarios.length > 0 && (
              <>
                <span className="text-white/30" aria-hidden="true">·</span>
                <span className="text-emerald-300 tabular-nums">{customScenarios.length} Saved Locally</span>
              </>
            )}
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight font-display text-balance">
            Settlement Scenario Matrix
          </h2>
          <p className="text-xs text-sky-100/80 max-w-2xl leading-relaxed">
            Select <strong>Load Scenario</strong> to populate the calculator with verified operational benchmarks or your own saved client calculations.
          </p>
        </div>

        {/* Action Buttons: Import & Export Dropdown */}
        <div className="flex items-center gap-2 flex-wrap shrink-0 relative z-20">
          <input
            type="file"
            accept=".xlsx, .xls, .csv"
            className="hidden"
            ref={fileInputRef}
            onChange={handleImport}
          />
          <motion.button
            type="button"
            whileHover={{ scale: 1.02, y: -1 }}
            whileTap={{ scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 450, damping: 26 }}
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3.5 py-2.5 bg-white/10 hover:bg-white/15 text-white border border-white/15 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="Import scenarios from Excel (.xlsx) or CSV"
          >
            <Upload size={14} />
            <span>Import (.xlsx / .csv)</span>
          </motion.button>

          <div className="relative" ref={exportDropdownRef}>
            <motion.button
              type="button"
              whileHover={{ scale: 1.02, y: -1 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 450, damping: 26 }}
              onClick={() => setIsExportMenuOpen(prev => !prev)}
              className="flex items-center gap-1.5 px-4 py-2.5 bg-white text-[#001736] hover:bg-sky-50 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Export scenarios as XLSX or CSV"
              aria-expanded={isExportMenuOpen}
              aria-haspopup="true"
            >
              <Download size={14} className="text-[#006AC1]" />
              <span>Export</span>
              <motion.span
                animate={{ rotate: isExportMenuOpen ? 180 : 0 }}
                transition={{ type: 'spring', stiffness: 400, damping: 26 }}
                className="inline-flex"
              >
                <ChevronDown size={14} className="text-gray-500" />
              </motion.span>
            </motion.button>

            <AnimatePresence>
              {isExportMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 4 }}
                  transition={{ type: 'spring', stiffness: 450, damping: 30 }}
                  className="absolute right-0 mt-2 w-56 bg-white dark:bg-[#0B1B36] rounded-2xl shadow-xl border border-gray-200 dark:border-[#1B335C] p-1.5 z-50"
                >
                  <div className="px-3 py-1.5 text-[11px] font-bold text-gray-400 dark:text-slate-500">
                    Export format
                  </div>

                  <motion.button
                    type="button"
                    whileHover={{ x: 2 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      handleExportXLSX();
                      setIsExportMenuOpen(false);
                    }}
                    className="w-full px-3 py-2.5 flex items-center gap-2.5 text-left rounded-xl text-xs font-bold text-[#0A2A5E] dark:text-slate-100 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
                  >
                    <div className="p-1.5 bg-emerald-100/80 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400 rounded-lg shrink-0">
                      <FileSpreadsheet size={15} />
                    </div>
                    <div>
                      <div className="font-bold text-gray-900 dark:text-white">Excel Workbook (.xlsx)</div>
                      <div className="text-[11px] font-normal text-gray-500 dark:text-slate-400">Multi-sheet audit workbook</div>
                    </div>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileHover={{ x: 2 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      handleExportCSV();
                      setIsExportMenuOpen(false);
                    }}
                    className="w-full px-3 py-2.5 flex items-center gap-2.5 text-left rounded-xl text-xs font-bold text-[#0A2A5E] dark:text-slate-100 hover:bg-sky-50 dark:hover:bg-[#0F2A4F] transition-colors cursor-pointer"
                  >
                    <div className="p-1.5 bg-sky-100/80 dark:bg-[#0F2A4F] text-[#006AC1] dark:text-[#38B6FF] rounded-lg shrink-0">
                      <FileText size={15} />
                    </div>
                    <div>
                      <div className="font-bold text-gray-900 dark:text-white">CSV File (.csv)</div>
                      <div className="text-[11px] font-normal text-gray-500 dark:text-slate-400">Comma-separated table</div>
                    </div>
                  </motion.button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>

      {/* Import Notification Banner */}
      <AnimatePresence>
        {importStatus && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.99 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-200 px-4 py-3 rounded-2xl text-xs font-semibold flex items-center justify-between"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{importStatus}</span>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => setImportStatus(null)}
              className="text-emerald-700 dark:text-emerald-300 hover:text-emerald-950 dark:hover:text-white text-xs font-bold cursor-pointer"
            >
              Dismiss
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter Tabs & Search Bar */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: 0.04, ease: [0.2, 0, 0, 1] }}
        className="bg-white dark:bg-[#0B1B36] p-4 rounded-2xl border border-gray-200/80 dark:border-[#1B335C] flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-3"
      >
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {filterButtons.map((btn) => {
            const Icon = btn.icon;
            const active = activeFilter === btn.id;
            return (
              <motion.button
                key={btn.id}
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 460, damping: 28 }}
                onClick={() => setActiveFilter(btn.id)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  active
                    ? btn.activeClass
                    : 'bg-gray-50 dark:bg-[#08152B] hover:bg-gray-100 dark:hover:bg-[#10264B] text-gray-600 dark:text-slate-300 border border-gray-200 dark:border-[#1B335C]'
                }`}
              >
                <Icon size={13} />
                <span className="tabular-nums">{btn.label}</span>
              </motion.button>
            );
          })}
        </div>

        <div className="relative min-w-[230px]">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search scenarios or clients..."
            className="w-full pl-9 pr-3 py-2 bg-gray-50 dark:bg-[#08152B] border border-gray-200 dark:border-[#1F3A68] rounded-xl text-xs font-medium text-[#0A2A5E] dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#0D2142] focus:border-[#00B2FF] focus:ring-2 focus:ring-[#00B2FF]/20 outline-none transition-colors"
          />
        </div>
      </motion.div>

      {/* Scenarios Cards Grid */}
      <motion.div layout className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <AnimatePresence mode="popLayout">
          {filteredScenarios.map((s, idx) => {
            const isCancel = s.mode === 'cancellation';
            const isProration = s.mode === 'proration';
            const isActiveCredit = s.mode === 'active_credit';
            const isOvertime = s.mode === 'overtime';
            const isLoaded = loadedId === s.id;
            const isPrimary = s.id === 'PRO-01' || s.id === 'CAN-01' || s.id === 'ACT-01' || s.id === 'OT-01';

            const categoryColor = isCancel
              ? 'text-amber-700 dark:text-amber-400'
              : isActiveCredit
                ? 'text-emerald-700 dark:text-emerald-400'
                : isOvertime
                  ? 'text-indigo-700 dark:text-indigo-400'
                  : 'text-[#006AC1] dark:text-[#38B6FF]';

            const showRefundResult =
              isCancel
                ? (s.expectedRefund || 0) > 0
                : isProration
                  ? (s.expectedRefund || 0) > 0 && !(s.expectedPayment || 0)
                  : isActiveCredit;

            return (
              <motion.div
                key={s.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{
                  duration: 0.24,
                  delay: Math.min(idx * 0.03, 0.2),
                  ease: [0.2, 0, 0, 1]
                }}
                whileHover={{ y: -2 }}
                className={`bg-white dark:bg-[#0B1B36] rounded-2xl p-6 border transition-colors flex flex-col justify-between ${
                  s.isCustom
                    ? 'border-[#00B2FF]/50 dark:border-[#00B2FF]/45'
                    : isPrimary
                      ? 'border-[#006AC1]/30 dark:border-[#245394]'
                      : 'border-gray-200/80 dark:border-[#1B335C]'
                }`}
              >
                <div className="space-y-3">
                  {/* Clean Unboxed Metadata Row */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center flex-wrap gap-1.5 text-xs">
                      <span className="font-mono font-bold text-gray-500 dark:text-slate-400">{s.id}</span>
                      <span className="text-gray-300 dark:text-slate-600" aria-hidden="true">·</span>
                      <span className={`font-bold ${categoryColor}`}>{s.category}</span>
                      {isPrimary && (
                        <>
                          <span className="text-gray-300 dark:text-slate-600" aria-hidden="true">·</span>
                          <span className="text-gray-500 dark:text-slate-400 font-semibold">Primary Benchmark</span>
                        </>
                      )}
                      {s.isCustom && (
                        <>
                          <span className="text-gray-300 dark:text-slate-600" aria-hidden="true">·</span>
                          <span className="text-[#006AC1] dark:text-[#38B6FF] font-semibold">Saved Custom</span>
                        </>
                      )}
                    </div>

                    {s.isCustom && (
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.08 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => onDeleteCustomScenario(s.id)}
                        className="p-1.5 rounded-lg text-gray-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                        title="Delete saved scenario"
                        aria-label={`Delete scenario ${s.name}`}
                      >
                        <Trash2 size={14} />
                      </motion.button>
                    )}
                  </div>

                  <h3 className="text-base font-bold text-[#0A2A5E] dark:text-white leading-snug font-display">
                    {s.name}
                  </h3>

                  {s.description && (
                    <p className="text-xs text-gray-600 dark:text-slate-300 leading-relaxed">
                      {s.description}
                    </p>
                  )}

                  {/* Key Metrics Hairline Row */}
                  <div className="grid grid-cols-2 gap-4 pt-3 border-t border-gray-100 dark:border-[#1B335C]">
                    <div>
                      <span className="text-[11px] font-semibold text-gray-400 dark:text-slate-500 block">Expected Result</span>
                      <span
                        className={`text-sm font-bold block mt-0.5 font-display tabular-nums ${
                          showRefundResult
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-[#006AC1] dark:text-[#38B6FF]'
                        }`}
                      >
                        {isCancel &&
                          ((s.expectedRefund || 0) > 0
                            ? `${formatMoney(s.expectedRefund || 0)} Refund`
                            : `${formatMoney(s.expectedPayment || 0)} Balance Due`)}
                        {isProration &&
                          ((s.expectedRefund || 0) > 0 && !(s.expectedPayment || 0)
                            ? `${formatMoney(s.expectedRefund || 0)} Credit`
                            : `${formatMoney(s.expectedPayment || 0)} Adjustment`)}
                        {isActiveCredit && `${formatMoney(s.expectedRefund || 0)} Credit`}
                        {isOvertime && `${formatMoney(s.expectedPayment || 0)} OT Due`}
                      </span>
                    </div>

                    <div>
                      <span className="text-[11px] font-semibold text-gray-400 dark:text-slate-500 block">Basis &amp; Cycle</span>
                      <span className="text-xs font-bold text-gray-700 dark:text-slate-200 block mt-0.5 tabular-nums">
                        {s.inputs.workingDaysInCycle || 20} working days · {s.inputs.billingCycleDays || 28}d cycle
                      </span>
                    </div>
                  </div>
                </div>

                {/* Footer Action */}
                <div className="pt-4 mt-4 border-t border-gray-100 dark:border-[#1B335C] flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-gray-500 dark:text-slate-400 truncate">
                    Client: <strong className="text-[#0A2A5E] dark:text-slate-100">{s.inputs.clientName}</strong>
                  </span>

                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.95 }}
                    transition={{ type: 'spring', stiffness: 450, damping: 26 }}
                    onClick={() => handleLoad(s)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isLoaded
                        ? 'bg-emerald-600 text-white'
                        : isPrimary || s.isCustom
                          ? 'bg-[#006AC1] hover:bg-[#0057A3] text-white'
                          : 'bg-[#001736] dark:bg-[#142D57] hover:bg-[#0A2A5E] dark:hover:bg-[#1C3D75] text-white'
                    }`}
                  >
                    {isLoaded ? <Check size={13} /> : <Play size={13} />}
                    <span>{isLoaded ? 'Loaded' : 'Load Scenario'}</span>
                  </motion.button>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </motion.div>

      <AnimatePresence>
        {filteredScenarios.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="bg-white dark:bg-[#0B1B36] rounded-2xl p-10 text-center border border-gray-200 dark:border-[#1B335C]"
          >
            <p className="text-sm font-semibold text-gray-500 dark:text-slate-400">
              No scenarios matched "{searchQuery}".
            </p>
            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => { setSearchQuery(''); setActiveFilter('all'); }}
              className="mt-3 px-4 py-2 bg-[#F0F8FF] dark:bg-[#0F2A4F] text-[#006AC1] dark:text-[#38B6FF] text-xs font-bold rounded-xl border border-[#7FA3D8]/30 dark:border-[#1E4478] cursor-pointer"
            >
              Clear Filters
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Information Note */}
      <div className="bg-white dark:bg-[#0B1B36] p-4 rounded-2xl border border-gray-200/80 dark:border-[#1B335C] flex items-center gap-3 text-xs text-gray-500 dark:text-slate-400">
        <Info size={16} className="text-[#006AC1] dark:text-[#38B6FF] shrink-0" />
        <p>
          <strong className="text-[#0A2A5E] dark:text-slate-200">Spreadsheet Integration:</strong> Export multi-sheet Excel workbooks (.xlsx) or CSV files, or import your own custom scenarios. Scenarios saved from the Calculator are stored in this browser.
        </p>
      </div>
    </div>
  );
}
