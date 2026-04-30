import {
  accessibilityColumns,
  allDatasetColumns,
  journeyStageDefinitions,
  type AccessibilityColumn,
  type ScoredDatasetRow
} from '@/lib/dataset-schema';
import { getDatasetIdentifier } from '@/lib/row-id';
import type { AccessibilityDatasetRow, JourneyStageScore, LocationScoreBreakdown } from '@/types/accessibility';

const ignoredPhrases = ['not assessed', 'data not captured', 'no angle captured', 'null', 'undefined'];
const negativePhrases = ['not accessible', 'not available', 'not detected', 'absent', 'handrail not available'];
const positivePhrases = ['accessible', 'available', 'yes', 'present', 'detected', 'handrail available'];

function normalizeValue(value: string | null | undefined) {
  return (value ?? '').trim().toLowerCase();
}

function containsAny(value: string, phrases: string[]) {
  return phrases.some((phrase) => value.includes(phrase));
}

export function isPositiveValue(value: string | null | undefined) {
  const normalized = normalizeValue(value);
  if (!normalized || isIgnoredValue(normalized) || isNegativeValue(normalized)) {
    return false;
  }

  return containsAny(normalized, positivePhrases);
}

export function isNegativeValue(value: string | null | undefined) {
  const normalized = normalizeValue(value);
  if (!normalized || isIgnoredValue(normalized)) {
    return false;
  }

  return containsAny(normalized, negativePhrases);
}

export function isIgnoredValue(value: string | null | undefined) {
  const normalized = normalizeValue(value);
  return normalized.length === 0 || containsAny(normalized, ignoredPhrases);
}

export function isAssessedValue(value: string | null | undefined) {
  return !isIgnoredValue(value);
}

export function calculateScore(entries: Array<{ column: AccessibilityColumn; value: string }>): LocationScoreBreakdown {
  const assessed = entries.filter((entry) => isAssessedValue(entry.value));
  const available = assessed.filter((entry) => isPositiveValue(entry.value));
  const unavailable = assessed.filter((entry) => isNegativeValue(entry.value));
  const score = assessed.length === 0 ? 0 : Number(((available.length / assessed.length) * 100).toFixed(1));

  return {
    score,
    assessed: assessed.length,
    available: available.length,
    unavailable: unavailable.length,
    missingFeatures: unavailable.map((entry) => entry.column),
    status: getAccessibilityStatus(score)
  };
}

export function calculateRowScore(row: AccessibilityDatasetRow) {
  return calculateScore(
    accessibilityColumns.map((column) => ({
      column,
      value: row[column]
    }))
  );
}

export function getJourneyStageScores(row: AccessibilityDatasetRow): JourneyStageScore[] {
  return journeyStageDefinitions.map((stage) => ({
    id: stage.id,
    title: stage.title,
    ...calculateScore(
      stage.columns.map((column) => ({
        column,
        value: row[column]
      }))
    )
  }));
}

export function getAccessibilityStatus(score: number): 'High' | 'Moderate' | 'Poor' {
  if (score >= 75) {
    return 'High';
  }

  if (score >= 45) {
    return 'Moderate';
  }

  return 'Poor';
}

export function scoreRows(rows: AccessibilityDatasetRow[]): ScoredDatasetRow[] {
  return rows.map((row) => ({
    id: getDatasetIdentifier(row),
    row,
    score: calculateRowScore(row),
    journeyStages: getJourneyStageScores(row)
  }));
}

export function averageScore(rows: AccessibilityDatasetRow[]) {
  if (rows.length === 0) {
    return 0;
  }

  const total = rows.reduce((sum, row) => sum + calculateRowScore(row).score, 0);
  return Number((total / rows.length).toFixed(1));
}

export function aggregateByField(rows: AccessibilityDatasetRow[], field: 'State' | 'District' | 'City' | 'Location Type') {
  const groups = new Map<string, AccessibilityDatasetRow[]>();

  rows.forEach((row) => {
    const key = row[field] || 'Unknown';
    const existing = groups.get(key) ?? [];
    existing.push(row);
    groups.set(key, existing);
  });

  return Array.from(groups.entries())
    .map(([name, group]) => ({
      name,
      locations: group.length,
      score: averageScore(group)
    }))
    .sort((left, right) => right.score - left.score);
}

