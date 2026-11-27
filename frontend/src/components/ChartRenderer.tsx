import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ChartSpec } from '@/types/api';

const PALETTE = ['#22d3ee', '#8b5cf6', '#38bdf8', '#a78bfa', '#34d399', '#f472b6'];

interface ChartRendererProps {
  chart: ChartSpec | null;
}

export const ChartRenderer: React.FC<ChartRendererProps> = ({ chart }) => {
  const [overrideType, setOverrideType] = useState<ChartSpec['type'] | null>(null);

  if (!chart || !chart.data || chart.data.length === 0) {
    return (
      <div className="rounded-xl border border-slate-800 bg-[#0b101b] p-4 text-xs text-slate-400">
        No visualization generated for this query result.
      </div>
    );
  }

  const activeType = overrideType || chart.type;

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0a0f1a] p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-semibold tracking-wide text-slate-200 uppercase">
            {chart.title}
          </h4>
          <p className="text-[11px] text-slate-400">
            {chart.y_key} vs {chart.x_key}
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0f1626] p-1">
          {(['bar', 'line', 'area', 'pie', 'scatter'] as ChartSpec['type'][]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setOverrideType(t)}
              className={`rounded-md px-2 py-1 text-[11px] font-medium capitalize transition ${
                activeType === t
                  ? 'bg-violet-600/30 text-cyan-300 border border-violet-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {activeType === 'bar' ? (
            <BarChart data={chart.data} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey={chart.x_key} stroke="#94a3b8" fontSize={11} />
              <YAxis stroke="#94a3b8" fontSize={11} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: 12 }}
              />
              <Bar dataKey={chart.y_key} fill="#22d3ee" radius={[4, 4, 0, 0]} />
            </BarChart>
          ) : activeType === 'line' ? (
            <LineChart data={chart.data} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey={chart.x_key} stroke="#94a3b8" fontSize={11} />
              <YAxis stroke="#94a3b8" fontSize={11} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: 12 }}
              />
              <Line
                type="monotone"
                dataKey={chart.y_key}
                stroke="#22d3ee"
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#8b5cf6' }}
              />
            </LineChart>
          ) : activeType === 'area' ? (
            <AreaChart data={chart.data} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey={chart.x_key} stroke="#94a3b8" fontSize={11} />
              <YAxis stroke="#94a3b8" fontSize={11} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: 12 }}
              />
              <Area
                type="monotone"
                dataKey={chart.y_key}
                stroke="#8b5cf6"
                fill="#8b5cf6"
                fillOpacity={0.25}
              />
            </AreaChart>
          ) : activeType === 'pie' ? (
            <PieChart>
              <Tooltip
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: 12 }}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Pie
                data={chart.data}
                dataKey={chart.y_key}
                nameKey={chart.x_key}
                cx="50%"
                cy="50%"
                outerRadius={95}
                label
              >
                {chart.data.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={PALETTE[index % PALETTE.length]} />
                ))}
              </Pie>
            </PieChart>
          ) : (
            <ScatterChart margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey={chart.x_key} name={chart.x_key} stroke="#94a3b8" fontSize={11} />
              <YAxis dataKey={chart.y_key} name={chart.y_key} stroke="#94a3b8" fontSize={11} />
              <Tooltip
                cursor={{ strokeDasharray: '3 3' }}
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: 12 }}
              />
              <Scatter name={chart.title} data={chart.data} fill="#22d3ee" />
            </ScatterChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
};