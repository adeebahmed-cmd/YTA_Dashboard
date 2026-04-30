'use client';

import { accessibilityColumns } from '@/lib/dataset-schema';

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
}

const categoryGroups = [
  {
    title: 'Parking',
    columns: [
      'Parking Signage Status',
      'Parking Parking space Status',
      'Parking Tactile paths Status'
    ]
  },
  {
    title: 'Approach',
    columns: [
      'Approach Signage Status',
      'Approach Tactile paths Status'
    ]
  },
  {
    title: 'Entrance',
    columns: [
      'Entrance Ramp Value',
      'Entrance Signage Status',
      'Entrance Lift Status',
      'Entrance Stairs Status',
      'Entrance Tactile paths Status',
      'Entrance Wheelchair availability Status'
    ]
  },
  {
    title: 'Internal Routes',
    columns: [
      'Internal Routes Signage Status',
      'Internal Routes Stairs Status',
      'Internal Routes Tactile paths Status'
    ]
  },
  {
    title: 'Toilet',
    columns: [
      'Toilet Accessibility Status',
      'Toilet Signage Status',
      'Toilet Tactile paths Status',
      'Toilet Type Status',
      'Toilet sink height Status'
    ]
  }
] as const;

export function GroupedParameterChart({ data }: GroupedParameterChartProps) {
  const scoreMap = new Map(data.map((item) => [item.key, item]));

  return (
    <div className="grouped-parameter-chart">
      {categoryGroups.map((group) => {
        const rows = group.columns
          .map((column) => scoreMap.get(column))
          .filter((item): item is ParameterScore => Boolean(item));

        return (
          <section key={group.title} className="parameter-group-card" aria-label={group.title}>
            <div className="parameter-group-header">
              <span className="eyebrow">Category</span>
              <h3>{group.title}</h3>
            </div>
            <div className="parameter-group-rows">
              {rows.map((row) => (
                <article key={row.key} className="parameter-row">
                  <div className="parameter-row-top">
                    <strong>{row.label}</strong>
                    <span>{row.score}%</span>
                  </div>
                  <div className="parameter-bar" aria-hidden="true">
                    <span className="parameter-bar-available" style={{ width: `${row.score}%` }} />
                    <span className="parameter-bar-unavailable" style={{ width: `${100 - row.score}%` }} />
                  </div>
                  <div className="parameter-row-meta">
                    <span>Available: {row.available}</span>
                    <span>Unavailable: {row.unavailable}</span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
