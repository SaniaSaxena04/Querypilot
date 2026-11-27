import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { AgentActivityPanel } from '@/components/AgentActivityPanel';
import { EmptyState } from '@/components/EmptyState';
import { LoadingSkeleton } from '@/components/LoadingSkeleton';
import { SQLViewer } from '@/components/SQLViewer';
import { queryPilotApi } from '@/services/api';
import type { QueryDetail, QueryHistoryItem } from '@/types/api';

export const HistoryPage: React.FC = () => {
  const [items, setItems] = useState<QueryHistoryItem[]>([]);
  const [selectedDetail, setSelectedDetail] = useState<QueryDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    queryPilotApi
      .getQueryHistory()
      .then((data) => {
        setItems(data);
        if (data.length > 0) {
          queryPilotApi.getQueryDetail(data[0].id).then(setSelectedDetail).catch(() => {});
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSelect = async (id: number) => {
    const detail = await queryPilotApi.getQueryDetail(id);
    setSelectedDetail(detail);
  };

  if (loading) {
    return (
      <div className="p-6">
        <LoadingSkeleton lines={5} />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="p-6">
        <EmptyState
          icon={<Clock className="h-5 w-5" />}
          title="No Query History Yet"
          description="Executed natural-language queries, self-correction traces, and timings will appear here."
        />
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-53px)] overflow-hidden">
      <div className="flex-1 space-y-4 overflow-y-auto p-6">
        <h2 className="text-base font-semibold text-slate-100">Query Execution History</h2>
        <div className="space-y-2.5">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`w-full rounded-xl border p-4 text-left transition ${
                selectedDetail?.id === item.id
                  ? 'border-cyan-500/40 bg-[#101829]'
                  : 'border-slate-800 bg-[#0d1320] hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-slate-100">{item.question}</span>
                {item.status === 'success' ? (
                  <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Success
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs text-rose-400">
                    <XCircle className="h-3.5 w-3.5" />
                    Failed
                  </span>
                )}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-4 text-[11px] text-slate-400">
                <span>Attempts: {item.attempts}</span>
                <span>Rows: {item.row_returned_count}</span>
                <span>SQL: {item.sql_execution_ms.toFixed(1)} ms</span>
                <span>{new Date(item.created_at).toLocaleString()}</span>
              </div>
            </button>
          ))}
        </div>

        {selectedDetail && (
          <div className="pt-2">
            <SQLViewer
              sql={selectedDetail.final_sql}
              initialSql={selectedDetail.initial_sql}
              executionMs={selectedDetail.sql_execution_ms}
            />
          </div>
        )}
      </div>

      <div className="hidden w-80 shrink-0 lg:block">
        <AgentActivityPanel
          steps={selectedDetail?.activity_steps ?? []}
          attempts={selectedDetail?.attempts ?? 0}
          retryCount={selectedDetail?.retry_count ?? 0}
          sqlExecutionMs={selectedDetail?.sql_execution_ms ?? 0}
          totalResponseMs={selectedDetail?.total_response_ms ?? 0}
          status={selectedDetail?.status === 'success' ? 'success' : 'failed'}
        />
      </div>
    </div>
  );
};