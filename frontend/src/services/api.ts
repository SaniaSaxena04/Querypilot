import axios from 'axios';
import type {
  BenchmarkRunSummary,
  ChatQueryResponse,
  DashboardStats,
  DatasetDetail,
  DatasetSummary,
  HealthStatus,
  QueryDetail,
  QueryHistoryItem,
} from '@/types/api';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 60000,
});

export const queryPilotApi = {
  getHealth: async (): Promise<HealthStatus> => {
    const { data } = await apiClient.get<HealthStatus>('/health');
    return data;
  },

  getStats: async (): Promise<DashboardStats> => {
    const { data } = await apiClient.get<DashboardStats>('/stats');
    return data;
  },

  listDatasets: async (): Promise<DatasetSummary[]> => {
    const { data } = await apiClient.get<DatasetSummary[]>('/datasets');
    return data;
  },

  getDatasetSchema: async (datasetId: number): Promise<DatasetDetail> => {
    const { data } = await apiClient.get<DatasetDetail>(`/datasets/${datasetId}/schema`);
    return data;
  },

  uploadCsv: async (
    file: File,
    tableName?: string,
    datasetName?: string,
    onProgress?: (pct: number) => void
  ): Promise<DatasetDetail> => {
    const formData = new FormData();
    formData.append('file', file);
    if (tableName && tableName.trim()) formData.append('table_name', tableName.trim());
    if (datasetName && datasetName.trim()) formData.append('dataset_name', datasetName.trim());

    const { data } = await apiClient.post<DatasetDetail>('/datasets/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (evt) => {
        if (onProgress && evt.total) {
          onProgress(Math.round((evt.loaded * 100) / evt.total));
        }
      },
    });
    return data;
  },

  seedSampleDataset: async (): Promise<DatasetSummary> => {
    const { data } = await apiClient.post<DatasetSummary>('/datasets/seed-sample');
    return data;
  },

  runChatQuery: async (datasetId: number, question: string): Promise<ChatQueryResponse> => {
    const { data } = await apiClient.post<ChatQueryResponse>('/chat/query', {
      dataset_id: datasetId,
      question,
    });
    return data;
  },

  getQueryHistory: async (datasetId?: number, limit = 50): Promise<QueryHistoryItem[]> => {
    const { data } = await apiClient.get<QueryHistoryItem[]>('/queries/history', {
      params: { dataset_id: datasetId, limit },
    });
    return data;
  },

  getQueryDetail: async (queryId: number): Promise<QueryDetail> => {
    const { data } = await apiClient.get<QueryDetail>(`/queries/${queryId}`);
    return data;
  },

  runBenchmarks: async (datasetId?: number): Promise<BenchmarkRunSummary> => {
    const { data } = await apiClient.get<BenchmarkRunSummary>('/benchmarks/run', {
      params: datasetId ? { dataset_id: datasetId } : undefined,
      timeout: 300000,
    });
    return data;
  },

  getBenchmarkResults: async (): Promise<BenchmarkRunSummary[]> => {
    const { data } = await apiClient.get<BenchmarkRunSummary[]>('/benchmarks/results');
    return data;
  },
};