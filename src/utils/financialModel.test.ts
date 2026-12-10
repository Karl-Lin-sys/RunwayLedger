import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSensitivityMatrix,
  exportLedgerToCsv,
  loadedMonthlySalary,
  runSimulation,
  SCENARIO_PRESETS,
  type ModelInputs,
} from './financialModel';

function makeBaseInputs(overrides: Partial<ModelInputs> = {}): ModelInputs {
  return {
    startDate: '2027-01',
    horizonMonths: 24,
    startingCash: 600_000,
    startingMrr: 0,
    mrrGrowthRatePct: 10,
    churnRatePct: 2,
    grossMarginPct: 80,
    fixedOpexMonthly: 10_000,
    currentTeamHeadcount: 2,
    currentMonthlyPayroll: 20_000,
    payrollBurdenPct: 20,
    arpu: 200,
    cac: 800,
    plannedHires: [],
    ...overrides,
  };
}

test('zero MRR constant burn produces exact runway and zero-cash date', () => {
  // Monthly burn = 20,000 payroll + 10,000 opex = 30,000. 600,000 / 30,000 = 20 months.
  const result = runSimulation(makeBaseInputs());
  assert.equal(result.summary.month1NetBurn, 30_000);
  assert.equal(result.summary.runwayMonths, 20);
  assert.equal(result.summary.zeroCashDateLabel, "Aug '28");
  assert.equal(result.summary.zeroCashWithinHorizon, true);
  assert.equal(result.summary.breakEvenMonth, null);
});

test('fractional runway interpolation works accurately when cash crosses zero mid-month', () => {
  // Burn = 40,000/mo, cash = 100,000 -> M1 end: 60k, M2 end: 20k, M3 end: -20k
  // Exact runway = 2 + 20,000 / (20,000 - (-20,000)) = 2.5 months
  const result = runSimulation(
    makeBaseInputs({
      startingCash: 100_000,
      currentMonthlyPayroll: 30_000,
      fixedOpexMonthly: 10_000,
    })
  );
  assert.equal(result.summary.runwayMonths, 2.5);
  assert.equal(result.summary.runwayStatus, 'critical');
});

test('planned hires step up headcount and payroll strictly from their startMonth', () => {
  const result = runSimulation(
    makeBaseInputs({
      plannedHires: [
        {
          id: 'h1',
          role: 'Engineer',
          department: 'Engineering',
          annualSalary: 120_000, // 10k/mo * 1.2 burden = 12k/mo
          startMonth: 4,
          count: 2,
        },
      ],
    })
  );

  assert.equal(loadedMonthlySalary(120_000, 20), 12_000);

  // Month 3: still baseline
  assert.equal(result.months[2].headcount, 2);
  assert.equal(result.months[2].totalPayroll, 20_000);
  assert.equal(result.months[2].newHiresThisMonth, 0);

  // Month 4: +2 hires = +24,000/mo payroll
  assert.equal(result.months[3].headcount, 4);
  assert.equal(result.months[3].hiresPayroll, 24_000);
  assert.equal(result.months[3].totalPayroll, 44_000);
  assert.equal(result.months[3].newHiresThisMonth, 2);
  assert.equal(result.months[3].netBurn, 54_000);
});

test('MRR growth & break-even detection identify profitable trajectory', () => {
  const result = runSimulation(
    makeBaseInputs({
      startingCash: 500_000,
      startingMrr: 30_000,
      mrrGrowthRatePct: 12,
      churnRatePct: 2, // net 10%/mo
      grossMarginPct: 80,
      currentMonthlyPayroll: 25_000,
      fixedOpexMonthly: 10_000, // total expenses = 35,000; need 43,750 MRR for 35k GP
    })
  );

  assert.ok(result.summary.breakEvenMonth !== null);
  assert.ok(result.summary.breakEvenMonth <= 6);
  assert.equal(result.summary.runwayMonths, null);
  assert.equal(result.summary.runwayStatus, 'profitable');
  assert.equal(result.summary.zeroCashDateLabel, null);
});

test('SaaS unit economics compute LTV, LTV:CAC, Payback, and Quick Ratio accurately', () => {
  const result = runSimulation(
    makeBaseInputs({
      startingMrr: 20_000,
      mrrGrowthRatePct: 12,
      churnRatePct: 3,
      grossMarginPct: 80,
      arpu: 300,
      cac: 1_200,
    })
  );

  // Gross margin / customer / mo = 300 * 0.8 = 240
  // LTV = 240 / 0.03 = 8,000
  // LTV:CAC = 8,000 / 1,200 = 6.6667
  // Payback = 1,200 / 240 = 5 months
  // Quick ratio = 12 / 3 = 4
  assert.equal(result.unitEconomics.grossMarginPerCustomerMonthly, 240);
  assert.equal(Math.round(result.unitEconomics.ltv ?? 0), 8000);
  assert.ok(Math.abs((result.unitEconomics.ltvCacRatio ?? 0) - 8000 / 1200) < 0.001);
  assert.equal(result.unitEconomics.cacPaybackMonths, 5);
  assert.equal(result.unitEconomics.quickRatio, 4);
  assert.equal(result.unitEconomics.cohortRetention24m.length, 24);
});

test('sensitivity matrix returns 5x5 grid and CSV export contains all months', () => {
  const preset = SCENARIO_PRESETS[0].inputs;
  const matrix = computeSensitivityMatrix(preset);
  assert.equal(matrix.growthSteps.length, 5);
  assert.equal(matrix.churnSteps.length, 5);
  assert.equal(matrix.cells.length, 5);
  assert.equal(matrix.cells[0].length, 5);

  const sim = runSimulation(preset);
  const csv = exportLedgerToCsv(sim.months);
  const lines = csv.trim().split('\n');
  assert.equal(lines.length, preset.horizonMonths + 1);
});
