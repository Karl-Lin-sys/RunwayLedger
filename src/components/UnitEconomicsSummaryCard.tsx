import { ArrowRight } from 'lucide-react';
import {
  formatCompactCurrency,
  formatCurrency,
  type SimulationResult,
} from '../utils/financialModel';

interface UnitEconomicsSummaryCardProps {
  simulation: SimulationResult;
  onOpenUnitEconomics: () => void;
}

export function UnitEconomicsSummaryCard({
  simulation,
  onOpenUnitEconomics,
}: UnitEconomicsSummaryCardProps) {
  const { unitEconomics, summary } = simulation;

  const metrics = [
    {
      label: 'Customer LTV (Gross Margin)',
      value: unitEconomics.ltv !== null ? formatCurrency(unitEconomics.ltv) : 'Infinite',
      sub: `${formatCurrency(unitEconomics.grossMarginPerCustomerMonthly)}/mo margin contribution`,
    },
    {
      label: 'CAC Payback Period',
      value:
        unitEconomics.cacPaybackMonths !== null
          ? `${unitEconomics.cacPaybackMonths.toFixed(1)} mos`
          : '—',
      sub: `Blended CAC ${formatCurrency(unitEconomics.cac)} · ARPU ${formatCurrency(unitEconomics.arpu)}`,
    },
    {
      label: 'SaaS Quick Ratio',
      value:
        unitEconomics.quickRatio !== null
          ? `${unitEconomics.quickRatio.toFixed(2)}x`
          : '—',
      sub: `Net MRR growth ${unitEconomics.netMrrGrowthPct >= 0 ? '+' : ''}${unitEconomics.netMrrGrowthPct.toFixed(1)}%/mo`,
    },
    {
      label: 'Year 1 Burn Multiple',
      value:
        unitEconomics.year1BurnMultiple !== null
          ? unitEconomics.year1BurnMultiple === 0
            ? '0.0x (Cash+)'
            : `${unitEconomics.year1BurnMultiple.toFixed(2)}x`
          : 'N/A',
      sub: 'Year 1 net burn divided by net new ARR',
    },
    {
      label: 'Horizon Ending Scale',
      value: `${formatCompactCurrency(summary.endingMrr)} MRR`,
      sub: `${formatCompactCurrency(summary.endingArr)} ARR · ${summary.endingHeadcount} headcount`,
    },
  ];

  return (
    <section
      aria-label="Unit economics summary"
      className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between"
    >
      <div>
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              SaaS Unit Economics
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Efficiency benchmarks derived from current growth, churn, and CAC
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenUnitEconomics}
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sensitivity
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <dl className="divide-y divide-slate-100 mt-1">
          {metrics.map((item) => (
            <div
              key={item.label}
              className="py-3 flex items-baseline justify-between gap-4"
            >
              <div className="min-w-0">
                <dt className="text-xs font-medium text-slate-700">{item.label}</dt>
                <dd className="text-xs text-slate-400 mt-0.5 truncate">{item.sub}</dd>
              </div>
              <dd className="text-sm font-semibold text-slate-900 font-mono tabular-nums whitespace-nowrap shrink-0">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
        <span>Implied 12-Month Logo Retention</span>
        <span className="font-mono tabular-nums font-semibold text-slate-900">
          {unitEconomics.impliedAnnualRetentionPct.toFixed(1)}%
        </span>
      </div>
    </section>
  );
}
