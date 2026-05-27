'use client';

import type { SchemaCategory } from '@/types/api';

interface ParameterScore {
  key: string;
  label: string;
  available: number;
  unavailable: number;
  totalAssessed: number;
  score: number;
}

interface GroupedParameterChartProps {
  data: ParameterScore[];
  groups: SchemaCategory[];
}

type ScoredSchemaCategory = SchemaCategory & {
  avgScore: number;
};

type MeaningCopy = {
  poor: string;
  moderate: string;
  high: string;
};

function scoreTier(score: number): { label: string; color: string; bg: string } {
  if (score >= 75) return { label: 'High', color: '#174a78', bg: 'rgba(23, 74, 120, 0.1)' };
  if (score >= 45) return { label: 'Moderate', color: '#ee8323', bg: '#ee832318' };
  return { label: '', color: '#ed3f96', bg: '#ed3f9618' };
}

function readableFeatureName(label: string): string {
  const normalized = label.replace(/\s+Availability$/i, '').trim();
  const specialNames: Record<string, string> = {
    'Accessible Parking space': 'accessible parking spaces',
    'Parking Tactile paths': 'tactile paths',
    'Parking Signage': 'parking signage',
    'Approach Signage': 'wayfinding signage',
    'Approach Tactile Path': 'tactile paths to the entrance',
    'Entrance Signage': 'entrance signage',
    'Entrance Lift': 'lifts',
    'Entrance Ramp': 'ramps',
    'Entrance Stair Handrail': 'stair handrails',
    'Entrance Tactile paths': 'entrance tactile paths',
    'Entrance Wheelchair': 'wheelchair support',
    'Internal Routes Signage': 'internal wayfinding signage',
    'Internal Route Stair Handrail': 'stair handrails inside the building',
    'Internal Routes Tactile paths': 'tactile paths inside the building',
    'Accessible Toilet': 'accessible toilets',
    'Toilet Signage': 'toilet signage',
    'Toilet Tactile Path': 'tactile paths to toilets',
    'Accessible Toilet Sink': 'accessible toilet sinks'
  };

  if (specialNames[normalized]) {
    return specialNames[normalized];
  }

  return normalized.charAt(0).toLowerCase() + normalized.slice(1);
}

function formatFeatureList(features: string[]): string {
  if (features.length === 0) return 'the measured features';
  if (features.length === 1) return features[0];
  if (features.length === 2) return `${features[0]} and ${features[1]}`;
  return `${features.slice(0, -1).join(', ')}, and ${features[features.length - 1]}`;
}

function getDataMeaning(group: ScoredSchemaCategory, rows: ParameterScore[]): string {
  if (rows.length === 0) {
    return `No audited ${group.title.toLowerCase()} data is available for the current filters.`;
  }

  const weakestFeatures = [...rows]
    .filter((row) => row.unavailable > row.available)
    .sort((a, b) => a.score - b.score)
    .slice(0, 2)
    .map((row) => readableFeatureName(row.label));

  const featureList = formatFeatureList(weakestFeatures);
  const copy: Record<string, MeaningCopy> = {
    Parking: {
      poor: `Most audited locations do not provide the basic parking features needed for independent access, especially ${featureList}.`,
      moderate: `Parking access is inconsistent across audited locations, with visitors most likely to be held back by gaps in ${featureList}.`,
      high: `Parking support is present in most audited locations, though ${featureList} should still be checked before calling the arrival experience dependable.`
    },
    Approach: {
      poor: `The route from arrival point to entrance is often not easy to follow independently, especially where ${featureList} are missing.`,
      moderate: `Approach routes show partial support, but ${featureList} still make the first movement toward the building less predictable.`,
      high: `Most approach routes give visitors enough support to find the entrance, with remaining improvements concentrated around ${featureList}.`
    },
    Entrance: {
      poor: `The building threshold is a major barrier in many audited locations, with the weakest support around ${featureList}.`,
      moderate: `Entrances are partly accessible, but inconsistent ${featureList} can still decide whether someone can get inside without help.`,
      high: `Most entrances provide the expected access features, while ${featureList} remain the main items to tighten.`
    },
    'Internal Routes': {
      poor: `Movement inside the building is still difficult in many audited locations, especially because ${featureList} are not reliably available.`,
      moderate: `Internal movement is uneven: some routes work, but gaps in ${featureList} can interrupt independent navigation.`,
      high: `Most indoor routes support independent movement, with remaining attention needed on ${featureList}.`
    },
    Toilet: {
      poor: `Basic facility access is missing in many audited locations, with the biggest concern around ${featureList}.`,
      moderate: `Toilet access is only partly covered, so gaps in ${featureList} may still limit longer or more comfortable visits.`,
      high: `Most audited locations provide core toilet access, while ${featureList} are the remaining details to improve.`
    }
  };

  const categoryCopy = copy[group.title] ?? {
    poor: `The audited data shows serious gaps, especially around ${featureList}.`,
    moderate: `The audited data shows mixed availability, with the biggest gaps around ${featureList}.`,
    high: `The audited data shows strong availability overall, while ${featureList} still need attention.`
  };

  if (group.avgScore < 45) return categoryCopy.poor;
  if (group.avgScore < 75) return categoryCopy.moderate;
  return categoryCopy.high;
}

