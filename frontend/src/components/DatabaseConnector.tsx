import React from 'react';
import { CheckCircle2, Database, Lock, Server } from 'lucide-react';
import type { HealthStatus } from '@/types/api';

interface DatabaseConnectorProps {
  health: HealthStatus | null;
  onSeedSample: () => void;
  seeding: boolean;
}

export const DatabaseConnector: React.FC<DatabaseConnectorProps> = ({
  health,
  onSeedSample,
  seeding,
}) => {
  return (
    <div className="rounded-xl border border-slate-800 bg-[#0d1320] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
            <Database className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-100">Database Connection</h3>
            <p className="text-xs text-slate-400">
              SQLAlchemy abstraction layer · Read-only query execution mode
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onSeedSample}
          disabled={seeding}
          className="rounded-lg border border-violet-500/40 bg-violet-500/15 px-3 py-1.5 text-xs font-medium text-violet-200 transition hover:bg-violet-500/25 disabled:opacity-50"
        >
          {seeding ? 'Loading Sample...' : 'Load Sample Sales Dataset'}
        </button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-slate-800 bg-[#0a0f1a] p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-200">SQLite Local Engine</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {health?.database_connected ? 'Connected' : 'Checking'}
            </span>
          </div>
          <p className="mt-1.5 flex items-center gap-1 text-[11px] text-slate-400">
            <Lock className="h-3 w-3 text-cyan-400" />
            URI mode=ro enforced for all AI-generated SELECT queries
          </p>
        </div>

        <div className="rounded-lg border border-slate-800/70 bg-[#0a0f1a]/60 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300">PostgreSQL Adapter</span>
            <span className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-400">
              <Server className="h-3 w-3" />
              SQLAlchemy Ready
            </span>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">
            Switch via backend DATABASE_URL environment configuration without exposing credentials.
          </p>
        </div>
      </div>
    </div>
  );
};