import type { AccessibilityDatasetRow } from '@/types/accessibility';

export interface DashboardFilters {
  state: string;
  district: string;
  locationType: string;
  couponCode: string;
}

export const defaultFilters: DashboardFilters = {
  state: 'all',
  district: 'all',
  locationType: 'all',
  couponCode: ''
};

export function filterRows(rows: AccessibilityDatasetRow[], filters: DashboardFilters) {
  const normalizedCouponCode = filters.couponCode.trim().toLowerCase();

  return rows.filter((row) => {
    const matchesState = filters.state === 'all' || row['State'] === filters.state;
    const matchesDistrict = filters.district === 'all' || row['District'] === filters.district;
    const matchesLocationType = filters.locationType === 'all' || row['Location Type'] === filters.locationType;
    const matchesCouponCode = normalizedCouponCode.length === 0 || row['Coupon Code'].toLowerCase().includes(normalizedCouponCode);

    return matchesState && matchesDistrict && matchesLocationType && matchesCouponCode;
  });
}

export function getFilterOptions(rows: AccessibilityDatasetRow[]) {
  return {
    states: [...new Set(rows.map((row) => row['State']).filter(Boolean))].sort(),
    districts: [...new Set(rows.map((row) => row['District']).filter(Boolean))].sort(),
    cities: [...new Set(rows.map((row) => row['City']).filter(Boolean))].sort(),
    locationTypes: [...new Set(rows.map((row) => row['Location Type']).filter(Boolean))].sort()
  };
}
