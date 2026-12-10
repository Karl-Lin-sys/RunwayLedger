import { useMemo, useState } from 'react';
import { formatCurrency, type SimulationResult } from '../utils/financialModel';

interface MonthlyLedgerViewProps {
  simulation: SimulationResult;
  onExportCsv: () => void;
}

type LedgerFilter = 'all' | 'burning' | 'profitable';

export function MonthlyLedgerView({
  simulation,
  onExportCsv,
}: MonthlyLedgerViewProps) {
  const [filter, setFilter] = useState<LedgerFilter>('all');

  const filteredMonths = useMemo(() => {
    if (filter === 'burning') {
      return simulation.months.filter((m) => m.netCashFlow < 0);
    }
    if (filter === 'profitable') {
      return simulation.months.filter((m) => m.netCashFlow >= 0);
    }
    return simulation.months;
  }, [simulation.months, filter]);

  return (
    <section
      aria-label="Monthly financial ledger"
      className="bg-white border border-slate-200 rounded-lg overflow-hidden"
    >
      <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Monthly Cash & P&L Ledger
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Complete month-by-month revenue, gross profit, payroll, OpEx, net burn, and ending cash balance
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            {(
              [
                { id: 'all', label: 'All Months' },
                { id: 'burning', label: 'Burning Cash' },
                { id: 'profitable', label: 'Cash Positive' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  filter === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onExportCsv}
            className="hidden sm:inline-flex px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            Download CSV
          </button>
        </div>
      </div>

      {filteredMonths.length === 0 ? (
        <div className="p-10 text-center text-xs text-slate-500">
          No months match this filter in the current horizon.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4 text-left">Month</th>
                <th className="py-2.5 px-3">Team</th>
                <th className="py-2.5 px-3">MRR</th>
                <th className="py-2.5 px-3">Gross Profit</th>
                <th className="py-2.5 px-3">Payroll</th>
                <th className="py-2.5 px-3">Fixed OpEx</th>
                <th className="py-2.5 px-3">Net Cash Flow</th>
                <th className="py-2.5 px-4">Ending Cash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs font-mono tabular-nums">
              {filteredMonths.map((m) => {
                const isBreakEven = simulation.summary.breakEvenMonth === m.monthIndex;
                const isCashNegative = m.endingCash <= 0;
                return (
                  <tr
                    key={m.monthIndex}
                    className={`hover:bg-slate-50 ${
                      isBreakEven ? 'bg-emerald-50/40' : ''
                    }`}
                  >
                    <td className="py-2.5 px-4 text-left font-sans">
                      <span className="font-semibold text-slate-900 font-mono">
                        M{m.monthIndex}
                      </span>{' '}
                      <span className="text-slate-500">{m.shortLabel}</span>
                      {m.newHiresThisMonth > 0 && (
                        <span className="ml-2 text-[11px] text-blue-700 font-medium">
                          +{m.newHiresThisMonth} hire{m.newHiresThisMonth > 1 ? 's' : ''}
                        </span>
                      )}
                      {isBreakEven && (
                        <span className="ml-2 text-[11px] text-emerald-700 font-semibold">
                          Break-even
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">{m.headcount}</td>
                    <td className="py-2.5 px-3 text-slate-900 font-medium">
                      {formatCurrency(m.mrr)}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">
                      {formatCurrency(m.grossProfit)}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">
                      {formatCurrency(m.totalPayroll)}
                    </td>
                    <td className="py-2.5 px-3 text-slate-500">
                      {formatCurrency(m.fixedOpex)}
                    </td>
                    <td
                      className={`py-2.5 px-3 font-semibold ${
                        m.netCashFlow >= 0 ? 'text-emerald-700' : 'text-red-600'
                      }`}
                    >
                      {formatCurrency(m.netCashFlow, true)}
                    </td>
                    <td
                      className={`py-2.5 px-4 font-semibold ${
                        isCashNegative ? 'text-red-600' : 'text-slate-900'
                      }`}
                    >
                      {formatCurrency(m.endingCash)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
