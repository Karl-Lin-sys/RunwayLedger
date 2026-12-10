export type HireDepartment =
  | 'Engineering'
  | 'Product & Design'
  | 'Sales & Marketing'
  | 'Operations';

export interface PlannedHire {
  id: string;
  role: string;
  department: HireDepartment;
  annualSalary: number;
  startMonth: number; // 1-indexed month from start
  count: number;
}

export interface ModelInputs {
  startDate: string; // YYYY-MM format, e.g. '2027-01'
  horizonMonths: 12 | 24 | 36 | 48;
  startingCash: number;
  startingMrr: number;
  mrrGrowthRatePct: number; // Monthly gross new MRR growth (%)
  churnRatePct: number; // Monthly revenue churn (%)
  grossMarginPct: number; // (%)
  fixedOpexMonthly: number; // Non-payroll monthly operating spend
  currentTeamHeadcount: number;
  currentMonthlyPayroll: number; // Loaded monthly payroll for existing team
  payrollBurdenPct: number; // Employer taxes & benefits applied to planned hires (%)
  arpu: number; // Average revenue per account ($/mo)
  cac: number; // Customer acquisition cost ($)
  plannedHires: PlannedHire[];
}

export interface MonthlyProjection {
  monthIndex: number; // 1..N
  shortLabel: string; // e.g. "Jan '27"
  dateLabel: string; // e.g. "January 2027"
  startingCash: number;
  mrr: number;
  arr: number;
  newMrr: number;
  churnedMrr: number;
  netNewMrr: number;
  grossProfit: number;
  basePayroll: number;
  hiresPayroll: number;
  totalPayroll: number;
  fixedOpex: number;
  totalExpenses: number;
  netCashFlow: number; // grossProfit - totalExpenses (negative when burning)
  netBurn: number; // -netCashFlow (positive when burning cash)
  endingCash: number;
  headcount: number;
  newHiresThisMonth: number;
  activeCustomers: number;
}

export interface CohortPoint {
  month: number;
  retentionPct: number;
  cumulativeGrossProfit: number;
}

export interface UnitEconomics {
  arpu: number;
  cac: number;
  grossMarginPct: number;
  monthlyChurnPct: number;
  grossMarginPerCustomerMonthly: number;
  ltv: number | null;
  ltvCacRatio: number | null;
  cacPaybackMonths: number | null;
  quickRatio: number | null;
  netMrrGrowthPct: number;
  year1BurnMultiple: number | null;
  impliedAnnualRetentionPct: number;
  cohortRetention24m: CohortPoint[];
}

export type RunwayStatus = 'profitable' | 'healthy' | 'caution' | 'critical';

export interface SimulationSummary {
  month1NetBurn: number;
  peakNetBurn: number;
  peakBurnMonth: number | null;
  averageNetBurn: number;
  runwayMonths: number | null; // Exact fractional months to zero cash, or null if never hits 0 within 120m
  zeroCashDateLabel: string | null;
  zeroCashWithinHorizon: boolean;
  runwayStatus: RunwayStatus;
  breakEvenMonth: number | null; // Sustainable operating break-even month within horizon
  firstBreakEvenMonth: number | null; // First month netCashFlow >= 0
  breakEvenDateLabel: string | null;
  endingMrr: number;
  endingArr: number;
  endingCash: number;
  endingHeadcount: number;
  minCashBalance: number;
  minCashMonth: number;
}

export interface SimulationResult {
  months: MonthlyProjection[];
  summary: SimulationSummary;
  unitEconomics: UnitEconomics;
}

export interface SensitivityCell {
  growthPct: number;
  churnPct: number;
  runwayMonths: number | null;
  breakEvenMonth: number | null;
  runwayStatus: RunwayStatus;
}

export interface SensitivityMatrix {
  growthSteps: number[];
  churnSteps: number[];
  cells: SensitivityCell[][]; // rows = growthSteps, cols = churnSteps
}

export interface ScenarioPreset {
  id: string;
  name: string;
  description: string;
  inputs: ModelInputs;
}

