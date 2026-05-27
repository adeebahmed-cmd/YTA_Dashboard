import type { JourneyStageScore, LocationScoreBreakdown } from '@/types/accessibility';

export const metadataColumns = [
  'Location Type',
  'Latitude',
  'Longitude',
  'City',
  'State',
  'District',
  'Coupon Code',
  'Created on'
] as const;

export const approachColumns = [
  'Approach Signage Availability',
  'Approach Tactile Path Availability'
] as const;

export const entranceColumns = [
  'Entrance Signage Availability',
  'Entrance Tactile paths Availability',
  'Entrance Wheelchair Availability'
] as const;

export const internalRoutesColumns = [
  'Internal Routes Signage Availability',
  'Internal Route Stair Handrail Availability',
  'Internal Routes Tactile paths Availability'
] as const;

export const parkingColumns = [
  'Parking Signage Availability',
  'Accessible Parking space Availability',
  'Parking Tactile paths Availability'
] as const;

export const toiletColumns = [
  'Accessible Toilet Availability',
  'Toilet Signage Availability',
  'Toilet Tactile Path Availability'
] as const;

export const accessibilityColumns = [
  ...approachColumns,
  ...entranceColumns,
  ...internalRoutesColumns,
  ...parkingColumns,
  ...toiletColumns
] as const;

export const allDatasetColumns = [...metadataColumns, ...accessibilityColumns] as const;

export type MetadataColumn = (typeof metadataColumns)[number];
export type AccessibilityColumn = (typeof accessibilityColumns)[number];
export type DatasetColumn = (typeof allDatasetColumns)[number];
export type JourneyStageId = 'reaching' | 'entering' | 'moving' | 'using';

export const journeyStageDefinitions: Array<{
  id: JourneyStageId;
  title: string;
  columns: AccessibilityColumn[];
}> = [
  {
    id: 'reaching',
    title: 'Reaching the place',
    columns: [...parkingColumns, ...approachColumns]
  },
  {
    id: 'entering',
    title: 'Entering the place',
    columns: [...entranceColumns]
  },
  {
    id: 'moving',
    title: 'Moving inside',
    columns: [...internalRoutesColumns]
  },
  {
    id: 'using',
    title: 'Using services',
    columns: [...toiletColumns]
  }
];

export const parameterDefinitions = accessibilityColumns.map((column) => ({
  key: column,
  label: column
}));

export interface ScoredDatasetRow {
  id: string;
  row: Record<DatasetColumn, string>;
  score: LocationScoreBreakdown;
  journeyStages: JourneyStageScore[];
}
