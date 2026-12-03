import React, { useState, useEffect, useMemo, useRef } from 'react';
import { CalculationMode, CancellationInput, ProrationInput, ActiveCreditInput, OvertimeInput, Scenario } from '../types';
import { calculateCancellation, calculateProration, calculateActiveCredit, calculateOvertime } from '../utils/calculator';
import { formatFriendlyDate, addDays, parseLocalDate } from '../utils/date';
import {
  UserX,
  RefreshCw,
  Clock,
  CheckCircle2,
  Circle,
  ListChecks,
  Copy,
  Check,
  Info,
  FileSpreadsheet,
  Coins,
  ChevronDown,
  RotateCcw,
  BookmarkPlus,
  AlertTriangle,
  MessageSquareText
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { exportCurrentCalculationToXLSX } from '../utils/spreadsheet';

interface CalculatorViewProps {
  mode: CalculationMode;
  setMode: React.Dispatch<React.SetStateAction<CalculationMode>> | ((m: CalculationMode) => void);
  cancellation: CancellationInput;
  setCancellation: React.Dispatch<React.SetStateAction<CancellationInput>>;
  proration: ProrationInput;
  setProration: React.Dispatch<React.SetStateAction<ProrationInput>>;
  activeCredit: ActiveCreditInput;
  setActiveCredit: React.Dispatch<React.SetStateAction<ActiveCreditInput>>;
  overtime: OvertimeInput;
  setOvertime: React.Dispatch<React.SetStateAction<OvertimeInput>>;
  onResetMode: (mode: CalculationMode) => void;
  onSaveScenario: (scenario: Scenario) => void;
}

const INPUT_CLASS =
  'w-full px-3.5 py-2.5 bg-gray-50 dark:bg-[#08152B] border border-gray-200 dark:border-[#1F3A68] rounded-xl text-xs font-semibold text-[#0A2A5E] dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:ring-2 focus:ring-[#00B2FF]/40 focus:border-[#00B2FF] focus:bg-white dark:focus:bg-[#0D2142] outline-none transition-colors';

const MONEY_INPUT_CLASS =
  'w-full pl-7 pr-3 py-2.5 bg-gray-50 dark:bg-[#08152B] border border-gray-200 dark:border-[#1F3A68] rounded-xl text-xs font-semibold text-[#0A2A5E] dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 tabular-nums focus:ring-2 focus:ring-[#00B2FF]/40 focus:border-[#00B2FF] focus:bg-white dark:focus:bg-[#0D2142] outline-none transition-colors';

interface NumericInputProps {
  id?: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  allowDecimals?: boolean;
  emptyWhenZero?: boolean;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
}

function formatNumericValue(value: number, emptyWhenZero: boolean): string {
  if (!Number.isFinite(value)) return '';
  if (emptyWhenZero && value === 0) return '';
  return String(value);
}

function NumericInput({
  id,
  value,
  onChange,
  min = 0,
  max,
  allowDecimals = true,
  emptyWhenZero = true,
  placeholder,
  className,
  ariaLabel
}: NumericInputProps) {
  const safeValue = Number.isFinite(value) ? value : 0;
  const [draft, setDraft] = useState<string>(() => formatNumericValue(safeValue, emptyWhenZero));
  const isFocusedRef = useRef(false);

  useEffect(() => {
    if (!isFocusedRef.current) {
      setDraft(formatNumericValue(safeValue, emptyWhenZero));
    }
  }, [safeValue, emptyWhenZero]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[$,\s]/g, '');
    const pattern = allowDecimals ? /^\d*\.?\d*$/ : /^\d*$/;
    if (!pattern.test(raw)) return;

    setDraft(raw);

    if (raw === '' || raw === '.') {
      onChange(min > 0 ? min : 0);
      return;
    }

    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return;

    let next = parsed;
    if (next < min) next = min;
    if (max !== undefined && next > max) next = max;
    onChange(next);
  };

  const handleFocus = () => {
    isFocusedRef.current = true;
  };

  const handleBlur = () => {
    isFocusedRef.current = false;
    if (draft === '' || draft === '.') {
      const fallback = min > 0 ? min : 0;
      if (fallback !== safeValue) {
        onChange(fallback);
      }
      setDraft(formatNumericValue(fallback, emptyWhenZero));
      return;
    }

    const parsed = Number(draft);
    if (!Number.isFinite(parsed)) {
      const fallback = min > 0 ? min : 0;
      if (fallback !== safeValue) {
        onChange(fallback);
      }
      setDraft(formatNumericValue(fallback, emptyWhenZero));
      return;
    }

    let clamped = parsed;
    if (clamped < min) clamped = min;
    if (max !== undefined && clamped > max) clamped = max;
    if (clamped !== safeValue) {
      onChange(clamped);
    }
    setDraft(formatNumericValue(clamped, emptyWhenZero));
  };

  return (
    <input
      id={id}
      type="text"
      inputMode={allowDecimals ? 'decimal' : 'numeric'}
      value={draft}
      onChange={handleChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
      placeholder={placeholder}
      aria-label={ariaLabel}
      className={className}
    />
  );
}

export function CalculatorView({
  mode,
  setMode,
  cancellation,
  setCancellation,
  proration,
  setProration,
  activeCredit,
  setActiveCredit,
  overtime,
  setOvertime,
  onResetMode,
  onSaveScenario
}: CalculatorViewProps) {
  const [copied, setCopied] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [isMessagePreviewOpen, setIsMessagePreviewOpen] = useState(true);
  const [customMessageDraft, setCustomMessageDraft] = useState<string | null>(null);

  useEffect(() => {
    setCustomMessageDraft(null);
  }, [mode, cancellation, proration, activeCredit, overtime]);

  const handleCancelChange = <K extends keyof CancellationInput>(field: K, value: CancellationInput[K]) => {
    setCancellation(prev => ({ ...prev, [field]: value }));
  };

  const handleProrationChange = <K extends keyof ProrationInput>(field: K, value: ProrationInput[K]) => {
    setProration(prev => ({ ...prev, [field]: value }));
  };

  const handleActiveCreditChange = <K extends keyof ActiveCreditInput>(field: K, value: ActiveCreditInput[K]) => {
    setActiveCredit(prev => ({ ...prev, [field]: value }));
  };

  const handleOvertimeChange = <K extends keyof OvertimeInput>(field: K, value: OvertimeInput[K]) => {
    setOvertime(prev => ({ ...prev, [field]: value }));
  };

  const cancelResult = calculateCancellation(cancellation);
  const prorateResult = calculateProration(proration);
  const activeCreditResult = calculateActiveCredit(activeCredit);
  const overtimeResult = calculateOvertime(overtime);

  const formatMoney = (val: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);

  let cycleDays: 28 | 30 = 28;
  let workingDaysBase = 20;

  if (mode === 'cancellation') {
    cycleDays = cancellation.billingCycleDays;
    workingDaysBase = cancellation.workingDaysInCycle || (cycleDays === 28 ? 20 : 22);
  } else if (mode === 'proration') {
    cycleDays = proration.billingCycleDays;
    workingDaysBase = proration.workingDaysInCycle || (cycleDays === 28 ? 20 : 22);
  } else if (mode === 'active_credit') {
    cycleDays = activeCredit.billingCycleDays;
    workingDaysBase = activeCredit.workingDaysInCycle || (cycleDays === 28 ? 20 : 22);
  } else if (mode === 'overtime') {
    cycleDays = overtime.billingCycleDays;
    workingDaysBase = overtime.workingDaysInCycle || (cycleDays === 28 ? 20 : 22);
  }

  const isUpgrade = proration.newPlanRate > proration.currentPlanRate;
  const isDowngrade = proration.newPlanRate < proration.currentPlanRate;
  const prorationDirectionLabel = isUpgrade ? 'Plan Upgrade' : isDowngrade ? 'Plan Downgrade' : 'Plan Adjustment';

  // Inline Date & Input Validation Guardrails
  const validationWarnings = useMemo(() => {
    const warnings: string[] = [];

    if (mode === 'cancellation') {
      if (cancellation.paymentAmount <= 0) {
        warnings.push('Plan rate paid should be greater than $0.00.');
      }
      if (cancellation.coverageStart && cancelResult.effectiveCoverageEnd) {
        const startDt = parseLocalDate(cancellation.coverageStart);
        const effEndDt = parseLocalDate(cancelResult.effectiveCoverageEnd);
        if (effEndDt < startDt) {
          warnings.push('Last working day is earlier than the coverage start date.');
        }
      }
      if (cancellation.lastWorkingDay && cancelResult.calculatedCoverageEnd) {
        const lastDt = parseLocalDate(cancellation.lastWorkingDay);
        const calcEndDt = parseLocalDate(cancelResult.calculatedCoverageEnd);
        if (lastDt > calcEndDt) {
          warnings.push(
            `Last working day extends beyond the calculated cycle end (${formatFriendlyDate(cancelResult.calculatedCoverageEnd)}).`
          );
        }
      }
      if (cancellation.processingFee < 0 || cancellation.creditsOnFile < 0) {
        warnings.push('Processing fees and credits on file cannot be negative.');
      }
    } else if (mode === 'proration') {
      if (proration.currentPlanRate <= 0 || proration.newPlanRate <= 0) {
        warnings.push('Both current and new plan rates should be greater than $0.00.');
      }
      if (proration.coverageStart && proration.planChangeEffectiveDate) {
        const startDt = parseLocalDate(proration.coverageStart);
        const effDt = parseLocalDate(proration.planChangeEffectiveDate);
        if (effDt <= startDt) {
          warnings.push('New plan effective date should be after the coverage start date to prorate prior usage.');
        }
        if (prorateResult.calculatedCoverageEnd) {
          const calcEndDt = parseLocalDate(prorateResult.calculatedCoverageEnd);
          if (effDt > calcEndDt) {
            warnings.push(
              `New plan effective date falls after the current coverage window ends (${formatFriendlyDate(prorateResult.calculatedCoverageEnd)}).`
            );
          }
        }
      }
      if (proration.creditsOnFile < 0) {
        warnings.push('Credits on file cannot be negative.');
      }
    } else if (mode === 'active_credit') {
      if (activeCredit.planRatePaid <= 0) {
        warnings.push('Plan rate paid should be greater than $0.00.');
      }
      if (activeCredit.quantityToCredit <= 0) {
        warnings.push(`Enter a positive number of ${activeCredit.creditUnitType.toLowerCase()} to credit.`);
      }
      if (activeCredit.processingFee > activeCreditResult.grossCredit && activeCreditResult.grossCredit > 0) {
        warnings.push('Processing fee exceeds the gross credit; net settlement is capped at $0.00.');
      }
    } else if (mode === 'overtime') {
      if (overtime.basePlanRate <= 0) {
        warnings.push('Base plan rate should be greater than $0.00.');
      }
      if (overtime.regularOtHours <= 0 && overtime.holidayOtHours <= 0) {
        warnings.push('Enter Regular or Holiday overtime hours to compute a billable total.');
      }
    }

    return warnings;
  }, [
    mode,
    cancellation,
    proration,
    activeCredit,
    overtime,
    cancelResult.effectiveCoverageEnd,
    cancelResult.calculatedCoverageEnd,
    prorateResult.calculatedCoverageEnd,
    activeCreditResult.grossCredit
  ]);

  const currentClientName =
    mode === 'cancellation'
      ? cancellation.clientName
      : mode === 'proration'
        ? proration.clientName
        : mode === 'active_credit'
          ? activeCredit.clientName
          : overtime.clientName;

  const handleClientNameChange = (name: string) => {
    if (mode === 'cancellation') handleCancelChange('clientName', name);
    else if (mode === 'proration') handleProrationChange('clientName', name);
    else if (mode === 'active_credit') handleActiveCreditChange('clientName', name);
    else handleOvertimeChange('clientName', name);
  };

  const setCycleAndWorkingDays = (days: 28 | 30) => {
    const workingDays = days === 28 ? 20 : 22;
    if (mode === 'cancellation') {
      setCancellation(prev => ({ ...prev, billingCycleDays: days, workingDaysInCycle: workingDays }));
    } else if (mode === 'proration') {
      setProration(prev => ({ ...prev, billingCycleDays: days, workingDaysInCycle: workingDays }));
    } else if (mode === 'active_credit') {
      setActiveCredit(prev => ({ ...prev, billingCycleDays: days, workingDaysInCycle: workingDays }));
    } else if (mode === 'overtime') {
      setOvertime(prev => ({ ...prev, billingCycleDays: days, workingDaysInCycle: workingDays }));
    }
  };

  const handleWorkingDaysChange = (val: number) => {
    if (mode === 'cancellation') handleCancelChange('workingDaysInCycle', val);
    else if (mode === 'proration') handleProrationChange('workingDaysInCycle', val);
    else if (mode === 'active_credit') handleActiveCreditChange('workingDaysInCycle', val);
    else handleOvertimeChange('workingDaysInCycle', val);
  };

  const generatedMessage = useMemo(() => {
    if (mode === 'cancellation') {
      const finalLine =
        cancelResult.refundToClient > 0
          ? `Final refund: ${formatMoney(cancelResult.refundToClient)}`
          : `Final balance due: ${formatMoney(cancelResult.paymentDue)}`;

      return `Hello ${cancellation.clientName || 'Client'},

Thank you for your time with Proximity. I wanted to close the loop on your account and share the final tie-up for your records.

Here is the breakdown:

Plan: ${formatMoney(cancellation.paymentAmount)}
Last payment: ${cancellation.lastPaymentDate ? formatFriendlyDate(cancellation.lastPaymentDate) : 'On File'}
Coverage period: ${formatFriendlyDate(cancellation.coverageStart)} to ${formatFriendlyDate(cancelResult.calculatedCoverageEnd)}
Last working day: ${formatFriendlyDate(cancelResult.effectiveCoverageEnd)} (${formatFriendlyDate(cancellation.coverageStart)} to ${formatFriendlyDate(cancelResult.effectiveCoverageEnd)}, ${cancelResult.workingDaysWorked} working days)

Computation:

${formatMoney(cancellation.paymentAmount)} / ${workingDaysBase} working days = ${formatMoney(cancelResult.dailyRate)} per day
${formatMoney(cancelResult.dailyRate)} x ${cancelResult.workingDaysWorked} days worked = ${formatMoney(cancelResult.planUsedAmount)}
${formatMoney(cancellation.paymentAmount)} - ${formatMoney(cancelResult.planUsedAmount)} = ${formatMoney(cancelResult.grossRefund)}
${cancellation.processingFee > 0 ? `Less processing fee: ${formatMoney(cancellation.processingFee)}\n` : ''}${cancellation.creditsOnFile > 0 ? `Less credits on file: ${formatMoney(cancellation.creditsOnFile)}\n` : ''}${finalLine}`;
    } else if (mode === 'proration') {
      const creditsLine =
        proration.creditsOnFile > 0 ? ` - ${formatMoney(proration.creditsOnFile)} (credits on file)` : '';
      const hasNetCreditRefund = prorateResult.refundToClient > 0;
      const settlementLine = hasNetCreditRefund
        ? `Remaining credit / refund after adjustment: ${formatMoney(prorateResult.refundToClient)}`
        : `One-time adjustment after credit applied: ${formatMoney(proration.newPlanRate)} - ${formatMoney(prorateResult.remainingCredit)}${creditsLine} = ${formatMoney(prorateResult.oneTimeInvoiceAmount)}`;
      const closingPrompt = hasNetCreditRefund
        ? `If everything looks good and you have no questions, please reply to confirm and we will apply the remaining credit of ${formatMoney(prorateResult.refundToClient)} to your account. Happy to jump on a quick call if you would like to review anything.`
        : `If everything looks good and you have no questions, please reply to confirm and we will process the one-time adjustment of ${formatMoney(prorateResult.oneTimeInvoiceAmount)}. Happy to jump on a quick call if you would like to review anything.`;

      return `Hello ${proration.clientName || 'Client'},

Your previous plan was ${formatMoney(proration.currentPlanRate)}, last paid on ${proration.lastPaymentDate ? formatFriendlyDate(proration.lastPaymentDate) : 'On File'}, covering ${formatFriendlyDate(proration.coverageStart)} to ${formatFriendlyDate(prorateResult.calculatedCoverageEnd)}. Since your new plan (${formatMoney(proration.newPlanRate)}) took effect on ${formatFriendlyDate(proration.planChangeEffectiveDate)}, we prorated the unused portion of your prior coverage and applied it as a credit toward the new plan.

Here is the breakdown:

Prior plan used (${formatFriendlyDate(proration.coverageStart)} to ${formatFriendlyDate(addDays(parseLocalDate(proration.planChangeEffectiveDate), -1))}, ${prorateResult.daysOnOldPlan} working days): ${formatMoney(prorateResult.currentDailyRate)}/day x ${prorateResult.daysOnOldPlan} = ${formatMoney(prorateResult.oldPlanUsageValue)}
Remaining unused credit: ${formatMoney(proration.currentPlanRate)} - ${formatMoney(prorateResult.oldPlanUsageValue)} = ${formatMoney(prorateResult.remainingCredit)}
New plan rate: ${formatMoney(proration.newPlanRate)}
${settlementLine}

Going forward, your new plan coverage runs ${formatFriendlyDate(prorateResult.newCoverageStart)} to ${formatFriendlyDate(prorateResult.newCoverageEnd)}, and recurring billing of ${formatMoney(proration.newPlanRate)} begins on ${formatFriendlyDate(prorateResult.recurringBillingDate)} (two days before coverage ends).

${closingPrompt}`;
    } else if (mode === 'active_credit') {
      const feeLine =
        activeCreditResult.processingFee > 0
          ? `\nLess processing fee: ${formatMoney(activeCreditResult.processingFee)}`
          : '';
      return `Hello ${activeCredit.clientName || 'Client'},

Here is the summary of the account adjustment and credit for your active plan:

Plan: ${formatMoney(activeCredit.planRatePaid)} (${workingDaysBase} working days basis, ${activeCredit.shiftType} ${activeCreditResult.shiftHours} hrs/shift)
Rate Basis: ${formatMoney(activeCreditResult.dailyRate)}/day (${formatMoney(activeCreditResult.baseHourlyRate)}/hr)
Adjustment: ${activeCreditResult.quantity} ${activeCredit.creditUnitType} credited

Computation:
${
  activeCredit.creditUnitType === 'Days'
    ? `${formatMoney(activeCredit.planRatePaid)} / ${workingDaysBase} working days = ${formatMoney(activeCreditResult.dailyRate)} per day\n${activeCreditResult.quantity} days x ${formatMoney(activeCreditResult.dailyRate)}/day = ${formatMoney(activeCreditResult.grossCredit)} gross credit`
    : `${formatMoney(activeCreditResult.dailyRate)} / ${activeCreditResult.shiftHours} hrs = ${formatMoney(activeCreditResult.baseHourlyRate)} per hr\n${activeCreditResult.quantity} hrs x ${formatMoney(activeCreditResult.baseHourlyRate)}/hr = ${formatMoney(activeCreditResult.grossCredit)} gross credit`
}${feeLine}
Final Credit / Refund: ${formatMoney(activeCreditResult.netCreditRefund)} (Settled via ${activeCredit.destination})

Please let us know if you have any questions.`;
    } else {
      return `Hello ${overtime.clientName || 'Client'},

Here is the overtime settlement breakdown for extra hours logged during the billing cycle:

Plan: ${formatMoney(overtime.basePlanRate)} (${workingDaysBase} working days basis, ${overtime.shiftType} ${overtimeResult.shiftHours} hrs/shift)
Base Hourly Rate: ${formatMoney(overtime.basePlanRate)} / ${workingDaysBase} days / ${overtimeResult.shiftHours} hrs = ${formatMoney(overtimeResult.baseHourlyRate)}/hr

Overtime Breakdown:
• Regular Overtime (${(overtime.regularOtRateType || '150%') === '100%' ? '100% Straight Time / Legacy' : '150% Standard'}): ${overtimeResult.regularOtHours} hrs x ${formatMoney(overtimeResult.regularOtRate)}/hr (${formatMoney(overtimeResult.baseHourlyRate)} x ${overtimeResult.regularOtMultiplier}) = ${formatMoney(overtimeResult.regularOtAmount)}
• Holiday Overtime (200%): ${overtimeResult.holidayOtHours} hrs x ${formatMoney(overtimeResult.holidayOtRate)}/hr (${formatMoney(overtimeResult.baseHourlyRate)} x 2.0) = ${formatMoney(overtimeResult.holidayOtAmount)}

Total Overtime Due: ${formatMoney(overtimeResult.totalOtAmountDue)}

This amount will be included on your upcoming billing cycle. Please let us know if you need any additional timecard details.`;
    }
  }, [
    mode,
    cancellation,
    proration,
    activeCredit,
    overtime,
    cancelResult,
    prorateResult,
    activeCreditResult,
    overtimeResult,
    workingDaysBase
  ]);

  const effectiveMessage = customMessageDraft !== null ? customMessageDraft : generatedMessage;

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(effectiveMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleSaveCurrentScenario = () => {
    const clientLabel = (currentClientName || 'Untitled Client').trim();
    const suffix = String(Date.now()).slice(-4);

    let newScenario: Scenario;

    if (mode === 'cancellation') {
      newScenario = {
        id: `SAV-${suffix}`,
        name: `${clientLabel} — Cancellation (${cycleDays}d)`,
        category: 'Cancellation Tie-Up',
        description: `Plan ${formatMoney(cancellation.paymentAmount)} (${workingDaysBase} working days). ${cancelResult.workingDaysWorked} days worked; ${cancelResult.refundToClient > 0 ? `final refund ${formatMoney(cancelResult.refundToClient)}` : `balance due ${formatMoney(cancelResult.paymentDue)}`}.`,
        mode: 'cancellation',
        inputs: { ...cancellation },
        expectedRefund: cancelResult.refundToClient,
        expectedPayment: cancelResult.paymentDue,
        isCustom: true
      };
    } else if (mode === 'proration') {
      newScenario = {
        id: `SAV-${suffix}`,
        name: `${clientLabel} — ${prorationDirectionLabel} (${formatMoney(proration.currentPlanRate)} → ${formatMoney(proration.newPlanRate)})`,
        category: isDowngrade ? 'Downgrade Proration' : 'Upgrade Proration',
        description: `${prorateResult.daysOnOldPlan} working days used on prior plan (${formatMoney(prorateResult.remainingCredit)} credit applied). ${prorateResult.refundToClient > 0 ? `Net credit ${formatMoney(prorateResult.refundToClient)}` : `One-time adjustment ${formatMoney(prorateResult.oneTimeInvoiceAmount)}`}.`,
        mode: 'proration',
        inputs: { ...proration },
        expectedRefund: prorateResult.refundToClient,
        expectedPayment: prorateResult.oneTimeInvoiceAmount,
        isCustom: true
      };
    } else if (mode === 'active_credit') {
      newScenario = {
        id: `SAV-${suffix}`,
        name: `${clientLabel} — ${activeCredit.quantityToCredit} ${activeCredit.creditUnitType} Active Credit`,
        category: 'Active Account Credit',
        description: `Plan ${formatMoney(activeCredit.planRatePaid)} (${workingDaysBase}d, ${activeCredit.shiftType}). Net credit ${formatMoney(activeCreditResult.netCreditRefund)} via ${activeCredit.destination}.`,
        mode: 'active_credit',
        inputs: { ...activeCredit },
        expectedRefund: activeCreditResult.netCreditRefund,
        expectedPayment: 0,
        isCustom: true
      };
    } else {
      newScenario = {
        id: `SAV-${suffix}`,
        name: `${clientLabel} — Overtime (${overtime.regularOtHours}h Reg / ${overtime.holidayOtHours}h Hol)`,
        category: 'Overtime Calculation',
        description: `Base plan ${formatMoney(overtime.basePlanRate)} (${overtime.shiftType}, ${formatMoney(overtimeResult.baseHourlyRate)}/hr). Total OT due: ${formatMoney(overtimeResult.totalOtAmountDue)}.`,
        mode: 'overtime',
        inputs: { ...overtime },
        expectedRefund: 0,
        expectedPayment: overtimeResult.totalOtAmountDue,
        isCustom: true
      };
    }

    onSaveScenario(newScenario);
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2400);
  };

  let heroCategory = 'Cancellation Tie-Up';
  let heroHeading = 'Final Client Refund Due';
  let heroAmount = cancelResult.refundToClient;
  let heroSubtext = 'Direct Client Refund';
  let heroAmountLabel = 'Final Refund';
  let isPositiveRefund = cancelResult.refundToClient > 0;

  if (mode === 'cancellation') {
    heroCategory = 'Cancellation Tie-Up';
    if (cancelResult.refundToClient > 0) {
      heroHeading = 'Final Client Refund Due';
      heroAmount = cancelResult.refundToClient;
      heroSubtext = 'Direct Client Refund';
      heroAmountLabel = 'Final Refund';
      isPositiveRefund = true;
    } else {
      heroHeading = 'Balance Due from Client';
      heroAmount = cancelResult.paymentDue;
      heroSubtext = 'Payment Due';
      heroAmountLabel = 'Final Balance Due';
      isPositiveRefund = false;
    }
  } else if (mode === 'proration') {
    heroCategory = `Plan Proration · ${prorationDirectionLabel}`;
    if (prorateResult.refundToClient > 0) {
      heroHeading = 'Client Credit / Refund After Adjustment';
      heroAmount = prorateResult.refundToClient;
      heroSubtext = 'Remaining Account Credit';
      heroAmountLabel = 'Net Credit Due';
      isPositiveRefund = true;
    } else {
      heroHeading = 'One-Time Adjustment After Credit Applied';
      heroAmount = prorateResult.oneTimeInvoiceAmount;
      heroSubtext = 'Payable by Client';
      heroAmountLabel = 'One-Time Adjustment';
      isPositiveRefund = false;
    }
  } else if (mode === 'active_credit') {
    heroCategory = 'Active Account Adjustment';
    heroHeading = 'Total Credit / Refund Due';
    heroAmount = activeCreditResult.netCreditRefund;
    heroSubtext = activeCredit.destination;
    heroAmountLabel = 'Net Credit Due';
    isPositiveRefund = true;
  } else if (mode === 'overtime') {
    heroCategory = 'Overtime Settlement';
    heroHeading = 'Total Overtime Due';
    heroAmount = overtimeResult.totalOtAmountDue;
    heroSubtext = 'Billable Overtime Total';
    heroAmountLabel = 'Total OT Due';
    isPositiveRefund = false;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* LEFT PANEL: Controls & Input Parameters */}
      <aside className="lg:col-span-5 space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.2, 0, 0, 1] }}
          className="bg-white dark:bg-[#0B1B36] rounded-3xl p-6 sm:p-7 border border-gray-200/80 dark:border-[#1B335C] shadow-xs space-y-6"
        >
          <div className="border-b border-gray-100 dark:border-[#1B335C] pb-4 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#006AC1] dark:text-[#38B6FF] mb-0.5">Settlement Engine</p>
              <h2 className="text-xl font-black text-[#0A2A5E] dark:text-white tracking-tight font-display">
                Parameters &amp; Inputs
              </h2>
              <p className="text-xs text-gray-500 dark:text-slate-400 font-medium mt-0.5">
                Configure contract rates, billing cycles, and dates.
              </p>
            </div>

            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 460, damping: 26 }}
              onClick={() => onResetMode(mode)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-gray-500 dark:text-slate-300 hover:text-[#0A2A5E] dark:hover:text-white bg-gray-50 dark:bg-[#08152B] hover:bg-gray-100 dark:hover:bg-[#10264B] border border-gray-200 dark:border-[#1F3A68] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Reset current mode inputs to default values"
            >
              <RotateCcw size={13} />
              <span>Reset</span>
            </motion.button>
          </div>

          {/* Client Account / Name Input */}
          <div>
            <label className="block text-xs font-bold text-[#0A2A5E] dark:text-slate-200 mb-1">
              Client Account / Name
            </label>
            <input
              type="text"
              value={currentClientName}
              onChange={e => handleClientNameChange(e.target.value)}
              placeholder="e.g. Acme Corp / Bob"
              className={INPUT_CLASS}
            />
          </div>

          {/* 1. ADJUSTMENT TYPE TOGGLES (4 Operational Modes) */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#0A2A5E] dark:text-slate-200">
              1. Adjustment Type
            </label>
            <div className="grid grid-cols-2 gap-1.5 bg-gray-100/90 dark:bg-[#08152B] p-1.5 rounded-2xl border border-gray-200 dark:border-[#1B335C] relative">
              {[
                { id: 'cancellation' as const, label: 'Cancellation', icon: UserX },
                { id: 'proration' as const, label: 'Proration', icon: RefreshCw },
                { id: 'active_credit' as const, label: 'Active Credit', icon: Coins },
                { id: 'overtime' as const, label: 'Overtime (OT)', icon: Clock }
              ].map(item => {
                const Icon = item.icon;
                const active = mode === item.id;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    whileHover={{ scale: 1.015 }}
                    whileTap={{ scale: 0.96 }}
                    transition={{ type: 'spring', stiffness: 460, damping: 28 }}
                    onClick={() => setMode(item.id)}
                    className={`relative py-2.5 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer z-10 select-none transition-colors whitespace-nowrap ${
                      active
                        ? 'text-[#006AC1] dark:text-[#38B6FF]'
                        : 'text-gray-500 dark:text-slate-400 hover:text-[#0A2A5E] dark:hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.div
                        layoutId="activeModePill"
                        className="absolute inset-0 bg-white dark:bg-[#11284E] rounded-xl shadow-xs border border-gray-200/70 dark:border-[#244B85]"
                        style={{ zIndex: -1 }}
                        transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                      />
                    )}
                    <Icon size={14} className="shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* 2. BILLING CYCLE & WORKING DAYS */}
          <div className="space-y-3 pt-2 border-t border-gray-100 dark:border-[#1B335C]">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-[#0A2A5E] dark:text-slate-200">
                2. Billing Cycle &amp; Working Days
              </label>
              <span className="text-xs text-[#006AC1] dark:text-[#38B6FF] font-semibold tabular-nums">
                {workingDaysBase} working days
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { days: 28 as const, title: '28-Day Cycle', work: '20 working days', sub: '4 calendar weeks' },
                { days: 30 as const, title: '30-Day Cycle', work: '22 working days', sub: 'Calendar month' }
              ].map(opt => {
                const selected = cycleDays === opt.days;
                return (
                  <motion.button
                    key={opt.days}
                    type="button"
                    whileHover={{ scale: 1.02, y: -1 }}
                    whileTap={{ scale: 0.97 }}
                    transition={{ type: 'spring', stiffness: 450, damping: 28 }}
                    onClick={() => setCycleAndWorkingDays(opt.days)}
                    className={`text-left cursor-pointer border-2 rounded-2xl p-3.5 flex items-center justify-between text-xs font-bold transition-colors select-none ${
                      selected
                        ? 'border-[#00B2FF] bg-[#F0F8FF] dark:bg-[#0F2A4F]'
                        : 'border-gray-200 dark:border-[#1B335C] hover:border-gray-300 dark:hover:border-[#294B80] bg-white dark:bg-[#08152B]'
                    }`}
                  >
                    <div>
                      <span className="block text-[#0A2A5E] dark:text-white font-bold text-xs">{opt.title}</span>
                      <span className="text-[11px] text-[#006AC1] dark:text-[#38B6FF] font-semibold">{opt.work}</span>
                      <span className="block text-[10px] text-gray-400 dark:text-slate-500 font-medium">{opt.sub}</span>
                    </div>
                    {selected ? (
                      <CheckCircle2 size={18} className="text-[#00B2FF] shrink-0" />
                    ) : (
                      <Circle size={18} className="text-gray-300 dark:text-slate-600 shrink-0" />
                    )}
                  </motion.button>
                );
              })}
            </div>

            <div className="flex items-center justify-between bg-gray-50/80 dark:bg-[#08152B] px-3.5 py-2 rounded-xl border border-gray-200/80 dark:border-[#1B335C]">
              <label htmlFor="working-days-override" className="text-xs font-medium text-gray-600 dark:text-slate-300">
                Custom working days override
              </label>
              <div className="flex items-center gap-1.5">
                <NumericInput
                  id="working-days-override"
                  value={workingDaysBase}
                  onChange={handleWorkingDaysChange}
                  min={1}
                  max={31}
                  allowDecimals={false}
                  emptyWhenZero={false}
                  className="w-14 py-1 px-2 bg-white dark:bg-[#0B1B36] border border-gray-300 dark:border-[#1F3A68] rounded-lg text-xs font-bold text-center text-[#0A2A5E] dark:text-slate-100 tabular-nums focus:border-[#00B2FF] focus:ring-1 focus:ring-[#00B2FF] outline-none"
                />
                <span className="text-xs text-gray-500 dark:text-slate-400 font-medium">days</span>
              </div>
            </div>
          </div>

          {/* DYNAMIC MODE FORMS with Framer Motion AnimatePresence */}
          <AnimatePresence mode="wait" initial={false}>
            {/* 1. CANCELLATION FORM */}
            {mode === 'cancellation' && (
              <motion.div
                key="form-cancellation"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
                className="space-y-4 pt-4 border-t border-gray-100 dark:border-[#1B335C]"
              >
                <h3 className="text-xs font-bold text-[#006AC1] dark:text-[#38B6FF]">Cancellation Contract Details</h3>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#0A2A5E] dark:text-slate-200 mb-1">
                      Last Payment Date
                    </label>
                    <input
                      type="date"
                      value={cancellation.lastPaymentDate || ''}
                      onChange={e => handleCancelChange('lastPaymentDate', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#0A2A5E] dark:text-slate-200 mb-1">
                      Coverage Start Date
                    </label>
                    <input
                      type="date"
                      value={cancellation.coverageStart}
                      onChange={e => handleCancelChange('coverageStart', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="cancel-payment-amount" className="block text-xs font-bold text-[#0A2A5E] dark:text-slate-200 mb-1">
                    Plan Rate Paid ($)
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none select-none absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 dark:text-slate-500 text-xs font-bold">$</span>
                    <NumericInput
                      id="cancel-payment-amount"
                      value={cancellation.paymentAmount}
                      onChange={val => handleCancelChange('paymentAmount', val)}
                      className={MONEY_INPUT_CLASS}
                      placeholder="1495.00"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-[#0A2A5E] dark:text-slate-200">
                      Last Working Day
                    </label>
                    {(cancellation.lastWorkingDay || cancellation.actualCoverageEndOverride) && (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.95 }}
                        onClick={() => {
                          setCancellation(prev => ({
                            ...prev,
                            lastWorkingDay: '',
                            actualCoverageEndOverride: '',
                            coverageEndMethod: 'Calculated'
                          }));
                        }}
                        className="text-[11px] font-semibold text-gray-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                        title="Clear override and use full cycle end date"
                      >
                        Reset to cycle end
                      </motion.button>
                    )}
                  </div>
                  <input
                    type="date"
                    value={cancellation.lastWorkingDay || cancellation.actualCoverageEndOverride || ''}
                    onChange={e => {
                      const newDate = e.target.value;
                      setCancellation(prev => ({
                        ...prev,
                        lastWorkingDay: newDate,
                        actualCoverageEndOverride: newDate,
                        coverageEndMethod: newDate ? 'Override' : 'Calculated'
                      }));
                    }}
                    className={`${INPUT_CLASS} cursor-pointer`}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="cancel-processing-fee" className="block text-xs font-bold text-[#0A2A5E] dark:text-slate-200 mb-1">
                      Less: Processing Fee ($)
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none select-none absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 dark:text-slate-500 text-xs font-bold">$</span>
                      <NumericInput
                        id="cancel-processing-fee"
                        value={cancellation.processingFee}
                        onChange={val => handleCancelChange('processingFee', val)}
                        className={MONEY_INPUT_CLASS}
                        placeholder="43.66"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="cancel-credits-on-file" className="block text-xs font-bold text-[#0A2A5E] dark:text-slate-200 mb-1">
                      Credits on File ($)
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none select-none absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 dark:text-slate-500 text-xs font-bold">$</span>
                      <NumericInput
                        id="cancel-credits-on-file"
                        value={cancellation.creditsOnFile}
                        onChange={val => handleCancelChange('creditsOnFile', val)}
                        className={MONEY_INPUT_CLASS}
                        placeholder="0.00"
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* 2. PLAN PRORATION FORM */}
            {mode === 'proration' && (
              <motion.div
                key="form-proration"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
                className="space-y-4 pt-4 border-t border-gray-100 dark:border-[#1B335C]"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-[#006AC1] dark:text-[#38B6FF]">Plan Change &amp; Proration Rules</h3>
                  <span className="text-xs font-semibold text-gray-500 dark:text-slate-400">{prorationDirectionLabel}</span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#0A2A5E] dark:text-slate-200 mb-1">
                      Last Payment Date
                    </label>
                    <input
                      type="date"
                      value={proration.lastPaymentDate || ''}
                      onChange={e => handleProrationChange('lastPaymentDate', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#0A2A5E] dark:text-slate-200 mb-1">
                      Coverage Start Date
                    </label>
                    <input
                      type="date"
                      value={proration.coverageStart}
                      onChange={e => handleProrationChange('coverageStart', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="proration-current-rate" className="block text-xs font-bold text-[#0A2A5E] dark:text-slate-200 mb-1">
                      Prior Plan Rate ($)
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none select-none absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 dark:text-slate-500 text-xs font-bold">$</span>
                      <NumericInput
                        id="proration-current-rate"
                        value={proration.currentPlanRate}
                        onChange={val => handleProrationChange('currentPlanRate', val)}
                        className={MONEY_INPUT_CLASS}
                        placeholder="1295.00"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="proration-new-rate" className="block text-xs font-bold text-[#0A2A5E] dark:text-slate-200 mb-1">
                      New Plan Rate ($)
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none select-none absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 dark:text-slate-500 text-xs font-bold">$</span>
                      <NumericInput
                        id="proration-new-rate"
                        value={proration.newPlanRate}
                        onChange={val => handleProrationChange('newPlanRate', val)}
                        className={MONEY_INPUT_CLASS}
                        placeholder="2295.00"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0A2A5E] dark:text-slate-200 mb-1">
                    New Plan Effective Date
                  </label>
                  <input
                    type="date"
                    value={proration.planChangeEffectiveDate}
                    onChange={e => handleProrationChange('planChangeEffectiveDate', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label htmlFor="proration-credits-on-file" className="block text-xs font-bold text-[#0A2A5E] dark:text-slate-200 mb-1">
                    Credits on File ($)
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none select-none absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 dark:text-slate-500 text-xs font-bold">$</span>
                    <NumericInput
                      id="proration-credits-on-file"
                      value={proration.creditsOnFile}
                      onChange={val => handleProrationChange('creditsOnFile', val)}
                      className={MONEY_INPUT_CLASS}
                      placeholder="0.00"
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {/* 3. ACTIVE REFUND / ACCOUNT CREDIT FORM */}
            {mode === 'active_credit' && (
              <motion.div
                key="form-active-credit"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
                className="space-y-4 pt-4 border-t border-gray-100 dark:border-[#1B335C]"
              >
                <h3 className="text-xs font-bold text-[#006AC1] dark:text-[#38B6FF]">Active Plan Adjustment Details</h3>

                <div>
                  <label htmlFor="active-credit-plan-rate" className="block text-xs font-bold text-[#0A2A5E] dark:text-slate-200 mb-1">
                    Plan Rate Paid ($)
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none select-none absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 dark:text-slate-500 text-xs font-bold">$</span>
                    <NumericInput
                      id="active-credit-plan-rate"
                      value={activeCredit.planRatePaid}
                      onChange={val => handleActiveCreditChange('planRatePaid', val)}
                      className={MONEY_INPUT_CLASS}
                      placeholder="1495.00"
                    />
                  </div>
                </div>

                {/* Credit Unit Type Selector */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#0A2A5E] dark:text-slate-200">
                    Credit Unit Type
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 bg-gray-100/80 dark:bg-[#08152B] p-1 rounded-xl border border-gray-200 dark:border-[#1B335C] relative">
                    {(['Days', 'Hours'] as const).map(unit => {
                      const active = activeCredit.creditUnitType === unit;
                      return (
                        <motion.button
                          key={unit}
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() => handleActiveCreditChange('creditUnitType', unit)}
                          className={`relative py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer z-10 ${
                            active
                              ? 'text-[#006AC1] dark:text-[#38B6FF]'
                              : 'text-gray-500 dark:text-slate-400 hover:text-[#0A2A5E] dark:hover:text-white'
                          }`}
                        >
                          {active && (
                            <motion.div
                              layoutId="creditUnitPill"
                              className="absolute inset-0 bg-white dark:bg-[#11284E] rounded-lg shadow-xs border border-gray-200/70 dark:border-[#244B85]"
                              style={{ zIndex: -1 }}
                              transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                            />
                          )}
                          <span>{unit} Basis</span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="active-credit-quantity" className="block text-xs font-bold text-[#0A2A5E] dark:text-slate-200 mb-1">
                    Quantity to Credit ({activeCredit.creditUnitType})
                  </label>
                  <NumericInput
                    id="active-credit-quantity"
                    value={activeCredit.quantityToCredit}
                    onChange={val => handleActiveCreditChange('quantityToCredit', val)}
                    emptyWhenZero={false}
                    className={`${INPUT_CLASS} tabular-nums`}
                    placeholder={activeCredit.creditUnitType === 'Days' ? 'e.g. 3' : 'e.g. 24'}
                  />
                </div>

                {/* Shift Type Selector */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#0A2A5E] dark:text-slate-200">
                    Daily Shift Basis
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 bg-gray-100/80 dark:bg-[#08152B] p-1 rounded-xl border border-gray-200 dark:border-[#1B335C] relative">
                    {[
                      { id: 'Full-Time' as const, label: 'Full-Time (8 hrs/day)' },
                      { id: 'Part-Time' as const, label: 'Part-Time (4 hrs/day)' }
                    ].map(item => {
                      const active = activeCredit.shiftType === item.id;
                      return (
                        <motion.button
                          key={item.id}
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() => handleActiveCreditChange('shiftType', item.id)}
                          className={`relative py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer z-10 ${
                            active
                              ? 'text-[#006AC1] dark:text-[#38B6FF]'
                              : 'text-gray-500 dark:text-slate-400 hover:text-[#0A2A5E] dark:hover:text-white'
                          }`}
                        >
                          {active && (
                            <motion.div
                              layoutId="activeCreditShiftPill"
                              className="absolute inset-0 bg-white dark:bg-[#11284E] rounded-lg shadow-xs border border-gray-200/70 dark:border-[#244B85]"
                              style={{ zIndex: -1 }}
                              transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                            />
                          )}
                          <span>{item.label}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Settlement Destination */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#0A2A5E] dark:text-slate-200">
                    Settlement Destination
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 bg-gray-100/80 dark:bg-[#08152B] p-1 rounded-xl border border-gray-200 dark:border-[#1B335C] relative">
                    {(['Invoice Credit Balance', 'Direct Refund (Cash)'] as const).map(dest => {
                      const active = activeCredit.destination === dest;
                      return (
                        <motion.button
                          key={dest}
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() => handleActiveCreditChange('destination', dest)}
                          className={`relative py-2 px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer z-10 ${
                            active
                              ? 'text-[#006AC1] dark:text-[#38B6FF]'
                              : 'text-gray-500 dark:text-slate-400 hover:text-[#0A2A5E] dark:hover:text-white'
                          }`}
                        >
                          {active && (
                            <motion.div
                              layoutId="destinationPill"
                              className="absolute inset-0 bg-white dark:bg-[#11284E] rounded-lg shadow-xs border border-gray-200/70 dark:border-[#244B85]"
                              style={{ zIndex: -1 }}
                              transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                            />
                          )}
                          <span>{dest}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="active-credit-processing-fee" className="block text-xs font-bold text-[#0A2A5E] dark:text-slate-200 mb-1">
                    Less: Processing / Admin Fee ($)
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none select-none absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 dark:text-slate-500 text-xs font-bold">$</span>
                    <NumericInput
                      id="active-credit-processing-fee"
                      value={activeCredit.processingFee}
                      onChange={val => handleActiveCreditChange('processingFee', val)}
                      className={MONEY_INPUT_CLASS}
                      placeholder="0.00"
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {/* 4. OVERTIME (OT) FORM */}
            {mode === 'overtime' && (
              <motion.div
                key="form-overtime"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
                className="space-y-4 pt-4 border-t border-gray-100 dark:border-[#1B335C]"
              >
                <h3 className="text-xs font-bold text-[#006AC1] dark:text-[#38B6FF]">Overtime Parameters</h3>

                <div>
                  <label htmlFor="overtime-base-rate" className="block text-xs font-bold text-[#0A2A5E] dark:text-slate-200 mb-1">
                    Base Plan Rate ($)
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none select-none absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 dark:text-slate-500 text-xs font-bold">$</span>
                    <NumericInput
                      id="overtime-base-rate"
                      value={overtime.basePlanRate}
                      onChange={val => handleOvertimeChange('basePlanRate', val)}
                      className={MONEY_INPUT_CLASS}
                      placeholder="1495.00"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#0A2A5E] dark:text-slate-200">
                    Base Shift Hours Basis
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 bg-gray-100/80 dark:bg-[#08152B] p-1 rounded-xl border border-gray-200 dark:border-[#1B335C] relative">
                    {[
                      { id: 'Full-Time' as const, label: 'Full-Time (8 hrs/day)' },
                      { id: 'Part-Time' as const, label: 'Part-Time (4 hrs/day)' }
                    ].map(item => {
                      const active = overtime.shiftType === item.id;
                      return (
                        <motion.button
                          key={item.id}
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() => handleOvertimeChange('shiftType', item.id)}
                          className={`relative py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer z-10 ${
                            active
                              ? 'text-[#006AC1] dark:text-[#38B6FF]'
                              : 'text-gray-500 dark:text-slate-400 hover:text-[#0A2A5E] dark:hover:text-white'
                          }`}
                        >
                          {active && (
                            <motion.div
                              layoutId="overtimeShiftPill"
                              className="absolute inset-0 bg-white dark:bg-[#11284E] rounded-lg shadow-xs border border-gray-200/70 dark:border-[#244B85]"
                              style={{ zIndex: -1 }}
                              transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                            />
                          )}
                          <span>{item.label}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-gray-100 dark:border-[#1B335C]">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold text-[#0A2A5E] dark:text-slate-200">
                        Regular OT Rate Type
                      </label>
                      <span className="text-[11px] font-semibold text-[#006AC1] dark:text-[#38B6FF] tabular-nums">
                        {formatMoney(overtimeResult.regularOtRate)}/hr · {(overtime.regularOtRateType || '150%') === '100%' ? '1.0x Base' : '1.5x'}
                      </span>
                    </div>

                    <div className="relative">
                      <select
                        value={overtime.regularOtRateType || '150%'}
                        onChange={e => handleOvertimeChange('regularOtRateType', e.target.value as '150%' | '100%')}
                        className={`${INPUT_CLASS} cursor-pointer appearance-none pr-9`}
                      >
                        <option value="150%">150% — Standard Regular Overtime (1.5x Base Rate)</option>
                        <option value="100%">100% — Legacy Straight Overtime (1.0x Base Rate)</option>
                      </select>
                      <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="overtime-regular-hours" className="block text-xs font-bold text-[#0A2A5E] dark:text-slate-200">
                        Regular Overtime Hours
                      </label>
                      <span className="text-[11px] font-medium text-gray-500 dark:text-slate-400 tabular-nums">
                        {overtime.regularOtHours} hrs × {formatMoney(overtimeResult.regularOtRate)} = {formatMoney(overtimeResult.regularOtAmount)}
                      </span>
                    </div>
                    <NumericInput
                      id="overtime-regular-hours"
                      value={overtime.regularOtHours}
                      onChange={val => handleOvertimeChange('regularOtHours', val)}
                      emptyWhenZero={false}
                      className={`${INPUT_CLASS} tabular-nums`}
                      placeholder="e.g. 5.0"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="overtime-holiday-hours" className="block text-xs font-bold text-[#0A2A5E] dark:text-slate-200">
                      Holiday Overtime Hours (200%)
                    </label>
                    <span className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-400 tabular-nums">
                      2.0x · {formatMoney(overtimeResult.holidayOtRate)}/hr
                    </span>
                  </div>
                  <NumericInput
                    id="overtime-holiday-hours"
                    value={overtime.holidayOtHours}
                    onChange={val => handleOvertimeChange('holidayOtHours', val)}
                    emptyWhenZero={false}
                    className={`${INPUT_CLASS} tabular-nums`}
                    placeholder="e.g. 2.0"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Inline Input & Date Validation Warnings */}
          <AnimatePresence>
            {validationWarnings.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                role="alert"
                className="bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-500/30 rounded-2xl p-3.5 space-y-1.5"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-amber-900 dark:text-amber-200">
                  <AlertTriangle size={14} className="text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>Check inputs before finalizing</span>
                </div>
                <ul className="space-y-1 pl-5 list-disc text-xs text-amber-800 dark:text-amber-200/90">
                  {validationWarnings.map((msg, i) => (
                    <li key={i}>{msg}</li>
                  ))}
                </ul>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </aside>

      {/* RIGHT PANEL: Live Calculation Outputs */}
      <div className="lg:col-span-7 space-y-6">
        {/* Hero Settlement Card — Unified Proximity Deep Navy (#001736) */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.2, 0, 0, 1] }}
          className="bg-[#001736] dark:bg-[#091830] text-white p-6 sm:p-7 rounded-3xl border border-[#123666] dark:border-[#1B335C] shadow-md relative overflow-hidden"
        >
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 relative z-10">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`hero-copy-${mode}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
                className="space-y-1.5"
              >
                <p className="text-xs font-semibold text-[#00B2FF] tracking-wide">
                  {heroCategory}
                </p>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white font-display text-balance">
                  {heroHeading}
                </h2>
                <p className="text-xs sm:text-sm text-sky-100/80 font-medium tabular-nums">
                  {mode === 'cancellation' &&
                    `Plan ${formatMoney(cancellation.paymentAmount)} (${workingDaysBase} working days) · Worked: ${cancelResult.workingDaysWorked} days`}
                  {mode === 'proration' &&
                    `Prior Plan: ${formatMoney(proration.currentPlanRate)} (${prorateResult.daysOnOldPlan} working days used) · Credit: ${formatMoney(prorateResult.remainingCredit)}`}
                  {mode === 'active_credit' &&
                    `Plan ${formatMoney(activeCredit.planRatePaid)} (${workingDaysBase} working days) · Rate: ${formatMoney(activeCreditResult.effectiveUnitRate)}/${activeCredit.creditUnitType === 'Days' ? 'day' : 'hr'}`}
                  {mode === 'overtime' &&
                    `Plan ${formatMoney(overtime.basePlanRate)} · Base Rate: ${formatMoney(overtimeResult.baseHourlyRate)}/hr (${overtime.shiftType})`}
                </p>
              </motion.div>
            </AnimatePresence>

            <motion.div
              whileHover={{ scale: 1.02 }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              className="bg-[#06244C] dark:bg-[#0D2345] border border-[#19437A] dark:border-[#244B85] rounded-2xl p-4 sm:p-5 min-w-[220px] sm:min-w-[240px] text-right w-full sm:w-auto"
            >
              <span className="text-xs font-semibold text-sky-200/80 block mb-1">
                {heroAmountLabel}
              </span>
              <span
                className={`text-3xl sm:text-4xl font-black block tracking-tight font-display tabular-nums ${
                  isPositiveRefund ? 'text-emerald-400' : 'text-[#38B6FF]'
                }`}
              >
                {formatMoney(heroAmount)}
              </span>
              <span
                className={`text-xs font-semibold block mt-1 ${
                  isPositiveRefund ? 'text-emerald-300' : 'text-sky-200'
                }`}
              >
                {heroSubtext}
              </span>
            </motion.div>
          </div>

          <div className="my-5 border-t border-white/10" />

          {/* Timeline & Forward Memo */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`hero-memo-${mode}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="relative z-10 text-xs"
            >
              {mode === 'cancellation' && (
                <div className="flex items-start gap-3">
                  <Info size={16} className="text-[#00B2FF] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <span className="font-bold text-white block">Cancellation Coverage Timeline</span>
                    <p className="text-sky-100/80 leading-relaxed tabular-nums">
                      Coverage period ran <strong className="text-white">{formatFriendlyDate(cancellation.coverageStart)} to {formatFriendlyDate(cancelResult.calculatedCoverageEnd)}</strong> ({workingDaysBase} working days basis). Last working day was <strong className="text-[#38B6FF]">{formatFriendlyDate(cancelResult.effectiveCoverageEnd)}</strong> ({cancelResult.workingDaysWorked} working days worked, {cancelResult.unusedWorkingDays} unused).
                    </p>
                  </div>
                </div>
              )}

              {mode === 'proration' && (
                <div className="flex items-start gap-3">
                  <Info size={16} className="text-[#00B2FF] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <span className="font-bold text-white block">Forward Coverage &amp; Recurring Billing Schedule</span>
                    <p className="text-sky-100/80 leading-relaxed tabular-nums">
                      Going forward, new plan coverage runs <strong className="text-white">{formatFriendlyDate(prorateResult.newCoverageStart)} to {formatFriendlyDate(prorateResult.newCoverageEnd)}</strong>, and recurring billing of <strong className="text-[#38B6FF]">{formatMoney(proration.newPlanRate)}</strong> begins on <strong className="text-white">{formatFriendlyDate(prorateResult.recurringBillingDate)}</strong> (two days before coverage ends).
                    </p>
                  </div>
                </div>
              )}

              {mode === 'active_credit' && (
                <div className="flex items-start gap-3">
                  <Info size={16} className="text-[#00B2FF] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <span className="font-bold text-white block">Active Account Credit Summary</span>
                    <p className="text-sky-100/80 leading-relaxed tabular-nums">
                      Derived rate is <strong className="text-white">{formatMoney(activeCreditResult.dailyRate)}/day</strong> (<strong className="text-white">{formatMoney(activeCreditResult.baseHourlyRate)}/hr</strong> based on {activeCredit.shiftType} {activeCreditResult.shiftHours} hrs/shift). Crediting <strong className="text-[#38B6FF]">{activeCreditResult.quantity} {activeCredit.creditUnitType}</strong> payable via <strong className="text-emerald-300">{activeCredit.destination}</strong>.
                    </p>
                  </div>
                </div>
              )}

              {mode === 'overtime' && (
                <div className="flex items-start gap-3">
                  <Info size={16} className="text-[#00B2FF] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <span className="font-bold text-white block">Overtime Rate Derivation</span>
                    <p className="text-sky-100/80 leading-relaxed tabular-nums">
                      Base hourly rate is <strong className="text-white">{formatMoney(overtimeResult.baseHourlyRate)}/hr</strong> ({formatMoney(overtime.basePlanRate)} ÷ {workingDaysBase} days ÷ {overtimeResult.shiftHours} hrs). Regular OT ({(overtime.regularOtRateType || '150%') === '100%' ? '100% Legacy' : '150%'}): <strong className="text-[#38B6FF]">{overtimeResult.regularOtHours} hrs @ {formatMoney(overtimeResult.regularOtRate)}/hr</strong>. Holiday OT: <strong className="text-[#38B6FF]">{overtimeResult.holidayOtHours} hrs @ {formatMoney(overtimeResult.holidayOtRate)}/hr (200%)</strong>.
                    </p>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </motion.div>

        {/* Live KPI Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <motion.div
            whileHover={{ y: -2 }}
            transition={{ type: 'spring', stiffness: 450, damping: 28 }}
            className="bg-white dark:bg-[#0B1B36] p-4 rounded-2xl border border-gray-200/80 dark:border-[#1B335C]"
          >
            <span className="text-[11px] font-semibold text-gray-500 dark:text-slate-400 block">
              {mode === 'cancellation'
                ? 'Daily Pro-Rate'
                : mode === 'proration'
                  ? 'Prior Daily Rate'
                  : mode === 'active_credit'
                    ? 'Derived Rate'
                    : 'Base Hourly Rate'}
            </span>
            <span className="text-lg font-bold text-[#0A2A5E] dark:text-white block mt-1 font-display tabular-nums">
              {mode === 'cancellation' && formatMoney(cancelResult.dailyRate)}
              {mode === 'proration' && formatMoney(prorateResult.currentDailyRate)}
              {mode === 'active_credit' &&
                `${formatMoney(activeCreditResult.effectiveUnitRate)}/${activeCredit.creditUnitType === 'Days' ? 'd' : 'h'}`}
              {mode === 'overtime' && `${formatMoney(overtimeResult.baseHourlyRate)}/hr`}
            </span>
            <span className="text-[11px] font-medium text-[#006AC1] dark:text-[#38B6FF] mt-0.5 block">
              {mode === 'overtime' ? `${overtime.shiftType} basis` : `${workingDaysBase} working days`}
            </span>
          </motion.div>

          <motion.div
            whileHover={{ y: -2 }}
            transition={{ type: 'spring', stiffness: 450, damping: 28 }}
            className="bg-white dark:bg-[#0B1B36] p-4 rounded-2xl border border-gray-200/80 dark:border-[#1B335C]"
          >
            <span className="text-[11px] font-semibold text-gray-500 dark:text-slate-400 block">
              {mode === 'cancellation'
                ? 'Days Worked'
                : mode === 'proration'
                  ? 'Days on Prior Plan'
                  : mode === 'active_credit'
                    ? 'Units Credited'
                    : `Regular OT (${(overtime.regularOtRateType || '150%') === '100%' ? '1.0x' : '1.5x'})`}
            </span>
            <span className="text-lg font-bold text-[#0A2A5E] dark:text-white block mt-1 font-display tabular-nums">
              {mode === 'cancellation' && `${cancelResult.workingDaysWorked} days`}
              {mode === 'proration' && `${prorateResult.daysOnOldPlan} days`}
              {mode === 'active_credit' && `${activeCreditResult.quantity} ${activeCredit.creditUnitType.toLowerCase()}`}
              {mode === 'overtime' && `${overtimeResult.regularOtHours} hrs`}
            </span>
            <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 mt-0.5 block tabular-nums">
              {mode === 'overtime' ? formatMoney(overtimeResult.regularOtAmount) : 'Mon–Fri basis'}
            </span>
          </motion.div>

          <motion.div
            whileHover={{ y: -2 }}
            transition={{ type: 'spring', stiffness: 450, damping: 28 }}
            className="bg-white dark:bg-[#0B1B36] p-4 rounded-2xl border border-gray-200/80 dark:border-[#1B335C]"
          >
            <span className="text-[11px] font-semibold text-gray-500 dark:text-slate-400 block">
              {mode === 'cancellation'
                ? 'Earned Usage'
                : mode === 'proration'
                  ? 'Unused Credit'
                  : mode === 'active_credit'
                    ? 'Gross Credit'
                    : 'Holiday OT (2.0x)'}
            </span>
            <span className="text-lg font-bold text-[#0A2A5E] dark:text-white block mt-1 font-display tabular-nums">
              {mode === 'cancellation' && formatMoney(cancelResult.planUsedAmount)}
              {mode === 'proration' && formatMoney(prorateResult.remainingCredit)}
              {mode === 'active_credit' && formatMoney(activeCreditResult.grossCredit)}
              {mode === 'overtime' && `${overtimeResult.holidayOtHours} hrs`}
            </span>
            <span className="text-[11px] font-medium text-gray-500 dark:text-slate-400 mt-0.5 block tabular-nums">
              {mode === 'cancellation' && 'Plan used cost'}
              {mode === 'proration' && 'Applied to new plan'}
              {mode === 'active_credit' && 'Before deductions'}
              {mode === 'overtime' && formatMoney(overtimeResult.holidayOtAmount)}
            </span>
          </motion.div>

          <motion.div
            whileHover={{ y: -2 }}
            transition={{ type: 'spring', stiffness: 450, damping: 28 }}
            className="bg-white dark:bg-[#0B1B36] p-4 rounded-2xl border border-gray-200/80 dark:border-[#1B335C]"
          >
            <span className="text-[11px] font-semibold text-gray-500 dark:text-slate-400 block">
              {heroAmountLabel}
            </span>
            <span
              className={`text-lg font-bold block mt-1 font-display tabular-nums ${
                isPositiveRefund
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-[#006AC1] dark:text-[#38B6FF]'
              }`}
            >
              {formatMoney(heroAmount)}
            </span>
            <span
              className={`text-[11px] font-medium mt-0.5 block truncate ${
                isPositiveRefund
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-[#006AC1] dark:text-[#38B6FF]'
              }`}
            >
              {heroSubtext}
            </span>
          </motion.div>
        </div>

        {/* Itemized Audit Breakdown Table */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.05, ease: [0.2, 0, 0, 1] }}
          className="bg-white dark:bg-[#0B1B36] rounded-3xl p-6 sm:p-7 border border-gray-200/80 dark:border-[#1B335C] shadow-xs space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 dark:border-[#1B335C] pb-4">
            <div>
              <h3 className="text-sm font-bold text-[#0A2A5E] dark:text-white flex items-center gap-2 font-display">
                <ListChecks size={16} className="text-[#006AC1] dark:text-[#38B6FF]" />
                <span>Itemized Tie-Up Audit Breakdown</span>
              </h3>
              <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                {mode === 'cancellation' && 'Line-by-line calculation for contract cancellation settlement'}
                {mode === 'proration' && `Line-by-line calculation for ${prorationDirectionLabel.toLowerCase()} proration`}
                {mode === 'active_credit' && 'Line-by-line calculation for active plan credit or refund'}
                {mode === 'overtime' && 'Line-by-line calculation for regular and holiday billable overtime'}
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
              <motion.button
                type="button"
                whileHover={{ scale: 1.03, y: -1 }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 450, damping: 26 }}
                onClick={handleSaveCurrentScenario}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  savedFeedback
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-300'
                    : 'bg-gray-50 dark:bg-[#08152B] hover:bg-gray-100 dark:hover:bg-[#10264B] border-gray-200 dark:border-[#1F3A68] text-[#0A2A5E] dark:text-slate-100'
                }`}
                title="Save current inputs to your Scenario Matrix"
              >
                {savedFeedback ? <Check size={14} className="text-emerald-600 dark:text-emerald-400" /> : <BookmarkPlus size={14} className="text-[#006AC1] dark:text-[#38B6FF]" />}
                <span>{savedFeedback ? 'Saved' : 'Save Scenario'}</span>
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ scale: 1.03, y: -1 }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 450, damping: 26 }}
                onClick={() => exportCurrentCalculationToXLSX(mode, cancellation, proration, activeCredit, overtime)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Export this settlement breakdown to Excel (.xlsx)"
              >
                <FileSpreadsheet size={14} className="text-emerald-700 dark:text-emerald-400" />
                <span>Export (.xlsx)</span>
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ scale: 1.03, y: -1 }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 450, damping: 26 }}
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#006AC1] hover:bg-[#0057A3] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Copy Client Tie-Up Message"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? 'Copied' : 'Copy Message'}</span>
              </motion.button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <AnimatePresence mode="wait" initial={false}>
              <motion.table
                key={`audit-table-${mode}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
                className="w-full text-left text-xs"
              >
                <thead>
                  <tr className="bg-gray-50 dark:bg-[#08152B] border-b border-gray-200 dark:border-[#1B335C] text-gray-500 dark:text-slate-400 font-semibold">
                    <th className="py-2.5 px-3">Calculation Step</th>
                    <th className="py-2.5 px-3 text-center">Metric / Basis</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-[#162B4D] tabular-nums">
                  {/* 1. CANCELLATION AUDIT ROWS */}
                  {mode === 'cancellation' && (
                    <>
                      <tr className="hover:bg-gray-50/60 dark:hover:bg-white/[0.02] transition-colors">
                        <td className="py-2.5 px-3">
                          <span className="font-semibold text-[#0A2A5E] dark:text-slate-100 block">1. Plan Paid Retainer</span>
                          <span className="text-[11px] text-gray-500 dark:text-slate-400 block">
                            Coverage period: {formatFriendlyDate(cancellation.coverageStart)} → {formatFriendlyDate(cancelResult.calculatedCoverageEnd)}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold text-gray-700 dark:text-slate-300">{workingDaysBase} working days</td>
                        <td className="py-2.5 px-3 text-right font-bold text-gray-800 dark:text-slate-100">{formatMoney(cancellation.paymentAmount)}</td>
                      </tr>
                      <tr className="hover:bg-gray-50/60 dark:hover:bg-white/[0.02] transition-colors">
                        <td className="py-2.5 px-3">
                          <span className="font-semibold text-[#0A2A5E] dark:text-slate-100 block">2. Daily Pro-Rate</span>
                          <span className="text-[11px] text-gray-500 dark:text-slate-400 block">
                            {formatMoney(cancellation.paymentAmount)} ÷ {workingDaysBase} working days
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center text-gray-500 dark:text-slate-400">Per working day</td>
                        <td className="py-2.5 px-3 text-right font-bold text-gray-800 dark:text-slate-100">{formatMoney(cancelResult.dailyRate)}/day</td>
                      </tr>
                      <tr className="hover:bg-gray-50/60 dark:hover:bg-white/[0.02] transition-colors">
                        <td className="py-2.5 px-3">
                          <span className="font-semibold text-[#0A2A5E] dark:text-slate-100 block">3. Last Working Day &amp; Service Period</span>
                          <span className="text-[11px] text-gray-500 dark:text-slate-400 block">
                            {formatFriendlyDate(cancellation.coverageStart)} → {formatFriendlyDate(cancelResult.effectiveCoverageEnd)}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold text-[#006AC1] dark:text-[#38B6FF]">
                          {cancelResult.workingDaysWorked} working days
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold text-gray-700 dark:text-slate-300">
                          {formatFriendlyDate(cancelResult.effectiveCoverageEnd)}
                        </td>
                      </tr>
                      <tr className="bg-[#F0F8FF]/70 dark:bg-[#0F2A4F]/55">
                        <td className="py-3 px-3">
                          <span className="font-bold text-[#006AC1] dark:text-[#38B6FF] block">4. Plan Used (Earned Revenue)</span>
                          <span className="text-[11px] text-gray-600 dark:text-slate-300 block">
                            {formatMoney(cancelResult.dailyRate)}/day × {cancelResult.workingDaysWorked} days worked
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center font-bold text-[#006AC1] dark:text-[#38B6FF]">
                          {cancelResult.workingDaysWorked} days used
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-[#0A2A5E] dark:text-white">
                          {formatMoney(cancelResult.planUsedAmount)}
                        </td>
                      </tr>
                      <tr className="hover:bg-gray-50/60 dark:hover:bg-white/[0.02] transition-colors">
                        <td className="py-2.5 px-3">
                          <span className="font-semibold text-[#0A2A5E] dark:text-slate-100 block">5. Gross Unused Balance</span>
                          <span className="text-[11px] text-gray-500 dark:text-slate-400 block">
                            {formatMoney(cancellation.paymentAmount)} − {formatMoney(cancelResult.planUsedAmount)}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center text-gray-500 dark:text-slate-400">{cancelResult.unusedWorkingDays} unused days</td>
                        <td className="py-2.5 px-3 text-right font-bold text-emerald-700 dark:text-emerald-400">{formatMoney(cancelResult.grossRefund)}</td>
                      </tr>

                      {cancellation.processingFee > 0 && (
                        <tr className="hover:bg-gray-50/60 dark:hover:bg-white/[0.02] transition-colors">
                          <td className="py-2.5 px-3">
                            <span className="font-semibold text-[#0A2A5E] dark:text-slate-100 block">6. Less: Processing Fee</span>
                            <span className="text-[11px] text-gray-500 dark:text-slate-400 block">Merchant / transaction processing deduction</span>
                          </td>
                          <td className="py-2.5 px-3 text-center text-gray-500 dark:text-slate-400">Fee</td>
                          <td className="py-2.5 px-3 text-right font-bold text-rose-600 dark:text-rose-400">−{formatMoney(cancellation.processingFee)}</td>
                        </tr>
                      )}

                      {cancellation.creditsOnFile > 0 && (
                        <tr className="hover:bg-gray-50/60 dark:hover:bg-white/[0.02] transition-colors">
                          <td className="py-2.5 px-3">
                            <span className="font-semibold text-[#0A2A5E] dark:text-slate-100 block">7. Applied Credits on File</span>
                            <span className="text-[11px] text-gray-500 dark:text-slate-400 block">Existing account credit offset</span>
                          </td>
                          <td className="py-2.5 px-3 text-center text-gray-500 dark:text-slate-400">Credit</td>
                          <td className="py-2.5 px-3 text-right font-bold text-emerald-700 dark:text-emerald-400">−{formatMoney(cancellation.creditsOnFile)}</td>
                        </tr>
                      )}

                      <tr className="font-bold text-sm border-t-2 border-gray-200 dark:border-[#1E3B6B] bg-gray-50/70 dark:bg-[#08152B]">
                        <td className="py-3 px-3">
                          <span className="text-[#0A2A5E] dark:text-white block">
                            {cancelResult.refundToClient > 0 ? 'Final Refund Owed to Client' : 'Final Balance Due from Client'}
                          </span>
                          <span className="text-[11px] text-gray-500 dark:text-slate-400 font-normal block">
                            {formatMoney(cancelResult.grossRefund)} − {formatMoney(cancellation.processingFee || 0)}
                            {cancellation.creditsOnFile > 0 ? ` − ${formatMoney(cancellation.creditsOnFile)}` : ''}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center text-xs font-bold text-gray-500 dark:text-slate-400">Final</td>
                        <td className={`py-3 px-3 text-right text-base font-black ${cancelResult.refundToClient > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-[#006AC1] dark:text-[#38B6FF]'}`}>
                          {formatMoney(cancelResult.refundToClient > 0 ? cancelResult.refundToClient : cancelResult.paymentDue)}
                        </td>
                      </tr>
                    </>
                  )}

                  {/* 2. PRORATION AUDIT ROWS */}
                  {mode === 'proration' && (
                    <>
                      <tr className="hover:bg-gray-50/60 dark:hover:bg-white/[0.02] transition-colors">
                        <td className="py-2.5 px-3">
                          <span className="font-semibold text-[#0A2A5E] dark:text-slate-100 block">1. Prior Plan Paid</span>
                          <span className="text-[11px] text-gray-500 dark:text-slate-400 block">
                            Coverage: {formatFriendlyDate(proration.coverageStart)} → {formatFriendlyDate(prorateResult.calculatedCoverageEnd)} ({workingDaysBase} working days)
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold text-gray-700 dark:text-slate-300">{workingDaysBase} working days</td>
                        <td className="py-2.5 px-3 text-right font-bold text-gray-800 dark:text-slate-100">{formatMoney(proration.currentPlanRate)}</td>
                      </tr>
                      <tr className="hover:bg-gray-50/60 dark:hover:bg-white/[0.02] transition-colors">
                        <td className="py-2.5 px-3">
                          <span className="font-semibold text-[#0A2A5E] dark:text-slate-100 block">2. Prior Plan Daily Pro-Rate</span>
                          <span className="text-[11px] text-gray-500 dark:text-slate-400 block">
                            {formatMoney(proration.currentPlanRate)} ÷ {workingDaysBase} working days
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center text-gray-500 dark:text-slate-400">Per working day</td>
                        <td className="py-2.5 px-3 text-right font-bold text-gray-800 dark:text-slate-100">{formatMoney(prorateResult.currentDailyRate)}/day</td>
                      </tr>
                      <tr className="hover:bg-gray-50/60 dark:hover:bg-white/[0.02] transition-colors">
                        <td className="py-2.5 px-3">
                          <span className="font-semibold text-[#0A2A5E] dark:text-slate-100 block">3. Prior Plan Used Period</span>
                          <span className="text-[11px] text-gray-500 dark:text-slate-400 block">
                            {formatFriendlyDate(proration.coverageStart)} to {formatFriendlyDate(addDays(parseLocalDate(proration.planChangeEffectiveDate), -1))} ({prorateResult.daysOnOldPlan} working days)
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold text-[#006AC1] dark:text-[#38B6FF]">{prorateResult.daysOnOldPlan} working days</td>
                        <td className="py-2.5 px-3 text-right font-bold text-[#0A2A5E] dark:text-white">{formatMoney(prorateResult.oldPlanUsageValue)}</td>
                      </tr>
                      <tr className="bg-[#F0F8FF]/70 dark:bg-[#0F2A4F]/55">
                        <td className="py-2.5 px-3 font-bold text-[#006AC1] dark:text-[#38B6FF]">4. Remaining Unused Plan Credit</td>
                        <td className="py-2.5 px-3 text-center text-gray-600 dark:text-slate-300">
                          {formatMoney(proration.currentPlanRate)} − {formatMoney(prorateResult.oldPlanUsageValue)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-emerald-700 dark:text-emerald-400">{formatMoney(prorateResult.remainingCredit)}</td>
                      </tr>
                      <tr className="hover:bg-gray-50/60 dark:hover:bg-white/[0.02] transition-colors">
                        <td className="py-2.5 px-3 text-gray-700 dark:text-slate-200 font-semibold">5. New Plan Rate</td>
                        <td className="py-2.5 px-3 text-center text-gray-500 dark:text-slate-400">New cycle</td>
                        <td className="py-2.5 px-3 text-right font-bold text-gray-800 dark:text-slate-100">{formatMoney(proration.newPlanRate)}</td>
                      </tr>
                      <tr className="hover:bg-gray-50/60 dark:hover:bg-white/[0.02] transition-colors">
                        <td className="py-2.5 px-3 text-gray-700 dark:text-slate-200 font-semibold">6. Less: Remaining Credit Applied</td>
                        <td className="py-2.5 px-3 text-center text-emerald-700 dark:text-emerald-400 font-semibold">Credit offset</td>
                        <td className="py-2.5 px-3 text-right font-bold text-emerald-700 dark:text-emerald-400">−{formatMoney(prorateResult.remainingCredit)}</td>
                      </tr>
                      {proration.creditsOnFile > 0 && (
                        <tr className="hover:bg-gray-50/60 dark:hover:bg-white/[0.02] transition-colors">
                          <td className="py-2.5 px-3 text-gray-700 dark:text-slate-200">7. Less: Applied Credits on File</td>
                          <td className="py-2.5 px-3 text-center text-gray-500 dark:text-slate-400">Credit balance</td>
                          <td className="py-2.5 px-3 text-right font-bold text-emerald-700 dark:text-emerald-400">−{formatMoney(proration.creditsOnFile)}</td>
                        </tr>
                      )}
                      <tr className="font-bold text-sm border-t-2 border-gray-200 dark:border-[#1E3B6B] bg-gray-50/70 dark:bg-[#08152B]">
                        <td className="py-3 px-3 text-[#0A2A5E] dark:text-white">
                          {prorateResult.refundToClient > 0
                            ? 'Remaining Client Credit / Refund'
                            : 'One-Time Adjustment After Credit Applied'}
                        </td>
                        <td className="py-3 px-3 text-center text-xs font-bold text-gray-500 dark:text-slate-400">Final</td>
                        <td className={`py-3 px-3 text-right text-base font-black ${prorateResult.refundToClient > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-[#006AC1] dark:text-[#38B6FF]'}`}>
                          {formatMoney(prorateResult.refundToClient > 0 ? prorateResult.refundToClient : prorateResult.oneTimeInvoiceAmount)}
                        </td>
                      </tr>
                    </>
                  )}

                  {/* 3. ACTIVE CREDIT AUDIT ROWS */}
                  {mode === 'active_credit' && (
                    <>
                      <tr className="hover:bg-gray-50/60 dark:hover:bg-white/[0.02] transition-colors">
                        <td className="py-2.5 px-3">
                          <span className="font-semibold text-[#0A2A5E] dark:text-slate-100 block">1. Base Plan Rate &amp; Cycle Basis</span>
                          <span className="text-[11px] text-gray-500 dark:text-slate-400 block">
                            {formatMoney(activeCredit.planRatePaid)} ÷ {workingDaysBase} working days in cycle
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold text-gray-700 dark:text-slate-300">{workingDaysBase} working days</td>
                        <td className="py-2.5 px-3 text-right font-bold text-gray-800 dark:text-slate-100">{formatMoney(activeCredit.planRatePaid)}</td>
                      </tr>
                      <tr className="hover:bg-gray-50/60 dark:hover:bg-white/[0.02] transition-colors">
                        <td className="py-2.5 px-3">
                          <span className="font-semibold text-[#0A2A5E] dark:text-slate-100 block">2. Derived Daily Rate</span>
                          <span className="text-[11px] text-gray-500 dark:text-slate-400 block">
                            {formatMoney(activeCredit.planRatePaid)} ÷ {workingDaysBase} days
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center text-gray-500 dark:text-slate-400">Per working day</td>
                        <td className="py-2.5 px-3 text-right font-bold text-gray-800 dark:text-slate-100">{formatMoney(activeCreditResult.dailyRate)}/day</td>
                      </tr>
                      <tr className="hover:bg-gray-50/60 dark:hover:bg-white/[0.02] transition-colors">
                        <td className="py-2.5 px-3">
                          <span className="font-semibold text-[#0A2A5E] dark:text-slate-100 block">3. Derived Base Hourly Rate</span>
                          <span className="text-[11px] text-gray-500 dark:text-slate-400 block">
                            {formatMoney(activeCreditResult.dailyRate)} ÷ {activeCreditResult.shiftHours} hrs ({activeCredit.shiftType})
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold text-[#006AC1] dark:text-[#38B6FF]">{activeCreditResult.shiftHours} hrs/shift</td>
                        <td className="py-2.5 px-3 text-right font-bold text-[#0A2A5E] dark:text-white">{formatMoney(activeCreditResult.baseHourlyRate)}/hr</td>
                      </tr>
                      <tr className="bg-[#F0F8FF]/70 dark:bg-[#0F2A4F]/55">
                        <td className="py-2.5 px-3 font-bold text-[#006AC1] dark:text-[#38B6FF]">4. Gross Adjustment Valuation</td>
                        <td className="py-2.5 px-3 text-center text-[#006AC1] dark:text-[#38B6FF] font-semibold">
                          {activeCreditResult.quantity} {activeCredit.creditUnitType.toLowerCase()} × {formatMoney(activeCreditResult.effectiveUnitRate)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-emerald-700 dark:text-emerald-400">{formatMoney(activeCreditResult.grossCredit)}</td>
                      </tr>

                      {activeCreditResult.processingFee > 0 && (
                        <tr className="hover:bg-gray-50/60 dark:hover:bg-white/[0.02] transition-colors">
                          <td className="py-2.5 px-3">
                            <span className="font-semibold text-[#0A2A5E] dark:text-slate-100 block">5. Less: Processing Fee</span>
                            <span className="text-[11px] text-gray-500 dark:text-slate-400 block">Merchant or administrative processing deduction</span>
                          </td>
                          <td className="py-2.5 px-3 text-center text-gray-500 dark:text-slate-400">Fee</td>
                          <td className="py-2.5 px-3 text-right font-bold text-rose-600 dark:text-rose-400">−{formatMoney(activeCreditResult.processingFee)}</td>
                        </tr>
                      )}

                      <tr className="font-bold text-sm border-t-2 border-gray-200 dark:border-[#1E3B6B] bg-gray-50/70 dark:bg-[#08152B]">
                        <td className="py-3 px-3 text-[#0A2A5E] dark:text-white">
                          Final Credit / Refund Due
                          <span className="text-[11px] text-gray-500 dark:text-slate-400 font-normal block">
                            Destination: {activeCredit.destination}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center text-xs font-bold text-gray-500 dark:text-slate-400">Final</td>
                        <td className="py-3 px-3 text-right text-base text-emerald-700 dark:text-emerald-400 font-black">
                          {formatMoney(activeCreditResult.netCreditRefund)}
                        </td>
                      </tr>
                    </>
                  )}

                  {/* 4. OVERTIME AUDIT ROWS */}
                  {mode === 'overtime' && (
                    <>
                      <tr className="hover:bg-gray-50/60 dark:hover:bg-white/[0.02] transition-colors">
                        <td className="py-2.5 px-3">
                          <span className="font-semibold text-[#0A2A5E] dark:text-slate-100 block">1. Base Plan Rate &amp; Shift Basis</span>
                          <span className="text-[11px] text-gray-500 dark:text-slate-400 block">
                            {formatMoney(overtime.basePlanRate)} ÷ {workingDaysBase} days ÷ {overtimeResult.shiftHours} hrs ({overtime.shiftType})
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold text-gray-700 dark:text-slate-300">{workingDaysBase}d · {overtimeResult.shiftHours}h shift</td>
                        <td className="py-2.5 px-3 text-right font-bold text-gray-800 dark:text-slate-100">{formatMoney(overtimeResult.baseHourlyRate)}/hr</td>
                      </tr>
                      <tr className="hover:bg-gray-50/60 dark:hover:bg-white/[0.02] transition-colors">
                        <td className="py-2.5 px-3">
                          <span className="font-semibold text-[#0A2A5E] dark:text-slate-100 block">
                            2. Regular OT Hourly Rate ({(overtime.regularOtRateType || '150%') === '100%' ? '100% Legacy' : '150% Standard'})
                          </span>
                          <span className="text-[11px] text-gray-500 dark:text-slate-400 block">
                            {formatMoney(overtimeResult.baseHourlyRate)} × {overtimeResult.regularOtMultiplier} multiplier
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center text-gray-500 dark:text-slate-400">
                          {(overtime.regularOtRateType || '150%') === '100%' ? '1.0x Base' : '1.5x Multiplier'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-gray-800 dark:text-slate-100">{formatMoney(overtimeResult.regularOtRate)}/hr</td>
                      </tr>
                      <tr className="bg-[#F0F8FF]/70 dark:bg-[#0F2A4F]/55">
                        <td className="py-2.5 px-3">
                          <span className="font-bold text-[#006AC1] dark:text-[#38B6FF] block">3. Regular Overtime Total</span>
                          <span className="text-[11px] text-gray-600 dark:text-slate-300 block">
                            {overtimeResult.regularOtHours} hrs × {formatMoney(overtimeResult.regularOtRate)}/hr
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold text-[#006AC1] dark:text-[#38B6FF]">
                          {overtimeResult.regularOtHours} hrs
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-[#0A2A5E] dark:text-white">{formatMoney(overtimeResult.regularOtAmount)}</td>
                      </tr>
                      <tr className="hover:bg-gray-50/60 dark:hover:bg-white/[0.02] transition-colors">
                        <td className="py-2.5 px-3">
                          <span className="font-semibold text-[#0A2A5E] dark:text-slate-100 block">4. Holiday OT Hourly Rate (200%)</span>
                          <span className="text-[11px] text-gray-500 dark:text-slate-400 block">
                            {formatMoney(overtimeResult.baseHourlyRate)} × 2.0 multiplier
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center text-gray-500 dark:text-slate-400">2.0x Multiplier</td>
                        <td className="py-2.5 px-3 text-right font-bold text-gray-800 dark:text-slate-100">{formatMoney(overtimeResult.holidayOtRate)}/hr</td>
                      </tr>
                      <tr className="bg-indigo-50/50 dark:bg-indigo-950/40">
                        <td className="py-2.5 px-3">
                          <span className="font-bold text-indigo-800 dark:text-indigo-300 block">5. Holiday Overtime Total</span>
                          <span className="text-[11px] text-gray-600 dark:text-slate-300 block">
                            {overtimeResult.holidayOtHours} hrs × {formatMoney(overtimeResult.holidayOtRate)}/hr
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold text-indigo-700 dark:text-indigo-300">{overtimeResult.holidayOtHours} hrs</td>
                        <td className="py-2.5 px-3 text-right font-bold text-indigo-900 dark:text-indigo-200">{formatMoney(overtimeResult.holidayOtAmount)}</td>
                      </tr>
                      <tr className="font-bold text-sm border-t-2 border-gray-200 dark:border-[#1E3B6B] bg-gray-50/70 dark:bg-[#08152B]">
                        <td className="py-3 px-3 text-[#0A2A5E] dark:text-white">
                          Final Overtime Amount Due
                          <span className="text-[11px] text-gray-500 dark:text-slate-400 font-normal block">
                            Regular OT ({formatMoney(overtimeResult.regularOtAmount)}) + Holiday OT ({formatMoney(overtimeResult.holidayOtAmount)})
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center text-xs font-bold text-gray-500 dark:text-slate-400">Final</td>
                        <td className="py-3 px-3 text-right text-base text-[#006AC1] dark:text-[#38B6FF] font-black">
                          {formatMoney(overtimeResult.totalOtAmountDue)}
                        </td>
                      </tr>
                    </>
                  )}
                </tbody>
              </motion.table>
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Collapsible Client Tie-Up Message Preview & Editor */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.08, ease: [0.2, 0, 0, 1] }}
          className="bg-white dark:bg-[#0B1B36] rounded-3xl border border-gray-200/80 dark:border-[#1B335C] shadow-xs overflow-hidden"
        >
          <button
            type="button"
            onClick={() => setIsMessagePreviewOpen(prev => !prev)}
            className="w-full px-6 py-4 flex items-center justify-between gap-3 text-left hover:bg-gray-50/80 dark:hover:bg-white/[0.03] transition-colors cursor-pointer"
            aria-expanded={isMessagePreviewOpen}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <MessageSquareText size={16} className="text-[#006AC1] dark:text-[#38B6FF] shrink-0" />
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[#0A2A5E] dark:text-white font-display truncate">
                  Client Tie-Up Message Preview
                </h3>
                <p className="text-xs text-gray-500 dark:text-slate-400 truncate">
                  Review or customize wording before pasting into email or Slack.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 text-xs font-semibold text-gray-500 dark:text-slate-400">
              {customMessageDraft !== null && (
                <span className="text-[#006AC1] dark:text-[#38B6FF]">Edited</span>
              )}
              <motion.span
                animate={{ rotate: isMessagePreviewOpen ? 180 : 0 }}
                transition={{ type: 'spring', stiffness: 400, damping: 26 }}
                className="inline-flex"
              >
                <ChevronDown size={16} />
              </motion.span>
            </div>
          </button>

          <AnimatePresence initial={false}>
            {isMessagePreviewOpen && (
              <motion.div
                key="message-preview-body"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
                className="px-6 pb-5 pt-2 border-t border-gray-100 dark:border-[#1B335C] space-y-3"
              >
                <textarea
                  value={effectiveMessage}
                  onChange={e => setCustomMessageDraft(e.target.value)}
                  rows={9}
                  aria-label="Client tie-up message preview"
                  className="w-full p-3.5 bg-gray-50 dark:bg-[#08152B] border border-gray-200 dark:border-[#1F3A68] rounded-2xl text-xs font-medium text-slate-800 dark:text-slate-200 leading-relaxed focus:bg-white dark:focus:bg-[#0D2142] focus:border-[#00B2FF] focus:ring-2 focus:ring-[#00B2FF]/20 outline-none resize-y transition-colors"
                />

                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="text-[11px] text-gray-500 dark:text-slate-400">
                    {customMessageDraft !== null ? (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => setCustomMessageDraft(null)}
                        className="text-[#006AC1] dark:text-[#38B6FF] hover:underline font-semibold cursor-pointer"
                      >
                        Revert to auto-generated breakdown
                      </motion.button>
                    ) : (
                      <span>Synced live with calculator parameters</span>
                    )}
                  </div>

                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.03, y: -1 }}
                    whileTap={{ scale: 0.96 }}
                    transition={{ type: 'spring', stiffness: 450, damping: 26 }}
                    onClick={handleCopyEmail}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#001736] dark:bg-[#006AC1] hover:bg-[#0A2A5E] dark:hover:bg-[#0057A3] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                    <span>{copied ? 'Copied to Clipboard' : 'Copy Client Message'}</span>
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
}
