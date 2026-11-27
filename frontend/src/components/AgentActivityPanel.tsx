import React from 'react';
import {
  Activity,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import type { AgentActivityStep } from '@/types/api';

interface AgentActivityPanelProps {
  steps: AgentActivityStep[];
  attempts?: number;
  retryCount?: number;
  sqlExecutionMs?: number;
  totalResponseMs?: number;
  status?: 'success' | 'failed' | 'running';
}

export const AgentActivityPanel: React.FC<AgentActivityPanelProps> = ({
  steps,
  attempts = 0,
  retryCount = 0,
  sqlExecutionMs = 0,
  totalResponseMs = 0,
  status,
}) => {
  return (
    <aside className="flex h-full flex-col border-l border-slate-800/80 bg-[#0b101b]">
      <div className="border-b border-slate-800/80 px-4 py-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-cyan-400" />
            <h2 className="text-xs font-semibold tracking-wider text-slate-200 uppercase">
              Agent Activity
            </h2>
          </div>
          {status && (
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                status === 'success'
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  : status === 'failed'
                  ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                  : 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
              }`}
            >
              {status}
            </span>
          )}
        </div>

        {/* Telemetry Summary */}
        <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg border border-slate-800/90 bg-[#0f1626] p-2.5 text-center">
          <div>
            <p className="text-[10px] text-slate-400">Attempts</p>
            <p className="mt-0.5 text-xs font-semibold text-slate-100">
              {attempts} {retryCount > 0 ? `(${retryCount} retry)` : ''}
            </p>
          </div>
          <div>
            <p className="text-[10px] text-slate-400">SQL Time</p>
            <p className="mt-0.5 text-xs font-semibold text-cyan-300">
              {sqlExecutionMs.toFixed(1)} ms
            </p>
          </div>
          <div>
            <p className="text-[10px] text-slate-400">Total</p>
            <p className="mt-0.5 text-xs font-semibold text-violet-300">
              {(totalResponseMs / 1000).toFixed(2)} s
            </p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {steps.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 p-4 text-center text-xs text-slate-500">
            Ask a question in the workspace to inspect the step-by-step Text-to-SQL execution trace.
          </div>
        ) : (
          <ol className="relative space-y-3 border-l border-slate-800 pl-4">
            {steps.map((step) => {
              const Icon =
                step.status === 'success'
                  ? CheckCircle2
                  : step.status === 'failed'
                  ? XCircle
                  : step.status === 'running'
                  ? Loader2
                  : Clock;

              const colorClass =
                step.status === 'success'
                  ? 'text-emerald-400'
                  : step.status === 'failed'
                  ? 'text-rose-400'
                  : step.status === 'running'
                  ? 'text-cyan-400 animate-spin'
                  : 'text-slate-500';

              return (
                <li key={step.step_number} className="relative">
                  <span className="absolute -left-[22px] top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#0b101b]">
                    <Icon className={`h-3.5 w-3.5 ${colorClass}`} />
                  </span>
                  <div className="rounded-lg border border-slate-800/80 bg-[#0f1626]/80 p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-200">
                        {step.step_number}. {step.action}
                      </span>
                      {typeof step.duration_ms === 'number' && (
                        <span className="text-[10px] text-slate-400">
                          {step.duration_ms.toFixed(1)} ms
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                      {step.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        {retryCount > 0 && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-violet-500/30 bg-violet-500/10 px-3 py-2 text-xs text-violet-200">
            <RefreshCw className="h-3.5 w-3.5 shrink-0 text-violet-400" />
            <span>Self-correction recovered query in {retryCount} retry attempt(s).</span>
          </div>
        )}
      </div>
    </aside>
  );
};