export function parameterAvailability(rows: AccessibilityDatasetRow[]) {
  return accessibilityColumns.map((column) => {
    let available = 0;
    let unavailable = 0;

    rows.forEach((row) => {
      if (isPositiveValue(row[column])) {
        available += 1;
      } else if (isNegativeValue(row[column])) {
        unavailable += 1;
      }
    });

    return {
      key: column,
      label: column,
      available,
      unavailable,
      totalAssessed: available + unavailable,
      score: available + unavailable === 0 ? 0 : Number(((available / (available + unavailable)) * 100).toFixed(1))
    };
  });
}

export function leastAccessibleParameter(rows: AccessibilityDatasetRow[]) {
  return parameterAvailability(rows)
    .filter((item) => item.totalAssessed > 0)
    .sort((left, right) => left.score - right.score)[0];
}

export function mostAccessibleLocationType(rows: AccessibilityDatasetRow[]) {
  return aggregateByField(rows, 'Location Type')[0];
}

export function getPositiveFeatureCount(rows: AccessibilityDatasetRow[]) {
  let available = 0;
  let unavailable = 0;

  rows.forEach((row) => {
    accessibilityColumns.forEach((column) => {
      if (isPositiveValue(row[column])) {
        available += 1;
      } else if (isNegativeValue(row[column])) {
        unavailable += 1;
      }
    });
  });

  return { available, unavailable };
}

export function buildInsightCards(rows: AccessibilityDatasetRow[], comparisonField: 'State' | 'District', comparisonValue?: string) {
  if (rows.length === 0) {
    return ['No data matches the current filters. Try broadening the selection.'];
  }

  const insights: string[] = [];
  const parameterScores = parameterAvailability(rows)
    .filter((item) => item.totalAssessed > 0)
    .sort((left, right) => left.score - right.score);

  if (parameterScores[0]) {
    insights.push(`${parameterScores[0].label} is the least accessible parameter in this selection.`);
  }

  const locationTypeScores = aggregateByField(rows, 'Location Type');
  if (locationTypeScores.length > 1) {
    const lowest = locationTypeScores[locationTypeScores.length - 1];
    const highest = locationTypeScores[0];
    insights.push(`${lowest.name} trails ${highest.name} by ${(highest.score - lowest.score).toFixed(1)} points.`);
  }

  const ramp = parameterScores.find((item) => item.key === 'Entrance Ramp Status');
  const toilet = parameterScores.find((item) => item.key === 'Toilet Accessibility Status');
  if (ramp && toilet && ramp.score > toilet.score) {
    insights.push('Entrance ramp access is stronger than toilet accessibility in this filtered selection.');
  }

  if (comparisonValue) {
    const overall = averageScore(rows);
    const comparisonRows = rows.filter((row) => row[comparisonField] === comparisonValue);
    const comparisonScore = averageScore(comparisonRows);
    const relation = comparisonScore < overall ? 'below' : 'above';
    insights.push(`${comparisonValue} performs ${relation} the filtered average by ${Math.abs(comparisonScore - overall).toFixed(1)} points.`);
  }

  return insights.slice(0, 4);
}

export function getScoredRowById(rows: AccessibilityDatasetRow[], id: string) {
  const row = rows.find((item) => getDatasetIdentifier(item) === id);
  if (!row) {
    return null;
  }

  return {
    id,
    row,
    score: calculateRowScore(row),
    journeyStages: getJourneyStageScores(row)
  };
}

export function statusTone(score: number) {
  if (score >= 75) {
    return 'high';
  }

  if (score >= 45) {
    return 'moderate';
  }

  return 'poor';
}

export function getAllColumnValues(row: AccessibilityDatasetRow) {
  return allDatasetColumns.map((column) => ({
    column,
    value: row[column]
  }));
}

