import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { AgentActivityPanel } from '@/components/AgentActivityPanel';
import { ChatMessage, type ConversationTurn } from '@/components/ChatMessage';
import { EmptyState } from '@/components/EmptyState';
import { QueryInput } from '@/components/QueryInput';
import { queryPilotApi } from '@/services/api';
import type { ChatQueryResponse } from '@/types/api';

interface AnalyzePageProps {
  selectedDatasetId: number | null;
  onQueryCompleted: () => void;
}

export const AnalyzePage: React.FC<AnalyzePageProps> = ({
  selectedDatasetId,
  onQueryCompleted,
}) => {
  const [turns, setTurns] = useState<ConversationTurn[]>([]);
  const [activeResponse, setActiveResponse] = useState<ChatQueryResponse | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAsk = async (question: string) => {
    if (!selectedDatasetId) return;

    const turnId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const newTurn: ConversationTurn = {
      id: turnId,
      question,
      timestamp: new Date().toISOString(),
      isLoading: true,
    };

    setTurns((prev) => [...prev, newTurn]);
    setIsSubmitting(true);

    try {
      const response = await queryPilotApi.runChatQuery(selectedDatasetId, question);
      setTurns((prev) =>
        prev.map((t) => (t.id === turnId ? { ...t, isLoading: false, response } : t))
      );
      setActiveResponse(response);
      onQueryCompleted();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        'Failed to reach QueryPilot backend.';
      setTurns((prev) =>
        prev.map((t) => (t.id === turnId ? { ...t, isLoading: false, networkError: msg } : t))
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-53px)] overflow-hidden">
      {/* Main Conversational Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {!selectedDatasetId ? (
            <EmptyState
              title="No Dataset Selected"
              description="Upload a CSV or load the sample sales dataset from Data Sources first."
            />
          ) : turns.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="h-5 w-5" />}
              title="Your data, understood."
              description="Ask any analytical question below. QueryPilot inspects your schema, generates validated read-only SQL, self-corrects errors, and builds interactive charts."
            />
          ) : (
            turns.map((turn) => (
              <ChatMessage
                key={turn.id}
                turn={turn}
                onRetryQuestion={handleAsk}
                onSelectTurnForSidebar={(resp) => setActiveResponse(resp)}
              />
            ))
          )}
        </div>

        <QueryInput disabled={!selectedDatasetId || isSubmitting} onSubmit={handleAsk} />
      </div>

      {/* Right Agent Activity & Execution Telemetry Panel */}
      <div className="hidden w-80 shrink-0 lg:block">
        <AgentActivityPanel
          steps={activeResponse?.activity_steps ?? []}
          attempts={activeResponse?.attempts ?? 0}
          retryCount={activeResponse?.retry_count ?? 0}
          sqlExecutionMs={activeResponse?.sql_execution_ms ?? 0}
          totalResponseMs={activeResponse?.total_response_ms ?? 0}
          status={isSubmitting ? 'running' : activeResponse?.status}
        />
      </div>
    </div>
  );
};