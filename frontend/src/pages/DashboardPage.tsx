import React from 'react';
import { Link } from 'react-router';
import {
  ArrowRight,
  CheckCircle2,
  Database,
  Gauge,
  MessageSquarePlus,
  Rows3,
  Terminal,
  Sparkles,
  Upload,
  TrendingUp,
  BrainCircuit,
  ChevronRight,
  Zap,
  BookOpen,
  Layers3,
} from 'lucide-react';

import type {
  DashboardStats,
  DatasetSummary,
} from '@/types/api';

interface DashboardPageProps {
  stats: DashboardStats | null;
  datasets: DatasetSummary[];
  onSeedSample: () => void;
  seeding: boolean;
}

const flashcards = [
  {
    category: 'SQL BASICS',
    question: 'What does GROUP BY do?',
    answer:
      'Groups rows with matching values so aggregate functions can calculate summaries.',
    color: 'from-cyan-500/20 to-blue-500/10',
    icon: Database,
  },
  {
    category: 'DATA ANALYTICS',
    question: 'How do you calculate revenue?',
    answer:
      'Revenue = Quantity × Unit Price. Aggregate it using SUM() for total revenue.',
    color: 'from-violet-500/20 to-purple-500/10',
    icon: TrendingUp,
  },
  {
    category: 'AI AGENTS',
    question: 'What is Text-to-SQL?',
    answer:
      'A process where an AI translates natural-language questions into SQL queries.',
    color: 'from-emerald-500/20 to-teal-500/10',
    icon: BrainCircuit,
  },
];

