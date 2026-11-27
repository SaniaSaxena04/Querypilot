import React, { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { BenchmarkDashboard } from '@/components/BenchmarkDashboard';
import { Sidebar } from '@/components/Sidebar';
import { TopNavbar } from '@/components/TopNavbar';
import { AnalyzePage } from '@/pages/AnalyzePage';
import { DashboardPage } from '@/pages/DashboardPage';
import { DataSourcesPage } from '@/pages/DataSourcesPage';
import { HistoryPage } from '@/pages/HistoryPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { queryPilotApi } from '@/services/api';
import type { DashboardStats, DatasetSummary, HealthStatus } from '@/types/api';

export function App() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [datasets, setDatasets] = useState<DatasetSummary[]>([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState<number | null>(null);
  const [seeding, setSeeding] = useState(false);

  const refreshWorkspace = useCallback(async (preferredDatasetId?: number) => {
    try {
      const [h, s, dsList] = await Promise.all([
        queryPilotApi.getHealth(),
        queryPilotApi.getStats(),
        queryPilotApi.listDatasets(),
      ]);
      setHealth(h);
      setStats(s);
      setDatasets(dsList);

      if (preferredDatasetId) {
        setSelectedDatasetId(preferredDatasetId);
      } else if (dsList.length > 0) {
        setSelectedDatasetId((prev) => prev ?? dsList[0].id);
      }
    } catch {
      // Backend may still be starting; status badge reflects offline state
    }
  }, []);

  useEffect(() => {
    void refreshWorkspace();
  }, [refreshWorkspace]);

  const handleSeedSample = async () => {
    setSeeding(true);
    try {
      const seeded = await queryPilotApi.seedSampleDataset();
      await refreshWorkspace(seeded.id);
    } finally {
      setSeeding(false);
    }
  };

  return (
    <BrowserRouter>
      <div className="flex min-h-screen bg-[#090d16] text-slate-100">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopNavbar
            datasets={datasets}
            selectedDatasetId={selectedDatasetId}
            onSelectDataset={(id) => setSelectedDatasetId(id)}
            health={health}
          />
          <main className="min-w-0 flex-1">
            <Routes>
              <Route
                path="/"
                element={
                  <DashboardPage
                    stats={stats}
                    datasets={datasets}
                    onSeedSample={handleSeedSample}
                    seeding={seeding}
                  />
                }
              />
              <Route
                path="/analyze"
                element={
                  <AnalyzePage
                    selectedDatasetId={selectedDatasetId}
                    onQueryCompleted={() => void refreshWorkspace()}
                  />
                }
              />
              <Route
                path="/sources"
                element={
                  <DataSourcesPage
                    selectedDatasetId={selectedDatasetId}
                    health={health}
                    onDatasetsChanged={(newId) => void refreshWorkspace(newId)}
                    onSeedSample={handleSeedSample}
                    seeding={seeding}
                  />
                }
              />
              <Route path="/history" element={<HistoryPage />} />
              <Route
                path="/benchmarks"
                element={<BenchmarkDashboard selectedDatasetId={selectedDatasetId} />}
              />
              <Route path="/settings" element={<SettingsPage health={health} />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </BrowserRouter>
  );
}

export default App;