import { useMemo, useState } from 'react';
import {
  formatCompactCurrency,
  formatCurrency,
  type SimulationResult,
} from '../utils/financialModel';

interface CashRunwayChartProps {
  startingCash: number;
  startingMrr: number;
  startDate: string;
  simulation: SimulationResult;
}

export function CashRunwayChart({
  startingCash,
  startingMrr,
  simulation,
}: CashRunwayChartProps) {
  const { months, summary } = simulation;
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const width = 880;
  const height = 310;
  const pad = { top: 28, right: 24, bottom: 38, left: 68 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const points = useMemo(() => {
    const startPoint = {
      monthIndex: 0,
      shortLabel: 'Start',
      dateLabel: 'Starting Cash',
      cash: startingCash,
      mrr: startingMrr,
      netBurn: summary.month1NetBurn,
      newHiresThisMonth: 0,
    };
    const rest = months.map((m) => ({
      monthIndex: m.monthIndex,
      shortLabel: m.shortLabel,
      dateLabel: m.dateLabel,
      cash: m.endingCash,
      mrr: m.mrr,
      netBurn: m.netBurn,
      newHiresThisMonth: m.newHiresThisMonth,
    }));
    return [startPoint, ...rest];
  }, [months, startingCash, startingMrr, summary.month1NetBurn]);

  const { minVal, maxVal, yTicks } = useMemo(() => {
    const cashVals = points.map((p) => p.cash);
    const rawMin = Math.min(0, ...cashVals);
    const rawMax = Math.max(100_000, ...cashVals);
    const span = rawMax - rawMin || 100_000;
    const paddedMax = rawMax + span * 0.1;
    const paddedMin = rawMin < 0 ? rawMin - span * 0.08 : 0;

    const tickCount = 5;
    const step = (paddedMax - paddedMin) / (tickCount - 1);
    const ticks = Array.from({ length: tickCount }, (_, i) => paddedMin + i * step);
    return { minVal: paddedMin, maxVal: paddedMax, yTicks: ticks };
  }, [points]);

  const getX = (idx: number) =>
    pad.left + (idx / Math.max(1, points.length - 1)) * plotW;

  const getY = (val: number) => {
    const ratio = (val - minVal) / Math.max(1, maxVal - minVal);
    return pad.top + plotH - ratio * plotH;
  };

  const zeroY = getY(0);

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(2)} ${getY(p.cash).toFixed(2)}`)
    .join(' ');

  const areaPath = `${linePath} L ${getX(points.length - 1).toFixed(2)} ${zeroY.toFixed(2)} L ${getX(0).toFixed(2)} ${zeroY.toFixed(2)} Z`;

  const zeroCrossX =
    summary.runwayMonths !== null && summary.zeroCashWithinHorizon
      ? pad.left + (summary.runwayMonths / Math.max(1, points.length - 1)) * plotW
      : null;

  const breakEvenX =
    summary.breakEvenMonth !== null ? getX(summary.breakEvenMonth) : null;

  const activePoint =
    hoverIndex !== null && points[hoverIndex]
      ? points[hoverIndex]
      : points[points.length - 1];

  const xLabelStep = points.length <= 15 ? 2 : points.length <= 28 ? 3 : 6;

  return (
    <section
      aria-label="Cash balance and zero-cash trajectory"
      className="bg-white border border-slate-200 rounded-lg p-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Cash Balance & Runway Trajectory
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Projected ending cash across {months.length} months with zero-cash and operating break-even markers
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5">
          <span className="text-slate-500">
            {activePoint.monthIndex === 0
              ? 'Month 0'
              : `M${activePoint.monthIndex} · ${activePoint.shortLabel}`}
          </span>
          <span className="font-semibold text-slate-900">
            Cash {formatCurrency(activePoint.cash)}
          </span>
          <span className="text-slate-600">
            MRR {formatCompactCurrency(activePoint.mrr)}
          </span>
          <span
            className={
              activePoint.netBurn > 0 ? 'text-red-600' : 'text-emerald-700'
            }
          >
            {activePoint.netBurn > 0
              ? `Burn ${formatCompactCurrency(activePoint.netBurn)}`
              : `Surplus +${formatCompactCurrency(Math.abs(activePoint.netBurn))}`}
          </span>
        </div>
      </div>

      <div className="mt-4 w-full overflow-x-auto">
        <svg
          data-testid="cash-runway-chart"
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto min-w-[540px] select-none"
          role="img"
          aria-label="Cash balance projection line chart"
          onMouseLeave={() => setHoverIndex(null)}
        >
          <defs>
            <linearGradient id="cashAreaPositive" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="cashAreaNegative" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#dc2626" stopOpacity="0.04" />
              <stop offset="100%" stopColor="#dc2626" stopOpacity="0.16" />
            </linearGradient>
            <clipPath id="plotClipPositive">
              <rect
                x={pad.left}
                y={pad.top}
                width={plotW}
                height={Math.max(0, zeroY - pad.top)}
              />
            </clipPath>
            <clipPath id="plotClipNegative">
              <rect
                x={pad.left}
                y={zeroY}
                width={plotW}
                height={Math.max(0, pad.top + plotH - zeroY)}
              />
            </clipPath>
          </defs>

          {/* Horizontal Gridlines & Y-Axis Labels */}
          {yTicks.map((tick, i) => {
            const y = getY(tick);
            const isZero = Math.abs(tick) < 1;
            return (
              <g key={i}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={width - pad.right}
                  y2={y}
                  stroke={isZero ? '#dc2626' : '#e2e8f0'}
                  strokeWidth={isZero ? 1.25 : 1}
                  strokeDasharray={isZero ? '4 4' : undefined}
                />
                <text
                  x={pad.left - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 text-[11px] font-mono tabular-nums"
                >
                  {formatCompactCurrency(tick)}
                </text>
              </g>
            );
          })}

          {/* Explicit Zero-Cash Horizon Line if 0 wasn't an exact tick */}
          {Math.min(...yTicks.map((t) => Math.abs(t))) >= 1 && (
            <g>
              <line
                x1={pad.left}
                y1={zeroY}
                x2={width - pad.right}
                y2={zeroY}
                stroke="#dc2626"
                strokeWidth={1.25}
                strokeDasharray="4 4"
              />
              <text
                x={pad.left + 6}
                y={zeroY - 5}
                className="fill-red-600 text-[10px] font-mono font-medium"
              >
                $0 Zero Cash
              </text>
            </g>
          )}

          {/* Area Fills: Blue above $0, Soft Crimson below $0 */}
          <path d={areaPath} fill="url(#cashAreaPositive)" clipPath="url(#plotClipPositive)" />
          <path d={areaPath} fill="url(#cashAreaNegative)" clipPath="url(#plotClipNegative)" />

          {/* Break-Even Milestone Marker */}
          {breakEvenX !== null && summary.breakEvenMonth !== null && (
            <g>
              <line
                x1={breakEvenX}
                y1={pad.top}
                x2={breakEvenX}
                y2={pad.top + plotH}
                stroke="#16a34a"
                strokeWidth={1.5}
                strokeDasharray="4 3"
              />
              <text
                x={Math.min(width - pad.right - 6, breakEvenX + 6)}
                y={pad.top + 12}
                textAnchor={breakEvenX > width - 150 ? 'end' : 'start'}
                className="fill-emerald-700 text-[11px] font-mono font-semibold"
              >
                Break-Even M{summary.breakEvenMonth}
              </text>
            </g>
          )}

          {/* Cash Curve */}
          <path
            d={linePath}
            fill="none"
            stroke="#1d4ed8"
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* Zero-Cash Crossing Marker */}
          {zeroCrossX !== null && summary.zeroCashDateLabel && (
            <g>
              <line
                x1={zeroCrossX}
                y1={pad.top}
                x2={zeroCrossX}
                y2={zeroY}
                stroke="#dc2626"
                strokeWidth={1.5}
                strokeDasharray="3 3"
              />
              <circle cx={zeroCrossX} cy={zeroY} r={5} fill="#dc2626" stroke="#ffffff" strokeWidth={2} />
              <text
                x={Math.max(pad.left + 8, Math.min(width - pad.right - 8, zeroCrossX + 8))}
                y={zeroY - 10}
                textAnchor={zeroCrossX > width - 160 ? 'end' : 'start'}
                className="fill-red-600 text-[11px] font-mono font-semibold"
              >
                Zero Cash ({summary.zeroCashDateLabel})
              </text>
            </g>
          )}

          {/* Planned Hire Month Dots */}
          {points.map((p, i) => {
            if (p.newHiresThisMonth <= 0) return null;
            const cx = getX(i);
            const cy = getY(p.cash);
            return (
              <circle
                key={`hire-${p.monthIndex}`}
                cx={cx}
                cy={cy}
                r={3.5}
                fill="#ffffff"
                stroke="#0f172a"
                strokeWidth={1.75}
              />
            );
          })}

          {/* Hover Crosshair & Active Point */}
          {hoverIndex !== null && points[hoverIndex] && (
            <g>
              <line
                x1={getX(hoverIndex)}
                y1={pad.top}
                x2={getX(hoverIndex)}
                y2={pad.top + plotH}
                stroke="#94a3b8"
                strokeWidth={1}
              />
              <circle
                cx={getX(hoverIndex)}
                cy={getY(points[hoverIndex].cash)}
                r={5}
                fill="#1d4ed8"
                stroke="#ffffff"
                strokeWidth={2}
              />
            </g>
          )}

          {/* X-Axis Labels */}
          {points.map((p, i) => {
            const showLabel =
              i === 0 || i === points.length - 1 || i % xLabelStep === 0;
            if (!showLabel) return null;
            return (
              <text
                key={`xlabel-${p.monthIndex}`}
                x={getX(i)}
                y={height - 12}
                textAnchor="middle"
                className="fill-slate-500 text-[11px] font-mono tabular-nums"
              >
                {p.monthIndex === 0 ? 'Start' : `M${p.monthIndex}`}
              </text>
            );
          })}

          {/* Invisible Hover Hit Columns */}
          {points.map((p, i) => {
            const colWidth = plotW / Math.max(1, points.length - 1);
            const xStart = i === 0 ? pad.left : getX(i) - colWidth / 2;
            const xWidth = i === 0 || i === points.length - 1 ? colWidth / 2 : colWidth;
            return (
              <rect
                key={`hit-${p.monthIndex}`}
                x={xStart}
                y={pad.top}
                width={Math.max(4, xWidth)}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHoverIndex(i)}
              />
            );
          })}
        </svg>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-slate-500">
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-0.5 bg-blue-700 inline-block" aria-hidden="true" />
          Cash Balance
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-0.5 border-t-2 border-dashed border-emerald-600 inline-block" aria-hidden="true" />
          Break-Even Month
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-0.5 border-t-2 border-dashed border-red-600 inline-block" aria-hidden="true" />
          $0 Zero-Cash Threshold
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-2 h-2 rounded-full border-2 border-slate-900 bg-white inline-block" aria-hidden="true" />
          Month with Planned Hire
        </span>
      </div>
    </section>
  );
}