export const DashboardPage: React.FC<DashboardPageProps> = ({
  stats,
  datasets,
  onSeedSample,
  seeding,
}) => {
  const cards = [
    {
      label: 'Connected Datasets',
      value: stats?.connected_datasets ?? 0,
      icon: Database,
      accent: 'text-cyan-400',
      bg: 'bg-cyan-400/10',
      description: 'Available data sources',
    },
    {
      label: 'Rows Analyzed',
      value: (stats?.total_rows_analyzed ?? 0).toLocaleString(),
      icon: Rows3,
      accent: 'text-violet-400',
      bg: 'bg-violet-400/10',
      description: 'Across your datasets',
    },
    {
      label: 'Queries Executed',
      value: stats?.queries_executed ?? 0,
      icon: Terminal,
      accent: 'text-sky-400',
      bg: 'bg-sky-400/10',
      description: 'Analytical questions',
    },
    {
      label: 'Success Rate',
      value: `${(stats?.query_success_rate ?? 0).toFixed(1)}%`,
      icon: CheckCircle2,
      accent: 'text-emerald-400',
      bg: 'bg-emerald-400/10',
      description: 'Successful executions',
    },
  ];

  return (
    <div className="min-h-screen space-y-8 bg-[#080d18] p-4 text-slate-100 sm:p-6 lg:p-8">

      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-[#101a2c]">
        <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/10 via-transparent to-violet-500/20" />

        <div className="relative grid items-center gap-8 p-6 sm:p-8 lg:grid-cols-[1.2fr_0.8fr] lg:p-10">

          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1.5 text-xs font-medium text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              AI-powered data intelligence
            </div>

            <div>
              <h1 className="max-w-xl text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
                Your data,
                <span className="block bg-gradient-to-r from-cyan-300 to-violet-400 bg-clip-text text-transparent">
                  understood.
                </span>
              </h1>

              <p className="mt-4 max-w-lg text-sm leading-6 text-slate-400 sm:text-base">
                Turn complex datasets into meaningful insights.
                Ask questions in plain English and let QueryPilot
                handle the SQL, analysis, and visualization.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                to="/analyze"
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
              >
                <MessageSquarePlus className="h-4 w-4" />
                Start analyzing
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                to="/sources"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/50 px-5 py-3 text-sm font-medium text-slate-200 transition hover:border-cyan-400/40 hover:bg-slate-800"
              >
                <Upload className="h-4 w-4" />
                Add dataset
              </Link>
            </div>
          </div>

          {/* Hero Image */}
          <div className="relative hidden lg:block">
            <div className="absolute inset-0 rounded-2xl bg-cyan-400/10 blur-3xl" />

            <img
              src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1000&q=85"
              alt="Data analytics dashboard visualization"
              className="relative h-64 w-full rounded-2xl border border-slate-700/70 object-cover opacity-90 shadow-2xl"
            />

            <div className="absolute bottom-4 left-4 right-4 rounded-xl border border-white/10 bg-[#0b1220]/90 p-3 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-cyan-400/15 p-2">
                  <BrainCircuit className="h-5 w-5 text-cyan-300" />
                </div>

                <div>
                  <p className="text-xs font-semibold text-white">
                    AI Insight Engine
                  </p>
                  <p className="text-xs text-slate-400">
                    SQL · Analysis · Visualization
                  </p>
                </div>

                <div className="ml-auto flex items-center gap-1.5 text-xs text-emerald-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  Ready
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* KPI Cards */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Workspace Overview</h2>
            <p className="mt-1 text-xs text-slate-500">
              Your live analytics at a glance
            </p>
          </div>

          <span className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-slate-400">
            Live metrics
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map(({ label, value, icon: Icon, accent, bg, description }) => (
            <div
              key={label}
              className="group rounded-2xl border border-slate-800 bg-[#0d1422] p-5 transition hover:-translate-y-1 hover:border-slate-700 hover:shadow-xl hover:shadow-cyan-950/10"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-400">
                    {label}
                  </p>
                  <p className="mt-3 text-3xl font-bold tracking-tight text-white">
                    {value}
                  </p>
                </div>

                <div className={`rounded-xl p-3 ${bg}`}>
                  <Icon className={`h-5 w-5 ${accent}`} />
                </div>
              </div>

              <p className="mt-3 text-xs text-slate-500">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Datasets + Quick Actions */}
      <section className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">

        {/* Dataset Overview */}
        <div className="rounded-2xl border border-slate-800 bg-[#0d1422] p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">Your Data Sources</h2>
              <p className="mt-1 text-xs text-slate-500">
                Explore your connected datasets
              </p>
            </div>

            <Link
              to="/sources"
              className="flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200"
            >
              View all
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          {datasets.length > 0 ? (
            <div className="space-y-3">
              {datasets.slice(0, 4).map((dataset, index) => (
                <div
                  key={index}
                  className="flex items-center gap-4 rounded-xl border border-slate-800/80 bg-slate-900/50 p-4 transition hover:border-cyan-400/20"
                >
                  <div className="rounded-xl bg-cyan-400/10 p-3">
                    <Layers3 className="h-5 w-5 text-cyan-300" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-200">
                      {dataset.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Dataset connected
                    </p>
                  </div>

                  <span className="rounded-full bg-emerald-400/10 px-2.5 py-1 text-xs text-emerald-300">
                    Ready
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-900/30 px-6 py-10 text-center">
              <div className="mb-4 rounded-2xl bg-cyan-400/10 p-4">
                <Database className="h-7 w-7 text-cyan-300" />
              </div>

              <h3 className="text-sm font-semibold text-slate-200">
                No datasets connected yet
              </h3>

              <p className="mt-2 max-w-xs text-xs leading-5 text-slate-500">
                Upload a CSV file or load the sample sales dataset
                to start exploring your data.
              </p>

              <button
                type="button"
                onClick={onSeedSample}
                disabled={seeding}
                className="mt-5 rounded-xl bg-violet-500/15 px-4 py-2.5 text-xs font-semibold text-violet-300 transition hover:bg-violet-500/25 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {seeding ? 'Loading sample...' : 'Load sample dataset'}
              </button>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="rounded-2xl border border-slate-800 bg-[#0d1422] p-5 sm:p-6">
          <div className="mb-5">
            <h2 className="text-lg font-semibold">Quick Actions</h2>
            <p className="mt-1 text-xs text-slate-500">
              Jump into your workflow
            </p>
          </div>

          <div className="space-y-3">
            <Link
              to="/analyze"
              className="group flex items-center gap-4 rounded-xl border border-slate-800 bg-slate-900/50 p-4 transition hover:border-cyan-400/30"
            >
              <div className="rounded-xl bg-cyan-400/10 p-3">
                <MessageSquarePlus className="h-5 w-5 text-cyan-300" />
              </div>

              <div className="flex-1">
                <p className="text-sm font-semibold text-slate-200">
                  New Analysis
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Ask your data anything
                </p>
              </div>

              <ArrowRight className="h-4 w-4 text-slate-500 transition group-hover:translate-x-1 group-hover:text-cyan-300" />
            </Link>

            <Link
              to="/benchmarks"
              className="group flex items-center gap-4 rounded-xl border border-slate-800 bg-slate-900/50 p-4 transition hover:border-violet-400/30"
            >
              <div className="rounded-xl bg-violet-400/10 p-3">
                <Gauge className="h-5 w-5 text-violet-300" />
              </div>

              <div className="flex-1">
                <p className="text-sm font-semibold text-slate-200">
                  Run Benchmarks
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Evaluate agent accuracy
                </p>
              </div>

              <ArrowRight className="h-4 w-4 text-slate-500 transition group-hover:translate-x-1 group-hover:text-violet-300" />
            </Link>
          </div>
        </div>
      </section>

      {/* Flashcards */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-violet-300" />
              <h2 className="text-lg font-semibold">Learn with QueryPilot</h2>
            </div>

            <p className="mt-1 text-xs text-slate-500">
              Quick concepts from SQL, analytics, and AI agents
            </p>
          </div>

          <span className="text-xs text-slate-500">
            Knowledge corner
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {flashcards.map(({ category, question, answer, color, icon: Icon }) => (
            <div
              key={category}
              className={`group relative min-h-48 overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br ${color} p-5 transition hover:-translate-y-1 hover:border-slate-700`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold tracking-[0.15em] text-slate-400">
                  {category}
                </span>

                <Icon className="h-5 w-5 text-slate-300" />
              </div>

              <h3 className="mt-6 text-base font-semibold leading-6 text-white">
                {question}
              </h3>

              <div className="mt-4 border-t border-white/10 pt-3">
                <p className="text-xs leading-5 text-slate-400">
                  {answer}
                </p>
              </div>

              <div className="absolute bottom-4 right-4 opacity-0 transition group-hover:opacity-100">
                <Zap className="h-4 w-4 text-cyan-300" />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-5 text-xs text-slate-500">
        <p>QueryPilot · AI Data Analyst Agent</p>
        <p className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          Workspace ready
        </p>
      </footer>
    </div>
  );
};