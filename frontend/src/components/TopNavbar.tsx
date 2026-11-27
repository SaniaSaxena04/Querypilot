import React from 'react';
import { CircleDot, Database } from 'lucide-react';
import type { DatasetSummary, HealthStatus } from '@/types/api';

interface TopNavbarProps {
  datasets: DatasetSummary[];
  selectedDatasetId: number | null;
  onSelectDataset: (id: number) => void;
  health: HealthStatus | null;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  datasets,
  selectedDatasetId,
  onSelectDataset,
  health,
}) => {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 bg-[#0b101b] px-6 py-3">
      <div className="flex items-center gap-3">
        <label htmlFor="dataset-select" className="flex items-center gap-1.5 text-xs text-slate-400">
          <Database className="h-3.5 w-3.5 text-cyan-400" />
          Active Dataset:
        </label>
        <select
          id="dataset-select"
          value={selectedDatasetId ?? ''}
          onChange={(e) => onSelectDataset(Number(e.target.value))}
          className="rounded-lg border border-slate-800 bg-[#0f1626] px-3 py-1.5 text-xs font-medium text-slate-100 outline-none focus:border-cyan-500/60"
        >
          {datasets.length === 0 && <option value="">No datasets loaded</option>}
          {datasets.map((ds) => (
            <option key={ds.id} value={ds.id}>
              {ds.name} ({ds.table_name} · {ds.row_count} rows)
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-3 text-xs">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-[#0f1626] px-3 py-1 text-[11px] text-slate-300">
          <CircleDot
            className={`h-3 w-3 ${
              health?.database_connected ? 'text-emerald-400' : 'text-amber-400'
            }`}
          />
          DB: {health?.database_connected ? 'Connected' : 'Offline'}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-[#0f1626] px-3 py-1 text-[11px] text-slate-300">
          <CircleDot
            className={`h-3 w-3 ${
              health?.gemini_configured ? 'text-cyan-400' : 'text-amber-400'
            }`}
          />
          LLM: {health?.gemini_configured ? 'Gemini Ready' : 'Local Fallback'}
        </span>
      </div>
    </header>
  );
};