const MONTH_NAMES_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const MONTH_NAMES_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function formatMonthOffset(
  startDate: string,
  offsetMonths: number
): { shortLabel: string; dateLabel: string } {
  const [rawYear, rawMonth] = startDate.split('-').map(Number);
  const baseYear = Number.isFinite(rawYear) && rawYear > 1900 ? rawYear : 2027;
  const baseMonthIndex =
    Number.isFinite(rawMonth) && rawMonth >= 1 && rawMonth <= 12 ? rawMonth - 1 : 0;

  const totalMonths = baseYear * 12 + baseMonthIndex + (offsetMonths - 1);
  const year = Math.floor(totalMonths / 12);
  const monthIdx = ((totalMonths % 12) + 12) % 12;

  return {
    shortLabel: `${MONTH_NAMES_SHORT[monthIdx]} '${String(year).slice(-2)}`,
    dateLabel: `${MONTH_NAMES_FULL[monthIdx]} ${year}`,
  };
}

export function loadedMonthlySalary(annualSalary: number, payrollBurdenPct: number): number {
  const safeSalary = Math.max(0, annualSalary);
  const safeBurden = Math.max(0, payrollBurdenPct);
  return (safeSalary / 12) * (1 + safeBurden / 100);
}

function projectSingleMonth(
  prevCash: number,
  prevMrr: number,
  monthIndex: number,
  inputs: ModelInputs
): MonthlyProjection {
  const safeGrowth = Math.max(0, inputs.mrrGrowthRatePct) / 100;
  const safeChurn = Math.min(100, Math.max(0, inputs.churnRatePct)) / 100;
  const safeMargin = Math.min(100, Math.max(0, inputs.grossMarginPct)) / 100;

  const newMrr = prevMrr * safeGrowth;
  const churnedMrr = prevMrr * safeChurn;
  const netNewMrr = newMrr - churnedMrr;
  const mrr = Math.max(0, prevMrr + netNewMrr);
  const arr = mrr * 12;
  const grossProfit = mrr * safeMargin;

  let hiresPayroll = 0;
  let activePlannedHeadcount = 0;
  let newHiresThisMonth = 0;

  for (const hire of inputs.plannedHires) {
    const count = Math.max(0, Math.round(hire.count));
    if (count === 0) continue;
    if (hire.startMonth <= monthIndex) {
      activePlannedHeadcount += count;
      hiresPayroll += loadedMonthlySalary(hire.annualSalary, inputs.payrollBurdenPct) * count;
    }
    if (hire.startMonth === monthIndex) {
      newHiresThisMonth += count;
    }
  }

  const basePayroll = Math.max(0, inputs.currentMonthlyPayroll);
  const totalPayroll = basePayroll + hiresPayroll;
  const fixedOpex = Math.max(0, inputs.fixedOpexMonthly);
  const totalExpenses = totalPayroll + fixedOpex;
  const netCashFlow = grossProfit - totalExpenses;
  const netBurn = -netCashFlow;
  const endingCash = prevCash + netCashFlow;
  const headcount = Math.max(0, Math.round(inputs.currentTeamHeadcount)) + activePlannedHeadcount;
  const activeCustomers = inputs.arpu > 0 ? Math.round(mrr / inputs.arpu) : 0;

  const { shortLabel, dateLabel } = formatMonthOffset(inputs.startDate, monthIndex);

  return {
    monthIndex,
    shortLabel,
    dateLabel,
    startingCash: prevCash,
    mrr,
    arr,
    newMrr,
    churnedMrr,
    netNewMrr,
    grossProfit,
    basePayroll,
    hiresPayroll,
    totalPayroll,
    fixedOpex,
    totalExpenses,
    netCashFlow,
    netBurn,
    endingCash,
    headcount,
    newHiresThisMonth,
    activeCustomers,
  };
}

