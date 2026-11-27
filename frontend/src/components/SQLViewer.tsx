import React, { useState } from 'react';
import { Check, Copy, ShieldCheck, Terminal } from 'lucide-react';

interface SQLViewerProps {
  sql: string | null;
  initialSql?: string | null;
  executionMs?: number;
}

export const SQLViewer: React.FC<SQLViewerProps> = ({ sql, initialSql, executionMs }) => {
  const [copied, setCopied] = useState(false);

  if (!sql) {
    return (
      <div className="rounded-xl border border-slate-800 bg-[#0b101b] p-4 text-xs text-slate-400">
        No SQL query generated for this message.
      </div>
    );
  }

  const handleCopy = async () => {
    await navigator.clipboard.writeText(sql);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const wasCorrected = Boolean(initialSql && initialSql.trim() !== sql.trim());

  return (
    <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0a0f1a]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 bg-[#0e1525] px-3.5 py-2">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <Terminal className="h-3.5 w-3.5 text-cyan-400" />
          <span className="font-medium">Executed Read-Only SQL</span>
          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-300">
            <ShieldCheck className="h-3 w-3" />
            AST Validated
          </span>
          {wasCorrected && (
            <span className="rounded-md border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 text-[11px] text-violet-300">
              Self-Corrected
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {typeof executionMs === 'number' && (
            <span className="text-[11px] text-slate-400">{executionMs.toFixed(1)} ms</span>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700/80 bg-slate-800/70 px-2 py-1 text-[11px] text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>

      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-cyan-200">
        <code>{sql}</code>
      </pre>

      {wasCorrected && initialSql && (
        <div className="border-t border-slate-800/80 bg-slate-950/60 px-4 py-2.5">
          <p className="text-[11px] font-medium text-slate-400">Initial SQL Attempt (Failed):</p>
          <pre className="mt-1 overflow-x-auto font-mono text-[11px] text-rose-300/80">
            <code>{initialSql}</code>
          </pre>
        </div>
      )}
    </div>
  );
};