import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  formatCurrency,
  loadedMonthlySalary,
  SCENARIO_PRESETS,
  type HireDepartment,
  type ModelInputs,
  type PlannedHire,
} from '../utils/financialModel';

interface ParameterSidebarProps {
  inputs: ModelInputs;
  activePresetId: string | null;
  onApplyPreset: (presetId: string) => void;
  onUpdateField: <K extends keyof ModelInputs>(field: K, value: ModelInputs[K]) => void;
  onAddHire: (hire: Omit<PlannedHire, 'id'>) => void;
  onRemoveHire: (id: string) => void;
  onReset: () => void;
  onOpenFullHiringPlan: () => void;
}

interface SliderNumberFieldProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: '$' | '%' | 'count';
  onChange: (val: number) => void;
}

function SliderNumberField({
  id,
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}: SliderNumberFieldProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-slate-700">
          {label}
        </label>
        <div className="relative flex items-center">
          {unit === '$' && (
            <span className="text-xs font-mono text-slate-400 mr-1" aria-hidden="true">
              $
            </span>
          )}
          <input
            id={id}
            type="number"
            min={0}
            step="any"
            value={Number.isFinite(value) ? value : 0}
            onChange={(e) => {
              const parsed = parseFloat(e.target.value);
              onChange(Number.isFinite(parsed) ? Math.max(0, parsed) : 0);
            }}
            className="w-24 text-right font-mono tabular-nums text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded px-2 py-1 focus:outline-none focus:border-blue-700 focus:bg-white"
          />
          {unit === '%' && (
            <span className="text-xs font-mono text-slate-400 ml-1" aria-hidden="true">
              %
            </span>
          )}
        </div>
      </div>
      <input
        type="range"
        aria-label={`${label} slider`}
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full ledger-range"
      />
    </div>
  );
}

