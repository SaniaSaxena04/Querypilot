export interface HealthStatus {
  status: string;
  app_env: string;
  database_connected: boolean;
  gemini_configured: boolean;
  timestamp: string;
}

export interface DashboardStats {
  connected_datasets: number;
  total_rows_analyzed: number;
  queries_executed: number;
  query_success_rate: number;
}

export interface ColumnSchema {
  name: string;
  original_name: string;
  dtype: string;
  sql_type: string;
  nullable: boolean;
  null_count: number;
  sample_values: unknown[];
}

export interface DatasetSummary {
  id: number;
  name: string;
  table_name: string;
  source_type: string;
  row_count: number;
  column_count: number;
  created_at: string;
}

export interface DatasetDetail extends DatasetSummary {
  columns: ColumnSchema[];
  preview_rows: Record<string, unknown>[];
}

export interface AgentActivityStep {
  step_number: number;
  action: string;
  description: string;
  status: 'pending' | 'running' | 'success' | 'failed';
  timestamp: string;
  duration_ms?: number | null;
}

export interface ChartSpec {
  type: 'bar' | 'line' | 'pie' | 'scatter' | 'area';
  title: string;
  x_key: string;
  y_key: string;
  data: Record<string, unknown>[];
}

export interface ChatQueryResponse {
  query_id: number | null;
  dataset_id: number;
  question: string;
  status: 'success' | 'failed';
  answer: string;
  initial_sql: string | null;
  final_sql: string | null;
  attempts: number;
  retry_count: number;
  error_message: string | null;
  columns: string[];
  rows: Record<string, unknown>[];
  row_count: number;
  sql_execution_ms: number;
  total_response_ms: number;
  activity_steps: AgentActivityStep[];
  chart: ChartSpec | null;
}

export interface QueryHistoryItem {
  id: number;
  dataset_id: number | null;
  question: string;
  status: string;
  final_sql: string | null;
  attempts: number;
  retry_count: number;
  row_returned_count: number;
  sql_execution_ms: number;
  total_response_ms: number;
  created_at: string;
}

export interface QueryDetail extends QueryHistoryItem {
  initial_sql: string | null;
  error_message: string | null;
  answer_summary: string | null;
  step_count: number;
  activity_steps: AgentActivityStep[];
  chart: ChartSpec | null;
}

export interface BenchmarkQuestionResult {
  id: number;
  question: string;
  category: string;
  difficulty: string;
  sql_executed: boolean;
  answer_correct: boolean;
  recovered_after_retry: boolean;
  attempts: number;
  step_count: number;
  sql_execution_ms: number;
  total_response_ms: number;
  generated_sql: string | null;
  error_message: string | null;
}

export interface BenchmarkRunSummary {
  id: number;
  dataset_id: number | null;
  total_questions: number;
  sql_success_rate: number;
  answer_correctness_rate: number;
  retry_recovery_rate: number;
  avg_agent_steps: number;
  avg_sql_execution_ms: number;
  avg_response_ms: number;
  created_at: string;
  details: BenchmarkQuestionResult[];
}