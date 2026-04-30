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
  'Approach Signage Status',
  'Approach Tactile paths Status'
] as const;

export const entranceColumns = [
  'Entrance Ramp Value',
  'Entrance Signage Status',
  'Entrance Lift Status',
  'Entrance Ramp Status',
  'Entrance Stairs Status',
  'Entrance Tactile paths Status',
  'Entrance Wheelchair availability Status'
] as const;

export const internalRoutesColumns = [
  'Internal Routes Signage Status',
  'Internal Routes Stairs Status',
  'Internal Routes Tactile paths Status'
] as const;

export const parkingColumns = [
  'Parking Signage Status',
  'Parking Parking space Status',
  'Parking Tactile paths Status'
] as const;

export const toiletColumns = [
  'Toilet Accessibility Status',
  'Toilet Signage Status',
  'Toilet Tactile paths Status',
  'Toilet Type Status',
  'Toilet sink height Status'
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