const CATEGORY_IMAGES: Record<string, string> = {
  'Parking':         '/images/category-parking.png',
  'Approach':        '/images/category-approach.png',
  'Entrance':        '/images/category-entrance.png',
  'Internal Routes': '/images/category-internal-routes.png',
  'Toilet':          '/images/category-toilet.png',
};

export function GroupedParameterChart({ data, groups }: GroupedParameterChartProps) {
  const scoreMap = new Map(data.map((item) => [item.key, item]));

  const groupsWithData = groups.map((group) => {
    const rows = group.columns
      .map((col) => scoreMap.get(col))
      .filter((item): item is ParameterScore => Boolean(item));
    const avgScore = rows.length
      ? Math.round(rows.reduce((s, r) => s + r.score, 0) / rows.length)
      : 0;
    return { ...group, rows, avgScore };
  });

  return (
    <div className="journey-root">
      <div className="journey-overview" role="list" aria-label="Accessibility journey stages overview">
        {groupsWithData.map((group, i) => {
          const tier = scoreTier(group.avgScore);
          return (
            <div key={group.id} className="journey-overview-item" role="listitem">
              <div className="journey-overview-node">
                <span className="journey-overview-icon" aria-hidden="true">
                  {CATEGORY_IMAGES[group.title]
                    ? <img src={CATEGORY_IMAGES[group.title]} alt="" />
                    : group.icon}
                </span>
                <span className="journey-overview-label">{group.title}</span>
              </div>
              {i < groupsWithData.length - 1 && (
                <div className="journey-overview-connector" aria-hidden="true">→</div>
              )}
            </div>
          );
        })}
      </div>

      <div className="journey-flow">
        {groupsWithData.map((group, i) => {
          const tier = scoreTier(group.avgScore);
          const isLast = i === groupsWithData.length - 1;
          return (
            <div key={group.id} className="journey-stage">
              <div className="journey-spine" aria-hidden="true">
                <div className="journey-step-circle" style={{ background: group.accent }}>
                  {i + 1}
                </div>
                {!isLast && (
                  <div className="journey-spine-line" style={{ borderColor: group.accent }} />
                )}
              </div>

              <article
                className="journey-card"
                style={{ '--accent': group.accent } as React.CSSProperties}
                aria-label={`${group.title} accessibility stage`}
              >
                <header className="journey-card-header">
                  <div className="journey-card-header-inner">
                    <div className="journey-card-content">
                      <div className="journey-title-row">
                        <h3>{group.title}</h3>
                      </div>
                      <p className="journey-narrative">{group.narrative}</p>
                      <div className="journey-meaning-box">
                        <strong>What this means</strong>
                        <p>{getDataMeaning(group, group.rows)}</p>
                      </div>
                    </div>
                    {CATEGORY_IMAGES[group.title] && (
                      <div className="journey-card-illustration" aria-hidden="true">
                        <img src={CATEGORY_IMAGES[group.title]} alt="" />
                      </div>
                    )}
                  </div>
                </header>

                <div className="parameter-group-rows">
                  {group.rows.map((row) => {
                    const rowTier = scoreTier(row.score);
                    return (
                      <article key={row.key} className="parameter-row">
                        <div className="parameter-row-top">
                          <strong>{row.label}</strong>
                          <span
                            className="parameter-score-chip"
                            style={{ color: rowTier.color, background: rowTier.bg }}
                          >
                            {row.score}%
                          </span>
                        </div>
                        <div className="parameter-bar" aria-hidden="true">
                          <span
                            className="parameter-bar-fill"
                            style={{ width: `${row.score}%`, background: group.accent }}
                          />
                        </div>
                        <div className="parameter-row-meta">
                          <span>Available: {row.available.toLocaleString()}</span>
                          <span>Unavailable: {row.unavailable.toLocaleString()}</span>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </article>
            </div>
          );
        })}
      </div>
    </div>
  );
}