export function computeUnitEconomics(
  inputs: ModelInputs,
  months: MonthlyProjection[]
): UnitEconomics {
  const arpu = Math.max(0, inputs.arpu);
  const cac = Math.max(0, inputs.cac);
  const grossMarginPct = Math.min(100, Math.max(0, inputs.grossMarginPct));
  const monthlyChurnPct = Math.min(100, Math.max(0, inputs.churnRatePct));
  const mrrGrowthRatePct = Math.max(0, inputs.mrrGrowthRatePct);

  const grossMarginPerCustomerMonthly = arpu * (grossMarginPct / 100);
  const ltv =
    monthlyChurnPct > 0 ? grossMarginPerCustomerMonthly / (monthlyChurnPct / 100) : null;
  const ltvCacRatio = ltv !== null && cac > 0 ? ltv / cac : null;
  const cacPaybackMonths =
    grossMarginPerCustomerMonthly > 0 ? cac / grossMarginPerCustomerMonthly : null;
  const quickRatio = monthlyChurnPct > 0 ? mrrGrowthRatePct / monthlyChurnPct : null;
  const netMrrGrowthPct = mrrGrowthRatePct - monthlyChurnPct;

  const year1Slice = months.slice(0, Math.min(12, months.length));
  const year1NetBurn = year1Slice.reduce((sum, m) => sum + m.netBurn, 0);
  const year1EndMrr = year1Slice.length > 0 ? year1Slice[year1Slice.length - 1].mrr : inputs.startingMrr;
  const year1NetNewArr = (year1EndMrr - inputs.startingMrr) * 12;

  let year1BurnMultiple: number | null = null;
  if (year1NetBurn > 0 && year1NetNewArr > 0) {
    year1BurnMultiple = year1NetBurn / year1NetNewArr;
  } else if (year1NetBurn <= 0) {
    year1BurnMultiple = 0; // Cash generative in year 1
  }

  const monthlyRetentionFactor = 1 - monthlyChurnPct / 100;
  const impliedAnnualRetentionPct = Math.pow(monthlyRetentionFactor, 12) * 100;

  const cohortRetention24m: CohortPoint[] = [];
  let cumulativeGrossProfit = 0;
  for (let m = 1; m <= 24; m++) {
    const retention = Math.pow(monthlyRetentionFactor, m - 1);
    cumulativeGrossProfit += grossMarginPerCustomerMonthly * retention;
    cohortRetention24m.push({
      month: m,
      retentionPct: retention * 100,
      cumulativeGrossProfit,
    });
  }

  return {
    arpu,
    cac,
    grossMarginPct,
    monthlyChurnPct,
    grossMarginPerCustomerMonthly,
    ltv,
    ltvCacRatio,
    cacPaybackMonths,
    quickRatio,
    netMrrGrowthPct,
    year1BurnMultiple,
    impliedAnnualRetentionPct,
    cohortRetention24m,
  };
}

export function runSimulation(inputs: ModelInputs): SimulationResult {
  const horizon = inputs.horizonMonths;
  const maxCheckMonths = Math.max(horizon, 120);

  const visibleMonths: MonthlyProjection[] = [];
  let prevCash = Math.max(0, inputs.startingCash);
  let prevMrr = Math.max(0, inputs.startingMrr);

  let runwayMonths: number | null = null;
  let zeroCashDateLabel: string | null = null;

  if (prevCash <= 0) {
    // Check if Month 1 is immediately negative or starting cash is already 0
    const firstCheck = projectSingleMonth(prevCash, prevMrr, 1, inputs);
    if (firstCheck.netCashFlow < 0) {
      runwayMonths = 0;
      zeroCashDateLabel = firstCheck.shortLabel;
    }
  }

  for (let m = 1; m <= maxCheckMonths; m++) {
    const row = projectSingleMonth(prevCash, prevMrr, m, inputs);

    if (runwayMonths === null && row.endingCash <= 0) {
      if (prevCash > 0 && prevCash > row.endingCash) {
        const fraction = prevCash / (prevCash - row.endingCash);
        runwayMonths = (m - 1) + fraction;
      } else {
        runwayMonths = m - 1;
      }
      const zeroOffset = Math.max(1, Math.ceil(runwayMonths));
      zeroCashDateLabel = formatMonthOffset(inputs.startDate, zeroOffset).shortLabel;
    }

    if (m <= horizon) {
      visibleMonths.push(row);
    }

    prevCash = row.endingCash;
    prevMrr = row.mrr;

    // Early stop once outside horizon and cash has run out or trajectory is firmly positive with growing MRR
    if (m >= horizon && (runwayMonths !== null || (row.netCashFlow > 0 && row.endingCash > 0 && row.netNewMrr >= 0))) {
      break;
    }
  }

  const month1NetBurn = visibleMonths[0]?.netBurn ?? 0;

  let peakNetBurn = 0;
  let peakBurnMonth: number | null = null;
  let totalNetBurn = 0;
  let minCashBalance = visibleMonths[0]?.endingCash ?? inputs.startingCash;
  let minCashMonth = 1;

  for (const row of visibleMonths) {
    totalNetBurn += row.netBurn;
    if (row.netBurn > peakNetBurn) {
      peakNetBurn = row.netBurn;
      peakBurnMonth = row.monthIndex;
    }
    if (row.endingCash < minCashBalance) {
      minCashBalance = row.endingCash;
      minCashMonth = row.monthIndex;
    }
  }

  const averageNetBurn = visibleMonths.length > 0 ? totalNetBurn / visibleMonths.length : 0;

  // Break-even calculation within visible horizon
  let firstBreakEvenMonth: number | null = null;
  let breakEvenMonth: number | null = null;

  for (let i = 0; i < visibleMonths.length; i++) {
    if (visibleMonths[i].netCashFlow >= 0) {
      if (firstBreakEvenMonth === null) {
        firstBreakEvenMonth = visibleMonths[i].monthIndex;
      }
      const staysPositive = visibleMonths.slice(i).every((r) => r.netCashFlow >= 0);
      if (staysPositive) {
        breakEvenMonth = visibleMonths[i].monthIndex;
        break;
      }
    }
  }

  if (breakEvenMonth === null && firstBreakEvenMonth !== null) {
    breakEvenMonth = firstBreakEvenMonth;
  }

  const breakEvenDateLabel =
    breakEvenMonth !== null
      ? visibleMonths[breakEvenMonth - 1]?.shortLabel ?? null
      : null;

  const zeroCashWithinHorizon = runwayMonths !== null && runwayMonths <= horizon;

  let runwayStatus: RunwayStatus;
  if (runwayMonths === null) {
    runwayStatus = 'profitable';
  } else if (runwayMonths >= 18) {
    runwayStatus = 'healthy';
  } else if (runwayMonths >= 9) {
    runwayStatus = 'caution';
  } else {
    runwayStatus = 'critical';
  }

  const lastMonth = visibleMonths[visibleMonths.length - 1];

  const summary: SimulationSummary = {
    month1NetBurn,
    peakNetBurn,
    peakBurnMonth,
    averageNetBurn,
    runwayMonths,
    zeroCashDateLabel,
    zeroCashWithinHorizon,
    runwayStatus,
    breakEvenMonth,
    firstBreakEvenMonth,
    breakEvenDateLabel,
    endingMrr: lastMonth?.mrr ?? inputs.startingMrr,
    endingArr: lastMonth?.arr ?? inputs.startingMrr * 12,
    endingCash: lastMonth?.endingCash ?? inputs.startingCash,
    endingHeadcount: lastMonth?.headcount ?? inputs.currentTeamHeadcount,
    minCashBalance,
    minCashMonth,
  };

  const unitEconomics = computeUnitEconomics(inputs, visibleMonths);

  return {
    months: visibleMonths,
    summary,
    unitEconomics,
  };
}

