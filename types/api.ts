import type { DatasetColumn } from '@/lib/dataset-schema';
import type { JourneyStageScore, LocationScoreBreakdown } from '@/types/accessibility';

export interface DashboardApiRow {
  rowId: string;
  couponCode: string;
  state: string;
  district: string;
  city: string;
  locationType: string;
  overallScore: number;
  status: 'High' | 'Moderate' | 'Poor';
  missingFeatures: string[];
}

export interface DashboardMapPoint {
  rowId: string;
  couponCode: string;
  city: string;
  district: string;
  state: string;
  locationType: string;
  latitude: number;
  longitude: number;
  score: number;
  status: 'High' | 'Moderate' | 'Poor';
}

export interface DashboardDetail {
  rowId: string;
  row: Record<DatasetColumn, string>;
  score: LocationScoreBreakdown;
  journeyStages: JourneyStageScore[];
}

export interface DashboardResponse {
  metrics: {
    totalLocations: number;
    overallScore: number;
    statesCovered: number;
    districtsCovered: number;
    bestType: string;
    weakestParameter: string;
    accessibleVsNot: {
      available: number;
      unavailable: number;
    };
  };
  options: {
    states: string[];
    districts: string[];
    cities: string[];
    locationTypes: string[];
    couponCodes: string[];
  };
  charts: {
    stateScores: Array<{ name: string; score: number; locations: number }>;
    districtScores: Array<{ name: string; score: number; locations: number }>;
    locationTypeScores: Array<{ name: string; score: number; locations: number }>;
    parameterScores: Array<{ key: string; label: string; available: number; unavailable: number; totalAssessed: number; score: number }>;
    comparisonData: Array<{ name: string; score: number; locations: number }>;
  };
  insights: string[];
  table: {
    rows: DashboardApiRow[];
    page: number;
    pageSize: number;
    totalRows: number;
    totalPages: number;
  };
  map: {
    points: DashboardMapPoint[];
    totalMappable: number;
    visibleCount: number;
  };
  journeySummary: {
    rowId: string | null;
    couponCode: string | null;
    journeyStages: JourneyStageScore[];
  };
  selectedRowId: string | null;
  comparisonOptions: {
    states: string[];
    districts: string[];
  };
}
