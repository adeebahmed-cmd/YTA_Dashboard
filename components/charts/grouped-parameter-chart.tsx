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
  const normalized = label
    .replace(/\s+(Status|Value|Availability)$/i, '')
    .replace(/^(\w+)\s+\1\s+/i, '$1 ')
    .trim();
  const specialNames: Record<string, string> = {
    'Parking Parking space': 'accessible parking spaces',
    'Parking Tactile paths': 'tactile paths',
    'Parking Signage': 'parking signage',
    'Approach Signage': 'clear signage',
    'Approach Pathway': 'step-free approach pathways',
    'Approach Tactile paths': 'tactile paths to the entrance',
    'Entrance Door': 'entrance doors',
    'Entrance Signage': 'entrance signage',
    'Entrance Lift': 'lifts',
    'Entrance Ramp': 'ramps',
    'Entrance Stairs': 'handrailed stairs',
    'Entrance Tactile paths': 'entrance tactile paths',
    'Entrance Wheelchair availability': 'wheelchair support',
    'Internal Routes Signage': 'clear internal signage',
    'Internal Routes Stairs': 'handrailed stairs inside the building',
    'Internal Routes Tactile paths': 'tactile paths inside the building',
    'Toilet Accessibility': 'accessible toilets',
    'Toilet Signage': 'toilet signage',
    'Toilet Tactile paths': 'tactile paths to toilets',
    'Toilet sink height': 'accessible sink height',
    'Toilet Door': 'toilet doors'
  };

  if (specialNames[normalized]) {
    return specialNames[normalized];
  }

  return normalized.charAt(0).toLowerCase() + normalized.slice(1);
}

function dashboardParameterHeading(label: string): string {
  const normalized = label
    .replace(/\s+(Status|Value)$/i, '')
    .replace(/^(\w+)\s+\1\s+/i, '$1 ')
    .trim();

  const headings: Record<string, string> = {
    'Parking Signage': 'Parking Signage',
    'Parking Parking space': 'Accessible Parking Space',
    'Parking Tactile paths': 'Parking Tactile Paths',
    'Approach Pathway': 'Step-Free Approach Pathway',
    'Approach Signage': 'Clear Approach Signage',
    'Approach Tactile paths': 'Approach Tactile Paths',
    'Entrance Door': 'Accessible Entrance Door',
    'Entrance Signage': 'Entrance Signage',
    'Entrance Lift': 'Lift Access',
    'Entrance Ramp': 'Ramp Access',
    'Entrance Stairs': 'Handrailed Stairs',
    'Entrance Tactile paths': 'Entrance Tactile Paths',
    'Entrance Wheelchair availability': 'Wheelchair Availability',
    'Internal Routes Signage': 'Clear Internal Signage',
    'Internal Routes Stairs': 'Handrailed Stairs',
    'Internal Routes Tactile paths': 'Internal Tactile Paths',
    'Toilet Accessibility': 'Accessible Toilet',
    'Toilet Signage': 'Toilet Signage',
    'Toilet Tactile paths': 'Toilet Tactile Paths',
    'Toilet sink height': 'Accessible Sink Height',
    'Toilet Door': 'Accessible Toilet Door'
  };

  if (headings[normalized]) {
    return headings[normalized];
  }

  return normalized
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .trim();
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
    .sort((a, b) => a.score - b.score)
    .slice(0, 2)
    .map((row) => readableFeatureName(row.label));

  const featureList = formatFeatureList(weakestFeatures);
  const copy: Record<string, MeaningCopy> = {
    Parking: {
      poor: `The first hurdle is still outside the building: ${featureList} are where arrival most often breaks down.`,
      moderate: `Parking is halfway there. Visitors may find some support, but ${featureList} still make arrival uncertain.`,
      high: `Arrival looks fairly strong. A closer check on ${featureList} can make parking feel dependable.`
    },
    Approach: {
      poor: `The route to the door is not yet smooth. ${featureList} are the points most likely to slow someone down.`,
      moderate: `The approach gives some help, but it is not consistent. ${featureList} are the places to tighten first.`,
      high: `The route to the entrance is mostly clear. Improving ${featureList} would make the approach easier to trust.`
    },
    Entrance: {
      poor: `This is the make-or-break point. Many places still fall short on ${featureList}.`,
      moderate: `Entry is possible in some places, but not predictable. ${featureList} can decide whether help is needed.`,
      high: `Entrances are in good shape overall. Fine-tuning ${featureList} would make entry smoother.`
    },
    'Internal Routes': {
      poor: `Once inside, the journey can still get interrupted. ${featureList} are the main trouble spots.`,
      moderate: `Movement inside is patchy: some parts work, while ${featureList} can break the flow.`,
      high: `Indoor movement is mostly supported. Stronger ${featureList} would make the visit easier from start to finish.`
    },
    Toilet: {
      poor: `Comfort and dignity are still at risk here. The biggest gaps are ${featureList}.`,
      moderate: `Toilet access is partly covered, but ${featureList} can still make longer visits difficult.`,
      high: `Toilet access is one of the stronger parts. Better ${featureList} would make it more complete.`
    }
  };

  const categoryCopy = copy[group.title] ?? {
    poor: `The data shows serious gaps, especially around ${featureList}.`,
    moderate: `The data is mixed, with the biggest gaps around ${featureList}.`,
    high: `The data looks strong overall, while ${featureList} still need attention.`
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

const EXCLUDED_PARAMETER_KEYS = new Set([
  'Approach Pathway Status',
  'Approach Pathway Value',
  'Toilet sink height Status',
]);

export function GroupedParameterChart({ data, groups }: GroupedParameterChartProps) {
  const scoreMap = new Map(data.map((item) => [item.key, item]));

  const groupsWithData = groups.map((group) => {
    const rows = group.columns
      .filter((col) => !EXCLUDED_PARAMETER_KEYS.has(col))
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
                className={`journey-card ${i % 2 === 1 ? 'bars-left' : 'bars-right'}`}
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
                        <strong>The data tells us:</strong>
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
                          <strong>{dashboardParameterHeading(row.label)}</strong>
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