export function computeSensitivityMatrix(inputs: ModelInputs): SensitivityMatrix {
  const growthOffsets = [-4, -2, 0, 2, 4];
  const churnOffsets = [-1.5, -0.75, 0, 0.75, 1.5];

  const growthSteps = growthOffsets.map((d) =>
    Math.max(0, Number((inputs.mrrGrowthRatePct + d).toFixed(1)))
  );
  const churnSteps = churnOffsets.map((d) =>
    Math.min(25, Math.max(0.2, Number((inputs.churnRatePct + d).toFixed(2))))
  );

  const cells: SensitivityCell[][] = growthSteps.map((growthPct) =>
    churnSteps.map((churnPct) => {
      const sim = runSimulation({
        ...inputs,
        mrrGrowthRatePct: growthPct,
        churnRatePct: churnPct,
      });
      return {
        growthPct,
        churnPct,
        runwayMonths: sim.summary.runwayMonths,
        breakEvenMonth: sim.summary.breakEvenMonth,
        runwayStatus: sim.summary.runwayStatus,
      };
    })
  );

  return {
    growthSteps,
    churnSteps,
    cells,
  };
}

export function formatCurrency(value: number, showSign = false): string {
  const abs = Math.abs(value);
  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(abs);

  if (value < 0) return `-${formatted}`;
  if (showSign && value > 0) return `+${formatted}`;
  return formatted;
}

export function formatCompactCurrency(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    return `${sign}$${(abs / 1_000_000).toFixed(2).replace(/\.00$/, '')}M`;
  }
  if (abs >= 1_000) {
    return `${sign}$${(abs / 1_000).toFixed(abs >= 100_000 ? 0 : 1).replace(/\.0$/, '')}k`;
  }
  return `${sign}$${Math.round(abs)}`;
}

