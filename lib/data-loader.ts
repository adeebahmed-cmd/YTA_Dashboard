import Papa from 'papaparse';
import * as XLSX from 'xlsx';

import { allDatasetColumns } from '@/lib/dataset-schema';
import { getDatasetIdentifier } from '@/lib/row-id';
import type { AccessibilityDatasetRow } from '@/types/accessibility';

function normalizeCellValue(value: unknown) {
  if (value === null || value === undefined) {
    return '';
  }

  return String(value).trim();
}

function normalizeRecord(record: Record<string, unknown>) {
  return allDatasetColumns.reduce((row, column) => {
    row[column] = normalizeCellValue(record[column]);
    return row;
  }, {} as AccessibilityDatasetRow);
}

export async function loadCsvDataset(path: string) {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`Could not load CSV dataset from ${path}`);
  }

  const csvText = await response.text();
  const parsed = Papa.parse<Record<string, unknown>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (header) => header.trim()
  });

  if (parsed.errors.length > 0) {
    throw new Error(parsed.errors[0].message);
  }

  return parsed.data.map(normalizeRecord);
}

export async function loadExcelDataset(path: string) {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`Could not load Excel dataset from ${path}`);
  }

  const buffer = await response.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, {
    defval: '',
    raw: false
  });

  return rows.map(normalizeRecord);
}

export { getDatasetIdentifier };

export function parseNumberCell(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function getMappableCoordinates(row: AccessibilityDatasetRow) {
  const latitude = parseNumberCell(row['Latitude']);
  const longitude = parseNumberCell(row['Longitude']);

  if (typeof latitude !== 'number' || typeof longitude !== 'number') {
    return null;
  }

  return { latitude, longitude };
}
