import React, { useRef, useState } from 'react';
import { CheckCircle2, FileSpreadsheet, UploadCloud } from 'lucide-react';
import { queryPilotApi } from '@/services/api';
import type { DatasetDetail } from '@/types/api';

interface DatasetUploadProps {
  onUploaded: (dataset: DatasetDetail) => void;
}

export const DatasetUpload: React.FC<DatasetUploadProps> = ({ onUploaded }) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [tableName, setTableName] = useState('');
  const [datasetName, setDatasetName] = useState('');
  const [progress, setProgress] = useState<number>(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFilePick = (file: File) => {
    setError(null);
    setSuccessMsg(null);
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Please select a valid .csv file.');
      return;
    }
    setSelectedFile(file);
    const base = file.name.replace(/\.csv$/i, '');
    if (!datasetName) setDatasetName(base);
    if (!tableName) setTableName(base.toLowerCase().replace(/[^a-z0-9_]+/g, '_'));
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setUploading(true);
    setError(null);
    setSuccessMsg(null);
    setProgress(10);

    try {
      const detail = await queryPilotApi.uploadCsv(
        selectedFile,
        tableName,
        datasetName,
        (pct) => setProgress(pct)
      );
      setProgress(100);
      setSuccessMsg(`Created table "${detail.table_name}" with ${detail.row_count} rows.`);
      onUploaded(detail);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        'CSV upload failed.';
      setError(msg);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0d1320] p-5">
      <div className="mb-4 flex items-center gap-2">
        <FileSpreadsheet className="h-4 w-4 text-cyan-400" />
        <h3 className="text-sm font-semibold text-slate-100">Upload CSV Dataset</h3>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) handleFilePick(file);
        }}
        onClick={() => fileInputRef.current?.click()}
        className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition ${
          isDragging
            ? 'border-cyan-400 bg-cyan-500/10'
            : 'border-slate-700/80 bg-[#0a0f1a] hover:border-slate-600'
        }`}
      >
        <UploadCloud className="mx-auto h-8 w-8 text-cyan-400" />
        <p className="mt-2 text-xs font-medium text-slate-200">
          {selectedFile ? selectedFile.name : 'Drag and drop a CSV file here, or click to browse'}
        </p>
        <p className="mt-1 text-[11px] text-slate-400">
          Automatically creates a read-only SQLite table with sanitized column types (max 25 MB)
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFilePick(f);
          }}
        />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-[11px] font-medium text-slate-400">Display Name</label>
          <input
            type="text"
            value={datasetName}
            onChange={(e) => setDatasetName(e.target.value)}
            placeholder="e.g., Q4 Retail Sales"
            className="mt-1 w-full rounded-lg border border-slate-800 bg-[#0a0f1a] px-3 py-2 text-xs text-slate-100 outline-none focus:border-cyan-500/60"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-400">SQL Table Name</label>
          <input
            type="text"
            value={tableName}
            onChange={(e) => setTableName(e.target.value)}
            placeholder="e.g., retail_sales_q4"
            className="mt-1 w-full rounded-lg border border-slate-800 bg-[#0a0f1a] px-3 py-2 font-mono text-xs text-cyan-200 outline-none focus:border-cyan-500/60"
          />
        </div>
      </div>

      {uploading && (
        <div className="mt-3">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 to-violet-500 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {error && <p className="mt-3 text-xs text-rose-400">{error}</p>}
      {successMsg && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-emerald-400">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {successMsg}
        </p>
      )}

      <div className="mt-4 flex justify-end">
        <button
          type="button"
          disabled={!selectedFile || uploading}
          onClick={handleUpload}
          className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {uploading ? 'Ingesting CSV...' : 'Create Table & Import'}
        </button>
      </div>
    </div>
  );
};