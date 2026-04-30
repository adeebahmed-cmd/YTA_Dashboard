import type { AccessibilityDatasetRow } from '@/types/accessibility';

export function getDatasetIdentifier(row: AccessibilityDatasetRow) {
  return row['Coupon Code'] || `${row['City']}-${row['District']}-${row['Created on']}`;
}
