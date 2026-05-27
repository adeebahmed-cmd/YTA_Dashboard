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
  missingFeaturesCount: number;
  status: 'High' | 'Moderate' | 'Poor';
}

export interface SchemaCategory {
  id: string;
  title: string;
  columns: string[];
  icon: string;
  accent: string;
  narrative: string;
}

export interface DashboardDetail {
  rowId: string;
  row: Record<string, string>;
  score: LocationScoreBreakdown;
  journeyStages: JourneyStageScore[];
}

export interface DashboardResponse {
  metrics: {
    totalLocations: number;
    totalAuditedLocations: number;
    overallScore: number;
    statesCovered: number;
    districtsCovered: number;
    bestType: string;
    weakestParameter: string;
    locationCompliance: {
      full: number;
      partial: number;
      none: number;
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
    entranceRampValues: {
      total: number;
      recorded: number;
      missing: number;
      accessible: number;
      moderate: number;
      notAccessible: number;
      items: Array<{ label: string; count: number; percentage: number; tone: 'good' | 'warning' | 'poor' | 'muted' }>;
    };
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
  schema: {
    categories: SchemaCategory[];
  };
}