export function ParameterSidebar({
  inputs,
  activePresetId,
  onApplyPreset,
  onUpdateField,
  onAddHire,
  onRemoveHire,
  onReset,
  onOpenFullHiringPlan,
}: ParameterSidebarProps) {
  const [quickRole, setQuickRole] = useState('');
  const [quickSalary, setQuickSalary] = useState('150000');
  const [quickStartMonth, setQuickStartMonth] = useState('4');
  const [quickDept, setQuickDept] = useState<HireDepartment>('Engineering');
  const [formError, setFormError] = useState<string | null>(null);

  const handleQuickHireSubmit = (e: FormEvent) => {
    e.preventDefault();
    const role = quickRole.trim();
    const salary = Number(quickSalary);
    const startMonth = Math.round(Number(quickStartMonth));

    if (!role) {
      setFormError('Enter a role title.');
      return;
    }
    if (!Number.isFinite(salary) || salary <= 0) {
      setFormError('Salary must be greater than $0.');
      return;
    }
    if (!Number.isFinite(startMonth) || startMonth < 1 || startMonth > inputs.horizonMonths) {
      setFormError(`Start month must be between 1 and ${inputs.horizonMonths}.`);
      return;
    }

    setFormError(null);
    onAddHire({
      role,
      department: quickDept,
      annualSalary: salary,
      startMonth,
      count: 1,
    });
    setQuickRole('');
  };

  return (
    <aside
      aria-label="Financial model assumptions"
      className="w-full lg:w-[340px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col"
    >
      <div className="p-5 border-b border-slate-200 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">Scenario Presets</h2>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-700 rounded"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-md">
          {SCENARIO_PRESETS.map((preset) => {
            const selected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset.id)}
                className={`px-2 py-1.5 text-xs font-medium rounded transition-colors truncate cursor-pointer ${
                  selected
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title={preset.description}
              >
                {preset.name.split(' ')[0]}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="text-xs font-medium text-slate-600">Projection Horizon</span>
          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-md">
            {([12, 24, 36, 48] as const).map((months) => (
              <button
                key={months}
                type="button"
                onClick={() => onUpdateField('horizonMonths', months)}
                className={`px-2 py-1 text-xs font-mono tabular-nums rounded transition-colors cursor-pointer ${
                  inputs.horizonMonths === months
                    ? 'bg-white text-slate-900 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {months}m
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="p-5 border-b border-slate-200 space-y-4">
        <h3 className="text-xs font-semibold text-slate-900">Capital & Baseline</h3>

        <SliderNumberField
          id="input-starting-cash"
          label="Starting Cash"
          value={inputs.startingCash}
          min={50_000}
          max={5_000_000}
          step={25_000}
          unit="$"
          onChange={(v) => onUpdateField('startingCash', v)}
        />

        <SliderNumberField
          id="input-starting-mrr"
          label="Starting MRR"
          value={inputs.startingMrr}
          min={0}
          max={250_000}
          step={1_000}
          unit="$"
          onChange={(v) => onUpdateField('startingMrr', v)}
        />

        <SliderNumberField
          id="input-current-payroll"
          label="Current Team Payroll / mo"
          value={inputs.currentMonthlyPayroll}
          min={0}
          max={250_000}
          step={1_000}
          unit="$"
          onChange={(v) => onUpdateField('currentMonthlyPayroll', v)}
        />

        <SliderNumberField
          id="input-fixed-opex"
          label="Fixed OpEx / mo"
          value={inputs.fixedOpexMonthly}
          min={0}
          max={100_000}
          step={500}
          unit="$"
          onChange={(v) => onUpdateField('fixedOpexMonthly', v)}
        />
      </div>

      <div className="p-5 border-b border-slate-200 space-y-4">
        <h3 className="text-xs font-semibold text-slate-900">Growth, Churn & Unit Economics</h3>

        <SliderNumberField
          id="input-mrr-growth"
          label="Monthly MRR Growth Rate"
          value={inputs.mrrGrowthRatePct}
          min={0}
          max={35}
          step={0.5}
          unit="%"
          onChange={(v) => onUpdateField('mrrGrowthRatePct', v)}
        />

        <SliderNumberField
          id="input-churn-rate"
          label="Monthly Churn Rate"
          value={inputs.churnRatePct}
          min={0}
          max={15}
          step={0.25}
          unit="%"
          onChange={(v) => onUpdateField('churnRatePct', v)}
        />

        <SliderNumberField
          id="input-gross-margin"
          label="Gross Margin"
          value={inputs.grossMarginPct}
          min={20}
          max={95}
          step={1}
          unit="%"
          onChange={(v) => onUpdateField('grossMarginPct', v)}
        />

        <div className="grid grid-cols-2 gap-3 pt-1">
          <div>
            <label htmlFor="input-arpu" className="block text-xs font-medium text-slate-700 mb-1">
              ARPU ($/mo)
            </label>
            <input
              id="input-arpu"
              type="number"
              min={1}
              step="any"
              value={inputs.arpu}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                onUpdateField('arpu', Number.isFinite(v) ? Math.max(1, v) : 1);
              }}
              className="w-full font-mono tabular-nums text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 focus:outline-none focus:border-blue-700 focus:bg-white"
            />
          </div>
          <div>
            <label htmlFor="input-cac" className="block text-xs font-medium text-slate-700 mb-1">
              Blended CAC ($)
            </label>
            <input
              id="input-cac"
              type="number"
              min={0}
              step="any"
              value={inputs.cac}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                onUpdateField('cac', Number.isFinite(v) ? Math.max(0, v) : 0);
              }}
              className="w-full font-mono tabular-nums text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 focus:outline-none focus:border-blue-700 focus:bg-white"
            />
          </div>
        </div>
      </div>

      <div className="p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-slate-900">
            Planned Hires ({inputs.plannedHires.reduce((s, h) => s + h.count, 0)})
          </h3>
          <button
            type="button"
            onClick={onOpenFullHiringPlan}
            className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
          >
            Edit schedule
          </button>
        </div>

        <form onSubmit={handleQuickHireSubmit} className="space-y-2">
          <div>
            <label htmlFor="quick-hire-role" className="sr-only">
              Role title
            </label>
            <input
              id="quick-hire-role"
              type="text"
              placeholder="Role title (e.g. ML Engineer)"
              value={quickRole}
              onChange={(e) => setQuickRole(e.target.value)}
              className="w-full text-xs text-slate-900 placeholder:text-slate-400 bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 focus:outline-none focus:border-blue-700 focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label htmlFor="quick-hire-salary" className="sr-only">
                Annual salary
              </label>
              <input
                id="quick-hire-salary"
                type="number"
                min={1}
                step="any"
                placeholder="Salary"
                value={quickSalary}
                onChange={(e) => setQuickSalary(e.target.value)}
                className="w-full font-mono tabular-nums text-xs text-slate-900 bg-slate-50 border border-slate-200 rounded px-2 py-1.5 focus:outline-none focus:border-blue-700 focus:bg-white"
              />
            </div>
            <div>
              <label htmlFor="quick-hire-month" className="sr-only">
                Start month
              </label>
              <select
                id="quick-hire-month"
                value={quickStartMonth}
                onChange={(e) => setQuickStartMonth(e.target.value)}
                className="w-full font-mono tabular-nums text-xs text-slate-900 bg-slate-50 border border-slate-200 rounded px-1.5 py-1.5 focus:outline-none focus:border-blue-700 focus:bg-white"
              >
                {Array.from({ length: inputs.horizonMonths }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>
                    Month {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="quick-hire-dept" className="sr-only">
                Department
              </label>
              <select
                id="quick-hire-dept"
                value={quickDept}
                onChange={(e) => setQuickDept(e.target.value as HireDepartment)}
                className="w-full text-xs text-slate-900 bg-slate-50 border border-slate-200 rounded px-1.5 py-1.5 focus:outline-none focus:border-blue-700 focus:bg-white"
              >
                <option value="Engineering">Eng</option>
                <option value="Product & Design">Design</option>
                <option value="Sales & Marketing">GTM</option>
                <option value="Operations">Ops</option>
              </select>
            </div>
          </div>

          {formError && (
            <p role="alert" className="text-xs text-red-600 font-medium">
              {formError}
            </p>
          )}

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-md transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Add Planned Hire
          </button>
        </form>

        {inputs.plannedHires.length === 0 ? (
          <p className="text-xs text-slate-500 pt-1">
            No planned hires added. Baseline team payroll applies across all months.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 pt-1">
            {inputs.plannedHires.map((hire) => (
              <li
                key={hire.id}
                className="py-2 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-medium text-slate-900 truncate">
                    {hire.count > 1 ? `${hire.count}x ` : ''}
                    {hire.role}
                  </div>
                  <div className="text-slate-500 font-mono tabular-nums">
                    Starts M{hire.startMonth} ·{' '}
                    {formatCurrency(
                      loadedMonthlySalary(hire.annualSalary, inputs.payrollBurdenPct) *
                        hire.count
                    )}
                    /mo
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveHire(hire.id)}
                  aria-label={`Remove ${hire.role}`}
                  className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
