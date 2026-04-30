'use client';

import { useMemo } from 'react';

import type { DashboardApiRow } from '@/types/api';

interface LocationTableProps {
  rows: DashboardApiRow[];
  page: number;
  totalPages: number;
  totalRows: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onSelectLocation: (rowId: string) => void;
  selectedLocationId?: string | null;
}

export function LocationTable({
  rows,
  page,
  totalPages,
  totalRows,
  pageSize,
  onPageChange,
  onSelectLocation,
  selectedLocationId
}: LocationTableProps) {
  const startRow = useMemo(() => (rows.length === 0 ? 0 : (page - 1) * pageSize + 1), [page, pageSize, rows.length]);
  const endRow = useMemo(() => Math.min(page * pageSize, totalRows), [page, pageSize, totalRows]);

  return (
    <>
      <div className="table-toolbar">
        <p className="helper-text">Showing {startRow} to {endRow} of {totalRows} rows.</p>
        <div className="table-pagination" aria-label="Table pagination">
          <button type="button" onClick={() => onPageChange(page - 1)} disabled={page === 1}>Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button type="button" onClick={() => onPageChange(page + 1)} disabled={page === totalPages}>Next</button>
        </div>
      </div>
      <div className="table-wrap" role="region" aria-label="Accessibility locations table" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">Coupon Code</th>
              <th scope="col">State</th>
              <th scope="col">District</th>
              <th scope="col">City</th>
              <th scope="col">Location Type</th>
              <th scope="col">Overall score</th>
              <th scope="col">Missing accessibility features</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.rowId}
                className={selectedLocationId === row.rowId ? 'is-selected' : ''}
                onClick={() => onSelectLocation(row.rowId)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onSelectLocation(row.rowId);
                  }
                }}
                tabIndex={0}
              >
                <td>{row.couponCode || 'Blank'}</td>
                <td>{row.state}</td>
                <td>{row.district}</td>
                <td>{row.city}</td>
                <td>{row.locationType}</td>
                <td>{row.overallScore}%</td>
                <td>{row.missingFeatures.slice(0, 3).join(', ') || 'No missing assessed features'}</td>
                <td><span className={`status-pill ${row.status.toLowerCase()}`}>{row.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
