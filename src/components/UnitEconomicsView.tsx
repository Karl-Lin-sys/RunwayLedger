import { useMemo } from 'react';
import {
  computeSensitivityMatrix,
  formatCurrency,
  type ModelInputs,
  type SimulationResult,
} from '../utils/financialModel';

interface UnitEconomicsViewProps {
  inputs: ModelInputs;
  simulation: SimulationResult;
}

export function UnitEconomicsView({ inputs, simulation }: UnitEconomicsViewProps) {
  const { unitEconomics } = simulation;
  const sensitivity = useMemo(() => computeSensitivityMatrix(inputs), [inputs]);

  // Cohort Chart Dimensions
  const width = 680;
  const height = 250;
  const pad = { top: 20, right: 64, bottom: 32, left: 48 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const cohort = unitEconomics.cohortRetention24m;
  const maxCumGp = Math.max(
    unitEconomics.cac * 1.2,
    cohort[cohort.length - 1]?.cumulativeGrossProfit ?? 1000
  );

  const getX = (idx: number) =>
    pad.left + (idx / Math.max(1, cohort.length - 1)) * plotW;
  const getPctY = (pct: number) => pad.top + plotH - (pct / 100) * plotH;
  const getGpY = (gp: number) =>
    pad.top + plotH - (gp / Math.max(1, maxCumGp)) * plotH;

  const retentionPath = cohort
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(2)} ${getPctY(p.retentionPct).toFixed(2)}`)
    .join(' ');

  const gpPath = cohort
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(2)} ${getGpY(p.cumulativeGrossProfit).toFixed(2)}`)
    .join(' ');

  const cacY = getGpY(unitEconomics.cac);

  return (
    <div className="space-y-6">
      {/* Unit Economics KPI Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">Customer LTV</div>
          <div className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-slate-900">
            {unitEconomics.ltv !== null ? formatCurrency(unitEconomics.ltv) : 'Infinite'}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {formatCurrency(unitEconomics.grossMarginPerCustomerMonthly)} GP/mo per account
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">LTV : CAC Ratio</div>
          <div className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-slate-900">
            {unitEconomics.ltvCacRatio !== null
              ? `${unitEconomics.ltvCacRatio.toFixed(2)}x`
              : '—'}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {unitEconomics.ltvCacRatio !== null && unitEconomics.ltvCacRatio >= 3
              ? 'Healthy (>= 3.0x benchmark)'
              : 'Tight (< 3.0x benchmark)'}
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">CAC Payback</div>
          <div className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-slate-900">
            {unitEconomics.cacPaybackMonths !== null
              ? `${unitEconomics.cacPaybackMonths.toFixed(1)} mos`
              : '—'}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            Target &le; 12 months for seed SaaS
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">SaaS Quick Ratio</div>
          <div className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-slate-900">
            {unitEconomics.quickRatio !== null
              ? `${unitEconomics.quickRatio.toFixed(2)}x`
              : '—'}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            12m retention {unitEconomics.impliedAnnualRetentionPct.toFixed(1)}%
          </div>
        </div>
      </section>

      {/* Cohort Retention & Payback Curve */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              24-Month Cohort Retention &amp; Cumulative Gross Profit
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tracks revenue retention decay against cumulative gross margin payback vs. CAC ({formatCurrency(unitEconomics.cac)})
            </p>
          </div>
        </div>

        <div className="mt-4 w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto min-w-[480px] select-none"
            role="img"
            aria-label="24-month cohort retention and cumulative gross profit chart"
          >
            {[0, 25, 50, 75, 100].map((pct) => {
              const y = getPctY(pct);
              const gpVal = (maxCumGp * pct) / 100;
              return (
                <g key={pct}>
                  <line x1={pad.left} y1={y} x2={width - pad.right} y2={y} stroke="#e2e8f0" />
                  <text
                    x={pad.left - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-500 text-[10px] font-mono tabular-nums"
                  >
                    {pct}%
                  </text>
                  <text
                    x={width - pad.right + 8}
                    y={y + 4}
                    textAnchor="start"
                    className="fill-emerald-700 text-[10px] font-mono tabular-nums"
                  >
                    {formatCurrency(gpVal)}
                  </text>
                </g>
              );
            })}

            {/* CAC Threshold Line */}
            {unitEconomics.cac > 0 && unitEconomics.cac <= maxCumGp && (
              <g>
                <line
                  x1={pad.left}
                  y1={cacY}
                  x2={width - pad.right}
                  y2={cacY}
                  stroke="#d97706"
                  strokeWidth={1.25}
                  strokeDasharray="4 3"
                />
                <text
                  x={width - pad.right - 6}
                  y={cacY - 6}
                  textAnchor="end"
                  className="fill-amber-700 text-[10px] font-mono font-semibold"
                >
                  CAC {formatCurrency(unitEconomics.cac)}
                </text>
              </g>
            )}

            {/* Retention Curve */}
            <path d={retentionPath} fill="none" stroke="#1d4ed8" strokeWidth={2.25} />

            {/* Cumulative Gross Profit Curve */}
            <path d={gpPath} fill="none" stroke="#16a34a" strokeWidth={2.25} />

            {[1, 6, 12, 18, 24].map((m) => (
              <text
                key={m}
                x={getX(m - 1)}
                y={height - 10}
                textAnchor="middle"
                className="fill-slate-500 text-[10px] font-mono tabular-nums"
              >
                M{m}
              </text>
            ))}
          </svg>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-6 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-blue-700 inline-block" aria-hidden="true" />
            Cohort Retention (%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-emerald-600 inline-block" aria-hidden="true" />
            Cumulative Gross Profit ($)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 border-t-2 border-dashed border-amber-600 inline-block" aria-hidden="true" />
            Blended CAC Threshold
          </span>
        </div>
      </section>

      {/* Growth vs Churn Sensitivity Matrix */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="pb-3 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">
            Growth vs. Churn Runway Sensitivity
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Shows runway months and break-even timing across variations around your current {inputs.mrrGrowthRatePct}% growth and {inputs.churnRatePct}% churn
          </p>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-center border-collapse text-xs font-mono tabular-nums">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 px-3 text-left font-sans font-semibold">
                  MRR Growth \ Churn
                </th>
                {sensitivity.churnSteps.map((c) => (
                  <th key={c} className="py-2 px-3 font-semibold">
                    {c.toFixed(2)}% churn
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sensitivity.growthSteps.map((g, rIdx) => (
                <tr key={g}>
                  <th className="py-2.5 px-3 text-left font-semibold text-slate-700">
                    {g.toFixed(1)}% growth
                  </th>
                  {sensitivity.cells[rIdx].map((cell, cIdx) => {
                    const isCenter = rIdx === 2 && cIdx === 2;
                    const bgClass =
                      cell.runwayStatus === 'profitable'
                        ? 'bg-emerald-50 text-emerald-800'
                        : cell.runwayStatus === 'healthy'
                          ? 'bg-blue-50 text-blue-800'
                          : cell.runwayStatus === 'caution'
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-red-50 text-red-700';

                    return (
                      <td
                        key={`${rIdx}-${cIdx}`}
                        className={`py-2.5 px-3 border border-white ${bgClass} ${
                          isCenter ? 'ring-2 ring-slate-900 ring-inset font-bold' : ''
                        }`}
                      >
                        <div>
                          {cell.runwayMonths === null
                            ? 'Default Alive'
                            : `${cell.runwayMonths.toFixed(1)}m`}
                        </div>
                        <div className="text-[10px] opacity-80">
                          {cell.breakEvenMonth !== null
                            ? `BE M${cell.breakEvenMonth}`
                            : 'No BE'}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
