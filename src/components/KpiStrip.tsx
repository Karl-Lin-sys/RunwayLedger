import {
  formatCompactCurrency,
  formatCurrency,
  type SimulationResult,
} from '../utils/financialModel';

interface KpiStripProps {
  simulation: SimulationResult;
  horizonMonths: number;
}

const STATUS_META = {
  profitable: {
    label: 'Cash-flow positive',
    textClass: 'text-emerald-700',
  },
  healthy: {
    label: 'Healthy runway',
    textClass: 'text-emerald-700',
  },
  caution: {
    label: 'Tight runway',
    textClass: 'text-amber-700',
  },
  critical: {
    label: 'Critical runway',
    textClass: 'text-red-600',
  },
} as const;

export function KpiStrip({ simulation, horizonMonths }: KpiStripProps) {
  const { summary, unitEconomics } = simulation;
  const statusInfo = STATUS_META[summary.runwayStatus];

  const runwayPrimary =
    summary.runwayMonths === null
      ? 'Infinite'
      : `${summary.runwayMonths.toFixed(1)} mos`;

  const runwaySecondary =
    summary.runwayMonths === null
      ? 'Zero-cash date not reached'
      : summary.zeroCashWithinHorizon
        ? `Zero cash ${summary.zeroCashDateLabel}`
        : `Zero cash ${summary.zeroCashDateLabel} (beyond ${horizonMonths}m)`;

  const breakEvenPrimary =
    summary.breakEvenMonth !== null
      ? `Month ${summary.breakEvenMonth}`
      : 'Not reached';

  const breakEvenSecondary =
    summary.breakEvenDateLabel !== null
      ? `${summary.breakEvenDateLabel} · Ending MRR ${formatCompactCurrency(summary.endingMrr)}`
      : `Within ${horizonMonths}-month horizon`;

  const burnPrimary =
    summary.month1NetBurn <= 0
      ? `+${formatCompactCurrency(Math.abs(summary.month1NetBurn))}/mo`
      : `${formatCompactCurrency(summary.month1NetBurn)}/mo`;

  const burnSecondary =
    summary.peakNetBurn > 0 && summary.peakBurnMonth !== null
      ? `Peak ${formatCompactCurrency(summary.peakNetBurn)}/mo in M${summary.peakBurnMonth}`
      : 'Net cash generative from Month 1';

  const ltvCacText =
    unitEconomics.ltvCacRatio !== null
      ? `${unitEconomics.ltvCacRatio.toFixed(1)}x`
      : '—';

  const paybackText =
    unitEconomics.cacPaybackMonths !== null
      ? `${unitEconomics.cacPaybackMonths.toFixed(1)} mo payback`
      : '—';

  return (
    <section
      aria-label="Key financial metrics"
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
    >
      <div className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
          <span>Cash Runway</span>
          <span className={`font-semibold ${statusInfo.textClass}`}>
            {statusInfo.label}
          </span>
        </div>
        <div
          data-testid="kpi-runway"
          className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 font-mono tabular-nums"
        >
          {runwayPrimary}
        </div>
        <p
          data-testid="kpi-zero-cash"
          className="mt-1 text-xs text-slate-500 font-mono tabular-nums truncate"
        >
          {runwaySecondary}
        </p>
      </div>

      <div className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
          <span>Break-Even Month</span>
          <span
            className={`font-semibold ${
              summary.breakEvenMonth !== null ? 'text-emerald-700' : 'text-slate-500'
            }`}
          >
            {summary.breakEvenMonth !== null ? 'Operating parity' : 'Pending scale'}
          </span>
        </div>
        <div
          data-testid="kpi-breakeven"
          className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 font-mono tabular-nums"
        >
          {breakEvenPrimary}
        </div>
        <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums truncate">
          {breakEvenSecondary}
        </p>
      </div>

      <div className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
          <span>Month 1 Net Burn</span>
          <span
            className={`font-semibold ${
              summary.month1NetBurn <= 0 ? 'text-emerald-700' : 'text-red-600'
            }`}
          >
            {summary.month1NetBurn <= 0 ? 'Surplus' : 'Monthly outflow'}
          </span>
        </div>
        <div
          data-testid="kpi-burn"
          className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 font-mono tabular-nums"
        >
          {burnPrimary}
        </div>
        <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums truncate">
          {burnSecondary}
        </p>
      </div>

      <div className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
          <span>LTV : CAC Ratio</span>
          <span
            className={`font-semibold ${
              unitEconomics.ltvCacRatio !== null && unitEconomics.ltvCacRatio >= 3
                ? 'text-emerald-700'
                : 'text-amber-700'
            }`}
          >
            {unitEconomics.ltvCacRatio !== null && unitEconomics.ltvCacRatio >= 3
              ? 'Target >= 3.0x'
              : 'Below 3.0x target'}
          </span>
        </div>
        <div
          data-testid="kpi-ltv-cac"
          className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 font-mono tabular-nums"
        >
          {ltvCacText}
        </div>
        <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums truncate">
          {unitEconomics.ltv !== null
            ? `LTV ${formatCurrency(unitEconomics.ltv)} · ${paybackText}`
            : '0% churn (infinite LTV)'}
        </p>
      </div>
    </section>
  );
}
