import React from 'react';
import { NavLink } from 'react-router';
import {
  BarChart2,
  Database,
  Gauge,
  History,
  LayoutDashboard,
  MessageSquarePlus,
  Settings,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/analyze', label: 'New Analysis', icon: MessageSquarePlus },
  { to: '/sources', label: 'Data Sources', icon: Database },
  { to: '/history', label: 'Query History', icon: History },
  { to: '/benchmarks', label: 'Benchmarks', icon: Gauge },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC = () => {
  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-slate-800/80 bg-[#0a0f1a]">
      <div className="flex items-center gap-2.5 border-b border-slate-800/80 px-5 py-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-violet-600 text-slate-950">
          <BarChart2 className="h-4 w-4 stroke-[2.5]" />
        </div>
        <div>
          <span className="text-sm font-bold tracking-tight text-slate-100">QueryPilot</span>
          <span className="block text-[10px] font-medium text-cyan-400">AI Data Analyst</span>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
                isActive
                  ? 'bg-gradient-to-r from-cyan-500/15 to-violet-500/15 text-cyan-300 border border-cyan-500/25'
                  : 'text-slate-400 hover:bg-slate-900/70 hover:text-slate-200'
              }`
            }
          >
            <Icon className="h-4 w-4" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-slate-800/80 p-4 text-[11px] text-slate-500">
        Read-Only SQL Guard Active
      </div>
    </aside>
  );
};