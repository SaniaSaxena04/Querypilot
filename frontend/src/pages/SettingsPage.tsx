import React from 'react';
import { ShieldCheck } from 'lucide-react';
import type { HealthStatus } from '@/types/api';

export const SettingsPage: React.FC<{ health: HealthStatus | null }> = ({ health }) => (
  <div className="max-w-2xl space-y-5 p-6">
    <h2 className="text-base font-semibold text-slate-100">System & Security Configuration</h2>
    <div className="space-y-3 rounded-xl border border-slate-800 bg-[#0d1320] p-5 text-xs">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <span className="text-slate-400">Environment</span>
        <span className="font-mono text-slate-200">{health?.app_env ?? 'development'}</span>
      </div>
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <span className="text-slate-400">Gemini API Key Status</span>
        <span className={health?.gemini_configured ? 'text-emerald-400' : 'text-amber-400'}>
          {health?.gemini_configured ? 'Configured on Backend (.env)' : 'Not Set (Using Local Fallback)'}
        </span>
      </div>
      <div className="flex items-start gap-2.5 pt-1 text-slate-300">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
        <p className="leading-relaxed text-slate-400">
          API keys and database credentials are stored exclusively in backend environment variables and are never transmitted to or logged in the browser.
        </p>
      </div>
    </div>
  </div>
);