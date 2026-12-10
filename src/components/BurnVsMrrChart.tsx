import { useMemo, useState } from 'react';
import {
  formatCompactCurrency,
  type SimulationResult,
} from '../utils/financialModel';

interface BurnVsMrrChartProps {
  simulation: SimulationResult;
}

export function BurnVsMrrChart({ simulation }: BurnVsMrrChartProps) {
  const { months } = simulation;
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 620;
  const height = 270;
  const pad = { top: 20, right: 18, bottom: 34, left: 58 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const { maxVal, yTicks } = useMemo(() => {
    const allVals = months.flatMap((m) => [m.totalExpenses, m.mrr, m.grossProfit]);
    const rawMax = Math.max(20_000, ...allVals);
    const paddedMax = rawMax * 1.12;
    const ticks = Array.from({ length: 5 }, (_, i) => (paddedMax / 4) * i);
    return { maxVal: paddedMax, yTicks: ticks };
  }, [months]);

  const barStep = plotW / Math.max(1, months.length);
  const barWidth = Math.max(4, Math.min(18, barStep * 0.62));

  const getCenterX = (i: number) => pad.left + barStep * i + barStep / 2;
  const getY = (val: number) => pad.top + plotH - (val / Math.max(1, maxVal)) * plotH;

  const mrrLine = months
    .map((m, i) => `${i === 0 ? 'M' : 'L'} ${getCenterX(i).toFixed(2)} ${getY(m.mrr).toFixed(2)}`)
    .join(' ');

  const gpLine = months
    .map(
      (m, i) =>
        `${i === 0 ? 'M' : 'L'} ${getCenterX(i).toFixed(2)} ${getY(m.grossProfit).toFixed(2)}`
    )
    .join(' ');

  const activeMonth =
    hoverIdx !== null && months[hoverIdx] ? months[hoverIdx] : months[months.length - 1];

  const xLabelStep = months.length <= 12 ? 2 : months.length <= 24 ? 4 : 6;

  return (
    <section
      aria-label="Monthly burn rate versus MRR and gross profit"
      className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between"
    >
      <div>
        <div className="flex flex-col gap-2.5 pb-3 border-b border-slate-100">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Burn Rate vs. Revenue Scale
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Stacked payroll + OpEx bars against MRR &amp; Gross Profit
              </p>
            </div>
          </div>

          {activeMonth && (
            <div className="text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded px-3 py-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="text-slate-500 whitespace-nowrap shrink-0">
                M{activeMonth.monthIndex} · {activeMonth.shortLabel}
              </span>
              <span className="text-slate-900 font-semibold whitespace-nowrap shrink-0">
                Expenses {formatCompactCurrency(activeMonth.totalExpenses)}
              </span>
              <span className="text-blue-700 font-semibold whitespace-nowrap shrink-0">
                MRR {formatCompactCurrency(activeMonth.mrr)}
              </span>
              <span className="text-emerald-700 font-semibold whitespace-nowrap shrink-0">
                GP {formatCompactCurrency(activeMonth.grossProfit)}
              </span>
            </div>
          )}
        </div>

        <div className="mt-4 w-full overflow-x-auto">
          <svg
            data-testid="burn-vs-mrr-chart"
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto min-w-[420px] select-none"
            role="img"
            aria-label="Monthly expenses compared to MRR and gross profit"
            onMouseLeave={() => setHoverIdx(null)}
          >
            {yTicks.map((tick, i) => {
              const y = getY(tick);
              return (
                <g key={i}>
                  <line
                    x1={pad.left}
                    y1={y}
                    x2={width - pad.right}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeWidth={1}
                  />
                  <text
                    x={pad.left - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-500 text-[10px] font-mono tabular-nums"
                  >
                    {formatCompactCurrency(tick)}
                  </text>
                </g>
              );
            })}

            {/* Stacked Expense Bars (Payroll + Fixed OpEx) */}
            {months.map((m, i) => {
              const cx = getCenterX(i);
              const x = cx - barWidth / 2;
              const payrollH = (m.totalPayroll / Math.max(1, maxVal)) * plotH;
              const opexH = (m.fixedOpex / Math.max(1, maxVal)) * plotH;
              const baseY = pad.top + plotH;
              const isHovered = hoverIdx === i;

              return (
                <g key={m.monthIndex} opacity={hoverIdx === null || isHovered ? 1 : 0.65}>
                  <rect
                    x={x}
                    y={baseY - payrollH}
                    width={barWidth}
                    height={Math.max(0, payrollH)}
                    fill="#334155"
                    rx={1}
                  />
                  <rect
                    x={x}
                    y={baseY - payrollH - opexH}
                    width={barWidth}
                    height={Math.max(0, opexH)}
                    fill="#cbd5e1"
                    rx={1}
                  />
                </g>
              );
            })}

            {/* MRR Line */}
            <path
              d={mrrLine}
              fill="none"
              stroke="#1d4ed8"
              strokeWidth={2.25}
              strokeLinejoin="round"
            />

            {/* Gross Profit Line */}
            <path
              d={gpLine}
              fill="none"
              stroke="#16a34a"
              strokeWidth={2}
              strokeDasharray="5 3"
              strokeLinejoin="round"
            />

            {/* Hover Dots */}
            {hoverIdx !== null && months[hoverIdx] && (
              <g>
                <circle
                  cx={getCenterX(hoverIdx)}
                  cy={getY(months[hoverIdx].mrr)}
                  r={4}
                  fill="#1d4ed8"
                  stroke="#ffffff"
                  strokeWidth={1.5}
                />
                <circle
                  cx={getCenterX(hoverIdx)}
                  cy={getY(months[hoverIdx].grossProfit)}
                  r={4}
                  fill="#16a34a"
                  stroke="#ffffff"
                  strokeWidth={1.5}
                />
              </g>
            )}

            {/* X-Axis Labels */}
            {months.map((m, i) => {
              if (i !== 0 && i !== months.length - 1 && m.monthIndex % xLabelStep !== 0) {
                return null;
              }
              return (
                <text
                  key={`burn-xl-${m.monthIndex}`}
                  x={getCenterX(i)}
                  y={height - 10}
                  textAnchor="middle"
                  className="fill-slate-500 text-[10px] font-mono tabular-nums"
                >
                  M{m.monthIndex}
                </text>
              );
            })}

            {/* Hover Columns */}
            {months.map((m, i) => (
              <rect
                key={`burn-hit-${m.monthIndex}`}
                x={pad.left + i * barStep}
                y={pad.top}
                width={barStep}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(i)}
              />
            ))}
          </svg>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 bg-slate-700 rounded-xs inline-block" aria-hidden="true" />
          Payroll
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 bg-slate-300 rounded-xs inline-block" aria-hidden="true" />
          Fixed OpEx
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-blue-700 inline-block" aria-hidden="true" />
          MRR
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 border-t-2 border-dashed border-emerald-600 inline-block" aria-hidden="true" />
          Gross Profit
        </span>
      </div>
    </section>
  );
}
