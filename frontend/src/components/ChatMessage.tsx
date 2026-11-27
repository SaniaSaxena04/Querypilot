import React, { useState } from 'react';
import {
  BarChart3,
  Bot,
  Code2,
  ListChecks,
  MessageSquareText,
  Table2,
  User,
} from 'lucide-react';
import type { ChatQueryResponse } from '@/types/api';
import { ChartRenderer } from './ChartRenderer';
import { ErrorState } from './ErrorState';
import { ResultTable } from './ResultTable';
import { SQLViewer } from './SQLViewer';

export interface ConversationTurn {
  id: string;
  question: string;
  timestamp: string;
  response?: ChatQueryResponse;
  isLoading?: boolean;
  networkError?: string;
}

type TabKey = 'answer' | 'sql' | 'table' | 'chart' | 'activity';

interface ChatMessageProps {
  turn: ConversationTurn;
  onRetryQuestion: (question: string) => void;
  onSelectTurnForSidebar: (response: ChatQueryResponse) => void;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({
  turn,
  onRetryQuestion,
  onSelectTurnForSidebar,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>('answer');
  const res = turn.response;

  return (
    <div className="space-y-4">
      {/* User Prompt Bubble */}
      <div className="flex items-start justify-end gap-3">
        <div className="max-w-2xl rounded-2xl rounded-tr-sm border border-violet-500/30 bg-violet-600/15 px-4 py-3 text-sm text-slate-100">
          <p>{turn.question}</p>
        </div>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-violet-500/30 bg-violet-600/20 text-violet-300">
          <User className="h-4 w-4" />
        </div>
      </div>

      {/* Assistant Response Card */}
      <div className="flex items-start gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/15 text-cyan-300">
          <Bot className="h-4 w-4" />
        </div>

        <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm border border-slate-800/90 bg-[#0d1320] p-4 shadow-sm">
          {turn.isLoading ? (
            <div className="flex items-center gap-3 text-xs text-cyan-300">
              <span className="h-2 w-2 animate-ping rounded-full bg-cyan-400" />
              Inspecting schema, generating SQL, validating AST, and analyzing results...
            </div>
          ) : turn.networkError ? (
            <ErrorState
              title="Request Failed"
              message={turn.networkError}
              onRetry={() => onRetryQuestion(turn.question)}
            />
          ) : res ? (
            <>
              {/* Tab Bar */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                <div className="flex flex-wrap items-center gap-1">
                  {(
                    [
                      { key: 'answer', label: 'Answer', icon: MessageSquareText },
                      { key: 'sql', label: 'SQL', icon: Code2 },
                      { key: 'table', label: `Data Table (${res.row_count})`, icon: Table2 },
                      { key: 'chart', label: 'Chart', icon: BarChart3 },
                      { key: 'activity', label: `Agent Activity (${res.activity_steps.length})`, icon: ListChecks },
                    ] as const
                  ).map(({ key, label, icon: Icon }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setActiveTab(key);
                        onSelectTurnForSidebar(res);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                        activeTab === key
                          ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                          : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {label}
                    </button>
                  ))}
                </div>

                <span className="text-[11px] text-slate-500">
                  {res.sql_execution_ms.toFixed(1)} ms SQL
                </span>
              </div>

              {/* Tab Content */}
              {activeTab === 'answer' && (
                <div className="space-y-4">
                  {res.status === 'failed' ? (
                    <ErrorState
                      title={`Query Failed After ${res.attempts} Attempt(s)`}
                      message={res.error_message || res.answer}
                      onRetry={() => onRetryQuestion(turn.question)}
                    />
                  ) : (
                    <>
                      <p className="text-sm leading-relaxed text-slate-200">{res.answer}</p>
                      {res.chart && <ChartRenderer chart={res.chart} />}
                      {res.rows.length > 0 && res.rows.length <= 10 && (
                        <ResultTable columns={res.columns} rows={res.rows} maxHeightClass="max-h-60" />
                      )}
                    </>
                  )}
                </div>
              )}

              {activeTab === 'sql' && (
                <SQLViewer
                  sql={res.final_sql}
                  initialSql={res.initial_sql}
                  executionMs={res.sql_execution_ms}
                />
              )}

              {activeTab === 'table' && (
                <ResultTable columns={res.columns} rows={res.rows} />
              )}

              {activeTab === 'chart' && <ChartRenderer chart={res.chart} />}

              {activeTab === 'activity' && (
                <div className="space-y-2">
                  {res.activity_steps.map((s) => (
                    <div
                      key={s.step_number}
                      className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#0a0f1a] px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-medium text-slate-200">
                          {s.step_number}. {s.action}
                        </span>
                        <span className="ml-2 text-slate-400">{s.description}</span>
                      </div>
                      <span
                        className={`text-[11px] font-medium uppercase ${
                          s.status === 'success'
                            ? 'text-emerald-400'
                            : s.status === 'failed'
                            ? 'text-rose-400'
                            : 'text-cyan-400'
                        }`}
                      >
                        {s.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};