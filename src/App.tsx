import { SlidersHorizontal } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { BurnVsMrrChart } from './components/BurnVsMrrChart';
import { CashRunwayChart } from './components/CashRunwayChart';
import { HiringPlanView } from './components/HiringPlanView';
import { KpiStrip } from './components/KpiStrip';
import { MonthlyLedgerView } from './components/MonthlyLedgerView';
import { ParameterSidebar } from './components/ParameterSidebar';
import { TopBar, type WorkspaceTab } from './components/TopBar';
import { UnitEconomicsSummaryCard } from './components/UnitEconomicsSummaryCard';
import { UnitEconomicsView } from './components/UnitEconomicsView';
import {
  exportLedgerToCsv,
  formatCurrency,
  formatMonthOffset,
  loadedMonthlySalary,
  runSimulation,
  SCENARIO_PRESETS,
  type ModelInputs,
  type PlannedHire,
} from './utils/financialModel';

const STORAGE_KEY = 'runwayledger_state_v1';

interface PersistedState {
  inputs: ModelInputs;
  activePresetId: string | null;
}

function loadInitialState(): PersistedState {
  const defaultPreset = SCENARIO_PRESETS[0];
  if (typeof window === 'undefined') {
    return { inputs: defaultPreset.inputs, activePresetId: defaultPreset.id };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { inputs: defaultPreset.inputs, activePresetId: defaultPreset.id };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (
      parsed &&
      parsed.inputs &&
      typeof parsed.inputs.startingCash === 'number' &&
      Array.isArray(parsed.inputs.plannedHires)
    ) {
      return {
        inputs: { ...defaultPreset.inputs, ...parsed.inputs },
        activePresetId:
          typeof parsed.activePresetId === 'string' || parsed.activePresetId === null
            ? parsed.activePresetId
            : null,
      };
    }
  } catch {
    // Ignore malformed localStorage and fall back to default preset
  }
  return { inputs: defaultPreset.inputs, activePresetId: defaultPreset.id };
}