export function exportLedgerToCsv(months: MonthlyProjection[]): string {
  const headers = [
    'Month',
    'Date',
    'Headcount',
    'New Hires',
    'MRR ($)',
    'ARR ($)',
    'New MRR ($)',
    'Churned MRR ($)',
    'Gross Profit ($)',
    'Base Payroll ($)',
    'Planned Hires Payroll ($)',
    'Total Payroll ($)',
    'Fixed OpEx ($)',
    'Total Expenses ($)',
    'Net Burn ($)',
    'Net Cash Flow ($)',
    'Ending Cash ($)',
  ];

  const rows = months.map((m) => [
    m.monthIndex,
    `"${m.dateLabel}"`,
    m.headcount,
    m.newHiresThisMonth,
    Math.round(m.mrr),
    Math.round(m.arr),
    Math.round(m.newMrr),
    Math.round(m.churnedMrr),
    Math.round(m.grossProfit),
    Math.round(m.basePayroll),
    Math.round(m.hiresPayroll),
    Math.round(m.totalPayroll),
    Math.round(m.fixedOpex),
    Math.round(m.totalExpenses),
    Math.round(m.netBurn),
    Math.round(m.netCashFlow),
    Math.round(m.endingCash),
  ]);

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'seed-baseline',
    name: 'Seed Baseline',
    description: 'Balanced 24-month seed plan with 3 targeted hires and steady 10.5% monthly growth.',
    inputs: {
      startDate: '2027-01',
      horizonMonths: 24,
      startingCash: 950_000,
      startingMrr: 24_000,
      mrrGrowthRatePct: 10.5,
      churnRatePct: 2.5,
      grossMarginPct: 82,
      fixedOpexMonthly: 15_000,
      currentTeamHeadcount: 4,
      currentMonthlyPayroll: 44_000,
      payrollBurdenPct: 20,
      arpu: 240,
      cac: 1_150,
      plannedHires: [
        {
          id: 'hire-1',
          role: 'Senior Full-Stack Engineer',
          department: 'Engineering',
          annualSalary: 165_000,
          startMonth: 3,
          count: 1,
        },
        {
          id: 'hire-2',
          role: 'Account Executive',
          department: 'Sales & Marketing',
          annualSalary: 135_000,
          startMonth: 6,
          count: 1,
        },
        {
          id: 'hire-3',
          role: 'Customer Success Lead',
          department: 'Operations',
          annualSalary: 105_000,
          startMonth: 10,
          count: 1,
        },
      ],
    },
  },
  {
    id: 'aggressive-scale',
    name: 'Aggressive Scale',
    description: 'Post-seed expansion with rapid engineering and GTM hiring ahead of Series A.',
    inputs: {
      startDate: '2027-01',
      horizonMonths: 24,
      startingCash: 2_100_000,
      startingMrr: 42_000,
      mrrGrowthRatePct: 13.5,
      churnRatePct: 3.0,
      grossMarginPct: 80,
      fixedOpexMonthly: 28_000,
      currentTeamHeadcount: 6,
      currentMonthlyPayroll: 72_000,
      payrollBurdenPct: 22,
      arpu: 320,
      cac: 1_850,
      plannedHires: [
        {
          id: 'agg-1',
          role: 'Staff Backend Engineer',
          department: 'Engineering',
          annualSalary: 195_000,
          startMonth: 2,
          count: 2,
        },
        {
          id: 'agg-2',
          role: 'Product Designer',
          department: 'Product & Design',
          annualSalary: 150_000,
          startMonth: 4,
          count: 1,
        },
        {
          id: 'agg-3',
          role: 'Enterprise AE',
          department: 'Sales & Marketing',
          annualSalary: 160_000,
          startMonth: 5,
          count: 2,
        },
        {
          id: 'agg-4',
          role: 'Head of Growth',
          department: 'Sales & Marketing',
          annualSalary: 175_000,
          startMonth: 8,
          count: 1,
        },
      ],
    },
  },
  {
    id: 'default-alive',
    name: 'Default Alive',
    description: 'Capital-efficient path prioritizing unit economics and reaching break-even before zero cash.',
    inputs: {
      startDate: '2027-01',
      horizonMonths: 24,
      startingCash: 1_150_000,
      startingMrr: 46_000,
      mrrGrowthRatePct: 11.0,
      churnRatePct: 1.8,
      grossMarginPct: 85,
      fixedOpexMonthly: 13_500,
      currentTeamHeadcount: 4,
      currentMonthlyPayroll: 42_000,
      payrollBurdenPct: 18,
      arpu: 290,
      cac: 980,
      plannedHires: [
        {
          id: 'da-1',
          role: 'Product Engineer',
          department: 'Engineering',
          annualSalary: 155_000,
          startMonth: 4,
          count: 1,
        },
        {
          id: 'da-2',
          role: 'Solutions Engineer',
          department: 'Sales & Marketing',
          annualSalary: 130_000,
          startMonth: 9,
          count: 1,
        },
      ],
    },
  },
];
