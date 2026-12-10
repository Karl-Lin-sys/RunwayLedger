import { Plus, Trash2, Users } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  formatCompactCurrency,
  formatCurrency,
  formatMonthOffset,
  loadedMonthlySalary,
  type HireDepartment,
  type ModelInputs,
  type PlannedHire,
  type SimulationResult,
} from '../utils/financialModel';

interface HiringPlanViewProps {
  inputs: ModelInputs;
  simulation: SimulationResult;
  onUpdateField: <K extends keyof ModelInputs>(field: K, value: ModelInputs[K]) => void;
  onAddHire: (hire: Omit<PlannedHire, 'id'>) => void;
  onUpdateHire: (id: string, patch: Partial<PlannedHire>) => void;
  onRemoveHire: (id: string) => void;
}

const DEPARTMENTS: HireDepartment[] = [
  'Engineering',
  'Product & Design',
  'Sales & Marketing',
  'Operations',
];

export function HiringPlanView({
  inputs,
  simulation,
  onUpdateField,
  onAddHire,
  onUpdateHire,
  onRemoveHire,
}: HiringPlanViewProps) {
  const [role, setRole] = useState('');
  const [department, setDepartment] = useState<HireDepartment>('Engineering');
  const [annualSalary, setAnnualSalary] = useState('160000');
  const [startMonth, setStartMonth] = useState('3');
  const [count, setCount] = useState('1');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanRole = role.trim();
    const salaryNum = Number(annualSalary);
    const startNum = Math.round(Number(startMonth));
    const countNum = Math.round(Number(count));

    if (!cleanRole) {
      setError('Please enter a role title.');
      return;
    }
    if (!Number.isFinite(salaryNum) || salaryNum <= 0) {
      setError('Annual salary must be greater than $0.');
      return;
    }
    if (!Number.isFinite(startNum) || startNum < 1 || startNum > inputs.horizonMonths) {
      setError(`Start month must be between 1 and ${inputs.horizonMonths}.`);
      return;
    }
    if (!Number.isFinite(countNum) || countNum < 1 || countNum > 50) {
      setError('Headcount must be between 1 and 50.');
      return;
    }

    setError(null);
    onAddHire({
      role: cleanRole,
      department,
      annualSalary: salaryNum,
      startMonth: startNum,
      count: countNum,
    });
    setRole('');
    setCount('1');
  };

  const { months } = simulation;
  const maxPayroll = Math.max(10_000, ...months.map((m) => m.totalPayroll));

  return (
    <div className="space-y-6">
      {/* Baseline Team & Payroll Burden */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Existing Team & Payroll Assumptions
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Baseline headcount and employer burden (taxes, benefits, payroll fees) applied to planned hires
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-600">
            Ending team: <strong className="text-slate-900">{simulation.summary.endingHeadcount}</strong> people ·{' '}
            <strong className="text-slate-900">
              {formatCurrency(months[months.length - 1]?.totalPayroll ?? inputs.currentMonthlyPayroll)}
            </strong>
            /mo
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
          <div>
            <label
              htmlFor="hire-base-headcount"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Current Team Headcount
            </label>
            <input
              id="hire-base-headcount"
              type="number"
              min={0}
              max={500}
              value={inputs.currentTeamHeadcount}
              onChange={(e) =>
                onUpdateField(
                  'currentTeamHeadcount',
                  Math.max(0, Math.round(Number(e.target.value) || 0))
                )
              }
              className="w-full font-mono tabular-nums text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-md px-3 py-2 focus:outline-none focus:border-blue-700 focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="hire-base-payroll"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Current Monthly Payroll (Loaded $)
            </label>
            <input
              id="hire-base-payroll"
              type="number"
              min={0}
              step="any"
              value={inputs.currentMonthlyPayroll}
              onChange={(e) =>
                onUpdateField(
                  'currentMonthlyPayroll',
                  Math.max(0, Number(e.target.value) || 0)
                )
              }
              className="w-full font-mono tabular-nums text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-md px-3 py-2 focus:outline-none focus:border-blue-700 focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="hire-burden-pct"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Payroll Burden / Benefits (%)
            </label>
            <input
              id="hire-burden-pct"
              type="number"
              min={0}
              max={60}
              step={1}
              value={inputs.payrollBurdenPct}
              onChange={(e) =>
                onUpdateField(
                  'payrollBurdenPct',
                  Math.min(60, Math.max(0, Number(e.target.value) || 0))
                )
              }
              className="w-full font-mono tabular-nums text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-md px-3 py-2 focus:outline-none focus:border-blue-700 focus:bg-white"
            />
          </div>
        </div>
      </section>

      {/* Add Planned Hire + Schedule Table */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Planned Hires by Month
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Schedule future roles by start month to model exact payroll step-ups and runway impact
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 p-4 bg-slate-50 border border-slate-200 rounded-md"
        >
          <div className="lg:col-span-4">
            <label htmlFor="plan-role" className="block text-xs font-medium text-slate-700 mb-1">
              Role Title
            </label>
            <input
              id="plan-role"
              type="text"
              placeholder="e.g. Senior Backend Engineer"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded px-3 py-2 focus:outline-none focus:border-blue-700"
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="plan-dept" className="block text-xs font-medium text-slate-700 mb-1">
              Department
            </label>
            <select
              id="plan-dept"
              value={department}
              onChange={(e) => setDepartment(e.target.value as HireDepartment)}
              className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded px-2.5 py-2 focus:outline-none focus:border-blue-700"
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="plan-salary" className="block text-xs font-medium text-slate-700 mb-1">
              Annual Salary ($)
            </label>
            <input
              id="plan-salary"
              type="number"
              min={1}
              step="any"
              value={annualSalary}
              onChange={(e) => setAnnualSalary(e.target.value)}
              className="w-full font-mono tabular-nums text-xs text-slate-900 bg-white border border-slate-200 rounded px-2.5 py-2 focus:outline-none focus:border-blue-700"
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="plan-start" className="block text-xs font-medium text-slate-700 mb-1">
              Start Month
            </label>
            <select
              id="plan-start"
              value={startMonth}
              onChange={(e) => setStartMonth(e.target.value)}
              className="w-full font-mono tabular-nums text-xs text-slate-900 bg-white border border-slate-200 rounded px-2.5 py-2 focus:outline-none focus:border-blue-700"
            >
              {Array.from({ length: inputs.horizonMonths }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  M{m} · {formatMonthOffset(inputs.startDate, m).shortLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-1">
            <label htmlFor="plan-count" className="block text-xs font-medium text-slate-700 mb-1">
              Qty
            </label>
            <input
              id="plan-count"
              type="number"
              min={1}
              max={50}
              value={count}
              onChange={(e) => setCount(e.target.value)}
              className="w-full font-mono tabular-nums text-xs text-slate-900 bg-white border border-slate-200 rounded px-2.5 py-2 focus:outline-none focus:border-blue-700"
            />
          </div>

          <div className="lg:col-span-1 flex items-end">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add
            </button>
          </div>

          {error && (
            <div className="lg:col-span-12">
              <p role="alert" className="text-xs text-red-600 font-medium">
                {error}
              </p>
            </div>
          )}
        </form>

        {inputs.plannedHires.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-slate-200 rounded-md">
            <Users className="w-6 h-6 text-slate-400 mx-auto mb-2" aria-hidden="true" />
            <p className="text-sm font-medium text-slate-700">No planned hires scheduled</p>
            <p className="text-xs text-slate-500 mt-1">
              Use the form above to add roles by month and measure how headcount shifts your zero-cash date.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2.5 pr-4">Role</th>
                  <th className="py-2.5 px-3">Department</th>
                  <th className="py-2.5 px-3">Start Month</th>
                  <th className="py-2.5 px-3 text-right">Qty</th>
                  <th className="py-2.5 px-3 text-right">Base Salary</th>
                  <th className="py-2.5 px-3 text-right">Loaded Monthly</th>
                  <th className="py-2.5 pl-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {inputs.plannedHires.map((hire) => {
                  const monthlyCost =
                    loadedMonthlySalary(hire.annualSalary, inputs.payrollBurdenPct) *
                    hire.count;
                  return (
                    <tr key={hire.id} className="hover:bg-slate-50/80">
                      <td className="py-2.5 pr-4 font-medium text-slate-900">
                        {hire.role}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{hire.department}</td>
                      <td className="py-2.5 px-3">
                        <select
                          aria-label={`Start month for ${hire.role}`}
                          value={hire.startMonth}
                          onChange={(e) =>
                            onUpdateHire(hire.id, {
                              startMonth: Number(e.target.value),
                            })
                          }
                          className="font-mono tabular-nums text-xs bg-white border border-slate-200 rounded px-2 py-1"
                        >
                          {Array.from({ length: inputs.horizonMonths }, (_, i) => i + 1).map(
                            (m) => (
                              <option key={m} value={m}>
                                M{m} ({formatMonthOffset(inputs.startDate, m).shortLabel})
                              </option>
                            )
                          )}
                        </select>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <input
                          type="number"
                          aria-label={`Headcount for ${hire.role}`}
                          min={1}
                          max={50}
                          value={hire.count}
                          onChange={(e) =>
                            onUpdateHire(hire.id, {
                              count: Math.max(1, Math.round(Number(e.target.value) || 1)),
                            })
                          }
                          className="w-14 text-right font-mono tabular-nums text-xs bg-white border border-slate-200 rounded px-2 py-1"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {formatCurrency(hire.annualSalary)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {formatCurrency(monthlyCost)}/mo
                      </td>
                      <td className="py-2.5 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => onRemoveHire(hire.id)}
                          aria-label={`Remove ${hire.role}`}
                          className="inline-flex items-center gap-1 text-slate-400 hover:text-red-600 p-1 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Monthly Headcount & Payroll Ramp Visual */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Monthly Payroll & Headcount Ramp
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Base team payroll vs. incremental planned hires across the {inputs.horizonMonths}-month horizon
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-12 sm:grid-cols-24 gap-1 items-end h-36 pt-4">
          {months.slice(0, 24).map((m) => {
            const basePct = (m.basePayroll / maxPayroll) * 100;
            const hiresPct = (m.hiresPayroll / maxPayroll) * 100;
            return (
              <div
                key={m.monthIndex}
                className="flex flex-col items-center justify-end h-full group relative"
                title={`M${m.monthIndex} (${m.shortLabel}): ${m.headcount} people · ${formatCompactCurrency(m.totalPayroll)}/mo`}
              >
                <div className="w-full flex flex-col justify-end h-full">
                  <div
                    className="w-full bg-blue-600 rounded-t-xs transition-all"
                    style={{ height: `${Math.max(0, hiresPct)}%` }}
                  />
                  <div
                    className="w-full bg-slate-700"
                    style={{ height: `${Math.max(2, basePct)}%` }}
                  />
                </div>
                <span className="mt-1.5 text-[10px] font-mono tabular-nums text-slate-500">
                  {m.monthIndex === 1 || m.monthIndex % 4 === 0 ? `M${m.monthIndex}` : ''}
                </span>
              </div>
            );
          })}
        </div>
        <div className="mt-3 flex items-center gap-6 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-slate-700 rounded-xs inline-block" aria-hidden="true" />
            Baseline Payroll
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-blue-600 rounded-xs inline-block" aria-hidden="true" />
            Planned Hires Payroll
          </span>
        </div>
      </section>
    </div>
  );
}