export default function App() {
  const [initial] = useState<PersistedState>(() => loadInitialState());
  const [inputs, setInputs] = useState<ModelInputs>(initial.inputs);
  const [activePresetId, setActivePresetId] = useState<string | null>(
    initial.activePresetId
  );
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('projection');
  const [mobileControlsOpen, setMobileControlsOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ inputs, activePresetId })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [inputs, activePresetId]);

  const simulation = useMemo(() => runSimulation(inputs), [inputs]);

  const handleUpdateField = <K extends keyof ModelInputs>(
    field: K,
    value: ModelInputs[K]
  ) => {
    setActivePresetId(null);
    setInputs((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleApplyPreset = (presetId: string) => {
    const preset = SCENARIO_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePresetId(preset.id);
    setInputs(structuredClone(preset.inputs));
  };

  const handleReset = () => {
    const fallback = SCENARIO_PRESETS[0];
    setActivePresetId(fallback.id);
    setInputs(structuredClone(fallback.inputs));
  };

  const handleAddHire = (hire: Omit<PlannedHire, 'id'>) => {
    const id = `hire-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setActivePresetId(null);
    setInputs((prev) => ({
      ...prev,
      plannedHires: [...prev.plannedHires, { ...hire, id }],
    }));
  };

  const handleUpdateHire = (id: string, patch: Partial<PlannedHire>) => {
    setActivePresetId(null);
    setInputs((prev) => ({
      ...prev,
      plannedHires: prev.plannedHires.map((h) =>
        h.id === id ? { ...h, ...patch } : h
      ),
    }));
  };

  const handleRemoveHire = (id: string) => {
    setActivePresetId(null);
    setInputs((prev) => ({
      ...prev,
      plannedHires: prev.plannedHires.filter((h) => h.id !== id),
    }));
  };

  const handleExportCsv = () => {
    const csv = exportLedgerToCsv(simulation.months);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `runwayledger-${inputs.horizonMonths}m-projection.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const activePresetName =
    SCENARIO_PRESETS.find((p) => p.id === activePresetId)?.name ?? 'Custom Scenario';
  const netMrrGrowth = inputs.mrrGrowthRatePct - inputs.churnRatePct;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onExportCsv={handleExportCsv}
      />

      {/* Mobile Navigation & Assumptions Toggle */}
      <div className="md:hidden bg-white border-b border-slate-200 px-4 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 overflow-x-auto">
          {(
            [
              { id: 'projection', label: 'Projection' },
              { id: 'hiring', label: 'Hiring' },
              { id: 'unit-economics', label: 'Unit Econ' },
              { id: 'ledger', label: 'Ledger' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === t.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setMobileControlsOpen((o) => !o)}
          aria-expanded={mobileControlsOpen}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded whitespace-nowrap shrink-0 cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          {mobileControlsOpen ? 'Hide Inputs' : 'Inputs'}
        </button>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row max-w-[1600px] w-full mx-auto">
        <div className={`${mobileControlsOpen ? 'block' : 'hidden'} lg:block`}>
          <ParameterSidebar
            inputs={inputs}
            activePresetId={activePresetId}
            onApplyPreset={handleApplyPreset}
            onUpdateField={handleUpdateField}
            onAddHire={handleAddHire}
            onRemoveHire={handleRemoveHire}
            onReset={handleReset}
            onOpenFullHiringPlan={() => {
              setActiveTab('hiring');
              setMobileControlsOpen(false);
            }}
          />
        </div>

        <main className="flex-1 min-w-0 p-4 sm:p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                {activeTab === 'projection' && 'Startup Runway & Burn Forecast'}
                {activeTab === 'hiring' && 'Hiring Plan & Headcount Ramp'}
                {activeTab === 'unit-economics' && 'SaaS Unit Economics & Sensitivity'}
                {activeTab === 'ledger' && 'Monthly Cash & Operating Ledger'}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>{activePresetName}</span>
                <span aria-hidden="true">·</span>
                <span>{inputs.horizonMonths}-month horizon</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Net MRR growth {netMrrGrowth >= 0 ? '+' : ''}
                  {netMrrGrowth.toFixed(1)}%/mo
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Starting {formatMonthOffset(inputs.startDate, 1).dateLabel}
                </span>
              </div>
            </div>
          </div>

          <KpiStrip
            simulation={simulation}
            horizonMonths={inputs.horizonMonths}
          />

          {activeTab === 'projection' && (
            <div className="space-y-6">
              <CashRunwayChart
                startingCash={inputs.startingCash}
                startingMrr={inputs.startingMrr}
                startDate={inputs.startDate}
                simulation={simulation}
              />

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
                <BurnVsMrrChart simulation={simulation} />
                <UnitEconomicsSummaryCard
                  simulation={simulation}
                  onOpenUnitEconomics={() => setActiveTab('unit-economics')}
                />
              </div>

              {/* Compact Planned Hiring Milestones Strip */}
              <section
                aria-label="Planned hiring milestones"
                className="bg-white border border-slate-200 rounded-lg p-5"
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Scheduled Headcount Additions
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Incremental payroll impact including {inputs.payrollBurdenPct}% employer burden
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('hiring')}
                    className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
                  >
                    Manage Hires
                  </button>
                </div>

                {inputs.plannedHires.length === 0 ? (
                  <p className="text-xs text-slate-500 pt-3">
                    No planned hires scheduled. Add hires in the sidebar or Hiring Plan view to model team expansion.
                  </p>
                ) : (
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {inputs.plannedHires
                      .slice()
                      .sort((a, b) => a.startMonth - b.startMonth)
                      .map((hire) => {
                        const dateLabel = formatMonthOffset(
                          inputs.startDate,
                          hire.startMonth
                        ).shortLabel;
                        const loadedMo =
                          loadedMonthlySalary(hire.annualSalary, inputs.payrollBurdenPct) *
                          hire.count;
                        return (
                          <div
                            key={hire.id}
                            className="p-3 bg-slate-50 border border-slate-200 rounded-md flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-900 truncate">
                                {hire.count > 1 ? `${hire.count}x ` : ''}
                                {hire.role}
                              </div>
                              <div className="text-xs text-slate-500 mt-0.5">
                                {hire.department} · Month {hire.startMonth} ({dateLabel})
                              </div>
                            </div>
                            <div className="text-xs font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap shrink-0">
                              +{formatCurrency(loadedMo)}/mo
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </section>
            </div>
          )}

          {activeTab === 'hiring' && (
            <HiringPlanView
              inputs={inputs}
              simulation={simulation}
              onUpdateField={handleUpdateField}
              onAddHire={handleAddHire}
              onUpdateHire={handleUpdateHire}
              onRemoveHire={handleRemoveHire}
            />
          )}

          {activeTab === 'unit-economics' && (
            <UnitEconomicsView inputs={inputs} simulation={simulation} />
          )}

          {activeTab === 'ledger' && (
            <MonthlyLedgerView
              simulation={simulation}
              onExportCsv={handleExportCsv}
            />
          )}
        </main>
      </div>
    </div>
  );
}
