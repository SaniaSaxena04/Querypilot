import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Gauge, Play, RefreshCw, XCircle } from 'lucide-react';
import { EmptyState } from './EmptyState';
import { LoadingSkeleton } from './LoadingSkeleton';
import { queryPilotApi } from '@/services/api';
import type { BenchmarkRunSummary } from '@/types/api';

interface BenchmarkDashboardProps {
  selectedDatasetId: number | null;
}

export const BenchmarkDashboard: React.FC<BenchmarkDashboardProps> = ({ selectedDatasetId }) => {
  const [runs, setRuns] = useState<BenchmarkRunSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await queryPilotApi.getBenchmarkResults();
      setRuns(data);
    } catch {
      setError('Failed to load saved benchmark runs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadHistory();
  }, []);

  const handleRunBenchmarks = async () => {
    setRunning(true);
    setError(null);
    try {
      const summary = await queryPilotApi.runBenchmarks(selectedDatasetId ?? undefined);
      setRuns((prev) => [summary, ...prev]);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        'Benchmark suite execution failed.';
      setError(msg);
    } finally {
      setRunning(false);
    }
  };

  const latest = runs[0] ?? null;

  const categoryChartData = useMemo(() => {
    if (!latest?.details?.length) return [];
    const grouped: Record<string, { category: string; total: number; correct: number }> = {};
    for (const d of latest.details) {
      const cat = d.category || 'general';
      if (!grouped[cat]) {
        grouped[cat] = { category: cat, total: 0, correct: 0 };
      }
      grouped[cat].total += 1;
      if (d.answer_correct) grouped[cat].correct += 1;
    }
    return Object.values(grouped).map((g) => ({
      category: g.category,
      accuracy: Number(((g.correct / g.total) * 100).toFixed(1)),
    }));
  }, [latest]);

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#0d1320] p-5">
        <div>
          <div className="flex items-center gap-2">
            <Gauge className="h-5 w-5 text-violet-400" />
            <h2 className="text-base font-semibold text-slate-100">
              Benchmark & Evaluation Suite (50 Questions)
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Measures SQL execution success, result-set correctness, retry recovery, agent step count, and execution latency.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRunBenchmarks}
          disabled={running}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-95 disabled:opacity-50"
        >
          {running ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin" />
              Running Evaluation...
            </>
          ) : (
            <>
              <Play className="h-4 w-4" />
              Run Benchmark Suite
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-4 text-xs text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSkeleton lines={4} />
      ) : !latest ? (
        <EmptyState
          icon={<Gauge className="h-5 w-5" />}
          title="No Benchmark Runs Yet"
          description="Click 'Run Benchmark Suite' to evaluate QueryPilot across 50 natural-language analytical questions and record real metrics."
        />
      ) : (
        <>
          {/* 6 Required Benchmark Metrics */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <div className="rounded-xl border border-slate-800 bg-[#0d1320] p-4">
              <p className="text-[11px] text-slate-400">SQL Execution Success</p>
              <p className="mt-1 text-xl font-bold text-cyan-300">{latest.sql_success_rate}%</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0d1320] p-4">
              <p className="text-[11px] text-slate-400">Answer Correctness</p>
              <p className="mt-1 text-xl font-bold text-emerald-300">
                {latest.answer_correctness_rate}%
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0d1320] p-4">
              <p className="text-[11px] text-slate-400">Retry Recovery Rate</p>
              <p className="mt-1 text-xl font-bold text-violet-300">
                {latest.retry_recovery_rate}%
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0d1320] p-4">
              <p className="text-[11px] text-slate-400">Avg Agent Steps</p>
              <p className="mt-1 text-xl font-bold text-slate-100">{latest.avg_agent_steps}</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0d1320] p-4">
              <p className="text-[11px] text-slate-400">Avg SQL Time</p>
              <p className="mt-1 text-xl font-bold text-sky-300">
                {latest.avg_sql_execution_ms} ms
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0d1320] p-4">
              <p className="text-[11px] text-slate-400">Avg Response Time</p>
              <p className="mt-1 text-xl font-bold text-amber-300">
                {(latest.avg_response_ms / 1000).toFixed(2)} s
              </p>
            </div>
          </div>

          {/* Accuracy by Category Chart */}
          {categoryChartData.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-[#0d1320] p-5">
              <h3 className="mb-3 text-xs font-semibold tracking-wider text-slate-300 uppercase">
                Answer Correctness (%) by Category ({latest.total_questions} Questions)
              </h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryChartData} margin={{ top: 10, right: 20, left: 0, bottom: 30 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="category" stroke="#94a3b8" fontSize={10} interval={0} angle={-18} textAnchor="end" />
                    <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: 12 }}
                    />
                    <Bar dataKey="accuracy" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Question-by-Question Evaluation Table */}
          <div className="overflow-auto rounded-xl border border-slate-800 bg-[#0d1320]">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-[#0f172a] text-slate-300">
                <tr>
                  <th className="border-b border-slate-800 px-3.5 py-2.5">#</th>
                  <th className="border-b border-slate-800 px-3.5 py-2.5">Question</th>
                  <th className="border-b border-slate-800 px-3.5 py-2.5">Category</th>
                  <th className="border-b border-slate-800 px-3.5 py-2.5">SQL</th>
                  <th className="border-b border-slate-800 px-3.5 py-2.5">Correct</th>
                  <th className="border-b border-slate-800 px-3.5 py-2.5">Attempts</th>
                  <th className="border-b border-slate-800 px-3.5 py-2.5">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-200">
                {latest.details.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-900/50">
                    <td className="px-3.5 py-2 text-slate-400">{row.id}</td>
                    <td className="max-w-md px-3.5 py-2">{row.question}</td>
                    <td className="px-3.5 py-2 font-mono text-[11px] text-slate-400">
                      {row.category}
                    </td>
                    <td className="px-3.5 py-2">
                      {row.sql_executed ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <XCircle className="h-4 w-4 text-rose-400" />
                      )}
                    </td>
                    <td className="px-3.5 py-2">
                      {row.answer_correct ? (
                        <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] text-emerald-300">
                          Pass
                        </span>
                      ) : (
                        <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[11px] text-amber-300">
                          Mismatch
                        </span>
                      )}
                    </td>
                    <td className="px-3.5 py-2">{row.attempts}</td>
                    <td className="px-3.5 py-2 text-slate-400">
                      {row.total_response_ms.toFixed(0)} ms
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};