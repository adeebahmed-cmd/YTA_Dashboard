import type { AccessibilityColumn, DatasetColumn, JourneyStageId } from '@/lib/dataset-schema';

export interface AccessibilityDatasetRow extends Record<DatasetColumn, string> {}

export interface LocationScoreBreakdown {
  score: number;
  assessed: number;
  available: number;
  unavailable: number;
  missingFeatures: AccessibilityColumn[];
  presentFeatures?: AccessibilityColumn[];
  status: 'High' | 'Moderate' | 'Poor';
}

export interface JourneyStageScore extends LocationScoreBreakdown {
  id: JourneyStageId;
  title: string;
}
