import React from 'react';
import { Columns3, Rows3, Table } from 'lucide-react';
import type { DatasetDetail } from '@/types/api';
import { ResultTable } from './ResultTable';

interface DatasetPreviewProps {
  dataset: DatasetDetail | null;
}

export const DatasetPreview: React.FC<DatasetPreviewProps> = ({ dataset }) => {
  if (!dataset) return null;

  const colNames = dataset.columns.map((c) => c.name);

  return (
    <div className="space-y-4 rounded-xl border border-slate-800 bg-[#0d1320] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">{dataset.name}</h3>
          <p className="font-mono text-xs text-cyan-400">table: {dataset.table_name}</p>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-[#0a0f1a] px-2.5 py-1">
            <Rows3 className="h-3.5 w-3.5 text-cyan-400" />
            {dataset.row_count.toLocaleString()} rows
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-[#0a0f1a] px-2.5 py-1">
            <Columns3 className="h-3.5 w-3.5 text-violet-400" />
            {dataset.column_count} cols
          </span>
        </div>
      </div>

      {/* Detected Schema Badges */}
      <div>
        <p className="mb-2 text-[11px] font-medium text-slate-400 uppercase">Detected Schema</p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {dataset.columns.map((col) => (
            <div
              key={col.name}
              className="flex items-center justify-between rounded-lg border border-slate-800/90 bg-[#0a0f1a] px-3 py-2 text-xs"
            >
              <span className="truncate font-mono text-slate-200">{col.name}</span>
              <span className="ml-2 rounded bg-violet-500/15 px-1.5 py-0.5 font-mono text-[10px] text-violet-300">
                {col.sql_type}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Preview Rows */}
      <div>
        <p className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-slate-400 uppercase">
          <Table className="h-3.5 w-3.5 text-cyan-400" />
          Data Preview (First {dataset.preview_rows.length} rows)
        </p>
        <ResultTable columns={colNames} rows={dataset.preview_rows} maxHeightClass="max-h-72" />
      </div>
    </div>
  );
};