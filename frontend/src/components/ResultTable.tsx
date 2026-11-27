import React from 'react';

interface ResultTableProps {
  columns: string[];
  rows: Record<string, unknown>[];
  maxHeightClass?: string;
}

export const ResultTable: React.FC<ResultTableProps> = ({
  columns,
  rows,
  maxHeightClass = 'max-h-80',
}) => {
  if (!columns.length || !rows.length) {
    return (
      <div className="rounded-xl border border-slate-800 bg-[#0b101b] p-4 text-xs text-slate-400">
        No rows returned.
      </div>
    );
  }

  return (
    <div className={`overflow-auto rounded-xl border border-slate-800 bg-[#0a0f1a] ${maxHeightClass}`}>
      <table className="w-full border-collapse text-left text-xs">
        <thead className="sticky top-0 z-10 bg-[#0f172a] text-slate-300">
          <tr>
            {columns.map((col) => (
              <th
                key={col}
                className="border-b border-slate-800 px-3.5 py-2.5 font-semibold tracking-wide whitespace-nowrap"
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/60 text-slate-200">
          {rows.map((row, rIdx) => (
            <tr key={rIdx} className="transition-colors hover:bg-slate-900/60">
              {columns.map((col) => {
                const rawVal = row[col];
                const formatted =
                  rawVal === null || rawVal === undefined
                    ? 'NULL'
                    : typeof rawVal === 'number'
                    ? Number.isInteger(rawVal)
                      ? rawVal.toLocaleString()
                      : rawVal.toLocaleString(undefined, { maximumFractionDigits: 4 })
                    : String(rawVal);

                return (
                  <td
                    key={col}
                    className={`px-3.5 py-2 whitespace-nowrap ${
                      rawVal === null || rawVal === undefined ? 'italic text-slate-500' : ''
                    }`}
                  >
                    {formatted}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};