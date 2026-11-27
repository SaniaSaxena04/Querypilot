import React from 'react';

export const LoadingSkeleton: React.FC<{ lines?: number }> = ({ lines = 3 }) => (
  <div className="animate-pulse space-y-3 rounded-xl border border-slate-800/80 bg-[#0d1320] p-4">
    <div className="h-4 w-1/3 rounded bg-slate-800" />
    {Array.from({ length: lines }).map((_, idx) => (
      <div
        key={idx}
        className="h-3 rounded bg-slate-800/80"
        style={{ width: `${Math.max(45, 92 - idx * 14)}%` }}
      />
    ))}
  </div>
);