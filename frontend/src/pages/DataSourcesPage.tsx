import React, { useEffect, useState } from 'react';
import { DatabaseConnector } from '@/components/DatabaseConnector';
import { DatasetPreview } from '@/components/DatasetPreview';
import { DatasetUpload } from '@/components/DatasetUpload';
import { queryPilotApi } from '@/services/api';
import type { DatasetDetail, HealthStatus } from '@/types/api';

interface DataSourcesPageProps {
  selectedDatasetId: number | null;
  health: HealthStatus | null;
  onDatasetsChanged: (newDatasetId?: number) => void;
  onSeedSample: () => void;
  seeding: boolean;
}

export const DataSourcesPage: React.FC<DataSourcesPageProps> = ({
  selectedDatasetId,
  health,
  onDatasetsChanged,
  onSeedSample,
  seeding,
}) => {
  const [previewDetail, setPreviewDetail] = useState<DatasetDetail | null>(null);

  useEffect(() => {
    if (!selectedDatasetId) {
      setPreviewDetail(null);
      return;
    }
    queryPilotApi
      .getDatasetSchema(selectedDatasetId)
      .then(setPreviewDetail)
      .catch(() => setPreviewDetail(null));
  }, [selectedDatasetId]);

  return (
    <div className="space-y-6 p-6">
      <DatabaseConnector health={health} onSeedSample={onSeedSample} seeding={seeding} />
      <DatasetUpload
        onUploaded={(detail) => {
          setPreviewDetail(detail);
          onDatasetsChanged(detail.id);
        }}
      />
      <DatasetPreview dataset={previewDetail} />
    </div>
  );
};