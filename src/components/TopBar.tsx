import { Download } from 'lucide-react';

export type WorkspaceTab = 'projection' | 'hiring' | 'unit-economics' | 'ledger';

interface TopBarProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onExportCsv: () => void;
}

const TABS: { id: WorkspaceTab; label: string }[] = [
  { id: 'projection', label: 'Projection' },
  { id: 'hiring', label: 'Hiring Plan' },
  { id: 'unit-economics', label: 'Unit Economics' },
  { id: 'ledger', label: 'Monthly Ledger' },
];

export function TopBar({ activeTab, onSelectTab, onExportCsv }: TopBarProps) {
  return (
    <header className="bg-white border-b border-slate-200 px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
      <button
        type="button"
        onClick={() => onSelectTab('projection')}
        className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 rounded-sm cursor-pointer"
      >
        RunwayLedger
      </button>

      <nav
        aria-label="Workspace views"
        className="hidden md:flex items-center gap-6 h-full"
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative h-full flex items-center text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                isActive
                  ? 'text-slate-900'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {tab.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-700"
                />
              )}
            </button>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={onExportCsv}
        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
      >
        <Download className="w-3.5 h-3.5" aria-hidden="true" />
        Export CSV
      </button>
    </header>
  );
}
